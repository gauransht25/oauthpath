"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Search,
  Sparkles,
  Clock,
  ShieldAlert,
  CheckCircle2,
  ExternalLink,
  Copy,
  Check,
  Share2,
  Download,
  Bot,
  User,
  Users,
  AlertTriangle,
  ArrowLeft,
  FileText,
  BookOpen,
  HelpCircle,
  Loader2,
  Layers,
  Globe,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { STARTER_GUIDES } from "../lib/starterGuides";
import { encodeGuideToParam, decodeGuideFromParam } from "../lib/shareCodec";

const TRACE_STEPS = [
  "Identifying provider developer portal & OAuth 2.0 support...",
  "Searching live official documentation via Google Search grounding...",
  "Analyzing scope sensitivity, review gates, and wait timelines...",
  "Mapping Agent vs. Human ownership & blocker recovery playbooks...",
  "Sanitizing provenance & packaging shareable runbook...",
];

const DIFFICULTY_STYLES = {
  Easy: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Moderate: "bg-amber-50 text-amber-700 border-amber-200",
  Hard: "bg-rose-50 text-rose-700 border-rose-200",
};

const OWNER_BADGE = {
  Agent: { icon: Bot, cls: "bg-indigo-50 text-indigo-700 border-indigo-200", label: "Agent Can Do" },
  Human: { icon: User, cls: "bg-slate-100 text-slate-700 border-slate-200", label: "Human Must Do" },
  Shared: { icon: Users, cls: "bg-violet-50 text-violet-700 border-violet-200", label: "Agent + Human" },
};

const EVIDENCE_BADGE = {
  "portal-tested": { cls: "bg-emerald-50 text-emerald-700 border-emerald-200", label: "Portal Tested" },
  "source-verified": { cls: "bg-sky-50 text-sky-700 border-sky-200", label: "Official Source Cited" },
  "other-source": { cls: "bg-slate-50 text-slate-700 border-slate-200", label: "Other Source" },
  "retrieved": { cls: "bg-slate-50 text-slate-700 border-slate-200", label: "Retrieved, Not Checked" },
  "needs-portal-check": { cls: "bg-amber-50 text-amber-700 border-amber-200", label: "Needs Portal Click-Check" },
  uncertain: { cls: "bg-slate-100 text-slate-600 border-slate-300", label: "Uncertain / Unverified" },
};

function guideToMarkdown(guide) {
  const lines = [
    `# ${guide.name} — OAuth Setup & Approval Guide`,
    ``,
    `- **Difficulty:** ${guide.difficulty}`,
    `- **Active Setup Time:** ${guide.activeSetupTime}`,
    `- **Approval Wait Time:** ${guide.approvalWaitTime}`,
    `- **Verification Gate:** ${guide.verificationGate}`,
    `- **Developer Portal:** ${guide.portalUrl || guide.website}`,
    `- **Last Checked:** ${guide.lastChecked}`,
    ``,
    `## Summary`,
    guide.summary,
    ``,
    `## Managed vs. Custom OAuth`,
    `- **Stay on Managed OAuth when:** ${guide.managedVsCustom?.useManagedWhen}`,
    `- **Switch to Custom OAuth when:** ${guide.managedVsCustom?.switchToCustomWhen}`,
    ``,
    `## Prerequisites`,
    ...(guide.prerequisites || []).map((p) => `- ${p}`),
    ``,
    `## Gotchas & Approval Traps`,
    ...(guide.gotchas || []).map((g) => `- ${g}`),
    ``,
    `## Setup Runbook (Agent vs. Human Split)`,
    ...(guide.steps || []).flatMap((s, idx) => [
      `${idx + 1}. **[${s.owner}] ${s.title}** (${s.estimatedTime})`,
      `   ${s.details}`,
      ...(s.artifact ? ["   ```", s.artifact.content, "   ```"] : []),
    ]),
    ``,
    `## Key Scopes & Review Impact`,
    `| Scope | Tier | Purpose | Review Impact |`,
    `|---|---|---|---|`,
    ...(guide.scopes || []).map(
      (sc) => `| \`${sc.scope}\` | ${sc.tier} | ${sc.purpose} | ${sc.reviewImpact} |`
    ),
    ``,
    `## Blocker Recovery Playbooks`,
    ...(guide.blockers || []).flatMap((b) => [
      `- **If you hit:** ${b.symptom}`,
      `  - **Likely cause:** ${b.cause}`,
      `  - **How to unblock:** ${b.recovery}`,
    ]),
    ``,
    `## Evidence & Provenance Log`,
    ...(guide.evidenceLog || []).map(
      (e) =>
        `- **[${e.status}]** ${e.claim} — ${e.sourceTitle}${e.sourceUrl ? ` (${e.sourceUrl})` : ""}`
    ),
  ];
  return lines.join("\n");
}

