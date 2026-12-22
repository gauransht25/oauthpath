# OAuthPath — OAuth Readiness & Live Agent Runbooks

> **APM Integrations Take-Home Assignment**
> Help AI agent builders evaluate OAuth setup effort, anticipate approval blockers, and share actionable setup runbooks — backed by live Google Search grounding and strict provenance guardrails.

---

## 1. The Developer Problem & Product Thesis

When an AI agent developer moves from prototype (**Managed OAuth**) to production (**Custom / Bring-Your-Own OAuth App**), they face three unpredictable traps:
1. **Hidden approval lead times:** Setting up Linear or GitHub takes ~15–20 minutes with zero provider review, whereas Gmail restricted scopes trigger ~6 weeks of review plus a mandatory annual CASA security audit.
2. **Irreversible configuration mistakes:** Choices like Notion's installation scope (`Any workspace` vs. selected workspaces) cannot be changed after creation, and Linear's private-by-default setting silently breaks external user logins.
3. **Unclear Agent vs. Human handoffs:** Developers don't know which steps an AI coding/ops agent can automate (manifest generation, least-privilege scope audits, review justification copy) versus where a human must authenticate in a provider console.

**OAuthPath** turns scattered documentation into a single, shareable **Readiness & Execution Runbook**—combining a curated library of 5 varied apps (demonstrating the spectrum toward a 100-app directory) with a **live grounded agent** that investigates any unfamiliar app on demand.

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
4. Deploy. All Gemini calls run strictly inside the Next.js server route (`/api/investigate`)—the API key is never exposed to the browser.

---

## 3. Key Product & Agent Decisions

1. **Five starter apps chosen to stress-test distinct OAuth archetypes:**
   - **Linear** (Easy / Self-serve, but sneaky defaults & 2026 refresh-token migration)
   - **GitHub** (Easy / Architectural fork: GitHub App vs. legacy OAuth App)
   - **Notion** (Moderate / Irreversible setup choices + optional Marketplace review)
   - **Slack** (Moderate / Unlisted Public Distribution vs. Marketplace review + strict SSL)
   - **Gmail / Google Workspace** (Hard / Scope tier cliff: Sensitive vs. Restricted + annual CASA v2.1.1)
2. **Server-side Google Search Grounding (`@google/genai`):**
   - Plain LLMs hallucinate deprecated OAuth consoles, old CASA tiers, and stale token policies.
   - `/api/investigate` enables Gemini's `googleSearch` tool and surfaces the actual retrieved `groundingChunks` and `webSearchQueries` inside each guide's **Evidence & Confidence Log**.
3. **Strict Provenance Guardrails (No False Confidence):**
   - Live-generated guides pass through `sanitizeGuideProvenance()` on the server so an AI agent can **never** claim `"Portal Tested"` for steps it didn't physically click through. Evidence is labeled `Official Source Cited`, `Other Source`, `Retrieved, Not Checked`, `Needs Portal Click-Check`, or `Uncertain`. Labels reflect where a link points, not whether the page supports the claim.
4. **Zero-DB Shareability:**
   - Library guides share via clean `?app=<slug>` links.
   - Live-generated guides share across browsers via URL-safe Base64 `?guide=<payload>` links, with one-click **Copy Markdown** and **Download JSON** for Slack/Notion/GitHub handoff.

---

## 4. Verification & Fact-Checking Log (What We Learned & Corrected)

To guard against stale LLM training data, the 5 starter guides cite provider documentation and some third-party pages. No steps have been tested in a provider portal. Points to watch:

| Provider | Common Stale Assumption / LLM Drift | Reported 2026 Behavior | Evidence Status |
|---|---|---|---|
| **Linear** | Access tokens are long-lived; use `actor=application`. | Linear migrated all OAuth2 apps to **24-hour access tokens + rotating refresh tokens** (30-min replay grace) on April 1, 2026. `actor=app` replaces deprecated `actor=application` and cannot be paired with `admin`. Apps default to **Private**. | Source cited; not portal tested |
| **Gmail / Google Workspace** | All Gmail scopes require CASA "Tier 2 / Tier 3". | `gmail.send` is **Sensitive** (~10 business days, **no CASA**). Only Restricted scopes (`gmail.readonly`, `gmail.metadata`, `mail.google.com`) trigger CASA. **CASA v2.1.1 (June 2026)** replaced Tier 2/3 with **Assurance Levels AL1 & AL2**, assigned by Google Trust & Safety and renewed every 12 months. | Source cited; not portal tested |
| **Notion** | You can start internal/restricted and switch to public Marketplace later. | Installation scope (`Any workspace` vs. selected workspaces) and development workspace are **locked at creation time** and cannot be changed later. Unlisted public OAuth works immediately without the 5–10 business day Marketplace review. | Source cited; not portal tested |
| **Slack** | You must pass Slack Marketplace review before external customers can install your app. | **Unlisted Public Distribution** works immediately once the 4-item Manage Distribution checklist (including HTTPS/SSL on every URL) passes. Marketplace review is optional for directory listing. | Source cited; not portal tested |
| **GitHub** | Use a GitHub OAuth App for agent integrations. | OAuth Apps lack granular permissions (`repo` exposes all private repos). **GitHub Apps** allow per-repo installation and granular Issues/PR scopes without Code access. | Source cited; not portal tested |


---

## 5. Limitations & Scaling to 100 Apps

- **No authenticated browser automation yet:** For security and credential-hygiene reasons, the live agent searches public docs rather than logging into a developer's provider console. Adding an optional local Playwright/MCP assistant (where the human logs in and the agent pre-fills non-secret metadata fields) is the natural next step.
- **Unverifiable enterprise gates:** Paid CASA lab quotes, partner-only OAuth programs, and actual human reviewer turnaround times cannot be verified without submitting real production apps; OAuthPath explicitly flags these as `Uncertain`.
- **Scaling to 100 apps:** Move `starterGuides.js` into a versioned JSON/Markdown registry with a weekly GitHub Action running grounded diff-checks against each provider's docs URL to flag drift (such as token expiry or policy changes) automatically.
