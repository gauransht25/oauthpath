# OAuthPath — OAuth Readiness & Live Agent Runbooks

> **APM Integrations Take-Home Assignment**
> **Live App:** https://oauthpath-qzm9.vercel.app/
> **Repository:** https://github.com/gauransht25/oauthpath
>
> Help AI agent builders evaluate OAuth setup effort, anticipate approval blockers, and share actionable setup runbooks — backed by live agent investigation and strict provenance guardrails.

---

## 1. The Developer Problem & Product Thesis

When an AI agent developer moves from prototype (**Managed OAuth**) to production (**Custom / Bring-Your-Own OAuth App**), they face three unpredictable traps:

1. **Hidden approval lead times:** Setting up Linear or GitHub takes ~15–20 minutes with zero provider review, whereas Gmail restricted scopes trigger ~6 weeks of review plus a mandatory annual CASA security audit.
2. **Irreversible configuration mistakes:** Choices like Notion's installation scope (`Any workspace` vs. selected workspaces) cannot be changed after creation, and Linear's private-by-default setting silently breaks external user logins.
3. **Unclear Agent vs. Human handoffs:** Developers don't know which steps an AI coding/ops agent can automate (manifest generation, least-privilege scope audits, review justification copy) versus where a human must authenticate in a provider console.

**OAuthPath** turns scattered documentation into a single, shareable **Readiness & Execution Runbook**—combining a curated library of 5 varied apps (demonstrating the spectrum toward a 100-app directory) with a **live agent** that investigates any unfamiliar app on demand.

---

## 2. Quickstart & Deployment (Zero Committed Credentials)

### Run Locally
```bash
npm install
cp .env.example .env.local
# Add your free Google AI Studio key to .env.local:
# GEMINI_API_KEY=your_key_here
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

### Deploy to Vercel (2 minutes)
1. Push this repository to GitHub (`.gitignore` excludes `.env.local`).
2. Import the repo in Vercel.
3. Add `GEMINI_API_KEY` under **Project Settings → Environment Variables**.
4. Deploy. All Gemini calls run strictly inside the Next.js server route (`app/api/investigate/route.js`)—the API key is never exposed to the browser.

---

## 3. Key Product & Agent Decisions

1. **Five starter apps chosen to stress-test distinct OAuth archetypes:**
   - **Linear** *(Easy)* — Self-serve instant launch, but sneaky defaults (Private-by-default) and 2026 refresh-token migration.
   - **GitHub** *(Easy)* — Architectural fork between a **GitHub App** (granular per-repo permissions) and a legacy **OAuth App** (broad `repo` scope).
   - **Notion** *(Moderate)* — Irreversible setup choices locked at creation time + optional Marketplace review.
   - **Slack** *(Moderate)* — Unlisted Public Distribution (strict HTTPS/SSL checklist) vs. formal Marketplace review.
   - **Gmail / Google Workspace** *(Hard)* — Scope tier cliff (**Sensitive** vs. **Restricted**) + annual CASA v2.1.1 security audit.

2. **Resilient Server-Side Live Agent (`app/api/investigate/route.js`):**
   - Attempts server-side web documentation search and page extraction (`gatherLiveWebContext`) before synthesizing a structured JSON runbook via `@google/genai`.
   - Implements automatic **multi-model failover** across Free-Tier Gemini models (`gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`, `gemini-3.8-flash`, `gemini-3.6-flash`, etc.) on `429` quota errors or `503` demand spikes so live lookups stay reliable without requiring paid billing.

3. **Strict Provenance Guardrails (No False Confidence):**
   - `sanitizeGuideProvenance()` runs on the server so an AI agent can **never** claim `"Portal Tested"` for steps it did not physically click through.
   - Retrieved doc links are tagged `Official Docs Verified`; when datacenter scraping is blocked, claims are automatically downgraded to `Uncertain / Unverified` with a `Needs Portal Click-Check` banner naming the exact model used.

4. **Zero-DB Shareability:**
   - Library guides share via clean `?app=<slug>` links.
   - Live-generated guides share across browsers via URL-safe Base64 `?guide=<payload>` links (`lib/shareCodec.js`), alongside one-click **Copy Markdown** and **Download JSON** for Slack/Notion/GitHub handoff.

---

## 4. Verification & Fact-Checking Log (What We Tested, Learned & Corrected)

To guard against stale LLM training data, the 5 starter guides cite current 2026 provider documentation and third-party references:

| Provider | Common Stale Assumption / LLM Drift | Reported 2026 Behavior | Evidence Status |
|---|---|---|---|
| **Linear** | Access tokens are long-lived; use `actor=application`. | Linear migrated all OAuth2 apps to **24-hour access tokens + rotating refresh tokens** (30-min replay grace) on April 1, 2026. `actor=app` replaces deprecated `actor=application` and cannot be paired with `admin`. Apps default to **Private**. | Source cited; not portal tested |
| **Gmail / Google Workspace** | All Gmail scopes require CASA "Tier 2 / Tier 3". | `gmail.send` is **Sensitive** (~10 business days, **no CASA**). Only Restricted scopes (`gmail.readonly`, `gmail.metadata`, `mail.google.com`) trigger CASA. **CASA v2.1.1 (June 2026)** replaced Tier 2/3 with **Assurance Levels AL1 & AL2**, assigned by Google Trust & Safety and renewed every 12 months. | Source cited; not portal tested |
| **Notion** | You can start internal/restricted and switch to public Marketplace later. | Installation scope (`Any workspace` vs. selected workspaces) and development workspace are **locked at creation time** and cannot be changed later. Unlisted public OAuth works immediately without the 5–10 business day Marketplace review. | Source cited; not portal tested |
| **Slack** | You must pass Slack Marketplace review before external customers can install your app. | **Unlisted Public Distribution** works immediately once the 4-item Manage Distribution checklist (including HTTPS/SSL on every URL) passes. Marketplace review is optional for directory listing. | Source cited; not portal tested |
| **GitHub** | Use a GitHub OAuth App for agent integrations. | OAuth Apps lack granular permissions (`repo` exposes all private repos). **GitHub Apps** allow per-repo installation and granular Issues/PR scopes without Code access. | Source cited; not portal tested |

### Live Testing, Corrections & Unverified Boundaries

- **Live Unfamiliar App Test (`HubSpot` on `https://oauthpath-qzm9.vercel.app/`):**
  - Generated a complete **Moderate** readiness runbook (~30 min active setup; instant for private apps, 1–3 business days for App Marketplace listing), accurately surfacing HubSpot's strict **30-minute access token expiry**, core CRM scopes (`crm.objects.contacts.read`, `crm.objects.contacts.write`, `oauth`), Agent-vs-Human steps, and recovery playbooks (`INVALID_AUTHENTICATION`, `REDIRECT_URI_MISMATCH`).
  - **Guardrail verification:** Because serverless doc scraping was blocked from Vercel's IP (`live doc scrape unavailable`), `sanitizeGuideProvenance()` automatically downgraded the claims to `Uncertain / Unverified` and appended a `Needs Portal Click-Check` banner citing `gemini-3.5-flash-lite` instead of fabricating verified citations.
