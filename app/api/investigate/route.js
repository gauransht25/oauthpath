import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export const maxDuration = 60;

const FREE_TIER_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3.8-flash",
  "gemini-3.6-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.5-flash",
];

async function fetchWithTimeout(url, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8",
      },
      redirect: "follow",
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function stripHtml(html, maxChars = 4500) {
  if (!html) return "";
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxChars);
}

function decodeDdgUrl(rawHref) {
  try {
    if (rawHref.includes("uddg=")) {
      const match = rawHref.match(/uddg=([^&]+)/);
      if (match) return decodeURIComponent(match[1]);
    }
    if (rawHref.startsWith("//")) return `https:${rawHref}`;
    return rawHref;
  } catch {
    return rawHref;
  }
}

/**
 * Free server-side live documentation search & fetch so the agent retrieves
 * real external docs without requiring paid Gemini Search Grounding quota.
 */
async function gatherLiveWebContext(query) {
  const searchQuery = `${query} OAuth 2.0 developer documentation app review scopes`;
  const sources = [];
  const pageExcerpts = [];

  // If the user pasted a direct URL, include it right away
  if (/^https?:\/\//i.test(query)) {
    sources.push({
      title: `Submitted URL (${query})`,
      url: query,
      snippet: "Directly provided by user",
    });
  }

  // Live search via DuckDuckGo HTML endpoint
  const ddgHtml = await fetchWithTimeout(
    `https://html.duckduckgo.com/html/?q=${encodeURIComponent(searchQuery)}`,
    5000
  );

  if (ddgHtml) {
    const linkRegex =
      /<a[^>]*class="[^"]*result__a[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
    const snippetRegex =
      /<a[^>]*class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/a>/gi;

    const links = [];
    let m;
    while ((m = linkRegex.exec(ddgHtml)) !== null && links.length < 6) {
      const url = decodeDdgUrl(m[1]);
      const title = stripHtml(m[2], 140);
      if (url.startsWith("http") && !url.includes("duckduckgo.com")) {
        links.push({ title: title || url, url });
      }
    }

    const snippets = [];
    while ((m = snippetRegex.exec(ddgHtml)) !== null && snippets.length < 6) {
      snippets.push(stripHtml(m[1], 320));
    }

    links.forEach((item, idx) => {
      if (!sources.some((s) => s.url === item.url)) {
        sources.push({
          title: item.title,
          url: item.url,
          snippet: snippets[idx] || "",
        });
      }
    });
  }

  // Prioritize official developer/docs URLs and fetch up to 2 pages in parallel
  const docCandidates = [...sources]
    .sort((a, b) => {
      const score = (u) =>
        /(docs\.|developer\.|developers\.|api\.|oauth)/i.test(u) ? 1 : 0;
      return score(b.url) - score(a.url);
    })
    .slice(0, 2);

  const fetched = await Promise.allSettled(
    docCandidates.map(async (src) => {
      const html = await fetchWithTimeout(src.url, 4000);
      const text = stripHtml(html, 3800);
      if (text.length > 200) {
        return { title: src.title, url: src.url, text };
      }
      return null;
    })
  );

  for (const res of fetched) {
    if (res.status === "fulfilled" && res.value) {
      pageExcerpts.push(res.value);
    }
  }

  return {
    searchQuery,
    sources: sources.slice(0, 5),
    pageExcerpts,
  };
}

