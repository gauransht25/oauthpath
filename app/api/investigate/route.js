import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export const maxDuration = 60;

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

/**
 * Guardrail: A live web-grounded agent NEVER clicked through a real provider portal
 * with user credentials, so it must NEVER output "tested" or "live-verified".
 * Every item is downgraded to "source-verified" (only if backed by a real URL)
 * or "uncertain".
 */
function baseDomain(value) {
  try {
    const url = value.includes("://") ? value : `https://${value}`;
    return new URL(url).hostname.split(".").slice(-2).join(".");
  } catch {
    return "";
  }
}

function sanitizeGuideProvenance(guide, groundingSources, searchQueries) {
  // Gemini returns redirect URLs with the site's domain as title, so match on either.
  const retrievedUrls = new Set(groundingSources.map((s) => s.url));
  const retrievedDomains = new Set(groundingSources.map((s) => baseDomain(s.title)));
  const officialDomains = new Set(
    [guide.website, guide.portalUrl].map((u) => baseDomain(u || "")).filter(Boolean)
  );
  const cleanedEvidence = [];

  for (const item of Array.isArray(guide.evidenceLog) ? guide.evidenceLog : []) {
    const url = typeof item?.sourceUrl === "string" && item.sourceUrl.startsWith("https://") ? item.sourceUrl : "";
    const domain = url ? baseDomain(url) : "";
    const retrieved = url && (retrievedUrls.has(url) || retrievedDomains.has(domain));
    let status = "uncertain";
    if (retrieved && item.status !== "uncertain") {
      status = officialDomains.has(domain) ? "source-verified" : "other-source";
    }
    cleanedEvidence.push({
      claim: item?.claim || "Provider OAuth requirement",
      status,
      sourceTitle: item?.sourceTitle || "Unverified",
      sourceUrl: url,
    });
  }

  // Search results are listed for reference only; they are not tied to a claim.
  for (const src of groundingSources.slice(0, 5)) {
    cleanedEvidence.push({
      claim: `Page retrieved during research (not matched to a claim): ${src.title}`,
      status: "retrieved",
      sourceTitle: src.title,
      sourceUrl: src.url,
    });
  }

  // Always include an honest disclaimer item reminding the developer what wasn't live-clicked
  cleanedEvidence.push({
    claim: "Exact developer portal click-paths and live approval turnaround were NOT click-tested in an authenticated account during this real-time generation.",
    status: "needs-portal-check",
    sourceTitle: "Generated live via Gemini + Google Search Grounding",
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
    difficulty: ["Easy", "Moderate", "Hard"].includes(guide.difficulty) ? guide.difficulty : "Moderate",
    activeSetupTime: guide.activeSetupTime || "30–60 mins (est.)",
    approvalWaitTime: guide.approvalWaitTime || "Uncertain — verify in portal",
    approvalRequired: Boolean(guide.approvalRequired),
    verificationGate: guide.verificationGate || "Check provider developer portal for distribution rules",
    summary: guide.summary || "Live-generated OAuth readiness guide.",
    managedVsCustom: {
      useManagedWhen: guide.managedVsCustom?.useManagedWhen || "Testing quickly before investing in custom OAuth branding and review.",
      switchToCustomWhen: guide.managedVsCustom?.switchToCustomWhen || "Launching to production users who expect your own brand on the OAuth consent screen.",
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
            "Server is missing GEMINI_API_KEY. Copy .env.example to .env.local and add a free Google AI Studio API key.",
        },
        { status: 500 }
      );
    }

    const modelName = process.env.GEMINI_MODEL || "gemini-3.8-flash";
    const ai = new GoogleGenAI({ apiKey });

    const prompt = `
You are an OAuth Integration Specialist helping an AI agent developer evaluate and set up a custom OAuth 2.0 app for: "${query}".

Use Google Search to inspect the provider's CURRENT official developer documentation for:
1. OAuth 2.0 app registration portal URL and prerequisites (paid plan, developer account, verified domain, etc.).
2. Whether provider review / app marketplace approval is required before external users can connect, and realistic wait times.
3. Key OAuth scopes (least-privilege vs. high-risk/restricted scopes) and token lifecycle (refresh tokens, PKCE, expiration).
4. Hidden gotchas or approval blockers (e.g., private-by-default apps, strict redirect URI rules, security reviews, enterprise admin consent).
5. Clear separation of what an AI Agent can automate vs. what the Human developer must do in the portal.

CRITICAL HONESTY RULES:
- If the app does NOT support public OAuth 2.0 (e.g., API-key only or partner-gated), state that clearly in the summary and verificationGate.
- Never claim you clicked through an authenticated portal. Mark any unverified timeline, fee, or gated requirement as "uncertain" in evidenceLog.
- Return ONLY a single valid JSON object (no markdown commentary outside the JSON) matching this exact schema:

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

    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const rawText = response.text || "";
    const parsed = extractJsonObject(rawText);

    if (!parsed) {
      return NextResponse.json(
        {
          error: "Agent returned an unexpected format. Please try again with the exact app name or docs URL.",
        },
        { status: 502 }
      );
    }

    // Extract real grounding citations from Gemini API metadata
    const metadata = response.candidates?.[0]?.groundingMetadata;
    const groundingSources = (metadata?.groundingChunks || [])
      .map((chunk) => ({
        title: chunk?.web?.title || "Web Source",
        url: chunk?.web?.uri || "",
      }))
      .filter((s) => s.url.startsWith("http"));

    const searchQueries = metadata?.webSearchQueries || [];

    const sanitizedGuide = sanitizeGuideProvenance(parsed, groundingSources, searchQueries);

    return NextResponse.json({ guide: sanitizedGuide });
  } catch (err) {
    console.error("OAuthPath investigation error:", err);
    return NextResponse.json(
      {
        error: err?.message || "Live investigation failed. Check your GEMINI_API_KEY and network connection.",
      },
      { status: 500 }
    );
  }
}