- **Production Issues Caught & Fixed During Testing:**
  - Hit `429 RESOURCE_EXHAUSTED` when calling `gemini-2.5-flash` with paid `googleSearch` grounding on a Free-Tier API key → moved doc retrieval to the Next.js server and switched to Free-Tier Gemini 3.x models.
  - Hit `503 UNAVAILABLE` temporary high-demand spikes on a single model → added multi-model retry/failover in `app/api/investigate/route.js`.
- **What Could Not Be Verified:**
  - Authenticated provider portal screens behind account logins were not click-tested with committed credentials.
  - Google Trust & Safety's CASA `AL1` vs. `AL2` assignment, authorized lab pricing, and live Marketplace reviewer turnaround times cannot be verified without submitting a commercial production app.

---

## 5. Limitations & Scaling to 100 Apps


- **Free-Tier Gemini API rate limits & transient spikes:** Per the assignment scope, the live deployment runs on a Free-Tier Gemini API key with automatic multi-model failover across `429` and `503` responses. During heavy back-to-back testing or brief upstream demand spikes, a live lookup may occasionally return a rate-limit/unavailable error—waiting ~30–60 seconds and retrying (or attaching a Paid-Tier key) resolves it.
- **Serverless web-scraping limits:** Datacenter IPs (such as Vercel's) are occasionally blocked by search engines or anti-bot firewalls; connecting a dedicated Search API (Paid-Tier Gemini Google Search Grounding, Tavily, or Serper) will raise live citation hit-rates from model fallback to direct doc extraction.
- **No authenticated browser automation yet:** For security and credential-hygiene reasons, the live agent investigates public docs rather than logging into a developer's provider console. Adding an optional local Playwright/MCP assistant (where the human logs in and the agent pre-fills non-secret metadata fields) is the natural next step.
- **URL length ceiling for zero-DB sharing:** Live-generated `?guide=` links use URL-safe Base64 and fall back to copying Markdown if a payload exceeds safe URL length; moving to Vercel KV or Postgres enables short persistent share links.
- **Scaling to 100 apps:** Move `lib/starterGuides.js` into a versioned JSON/Markdown registry with a weekly GitHub Action running grounded diff-checks against each provider's docs URL to flag drift (such as token expiry or policy changes) automatically.