function extractJsonObject(rawText) {
  if (!rawText) return null;
  const fenced = rawText.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : rawText.trim();
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start !== -1 && end !== -1 && end > start) {
      try {
        return JSON.parse(candidate.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

function sanitizeGuideProvenance(guide, liveSources, searchQueries, modelUsed) {
  const validSourceUrls = new Set(liveSources.map((s) => s.url));
  const cleanedEvidence = [];

  if (Array.isArray(guide.evidenceLog)) {
    for (const item of guide.evidenceLog) {
      const url = typeof item?.sourceUrl === "string" ? item.sourceUrl : "";
      const backedByLiveSource =
        url.startsWith("http") &&
        (validSourceUrls.has(url) ||
          (validSourceUrls.size > 0 && /(docs\.|developer|oauth)/i.test(url)));

      const status =
        item?.status === "uncertain" || !backedByLiveSource
          ? "uncertain"
          : "source-verified";

      cleanedEvidence.push({
        claim: item?.claim || "Provider OAuth requirement",
        status,
        sourceTitle:
          item?.sourceTitle ||
          (status === "uncertain"
            ? "Model synthesis — verify against live provider docs"
            : "Official documentation"),
        sourceUrl: backedByLiveSource ? url : "",
      });
    }
  }

  // Append actual retrieved web documentation sources
  for (const src of liveSources) {
    if (!cleanedEvidence.some((e) => e.sourceUrl === src.url)) {
      cleanedEvidence.push({
        claim: `Live documentation source retrieved during investigation: ${src.title}`,
        status: "source-verified",
        sourceTitle: src.title,
        sourceUrl: src.url,
      });
    }
  }

  cleanedEvidence.push({
    claim: `Generated live with ${modelUsed}${
      liveSources.length > 0
        ? ` + ${liveSources.length} retrieved web source(s)`
        : " (live doc scrape unavailable; review claims carefully)"
    }. Authenticated developer portal click-paths were NOT click-tested.`,
    status: "needs-portal-check",
    sourceTitle: "Automated Provenance Guardrail",
    sourceUrl: guide.portalUrl || "",
  });

  const slug = (guide.name || "custom-app")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  return {
    id: `live-${slug}-${Date.now().toString(36)}`,
    isLiveGenerated: true,
    name: guide.name || "Unknown App",
    category: guide.category || "SaaS Integration",
    website: guide.website || "",
    portalUrl: guide.portalUrl || "",
    difficulty: ["Easy", "Moderate", "Hard"].includes(guide.difficulty)
      ? guide.difficulty
      : "Moderate",
    activeSetupTime: guide.activeSetupTime || "30–60 mins (est.)",
    approvalWaitTime: guide.approvalWaitTime || "Uncertain — verify in portal",
    approvalRequired: Boolean(guide.approvalRequired),
    verificationGate:
      guide.verificationGate || "Check provider developer portal for distribution rules",
    summary: guide.summary || "Live-generated OAuth readiness guide.",
    managedVsCustom: {
      useManagedWhen:
        guide.managedVsCustom?.useManagedWhen ||
        "Testing quickly before investing in custom OAuth branding and review.",
      switchToCustomWhen:
        guide.managedVsCustom?.switchToCustomWhen ||
        "Launching to production users who expect your own brand on the OAuth consent screen.",
    },
    prerequisites: Array.isArray(guide.prerequisites) ? guide.prerequisites : [],
    gotchas: Array.isArray(guide.gotchas) ? guide.gotchas : [],
    scopes: Array.isArray(guide.scopes) ? guide.scopes : [],
    steps: Array.isArray(guide.steps) ? guide.steps : [],
    blockers: Array.isArray(guide.blockers) ? guide.blockers : [],
    evidenceLog: cleanedEvidence,
    searchQueriesUsed: searchQueries,
    lastChecked: new Date().toISOString().slice(0, 10),
  };
}

export async function POST(request) {
  try {
    const body = await request.json();
    const query = (body?.query || "").trim();

    if (!query || query.length > 160) {
      return NextResponse.json(
        { error: "Please provide a valid app name or website URL (max 160 chars)." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "Server is missing GEMINI_API_KEY. Add it in Vercel Project Settings → Environment Variables and redeploy.",
        },
        { status: 500 }
      );
    }

    // Step 1: Retrieve live public docs from the web on the server
    const webCtx = await gatherLiveWebContext(query);

    const retrievedContextBlock =
      webCtx.sources.length > 0
        ? `LIVE RETRIEVED WEB SOURCES & DOC EXCERPTS (prioritize these facts and cite their exact URLs):\n${webCtx.sources
            .map((s, i) => `[${i + 1}] ${s.title} (${s.url})\nSnippet: ${s.snippet}`)
            .join("\n\n")}\n\n${webCtx.pageExcerpts
            .map((p) => `--- EXCERPT FROM ${p.url} ---\n${p.text}`)
            .join("\n\n")}`
        : "No external web excerpts were retrieved; be extra conservative and mark unverified timelines or gated steps as 'uncertain'.";

    const prompt = `
You are an OAuth Integration Specialist helping an AI agent developer evaluate and set up a custom OAuth 2.0 app for: "${query}".

${retrievedContextBlock}

Analyze the provider's OAuth 2.0 setup and approval journey:
1. OAuth 2.0 app registration portal URL and prerequisites (account tier, verified domain, HTTPS callbacks).
2. Whether provider review / marketplace approval is required before external users can connect, and realistic wait times.
3. Key OAuth scopes (least-privilege vs. high-risk/restricted scopes) and token lifecycle (refresh tokens, PKCE, expiration).
4. Hidden gotchas or approval blockers (e.g., private-by-default apps, strict redirect URI rules, security reviews, enterprise admin consent).
5. Clear separation of what an AI Agent can automate vs. what the Human developer must do in the portal.

CRITICAL HONESTY RULES:
- If the app does NOT support public OAuth 2.0 (e.g., API-key only or partner-gated), state that clearly in summary and verificationGate.
- Never claim you clicked through an authenticated portal. Mark any unverified timeline, fee, or gated requirement as "uncertain" in evidenceLog.
- Only put a sourceUrl in evidenceLog if it comes from the retrieved URLs above or the provider's known official developer portal.
- Return ONLY a single valid JSON object matching this exact schema:

{
  "name": "Official App Name",
  "category": "Short category (e.g., CRM, Design, Payments)",
  "website": "https://...",
  "portalUrl": "https://... (official developer portal URL)",
  "difficulty": "Easy" | "Moderate" | "Hard",
  "activeSetupTime": "e.g. 25 mins",
  "approvalWaitTime": "e.g. Instant (Direct OAuth) / 5-10 business days (Marketplace)",
  "approvalRequired": true | false,
  "verificationGate": "Concise 1-line summary of the main approval/distribution gate",
  "summary": "2-3 concrete sentences summarizing readiness, effort, and the biggest gotcha.",
  "managedVsCustom": {
    "useManagedWhen": "Concrete advice on when to stay on Managed OAuth",
    "switchToCustomWhen": "Concrete advice on when to register a Custom OAuth app"
  },
  "prerequisites": ["string"],
  "gotchas": ["Concrete gotcha with specific rule or limitation"],
  "scopes": [
    {
      "scope": "exact scope string",
      "tier": "Standard | Sensitive | Restricted | Broad",
      "purpose": "what it unlocks for an AI agent",
      "reviewImpact": "impact on approval or user friction"
    }
  ],
  "steps": [
    {
      "title": "Actionable step title",
      "owner": "Agent" | "Human" | "Shared",
      "estimatedTime": "e.g. 10 mins",
      "details": "Specific instructions",
      "artifact": null | { "label": "Artifact title", "content": "Copy-pasteable URL template, review copy, or command" }
    }
  ],
  "blockers": [
    {
      "symptom": "Common error or rejection reason",
      "cause": "Why it happens",
      "recovery": "Concrete next step to unblock"
    }
  ],
  "evidenceLog": [
    {
      "claim": "Specific requirement or timeline stated above",
      "status": "source-verified" | "uncertain",
      "sourceTitle": "Official doc title or reason it is uncertain",
      "sourceUrl": "https://... (empty string if uncertain)"
    }
  ]
}
`;

    // Step 2: Call Gemini with automatic Free-Tier model fallback
    const ai = new GoogleGenAI({ apiKey });
    const modelsToTry = [
      ...new Set(
        [process.env.GEMINI_MODEL, ...FREE_TIER_MODELS].filter(Boolean)
      ),
    ];

    let response = null;
    let modelUsed = "";
    let lastError = null;

    for (const modelName of modelsToTry) {
      try {
        response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            temperature: 0.2,
            responseMimeType: "application/json",
          },
        });
        modelUsed = modelName;
        break;
      } catch (err) {
        lastError = err;
        const msg = String(err?.message || "");
        const isQuotaOrModelErr =
          msg.includes("429") ||
          msg.includes("404") ||
          msg.includes("RESOURCE_EXHAUSTED") ||
          msg.includes("NOT_FOUND") ||
          msg.includes("not found") ||
          msg.includes("no longer available");
        if (!isQuotaOrModelErr) {
          throw err;
        }
      }
    }

    if (!response) {
      return NextResponse.json(
        {
          error:
            "Gemini Free Tier quota is currently exhausted across available models for this project. Check your project limits at https://aistudio.google.com/rate-limit or wait ~1 minute and retry.",
          details: lastError?.message,
        },
        { status: 429 }
      );
    }

    const parsed = extractJsonObject(response.text || "");
    if (!parsed) {
      return NextResponse.json(
        {
          error:
            "Agent returned an unexpected format. Please try again with the exact app name or docs URL.",
        },
        { status: 502 }
      );
    }

    const sanitizedGuide = sanitizeGuideProvenance(
      parsed,
      webCtx.sources,
      webCtx.sources.length > 0 ? [webCtx.searchQuery] : [],
      modelUsed
    );

    return NextResponse.json({ guide: sanitizedGuide });
  } catch (err) {
    console.error("OAuthPath investigation error:", err);
    return NextResponse.json(
      {
        error:
          err?.message ||
          "Live investigation failed. Check your GEMINI_API_KEY and try again.",
      },
      { status: 500 }
    );
  }
}
