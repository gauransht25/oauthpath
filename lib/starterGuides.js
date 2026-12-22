export const STARTER_GUIDES = [
  {
    "id": "linear",
    "name": "Linear",
    "category": "Issue Tracking",
    "website": "https://linear.app",
    "portalUrl": "https://linear.app/settings/api/applications/new",
    "difficulty": "Easy",
    "activeSetupTime": "15\u201320 mins",
    "approvalWaitTime": "Instant (No review)",
    "approvalRequired": false,
    "verificationGate": "Self-serve; toggle distribution to Public",
    "summary": "Fast, developer-friendly OAuth 2.0 setup with no mandatory provider review. Two gotchas catch teams off guard: apps default to Private workspace-only mode, and Linear migrated all OAuth2 apps to rotating 24-hour refresh tokens on April 1, 2026.",
    "managedVsCustom": {
      "useManagedWhen": "Prototyping an internal agent or shipping fast where showing your integration platform's consent branding is acceptable.",
      "switchToCustomWhen": "You want your own app name/logo on Linear's consent screen, need dedicated webhook subscriptions tied to your OAuth app, or want actor=app agent attribution."
    },
    "prerequisites": [
      "A Linear workspace with Admin permissions (Linear recommends a dedicated workspace for managing OAuth apps).",
      "HTTPS callback URL (Linear accepts 1 to 32 redirect URIs).",
      "App name that does NOT contain the word 'Linear' or a URL."
    ],
    "gotchas": [
      "Private by default: Newly created OAuth2 apps only work inside your own workspace until you explicitly toggle Public distribution.",
      "Refresh-token mandatory (April 2026 update): Access tokens expire in 24 hours; each refresh returns a new refresh token (with a 30-minute replay grace period).",
      "Agent identity: Pass actor=app (actor=application is deprecated) to attribute actions to your agent instead of the authorizing user. Note: actor=app cannot be combined with the admin scope.",
      "Webhooks are bound to the OAuth application settings\u2014decide on webhook resource types during setup."
    ],
    "scopes": [
      {
        "scope": "read",
        "tier": "Standard",
        "purpose": "Default read access (always included).",
        "reviewImpact": "None"
      },
      {
        "scope": "issues:create",
        "tier": "Standard",
        "purpose": "Create/update issues, attachments, and subscriptions.",
        "reviewImpact": "None"
      },
      {
        "scope": "comments:create",
        "tier": "Standard",
        "purpose": "Post new issue comments without broad write access.",
        "reviewImpact": "None"
      },
      {
        "scope": "write",
        "tier": "Broad",
        "purpose": "Broad user write access; prefer narrower scopes when possible.",
        "reviewImpact": "None (higher user friction)"
      },
      {
        "scope": "app:mentionable / app:assignable",
        "tier": "App Actor",
        "purpose": "Let users @mention or delegate issues to an AI agent (requires actor=app).",
        "reviewImpact": "None"
      }
    ],
    "steps": [
      {
        "title": "Plan scopes, actor mode, and redirect URIs",
        "owner": "Agent",
        "estimatedTime": "3 mins",
        "details": "Select least-privilege scopes (e.g., read, issues:create, comments:create), decide whether to use actor=app for agent attribution, and prepare PKCE + refresh token handling.",
        "artifact": {
          "label": "Sample Linear OAuth Authorize URL (with PKCE & actor=app)",
          "content": "https://linear.app/oauth/authorize?client_id=YOUR_CLIENT_ID&redirect_uri=https%3A%2F%2Fyourapp.com%2Foauth%2Fcallback&response_type=code&scope=read,issues:create,comments:create&actor=app&prompt=consent&code_challenge=YOUR_S256_CHALLENGE&code_challenge_method=S256"
        }
      },
      {
        "title": "Register OAuth2 application in Linear Admin Settings",
        "owner": "Human",
        "estimatedTime": "5 mins",
        "details": "Sign in as a workspace admin, navigate to Settings \u2192 Administration \u2192 API \u2192 New OAuth2 Application. Fill in App Name (no 'Linear' or URL), Developer Name, Developer URL, Logo, and Callback URLs.",
        "artifact": null
      },
      {
        "title": "Switch distribution to Public and configure webhooks",
        "owner": "Human",
        "estimatedTime": "2 mins",
        "details": "Toggle distribution from Private to Public so external customer workspaces can authorize. Enable webhooks if your agent needs real-time issue/comment triggers.",
        "artifact": null
      },
      {
        "title": "Store credentials and wire 24-hour token refresh",
        "owner": "Shared",
        "estimatedTime": "10 mins",
        "details": "Human securely saves Client ID & Client Secret in vault/env vars. Agent generates token exchange and rotating refresh_token persistence code.",
        "artifact": {
          "label": "Token Refresh Request (Linear 2026 Refresh System)",
          "content": "curl -X POST https://api.linear.app/oauth/token \\\n  -H 'Content-Type: application/x-www-form-urlencoded' \\\n  -d 'grant_type=refresh_token' \\\n  -d 'refresh_token=YOUR_REFRESH_TOKEN' \\\n  -d 'client_id=YOUR_CLIENT_ID' \\\n  -d 'client_secret=YOUR_CLIENT_SECRET'"
        }
      }
    ],
    "blockers": [
      {
        "symptom": "External user authorization fails silently or shows an invalid app error",
        "cause": "App distribution is still set to Private (only works in the creator's workspace).",
        "recovery": "Open the OAuth2 app in Settings \u2192 Administration \u2192 API and switch distribution to Public."
      },
      {
        "symptom": "Scope error when authorizing an AI agent with actor=app",
        "cause": "Requesting the admin scope alongside actor=app (Linear forbids this combination).",
        "recovery": "Remove admin from the scope list or switch to user-actor authorization for admin endpoints."
      },
      {
        "symptom": "Agent loses access after 24 hours",
        "cause": "Not storing and rotating the new refresh_token returned on every refresh (required since April 1, 2026).",
        "recovery": "Persist the latest refresh_token atomically on each refresh call; handle the 30-minute replay grace window on retries."
      }
    ],
    "evidenceLog": [
      {
        "claim": "Scopes (read, issues:create, comments:create, app:mentionable, app:assignable), PKCE, and client_credentials token recovery behavior.",
        "status": "source-verified",
        "sourceTitle": "Linear Developers \u2014 OAuth 2.0 Authentication",
        "sourceUrl": "https://linear.app/developers/oauth-2-0-authentication"
      },
      {
        "claim": "April 1, 2026 migration to 24-hour access tokens + rotating refresh tokens (30-min grace) and actor=app replacing actor=application.",
        "status": "other-source",
        "sourceTitle": "Publicus Catalog (distilled from Linear OAuth2 docs, 2026)",
        "sourceUrl": "https://publicus.cloud/docs/catalog/linear-app/oauth2"
      },
      {
        "claim": "Private-by-default distribution, 1\u201332 redirect URI limit, and app name restrictions ('Linear' / URL disallowed).",
        "status": "other-source",
        "sourceTitle": "Apideck \u2014 Linear OAuth Configuration Guide",
        "sourceUrl": "https://developers.apideck.com/apis/issue-tracking/linear/configuration"
      },
      {
        "claim": "Exact UI button labels inside Linear Settings \u2192 Administration \u2192 API in your workspace.",
        "status": "needs-portal-check",
        "sourceTitle": "Requires live click-through in a Linear admin workspace",
        "sourceUrl": "https://linear.app/settings/api/applications/new"
      }
    ],
    "lastChecked": "2026-12-22"
  },
  {
    "id": "github",
    "name": "GitHub",
    "category": "Developer Tools",
    "website": "https://github.com",
    "portalUrl": "https://github.com/settings/developers",
    "difficulty": "Easy",
    "activeSetupTime": "20 mins",
    "approvalWaitTime": "Instant (Org admins approve per-org)",
    "approvalRequired": false,
    "verificationGate": "No GitHub review to launch; org-level admin approval if policy enabled",
    "summary": "Instant self-serve setup with zero GitHub review gate. The biggest architectural decision happens before step 1: choose a GitHub App over a legacy OAuth App whenever your agent only needs specific repositories or granular permissions.",
    "managedVsCustom": {
      "useManagedWhen": "Building a quick developer demo where broad user-scoped access via a platform's shared app is fine.",
      "switchToCustomWhen": "Enterprise customers demand per-repository scoping (GitHub App), dedicated rate limits, or your own brand on the authorization screen."
    },
    "prerequisites": [
      "A GitHub account or Organization admin access (recommended to register under an Org, not a personal account).",
      "Homepage URL and HTTPS Authorization Callback URL.",
      "Decision between GitHub App (recommended for granular repo/issue permissions) vs. OAuth App (user-wide scopes)."
    ],
    "gotchas": [
      "OAuth Apps cannot do per-repo scoping: requesting the repo scope grants read/write access to ALL private repositories the user can access\u2014a common enterprise security blocker.",
      "GitHub Apps solve this: users pick exact repositories during install, and you can request Issues read/write without Code access.",
      "Organization OAuth App policies: Even though GitHub itself doesn't review your app, enterprise orgs with third-party access restrictions require an Org Owner to approve the connection.",
      "Rate limits: OAuth App tokens share the user's 5,000 requests/hour limit; GitHub App installation tokens scale better across orgs."
    ],
    "scopes": [
      {
        "scope": "GitHub App: Issues (R/W)",
        "tier": "Granular (Recommended)",
        "purpose": "Manage issues/labels on selected repos without reading source code.",
        "reviewImpact": "Org owner approval if org-scoped"
      },
      {
        "scope": "GitHub App: Pull Requests (R/W)",
        "tier": "Granular (Recommended)",
        "purpose": "Review or open PRs on chosen repositories only.",
        "reviewImpact": "Org owner approval if org-scoped"
      },
      {
        "scope": "OAuth App: read:user / user:email",
        "tier": "Standard",
        "purpose": "Identify the signed-in user.",
        "reviewImpact": "None"
      },
      {
        "scope": "OAuth App: repo",
        "tier": "High Friction",
        "purpose": "Full read/write to ALL accessible private & public repos.",
        "reviewImpact": "Frequently rejected by enterprise security teams"
      }
    ],
    "steps": [
      {
        "title": "Decide GitHub App vs. OAuth App and map minimum permissions",
        "owner": "Agent",
        "estimatedTime": "5 mins",
        "details": "Audit every API action your AI agent executes. Default to a GitHub App with user authorization enabled unless you specifically need legacy OAuth-only endpoints.",
        "artifact": {
          "label": "Enterprise Security Justification Snippet (GitHub App vs OAuth App)",
          "content": "Our integration uses a GitHub App with repository-level installation scoping rather than a broad OAuth App 'repo' token. Admins can restrict the agent to specific repositories and revoke access independently of any individual employee's account."
        }
      },
      {
        "title": "Register the app under your GitHub Organization",
        "owner": "Human",
        "estimatedTime": "5 mins",
        "details": "Go to Organization Settings \u2192 Developer settings \u2192 GitHub Apps (or OAuth Apps) \u2192 New. Configure App name, Homepage URL, Callback URL, and permissions.",
        "artifact": null
      },
      {
        "title": "Generate Client Secret (and Private Key for GitHub Apps)",
        "owner": "Human",
        "estimatedTime": "5 mins",
        "details": "Create a Client Secret (and download the .pem Private Key if using a GitHub App). Store secrets in your secret manager\u2014never commit them to git.",
        "artifact": null
      },
      {
        "title": "Verify callback flow and org-approval UX",
        "owner": "Shared",
        "estimatedTime": "5 mins",
        "details": "Human tests authorization against a test org with third-party app restrictions enabled; Agent implements graceful handling for pending org-owner approval states.",
        "artifact": null
      }
    ],
    "blockers": [
      {
        "symptom": "Customer's org repositories don't appear after OAuth login",
        "cause": "Customer's GitHub Organization has OAuth App access restrictions enabled and hasn't approved your app.",
        "recovery": "Surface a clear in-app prompt linking the user to request Org Owner approval, or migrate to a GitHub App with explicit per-repo install."
      },
      {
        "symptom": "Security team blocks your integration during procurement",
        "cause": "Using an OAuth App requesting the all-or-nothing repo scope.",
        "recovery": "Switch to a GitHub App with granular permissions (e.g., Contents: Read-only, Pull Requests: Read & Write) scoped to chosen repos."
      }
    ],
    "evidenceLog": [
      {
        "claim": "Granular permissions vs. OAuth App broad 'repo' scope, org owner approval rules, 5,000 req/hr OAuth limit, and user-token refresh support on GitHub Apps.",
        "status": "source-verified",
        "sourceTitle": "GitHub Docs \u2014 Differences between GitHub Apps and OAuth apps",
        "sourceUrl": "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/differences-between-github-apps-and-oauth-apps"
      },
      {
        "claim": "End-to-end callback test inside your own GitHub Organization developer settings.",
        "status": "needs-portal-check",
        "sourceTitle": "Requires live app creation in GitHub Developer Settings",
        "sourceUrl": "https://github.com/settings/developers"
      }
    ],
    "lastChecked": "2026-12-22"
  },
  {
    "id": "notion",
    "name": "Notion",
    "category": "Docs & Knowledge",
    "website": "https://www.notion.so",
    "portalUrl": "https://www.notion.so/profile/integrations",
    "difficulty": "Moderate",
    "activeSetupTime": "30 mins",
    "approvalWaitTime": "Instant (Direct OAuth) / 5\u201310 business days (Marketplace)",
    "approvalRequired": false,
    "verificationGate": "Unlisted public OAuth works immediately; Marketplace listing requires security & gallery review",
    "summary": "Public OAuth connections work immediately across external workspaces without waiting for Marketplace approval. However, two irreversible choices happen at creation time: your development workspace and your installation scope ('Any workspace') cannot be changed later.",
    "managedVsCustom": {
      "useManagedWhen": "Testing a Notion knowledge agent quickly without setting up your own developer portal branding.",
      "switchToCustomWhen": "Launching to external customers who need to see your brand in Notion's page picker, or if you plan to list on the Notion Marketplace."
    },
    "prerequisites": [
      "A Notion workspace (the workspace active when you click 'New connection' becomes the permanent development workspace).",
      "HTTPS Redirect URI(s) for OAuth callback.",
      "If submitting to the Notion Marketplace later: logo, listing images, category/tags, and compliance with Connection Gallery Best Practices."
    ],
    "gotchas": [
      "Irreversible Installation Scope: You MUST select 'Any workspace' when creating the connection if you want external users or a future Marketplace listing. It cannot be changed afterward\u2014you would have to create a brand-new connection.",
      "Irreversible Development Workspace: Switch to your team's dedicated dev workspace BEFORE creating the connection, and share management access with teammates (workspace owners don't manage public connections by default).",
      "Page-level user picker: Users explicitly choose which pages/databases to grant access to during OAuth; your agent must handle empty or partial page grants gracefully.",
      "Marketplace listing is optional: Your public OAuth flow works immediately without waiting for the 5\u201310 business day Marketplace security review."
    ],
    "scopes": [
      {
        "scope": "Read content",
        "tier": "Capability",
        "purpose": "Read pages and databases selected by the user in the OAuth picker.",
        "reviewImpact": "Standard"
      },
      {
        "scope": "Update / Insert content",
        "tier": "Capability",
        "purpose": "Create or edit pages, databases, and views in granted areas.",
        "reviewImpact": "Standard"
      },
      {
        "scope": "Read comments / Create comments",
        "tier": "Capability",
        "purpose": "Read and reply to page comments.",
        "reviewImpact": "Standard"
      },
      {
        "scope": "Read user information (with email)",
        "tier": "Sensitive Capability",
        "purpose": "Retrieve user emails alongside names.",
        "reviewImpact": "Justify if submitting to Marketplace"
      }
    ],
    "steps": [
      {
        "title": "Verify workspace selection and map required capabilities",
        "owner": "Agent",
        "estimatedTime": "5 mins",
        "details": "Confirm minimum Notion capabilities (Read/Insert/Update content) and draft programmatic setup or onboarding copy explaining how users should pick pages in the OAuth picker.",
        "artifact": {
          "label": "User Onboarding Copy for Notion Page Picker",
          "content": "When Notion asks which pages to share, select the top-level workspace folder or specific project databases you want the agent to search. You can update shared pages anytime from Notion Settings \u2192 Connections."
        }
      },
      {
        "title": "Create a Public OAuth Connection in Notion Developer Portal",
        "owner": "Human",
        "estimatedTime": "10 mins",
        "details": "Switch to your team's dev workspace first. Go to Developer portal \u2192 Developer connections \u2192 New connection. Choose Authentication method: OAuth, add Redirect URIs, and set Installable in: 'Any workspace'.",
        "artifact": null
      },
      {
        "title": "Configure capabilities, copy Client ID/Secret, and share ownership",
        "owner": "Human",
        "estimatedTime": "5 mins",
        "details": "Enable only required capabilities on the Configuration tab, copy OAuth Client ID and Client Secret, and add teammates via Share connection so access isn't tied to one person.",
        "artifact": null
      },
      {
        "title": "(Optional) Submit Marketplace listing for discovery",
        "owner": "Shared",
        "estimatedTime": "10 mins active + 5\u201310 business days wait",
        "details": "Agent drafts Marketplace listing description, privacy summary, and setup steps. Human uploads brand assets in Listings \u2192 Connections and submits for Notion review.",
        "artifact": null
      }
    ],
    "blockers": [
      {
        "symptom": "Cannot submit connection to Notion Marketplace or install in external workspaces",
        "cause": "Connection was created as Internal or restricted to selected workspaces instead of 'Any workspace'.",
        "recovery": "Installation scope cannot be edited after creation\u2014create a new public OAuth connection with 'Any workspace' selected."
      },
      {
        "symptom": "Agent connects successfully via OAuth, but search returns 0 pages",
        "cause": "The authorizing user didn't select any pages in Notion's OAuth page picker.",
        "recovery": "Detect empty search results right after OAuth callback and show a one-click 'Reconnect & Select Pages' button (or programmatically create workspace content if appropriate)."
      }
    ],
    "evidenceLog": [
      {
        "claim": "Public vs. internal connections, 'Any workspace' installation scope locked at creation time, dev workspace lock, page picker flow, and direct OAuth usability without Marketplace listing.",
        "status": "source-verified",
        "sourceTitle": "Notion Developers \u2014 Create a public Notion integration",
        "sourceUrl": "https://developers.notion.com/guides/connections-and-tokens/public-integrations/overview"
      },
      {
        "claim": "Optional Marketplace submission workflow and 5\u201310 business day email review timeline.",
        "status": "source-verified",
        "sourceTitle": "Notion Developers \u2014 List your connection on the Notion Marketplace",
        "sourceUrl": "https://developers.notion.com/guides/connections-and-tokens/public-integrations/marketplace-listing"
      },
      {
        "claim": "Actual Marketplace security review questions and turnaround variance.",
        "status": "uncertain",
        "sourceTitle": "Cannot be verified without submitting a production app for Notion Marketplace review",
        "sourceUrl": "https://developers.notion.com/guides/connections-and-tokens/public-integrations/marketplace-listing"
      }
    ],
    "lastChecked": "2026-12-22"
  },
  {
    "id": "slack",
    "name": "Slack",
    "category": "Team Messaging",
    "website": "https://slack.com",
    "portalUrl": "https://api.slack.com/apps",
    "difficulty": "Moderate",
    "activeSetupTime": "45 mins",
    "approvalWaitTime": "Instant (Unlisted Public) / 1\u20133 weeks (Marketplace)",
    "approvalRequired": false,
    "verificationGate": "Unlisted Public Distribution requires checklist + SSL; Slack Marketplace requires formal review",
    "summary": "Slack separates 'Unlisted Public Distribution' (ship to any customer workspace immediately after passing a self-serve security checklist) from 'Slack Marketplace' listing (formal review). Strict HTTPS/SSL rules and scope-change reinstalls are the most frequent surprises.",
    "managedVsCustom": {
      "useManagedWhen": "Sending simple notifications in a prototype where a shared bot identity is fine.",
      "switchToCustomWhen": "Users expect your agent's own bot name/avatar, slash commands, App Home, or Events API webhooks in their Slack workspace."
    },
    "prerequisites": [
      "A Slack workspace to host app configuration.",
      "Valid HTTPS/SSL endpoints for EVERY configured URL (OAuth Redirect URLs, Events API Request URL, Interactivity/Slash Command URLs).",
      "No hardcoded workspace tokens or credentials anywhere in your app config."
    ],
    "gotchas": [
      "Unlisted vs. Marketplace: You do NOT need Slack Marketplace approval to let external customers install your app\u2014just complete the Manage Distribution checklist and click 'Activate Public Distribution'.",
      "Mandatory SSL everywhere: Slack blocks Public Distribution if any redirect, Events API, or interactivity URL lacks valid HTTPS.",
      "Bot vs. User tokens: Bot tokens (xoxb-) act as your agent and stay alive if an installer leaves; User tokens (xoxp-) act as a person and trigger higher admin scrutiny.",
      "Reinstall required for scope/event changes: Adding new bot events or scopes in your manifest requires existing workspaces to reinstall the app before new events fire."
    ],
    "scopes": [
      {
        "scope": "chat:write",
        "tier": "Bot Scope",
        "purpose": "Send messages as your agent bot in channels it has joined.",
        "reviewImpact": "Standard"
      },
      {
        "scope": "channels:history / groups:history",
        "tier": "Sensitive Bot Scope",
        "purpose": "Read message history in public/private channels where the bot is a member.",
        "reviewImpact": "Scrutinized during Marketplace review"
      },
      {
        "scope": "app_mentions:read",
        "tier": "Bot Scope",
        "purpose": "Respond when users @mention your AI agent.",
        "reviewImpact": "Low friction (preferred over reading all channel messages)"
      },
      {
        "scope": "search:read",
        "tier": "User Scope (xoxp)",
        "purpose": "Search workspace messages as the authorizing user.",
        "reviewImpact": "High friction; requires user token"
      }
    ],
    "steps": [
      {
        "title": "Generate a least-privilege Slack App Manifest (YAML/JSON)",
        "owner": "Agent",
        "estimatedTime": "10 mins",
        "details": "Author an explicit Slack App Manifest defining bot display name, minimal OAuth bot scopes, redirect URLs, and Events API subscriptions so config is version-controlled.",
        "artifact": {
          "label": "Starter Slack App Manifest (YAML)",
          "content": "display_information:\n  name: Your AI Agent\nfeatures:\n  bot_user:\n    display_name: Your AI Agent\n    always_online: true\noauth_config:\n  redirect_urls:\n    - https://yourapp.com/api/oauth/slack/callback\n  scopes:\n    bot:\n      - app_mentions:read\n      - chat:write\n      - channels:read\nsettings:\n  org_deploy_enabled: false\n  socket_mode_enabled: false\n  token_rotation_enabled: false"
        }
      },
      {
        "title": "Create Slack app from Manifest and configure HTTPS endpoints",
        "owner": "Human",
        "estimatedTime": "15 mins",
        "details": "Visit api.slack.com/apps \u2192 Create New App \u2192 From an app manifest. Paste the manifest, verify your Events API challenge URL over HTTPS, and copy Client ID, Client Secret, and Signing Secret.",
        "artifact": null
      },
      {
        "title": "Complete Manage Distribution checklist & Activate Public Distribution",
        "owner": "Human",
        "estimatedTime": "10 mins",
        "details": "Open Manage Distribution \u2192 Share Your App with Other Workspaces. Confirm all four checklist checks pass (including SSL and removing hard-coded info), then click Activate Public Distribution.",
        "artifact": null
      },
      {
        "title": "(Optional) Prepare Slack Marketplace submission",
        "owner": "Shared",
        "estimatedTime": "10 mins active + 1\u20133 weeks wait",
        "details": "Agent drafts scope justifications, privacy policy links, and test instructions. Human submits through Slack's Marketplace review workflow if public directory discovery is needed.",
        "artifact": null
      }
    ],
    "blockers": [
      {
        "symptom": "'Activate Public Distribution' button is disabled",
        "cause": "One of Slack's 4 distribution checklist items is incomplete\u2014usually a non-HTTPS redirect/request URL or missing OAuth redirect URL.",
        "recovery": "Ensure every OAuth redirect, Events API, and interactivity URL uses valid TLS/HTTPS and re-check Manage Distribution."
      },
      {
        "symptom": "Agent stops receiving new Slack event types after a manifest update",
        "cause": "Adding or modifying bot_events in Slack requires workspaces to reinstall the app even if the bot scope was already granted.",
        "recovery": "Prompt affected workspace admins to re-run the OAuth install flow after bot event subscription changes."
      }
    ],
    "evidenceLog": [
      {
        "claim": "Internal vs. Unlisted vs. Marketplace distribution tiers, mandatory SSL for all redirect/event/interactivity URLs, Activate Public Distribution steps, and reinstall requirement when bot_events change.",
        "status": "source-verified",
        "sourceTitle": "Slack Developer Docs \u2014 App lifecycle & distribution",
        "sourceUrl": "https://docs.slack.dev/app-management/distribution"
      },
      {
        "claim": "Slack Marketplace formal review turnaround (typically 1\u20133 weeks depending on scope sensitivity and resubmissions).",
        "status": "uncertain",
        "sourceTitle": "Varies by queue and reviewer back-and-forth; not testable without a real Marketplace submission",
        "sourceUrl": "https://docs.slack.dev/app-management/distribution"
      }
    ],
    "lastChecked": "2026-12-22"
  },
  {
    "id": "gmail",
    "name": "Gmail / Google Workspace",
    "category": "Email & Productivity",
    "website": "https://workspace.google.com",
    "portalUrl": "https://console.cloud.google.com/auth/branding",
    "difficulty": "Hard",
    "activeSetupTime": "4\u20138 hrs (+ security prep)",
    "approvalWaitTime": "2\u20133 days (Brand) / 10 days (Sensitive) / ~6 weeks (Restricted + CASA)",
    "approvalRequired": true,
    "verificationGate": "Brand verification + YouTube demo video + annual CASA security audit (AL1/AL2) for restricted scopes",
    "summary": "The classic OAuth launch bottleneck. Your timeline depends entirely on scope tier: gmail.send is only Sensitive (~10 business days, no CASA), whereas reading emails (gmail.readonly, gmail.metadata, or mail.google.com) is Restricted (~6 weeks + mandatory annual CASA v2.1.1 security assessment).",
    "managedVsCustom": {
      "useManagedWhen": "Early MVP or internal testing where you want to avoid a 6-week review and annual CASA audit costs until product-market fit is proven.",
      "switchToCustomWhen": "Launching a customer-facing AI email agent where users won't trust third-party branding or unverified-app warning screens (which also hit a hard user cap)."
    },
    "prerequisites": [
      "Verified domain in Google Search Console matching your app's homepage and privacy policy URLs.",
      "Publicly accessible homepage (not behind a login wall, and not a Play Store/Facebook link) clearly describing app functionality.",
      "Public privacy policy explaining Google user data handling and compliance with Google API Services User Data Policy (Limited Use).",
      "English YouTube demo video showing the full OAuth consent screen, OAuth Client ID visible in the browser URL bar, and each requested scope in action."
    ],
    "gotchas": [
      "Scope tier makes or breaks your launch: gmail.send and drive.file are SENSITIVE (no CASA needed). gmail.readonly, gmail.metadata, and https://mail.google.com/ are RESTRICTED and trigger CASA if data touches your servers.",
      "CASA 2026 update (v2.1.1): As of June 2026, CASA moved from 'Tier 2 / Tier 3' to Assurance Levels AL1 and AL2. Google Trust & Safety\u2014not the developer\u2014assigns your level, and reassessment is required every 12 months.",
      "Unverified app user cap: While unverified, users see a scary warning screen and total authorized accounts are capped.",
      "Brand verification expires in 7 days if unpublished: Automated Verify Branding completes in minutes (or 2\u20133 business days manually), but compliant results must be published within 7 days.",
      "Strict YouTube demo video rules: Reviewers routinely reject videos that hide the browser address bar (Client ID must be visible) or omit demonstrating one of the requested scopes."
    ],
    "scopes": [
      {
        "scope": "gmail.send",
        "tier": "Sensitive (No CASA)",
        "purpose": "Send emails on the user's behalf without reading their inbox.",
        "reviewImpact": "~10 business days; YouTube demo required; NO CASA audit"
      },
      {
        "scope": "gmail.compose",
        "tier": "Restricted",
        "purpose": "Create, read, update, and send drafts/messages.",
        "reviewImpact": "~6 weeks + annual CASA AL1/AL2 assessment"
      },
      {
        "scope": "gmail.readonly",
        "tier": "Restricted",
        "purpose": "Read inbox messages and threads for AI summarization/triage.",
        "reviewImpact": "~6 weeks + annual CASA AL1/AL2 assessment"
      },
      {
        "scope": "gmail.metadata",
        "tier": "Restricted",
        "purpose": "Read headers/labels without full bodies.",
        "reviewImpact": "Still Restricted \u2014 triggers ~6 weeks + CASA"
      },
      {
        "scope": "https://mail.google.com/",
        "tier": "Restricted (Highest)",
        "purpose": "Full inbox access including delete & IMAP/SMTP/POP3.",
        "reviewImpact": "Highest scrutiny; rejected unless narrower scopes cannot work"
      }
    ],
    "steps": [
      {
        "title": "Audit scopes to see if you can avoid Restricted/CASA on v1",
        "owner": "Agent",
        "estimatedTime": "15 mins",
        "details": "Map every agent feature to the narrowest Gmail scope. If your v1 only sends emails (gmail.send), stay on Sensitive scopes to skip CASA and cut ~4\u20135 weeks off launch.",
        "artifact": {
          "label": "Google OAuth Scope Justification Draft (Template)",
          "content": "Why we request https://www.googleapis.com/auth/gmail.readonly:\nOur AI assistant summarizes customer support threads selected by the user and drafts suggested replies. We request gmail.readonly instead of full mail.google.com access because we never delete emails or modify labels. All fetched message data adheres strictly to Google's Limited Use policy and is never used to train generalized AI/ML models."
        }
      },
      {
        "title": "Complete Domain Verification and Brand Verification in Cloud Console",
        "owner": "Human",
        "estimatedTime": "30 mins (+ up to 2\u20133 business days)",
        "details": "Verify your domain in Google Search Console. Open Cloud Console \u2192 Google Auth Platform \u2192 Branding, add app name, logo, public homepage, and privacy policy URI, click 'Verify Branding', then click 'Publish branding' within 7 days.",
        "artifact": null
      },
      {
        "title": "Record English OAuth Demo Video and submit Verification",
        "owner": "Shared",
        "estimatedTime": "45 mins",
        "details": "Agent writes a shot-by-shot script covering every requested scope. Human records the screen in English showing the browser address bar with the OAuth Client ID, the consent screen, and each scope's user-facing feature, uploads to YouTube (Unlisted), and submits.",
        "artifact": {
          "label": "YouTube Verification Video Shot List",
          "content": "1. (0:00-0:15) Show your public homepage URL and click 'Connect Gmail'.\n2. (0:15-0:35) Pause on the Google OAuth consent screen \u2014 zoom/ensure the browser address bar clearly displays client_id=YOUR_CLIENT_ID and your App Name.\n3. (0:35-0:55) Approve permissions and return to your app.\n4. (0:55-1:30) Demonstrate the exact user-visible feature powered by EACH requested scope (do not leave any scope undemonstrated)."
        }
      },
      {
        "title": "Complete CASA Assessment (AL1 or AL2) if using Restricted Scopes",
        "owner": "Shared",
        "estimatedTime": "2\u20134 weeks with authorized lab",
        "details": "Wait for Google Trust & Safety to assign AL1 or AL2. Agent helps map existing SOC 2/ISO 27001 controls (CASA Accelerator) and OWASP ASVS checks. Human engages an ADA-authorized lab (e.g., TAC Security, Bishop Fox, DEKRA, NetSentries), remediates scan findings, and receives the Letter of Validation (renew annually).",
        "artifact": null
      }
    ],
    "blockers": [
      {
        "symptom": "Verification rejected because 'Homepage does not explain app usage' or 'Broken privacy link'",
        "cause": "Homepage redirects to a login screen, uses a different domain than Search Console verification, or lacks a public privacy policy with Limited Use disclosure.",
        "recovery": "Make the landing page and privacy policy publicly accessible without login on your verified domain, explicitly reference Google API Limited Use compliance, and reply to the Trust & Safety email thread."
      },
      {
        "symptom": "Demo video rejected by Google Trust & Safety",
        "cause": "Browser address bar was cropped (hiding the OAuth client_id), video wasn't in English, or a requested scope wasn't demonstrated.",
        "recovery": "Re-record full-window in English showing client_id in the URL bar and explicitly demonstrating every listed scope; remove unused scopes before resubmitting."
      },
      {
        "symptom": "Launch blocked by unexpected 6-week wait & CASA audit cost",
        "cause": "Requesting gmail.readonly or gmail.metadata for a server-side agent late in the sprint.",
        "recovery": "Short-term: launch with gmail.send (Sensitive only) or an internal Workspace-only exception for Workspace customers while CASA runs in parallel."
      }
    ],
    "evidenceLog": [
      {
        "claim": "Brand verification flow ('Verify Branding' -> 'Publish branding', 7-day validity, 2\u20133 business days), public homepage rules, unverified user cap, and English YouTube demo requirements (client ID visible in address bar).",
        "status": "source-verified",
        "sourceTitle": "Google for Developers \u2014 Restricted scope verification (updated Nov 2026)",
        "sourceUrl": "https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification"
      },
      {
        "claim": "CASA v2.1.1 (June 2026) shift from Tier 2/3 to AL1/AL2, annual 12-month reassessment, gmail.send/drive.file excluded from restricted scopes, and published timelines (2\u20133d brand, 10d sensitive, ~6w restricted).",
        "status": "other-source",
        "sourceTitle": "Stingrai \u2014 Google CASA Assessment (2026) Guide",
        "sourceUrl": "https://www.stingrai.io/blog/google-casa-assessment-2026"
      },
      {
        "claim": "Authorized CASA lab turnaround (AL1 ~1\u20133 weeks, AL2 ~2\u20134 weeks) and CASA Accelerator mapping for ISO 27001 / SOC 2.",
        "status": "other-source",
        "sourceTitle": "DeepStrike \u2014 Google CASA Security Assessment Guide",
        "sourceUrl": "https://deepstrike.io/blog/google-casa-security-assessment-2025"
      },
      {
        "claim": "Exact CASA lab quote for your specific architecture & user volume.",
        "status": "uncertain",
        "sourceTitle": "Depends on Google-assigned AL1 vs AL2 and chosen ADA-authorized lab",
        "sourceUrl": "https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification"
      }
    ],
    "lastChecked": "2026-12-22"
  }
];