export default function OAuthPath() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [guides, setGuides] = useState(STARTER_GUIDES);
  const [selectedGuide, setSelectedGuide] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState("All");
  const [waitFilter, setWaitFilter] = useState("All");

  // Live investigation state
  const [liveQuery, setLiveQuery] = useState("");
  const [isInvestigating, setIsInvestigating] = useState(false);
  const [traceIndex, setTraceIndex] = useState(0);
  const [investigateError, setInvestigateError] = useState("");

  // Interactive checklist & UI feedback
  const [completedSteps, setCompletedSteps] = useState({});
  const [expandedArtifacts, setExpandedArtifacts] = useState({});
  const [copiedAction, setCopiedAction] = useState("");

  // Hydrate shared guide from URL (?app=slug or ?guide=base64)
  useEffect(() => {
    const appSlug = searchParams.get("app");
    const encodedGuide = searchParams.get("guide");

    if (encodedGuide) {
      const decoded = decodeGuideFromParam(encodedGuide);
      if (decoded) {
        setGuides((prev) =>
          prev.some((g) => g.id === decoded.id) ? prev : [decoded, ...prev]
        );
        setSelectedGuide(decoded);
      }
    } else if (appSlug) {
      const found = STARTER_GUIDES.find((g) => g.id === appSlug);
      if (found) setSelectedGuide(found);
    }
  }, [searchParams]);

  // Animate live agent trace while backend investigates
  useEffect(() => {
    if (!isInvestigating) return;
    setTraceIndex(0);
    const interval = setInterval(() => {
      setTraceIndex((prev) => (prev < TRACE_STEPS.length - 1 ? prev + 1 : prev));
    }, 1800);
    return () => clearInterval(interval);
  }, [isInvestigating]);

  const filteredGuides = useMemo(() => {
    return guides.filter((g) => {
      const matchesText =
        !searchTerm ||
        g.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        g.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
        g.summary.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesDiff = difficultyFilter === "All" || g.difficulty === difficultyFilter;
      const matchesWait =
        waitFilter === "All" ||
        (waitFilter === "Instant" && !g.approvalRequired) ||
        (waitFilter === "Review" && g.approvalRequired);
      return matchesText && matchesDiff && matchesWait;
    });
  }, [guides, searchTerm, difficultyFilter, waitFilter]);

  function openGuide(guide) {
    setSelectedGuide(guide);
    if (!guide.isLiveGenerated) {
      router.replace(`/?app=${encodeURIComponent(guide.id)}`, { scroll: true });
    } else {
      router.replace("/", { scroll: true });
    }
  }

  function backToDirectory() {
    setSelectedGuide(null);
    router.replace("/", { scroll: true });
  }

  async function handleLiveInvestigate(e, presetQuery) {
    if (e) e.preventDefault();
    const target = (presetQuery ?? liveQuery).trim();
    if (!target) return;

    setInvestigateError("");
    setIsInvestigating(true);
    try {
      const res = await fetch("/api/investigate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: target }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Investigation failed.");
      }
      const newGuide = data.guide;
      setGuides((prev) => [newGuide, ...prev]);
      setSelectedGuide(newGuide);
      setLiveQuery("");
    } catch (err) {
      setInvestigateError(err.message || "Could not complete live investigation.");
    } finally {
      setIsInvestigating(false);
    }
  }

  function toggleStep(guideId, idx) {
    const key = `${guideId}-${idx}`;
    setCompletedSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function toggleArtifact(guideId, idx) {
    const key = `${guideId}-${idx}`;
    setExpandedArtifacts((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function flashCopied(tag) {
    setCopiedAction(tag);
    setTimeout(() => setCopiedAction(""), 2200);
  }

  async function handleCopyMarkdown(guide) {
    await navigator.clipboard.writeText(guideToMarkdown(guide));
    flashCopied("markdown");
  }

  async function handleCopyShareLink(guide) {
    const origin = window.location.origin;
    let url = `${origin}/?app=${encodeURIComponent(guide.id)}`;
    if (guide.isLiveGenerated) {
      const encoded = encodeGuideToParam(guide);
      if (encoded && encoded.length < 12000) {
        url = `${origin}/?guide=${encoded}`;
      } else {
        await handleCopyMarkdown(guide);
        flashCopied("share-fallback");
        return;
      }
    }
    await navigator.clipboard.writeText(url);
    flashCopied("share");
  }

  function handleDownloadJson(guide) {
    const blob = new Blob([JSON.stringify(guide, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${guide.id}-oauth-guide.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <button
            onClick={backToDirectory}
            className="flex items-center gap-2.5 text-left group"
          >
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-sm">
              OP
            </div>
            <div>
              <div className="font-semibold text-slate-900 leading-tight group-hover:text-indigo-600 transition">
                OAuthPath
              </div>
              <div className="text-xs text-slate-500">
                OAuth Readiness & Agent Runbooks
              </div>
            </div>
          </button>

          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-medium">
              <Globe className="w-3.5 h-3.5 text-indigo-600" />
              Live Google Search Grounding
            </span>
            <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 font-medium">
              {guides.length} Guides Ready
            </span>
          </div>
        </div>
      </header>

      {/* Live Investigation Modal */}
      {isInvestigating && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-lg w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Loader2 className="w-5 h-5 animate-spin" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900">
                  Investigating OAuth Requirements Live
                </h3>
                <p className="text-xs text-slate-500">
                  Running server-side Gemini agent with Google Search grounding...
                </p>
              </div>
            </div>

            <div className="space-y-2.5 my-5">
              {TRACE_STEPS.map((step, i) => {
                const done = i < traceIndex;
                const active = i === traceIndex;
                return (
                  <div
                    key={step}
                    className={`flex items-center gap-2.5 text-sm px-3 py-2 rounded-lg border ${
                      active
                        ? "bg-indigo-50/70 border-indigo-200 text-indigo-900 font-medium"
                        : done
                        ? "bg-emerald-50/50 border-emerald-100 text-emerald-800"
                        : "bg-slate-50 border-slate-100 text-slate-400"
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : active ? (
                      <Loader2 className="w-4 h-4 text-indigo-600 animate-spin shrink-0" />
                    ) : (
                      <div className="w-4 h-4 rounded-full border border-slate-300 shrink-0" />
                    )}
                    <span>{step}</span>
                  </div>
                );
              })}
            </div>

            <p className="text-xs text-slate-400">
              Provenance guardrail active: live outputs cite retrieved docs and never fabricate portal click-tests.
            </p>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {!selectedGuide ? (
          <>
            {/* Hero + Live Agent Input */}
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 mb-8">
              <div className="max-w-3xl">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 mb-3">
                  <Sparkles className="w-3.5 h-3.5" />
                  APM Integrations Working Slice (5 Curated + Unlimited Live Agent)
                </span>
                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                  Know your OAuth path before you build the integration.
                </h1>
                <p className="mt-2 text-slate-600 text-sm sm:text-base">
                  Look up setup effort, approval wait times, scope traps, and exactly what an AI agent can automate versus where a human must take over.
                </p>
              </div>

              <form onSubmit={(e) => handleLiveInvestigate(e)} className="mt-6">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Investigate any app outside the library in real time
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Sparkles className="w-4 h-4 text-indigo-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={liveQuery}
                      onChange={(e) => setLiveQuery(e.target.value)}
                      placeholder="Enter any app name or URL (e.g., HubSpot, Figma, Shopify, Jira, Salesforce)..."
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isInvestigating || !liveQuery.trim()}
                    className="px-5 py-3 rounded-xl bg-slate-900 hover:bg-indigo-600 disabled:bg-slate-300 text-white text-sm font-medium transition flex items-center justify-center gap-2 shrink-0"
                  >
                    <Sparkles className="w-4 h-4" />
                    Generate Live Guide
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span>Try live:</span>
                  {["HubSpot", "Figma", "Shopify", "Jira Cloud"].map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => handleLiveInvestigate(null, sample)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 transition font-medium"
                    >
                      {sample}
                    </button>
                  ))}
                </div>

                {investigateError && (
                  <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>{investigateError}</span>
                  </div>
                )}
              </form>
            </section>

            {/* Directory Controls */}
            <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Filter library..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {["All", "Easy", "Moderate", "Hard"].map((d) => (
                  <button
                    key={d}
                    onClick={() => setDifficultyFilter(d)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                      difficultyFilter === d
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {d === "All" ? "All Difficulties" : d}
                  </button>
                ))}

                <div className="h-4 w-px bg-slate-200 mx-1 hidden sm:block" />

                {[
                  { id: "All", label: "Any Wait" },
                  { id: "Instant", label: "Instant Launch" },
                  { id: "Review", label: "Approval Required" },
                ].map((w) => (
                  <button
                    key={w.id}
                    onClick={() => setWaitFilter(w.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                      waitFilter === w.id
                        ? "bg-indigo-600 text-white border-indigo-600"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Directory Grid */}
            <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredGuides.map((g) => (
                <div
                  key={g.id}
                  onClick={() => openGuide(g)}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-indigo-300 hover:shadow-md transition p-5 cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="font-semibold text-lg text-slate-900">
                            {g.name}
                          </h2>
                          {g.isLiveGenerated && (
                            <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                              Live
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500">{g.category}</p>
                      </div>
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                          DIFFICULTY_STYLES[g.difficulty] || DIFFICULTY_STYLES.Moderate
                        }`}
                      >
                        {g.difficulty}
                      </span>
                    </div>

                    <p className="text-sm text-slate-600 line-clamp-3 mb-4">
                      {g.summary}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between text-slate-600">
                      <span className="flex items-center gap-1.5 text-slate-500">
                        <Clock className="w-3.5 h-3.5" /> Active effort
                      </span>
                      <span className="font-medium text-slate-900">{g.activeSetupTime}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span className="flex items-center gap-1.5 text-slate-500">
                        <ShieldAlert className="w-3.5 h-3.5" /> Wait / review
                      </span>
                      <span className="font-medium text-slate-900 text-right max-w-[60%] truncate">
                        {g.approvalWaitTime}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </section>
          </>
        ) : (
          /* Guide Detail Runbook View */
          <article className="space-y-6">
            {/* Top Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                onClick={backToDirectory}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
              >
                <ArrowLeft className="w-4 h-4" /> Back to Library
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => handleCopyShareLink(selectedGuide)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700"
                >
                  {copiedAction === "share" ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5" />
                  )}
                  {copiedAction === "share"
                    ? "Share Link Copied!"
                    : copiedAction === "share-fallback"
                    ? "Guide Too Large — Copied Markdown!"
                    : "Share Link"}
                </button>
                <button
                  onClick={() => handleCopyMarkdown(selectedGuide)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700"
                >
                  {copiedAction === "markdown" ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedAction === "markdown" ? "Markdown Copied!" : "Copy Markdown"}
                </button>
                <button
                  onClick={() => handleDownloadJson(selectedGuide)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-indigo-600 text-white text-xs font-medium transition"
                >
                  <Download className="w-3.5 h-3.5" /> Download JSON
                </button>
              </div>
            </div>

            {/* Executive Header Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      {selectedGuide.category}
                    </span>
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                        DIFFICULTY_STYLES[selectedGuide.difficulty] || DIFFICULTY_STYLES.Moderate
                      }`}
                    >
                      {selectedGuide.difficulty} Setup
                    </span>
                    {selectedGuide.isLiveGenerated && (
                      <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                        Live-Generated via Search Grounding
                      </span>
                    )}
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
                    {selectedGuide.name} OAuth Guide
                  </h1>
                  <p className="mt-2 text-slate-600 max-w-3xl text-sm sm:text-base">
                    {selectedGuide.summary}
                  </p>
                </div>

                {selectedGuide.portalUrl && (
                  <a
                    href={selectedGuide.portalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition shrink-0"
                  >
                    Open Developer Portal <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              {/* 4-Metric Executive Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-100">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-xs text-slate-500">Difficulty</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{selectedGuide.difficulty}</div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-xs text-slate-500">Active Developer Effort</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{selectedGuide.activeSetupTime}</div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-xs text-slate-500">Approval Wait Time</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{selectedGuide.approvalWaitTime}</div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-xs text-slate-500">Primary Gate</div>
                  <div className="font-semibold text-slate-900 mt-0.5 text-sm">
                    {selectedGuide.verificationGate}
                  </div>
                </div>
              </div>
            </div>

            {/* Managed vs. Custom OAuth Callout */}
            {selectedGuide.managedVsCustom && (
              <div className="bg-indigo-50/60 border border-indigo-200 rounded-2xl p-5">
                <div className="flex items-center gap-2 font-semibold text-indigo-950 text-sm mb-3">
                  <Layers className="w-4 h-4 text-indigo-600" />
                  Managed OAuth vs. Custom OAuth Decision
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="bg-white/80 rounded-xl p-3.5 border border-indigo-100">
                    <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">
                      Stay on Managed OAuth when
                    </div>
                    <p className="text-slate-700">{selectedGuide.managedVsCustom.useManagedWhen}</p>
                  </div>
                  <div className="bg-white/80 rounded-xl p-3.5 border border-indigo-100">
                    <div className="text-xs font-semibold uppercase tracking-wide text-indigo-600 mb-1">
                      Register a Custom OAuth App when
                    </div>
                    <p className="text-slate-700">{selectedGuide.managedVsCustom.switchToCustomWhen}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Prerequisites & Gotchas */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <h2 className="font-semibold text-slate-900 mb-3 flex items-center gap-2 text-sm">
                  <FileText className="w-4 h-4 text-slate-500" /> Prerequisites Before You Start
                </h2>
                <ul className="space-y-2 text-sm text-slate-700">
                  {(selectedGuide.prerequisites || []).map((p, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-white rounded-2xl border border-amber-200 p-5">
                <h2 className="font-semibold text-amber-950 mb-3 flex items-center gap-2 text-sm">
                  <AlertTriangle className="w-4 h-4 text-amber-600" /> Hidden Traps & Gotchas
                </h2>
                <ul className="space-y-2 text-sm text-slate-700">
                  {(selectedGuide.gotchas || []).map((g, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-amber-600 font-bold mt-0.5">•</span>
                      <span>{g}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Interactive Setup Runbook (Agent vs Human Split) */}
            <section className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                <div>
                  <h2 className="font-semibold text-lg text-slate-900">
                    Step-by-Step Setup Runbook
                  </h2>
                  <p className="text-xs text-slate-500">
                    Check off steps as you go. Badges mark what an AI agent can draft vs. where a human must take over.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {(selectedGuide.steps || []).map((step, idx) => {
                  const key = `${selectedGuide.id}-${idx}`;
                  const checked = Boolean(completedSteps[key]);
                  const ownerInfo = OWNER_BADGE[step.owner] || OWNER_BADGE.Shared;
                  const OwnerIcon = ownerInfo.icon;
                  const artifactOpen = Boolean(expandedArtifacts[key]);

                  return (
                    <div
                      key={idx}
                      className={`rounded-xl border p-4 transition ${
                        checked
                          ? "bg-slate-50 border-slate-200 opacity-75"
                          : "bg-white border-slate-200"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleStep(selectedGuide.id, idx)}
                          className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className={`font-semibold text-sm ${checked ? "line-through text-slate-500" : "text-slate-900"}`}>
                              {idx + 1}. {step.title}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border ${ownerInfo.cls}`}
                            >
                              <OwnerIcon className="w-3 h-3" />
                              {ownerInfo.label}
                            </span>
                            <span className="text-xs text-slate-400">
                              {step.estimatedTime}
                            </span>
                          </div>
                          <p className="text-sm text-slate-600">{step.details}</p>

                          {step.artifact && (
                            <div className="mt-3">
                              <button
                                type="button"
                                onClick={() => toggleArtifact(selectedGuide.id, idx)}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 hover:text-indigo-900"
                              >
                                {artifactOpen ? (
                                  <ChevronUp className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                )}
                                {step.artifact.label}
                              </button>
                              {artifactOpen && (
                                <div className="mt-2 relative bg-slate-900 text-slate-100 rounded-lg p-3 text-xs font-mono overflow-x-auto">
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await navigator.clipboard.writeText(step.artifact.content);
                                      flashCopied(`art-${idx}`);
                                    }}
                                    className="absolute top-2 right-2 px-2 py-1 rounded bg-slate-700 hover:bg-slate-600 text-[11px] text-white"
                                  >
                                    {copiedAction === `art-${idx}` ? "Copied!" : "Copy"}
                                  </button>
                                  <pre className="whitespace-pre-wrap pr-14">
                                    {step.artifact.content}
                                  </pre>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Scopes Table */}
            {(selectedGuide.scopes || []).length > 0 && (
              <section className="bg-white rounded-2xl border border-slate-200 p-6">
                <h2 className="font-semibold text-lg text-slate-900 mb-4">
                  Key Scopes & Approval Impact
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                        <th className="py-2.5 pr-4">Scope</th>
                        <th className="py-2.5 pr-4">Tier</th>
                        <th className="py-2.5 pr-4">Purpose</th>
                        <th className="py-2.5">Review / Friction Impact</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedGuide.scopes.map((sc, i) => (
                        <tr key={i}>
                          <td className="py-3 pr-4 font-mono text-xs text-indigo-700 font-medium">
                            {sc.scope}
                          </td>
                          <td className="py-3 pr-4 text-xs font-medium text-slate-700">
                            {sc.tier}
                          </td>
                          <td className="py-3 pr-4 text-slate-600">{sc.purpose}</td>
                          <td className="py-3 text-slate-600">{sc.reviewImpact}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Blocker Recovery Playbooks */}
            {(selectedGuide.blockers || []).length > 0 && (
              <section className="bg-white rounded-2xl border border-slate-200 p-6">
                <h2 className="font-semibold text-lg text-slate-900 mb-4 flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-rose-500" /> Blocker Recovery Playbooks
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedGuide.blockers.map((b, i) => (
                    <div key={i} className="rounded-xl border border-slate-200 p-4 bg-slate-50/50">
                      <div className="font-semibold text-sm text-rose-800 mb-1.5">
                        Blocker: {b.symptom}
                      </div>
                      <div className="text-xs text-slate-600 mb-2">
                        <span className="font-semibold text-slate-800">Likely cause:</span> {b.cause}
                      </div>
                      <div className="text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5">
                        <span className="font-semibold">How to proceed:</span> {b.recovery}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Evidence & Provenance Log */}
            <section className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="font-semibold text-lg text-slate-900 flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-sky-600" /> Evidence & Confidence Log
                  </h2>
                  <p className="text-xs text-slate-500">
                    Explicitly separates official-doc evidence, portal click-tests, and items that remain uncertain.
                  </p>
                </div>
                <span className="text-xs text-slate-400">
                  Last checked: {selectedGuide.lastChecked}
                </span>
              </div>

              {selectedGuide.searchQueriesUsed?.length > 0 && (
                <div className="mb-4 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">Live Google Search queries executed: </span>
                  {selectedGuide.searchQueriesUsed.join(" • ")}
                </div>
              )}

              <div className="space-y-2.5">
                {(selectedGuide.evidenceLog || []).map((ev, i) => {
                  const badge = EVIDENCE_BADGE[ev.status] || EVIDENCE_BADGE.uncertain;
                  return (
                    <div
                      key={i}
                      className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 text-sm"
                    >
                      <div className="space-y-1">
                        <span
                          className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full border ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                        <p className="text-slate-700 text-xs sm:text-sm">{ev.claim}</p>
                      </div>
                      <div className="shrink-0 text-xs">
                        {ev.sourceUrl ? (
                          <a
                            href={ev.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-indigo-600 hover:underline font-medium"
                          >
                            {ev.sourceTitle || "Source"} <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-slate-400">{ev.sourceTitle}</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </article>
        )}
      </main>
    </div>
  );
}
