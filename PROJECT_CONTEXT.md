# Project Context

> The single source of truth for what we are building, what has been decided, and what is still open.
> Update it whenever a decision is made. Last updated: **2026-12-02**.

---

## 1. Overview: two products, built in sequence

| | **Business OS** (build now) | **Career Platform** (build later) |
|---|---|---|
| What | A private business operating system with five AI advisers | A UK AI-powered career development service for young people |
| Users | The founder only (for now) | Paying customers aged 18–24 (B2C) |
| Purpose | Plan, run and develop the business, including designing the Career Platform | Earn the target £2,000/month operating profit |
| Risk profile | Low: internal tool, our own data | Higher: payments, personal data, UK GDPR |

**Sequence:** Business OS first, built **UI-first**, then used to help plan and build the Career Platform. Business OS should stay lean. It earns nothing directly, so it must not delay the revenue-generating product for long.

---

## 2. Business OS

### 2.1 Vision
A minimalist, premium-quality business management application with five specialised AI agents. It should feel like having five capable business advisers working alongside the founder.

### 2.2 The five agents

| Agent | Role | Focus |
|---|---|---|
| **ATHENA** | Strategist | Long-term vision, strategic planning, competitive positioning, long-term opportunities |
| **HEPHAESTUS** | Operator | Operations, systems, processes, workflows, project execution, efficiency |
| **HERMES** | Financial Analyst | Financial modelling, forecasting, budgets, cash flow, profitability, financial risk |
| **APOLLO** | Growth Specialist | Marketing, sales, acquisition, retention, brand, commercial opportunities |
| **ARES** | Challenger | Critical analysis, weaknesses, risks, questioning assumptions, challenging the other agents |

Principles:
- Each agent has a distinct identity, thought process, perspective and communication style.
- Agents work individually and collectively. No agent is automatically right.
- ARES is sceptical and hard to convince. Its purpose is to prevent groupthink, not to be contrarian for the sake of it.

### 2.3 How the agents work together (proposed consultation protocol)
1. **Framing**: the question is restated and the relevant business context gathered. The user can see what context is being used.
2. **Independent positions**: all five answer in parallel, **without seeing each other's answers**, to avoid anchoring. Each answer uses a fixed structure: recommendation, reasoning, assumptions, risks, confidence.
3. **Cross-examination**: each agent reads the others' positions. ARES must find the strongest objection to each one. The others concede, defend or revise, and must give a reason.
4. **Synthesis by a neutral chair** (not one of the five). It produces a consolidated recommendation, points of agreement, **disagreements left unresolved** (never smoothed over), assumptions to verify, and a confidence level.
5. **Decision**: the user decides. The decision and its reasoning are saved to the decision log in Knowledge.

**Escalating from a one-to-one chat ("Ask all five about this").** When one adviser raises an idea worth wider scrutiny, a button on the chat screen:
1. Summarises the conversation into a question and a brief. In the live version a fast, cheap model (e.g. Claude Haiku 5.5) writes this from the whole conversation.
2. Lets the user review and edit both before sending.
3. Starts a collective consultation carrying the brief. It records where the idea came from, for the user's reference.

In the brief, the idea is presented **neutrally, without naming the adviser who raised it**, so the others judge it on its merits rather than deferring to or piling onto a colleague. The originating adviser defends the idea during cross-examination.

Supporting rules:
- Agents **propose** actions (tasks, project changes). The user approves them; agents never change data directly.
- HERMES uses calculation tools and real data, not mental arithmetic, and shows its working.
- Agents label which statements are facts and which are assumptions.
- Known limitation: all five run on the same underlying model, so they are less independent than real people. The protocol above reduces this.

How an agent is built technically: a system prompt (its identity and method), plus selected context (a shared business brief and documents retrieved for the question), plus permitted tools.

### 2.4 Application sections
- **Dashboard**: business overview, daily priorities, active objectives, outstanding tasks, recent agent activity.
- **Agent Room**: one-to-one chats, collective consultations, comparison of recommendations, debate between agents.
- **Projects**: projects, tasks, deadlines, milestones, progress.
- **Knowledge**: documents, research, notes, meeting records, decisions and history.
- **Intelligence**: financial performance, metrics, market research, growth opportunities, reporting.
- **Settings**: agent configuration, integrations, permissions, business information.

### 2.5 Design direction
- Minimalist, sophisticated, premium. It should feel like serious professional software, not a mythology game.
- Greek mythology influences the agents' identities only: names, perhaps a subtle mark or accent colour each.
- Excellent typography, generous spacing, subtle animation, consistent visual identity, intuitive navigation.
- Desktop-first and responsive.

### 2.6 Technology stack (recommended, not yet objected to)

| Layer | Choice | Reason |
|---|---|---|
| Framework | Next.js (App Router) | Screens and server code in one project; widely used and well understood by Claude Code |
| Language | TypeScript | Catches mistakes before the code runs |
| Styling / components | Tailwind CSS + shadcn/ui | High-quality, accessible components that we own and can restyle |
| Database / auth / files | Supabase (Postgres, Auth, Storage, pgvector) | One service; Row Level Security; search by meaning |
| AI | Anthropic API via the official TypeScript SDK | Full control over the consultation flow; no extra framework layers |
| Hosting | Vercel | Automatic deploys from GitHub |
| Version control | Git + GitHub | History, backup, undo |

Models:
- Agents: **Claude Opus 5.5** by default.
- Claude Sonnet 5.5 is a cheaper option, to be tested per agent once quality can be measured.
- Claude Haiku 5.5 for small background tasks (titles, tagging).

To decide at the consultation milestone: whether long consultations need a background job runner (e.g. Inngest or Trigger.dev) because of hosting time limits.

### 2.7 Architecture (summary)
- Browser UI (Next.js) talks to the Next.js server (Vercel), which uses Supabase (data, login, files, vector search) and the Anthropic API.
- The API key and all AI calls stay **server-side only**.
- The agent engine is a self-contained module: personas, orchestrator, synthesis and a context builder.
- Everything is stored: conversations, consultation positions, decisions. This gives memory, an audit trail and Knowledge.
- Draft data entities: business profile, objectives, projects, tasks, milestones, documents and chunks, decisions, conversations, messages, consultations, agent positions, agent configurations, metrics.

### 2.8 Estimated running costs (rough; to be measured)
- Single agent message: about $0.05–0.10.
- Full five-agent consultation: about $1.50–3.00. Prompt caching and cheaper models can reduce this.
- Typical solo use: about $20–150/month in AI costs, depending on usage. A monthly spending cap and usage display will be built in.
- Hosting: free tiers during development; roughly £35–50/month for paid Supabase and Vercel plans if needed (to be confirmed).

### 2.9 Business OS roadmap (UI-first)

| # | Milestone | Outcome |
|---|---|---|
| 0 | **Foundations** | Install Git, create a GitHub account, agree the visual direction, initialise the repository |
| 1 | **UI prototype** | Next.js app, design system, all six sections clickable with **sample data**, running locally |
| 2 | **Data and login** | Supabase, sign-in, real business profile, objectives and tasks |
| 3 | **First live agent** | ATHENA: streamed, saved conversations using the business context |
| 4 | **All five agents** | Individual chats, personas tuned against real Career Platform questions, cost tracking |
| 5 | **Collective consultation** | Blind positions, cross-examination, synthesis, decision log |
| 6 | **Knowledge** | Document upload, search by meaning, decision history used by the agents |
| 7 | **Projects and Dashboard (real data)** | Agents propose tasks; live dashboard |
| 8 | **Intelligence** | Metrics entered manually or by CSV, then reporting |

The Career Platform build can start once milestone 5 is complete, or earlier if it is needed (see open questions).

---

## 3. Career Platform

### 3.1 Business model
- A UK-focused AI-powered career development platform for students and young job seekers.
- The eventual audience is broad: school, college and university students, graduates and young job seekers.
- **Initial audience: ages 18–24.** Under-18s are deferred. The architecture must allow other audiences later.
- **B2C first** (individuals; parents later). **B2B** (schools, colleges, universities) comes only after a B2C customer base is established.
- Revenue: recurring monthly subscriptions. The product must give ongoing value, not just a one-off CV.

### 3.2 Financial objective
- **£2,000/month operating profit** after business expenses, before personal tax.
- A small, highly automated, low-maintenance business. Not a venture-backed startup.
- Illustrative only: at about £7.99/month with about £6 contribution per subscriber and £200–400/month fixed costs, the target needs about **400–470 active subscribers**. Student churn means continuous acquisition, so a low-effort, repeatable marketing channel is critical.

### 3.3 First paid version (scope)
1. **Career discovery**: suggested career paths with transparent reasoning.
2. **CV tailoring**: adapting a CV to a target role.
3. **Job ideas**: suggested roles and types of job to pursue. This is **not** live job listings in v1.

Later candidates: cover letters, live job matching, application tracking, interview preparation, skills identification, parent features, B2B institutional features.

### 3.4 Delivery
- **Website first**: a responsive web app that works well on phones, since most 18–24-year-olds use mobile.
- **Native app later.** The approach is to be decided, e.g. reusing TypeScript via React Native/Expo, or an installable web app.

### 3.5 Principles and constraints
- Prioritise automation and low ongoing maintenance; keep costs proportionate to revenue.
- UK GDPR compliance; **collect the minimum personal data necessary**.
- Recommendations must be transparent and evidence-based: show the reasons and the sources.
- Children's privacy and safeguarding will matter when under-18s and B2B are added. Design so they can be added without a rebuild.
- Prefer no user-to-user features (messaging, forums), for safety and regulatory simplicity.
- It will be a **separate application** from Business OS. Same stack likely, plus Stripe for payments.

---

## 4. Decision log

| Date | Decision |
|---|---|
| 2026-12-01 | Build Business OS first as an internal tool (Option A); use it to help create the Career Platform |
| 2026-12-01 | Build Business OS UI-first: a clickable prototype with sample data before the backend and AI |
| 2026-12-01 | Career Platform: B2C first, B2B later |
| 2026-12-01 | Career Platform initial audience: 18–24 |
| 2026-12-01 | Career Platform v1 features: career discovery, CV tailoring, job ideas |
| 2026-12-01 | Career Platform: website first, native app later |
| 2026-12-01 | Agents propose actions; the user approves (proposed; confirm) |
| 2026-12-01 | ~~Visual direction: warm minimal~~. Superseded the same day (below) |
| 2026-12-01 | **Visual direction: abstract minimal, inspired by Google Pixel / Material You.** White background, left sidebar, soft grey tonal containers with large rounded corners, pill-shaped controls, Figtree typeface. The five agent colours are the only saturated colour, so they stand out |
| 2026-12-01 | Agent colours (checked for colour-blind separation): Athena blue, Hephaestus orange, Hermes aqua, Apollo yellow, Ares red |
| 2026-12-01 | Agent shapes (identity never relies on colour alone): Athena clover, Hephaestus rounded square, Hermes coin (circle), Apollo sun, Ares rounded triangle. Two-letter Greek monograms inside (ΑΘ, ΗΦ, ΕΡ, ΑΠ, ΑΡ) |
| 2026-12-01 | Light and dark themes, following the system setting by default, with a manual toggle |
| 2026-12-01 | Motion: React View Transitions (built into Next.js 16.4, no animation library) for page changes, gliding selection pills, content cross-fades and card reflow; CSS keyframes for entrances, staggers, ticks and progress fills; a circular reveal for theme changes. Material timing: exits fast (~140ms), entrances gentle (~260–380ms). Everything is disabled under "reduce motion" |
| 2026-12-01 | "Ask all five about this" escalation from one-to-one chats: AI summary, reviewed and edited by the user, then a consultation. The idea is anonymised in the brief |
| 2026-12-01 | Next.js 16.4 (Turbopack, Cache Components on), Tailwind 4, next-themes, lucide-react. Simple UI primitives hand-written for now; shadcn/ui components to be added when richer ones are needed |
| 2026-12-01 | Milestone 1 (UI prototype) built: all six sections with sample data. Typecheck, lint and production build pass |
| 2026-12-02 | Dashboard date and greeting now come from the viewer's own clock (no longer hard-coded) |
| 2026-12-02 | Use Business OS to help build Business OS: do milestones 2 (data) and 3 (first live agent) next, then use it to plan the build |
| 2026-12-02 | ATHENA is the first live agent, as originally planned |
| 2026-12-02 | Business OS runs on the laptop only at first. Going online (Vercel, phone access) comes later, and sign-in must be in place before then |
| 2026-12-02 | While laptop-only, skip sign-in; add it before going online. Still use Supabase for data, to avoid a migration later |
| 2026-12-02 | Anthropic API spending limit: £5/month to start |
| 2026-12-02 | Milestone 2, first part, done: Supabase (London region) holds the business profile, objectives, projects, milestones, tasks and decisions, seeded from this file. Data is read only on the server with the secret key; tables have RLS on with no policies, so the public key has no access. Setup SQL is in `supabase/` |
| 2026-12-02 | Stay on Claude Opus 5.5 for Athena (not a cheaper model or another provider); $5 of prepaid credit with auto-reload off |
| 2026-12-02 | Milestone 3 done: Athena is live in the Agent Room. Replies stream in and are saved in Supabase (`conversations`, `messages`) with token usage and cost. Context = Athena's identity + this file + live data from the database + today's date. Effort "medium". Server-side refusal fallback on (`fallbacks: "default"`). History is sent as text only. Replies are plain text (no Markdown). First test reply cost $0.048, mostly a one-off cache write; follow-ups within ~5 minutes are cheaper |
| 2026-12-02 | Milestone 4 (first part) done: all five advisers are live in one-to-one chats, each with its own identity prompt (`src/lib/advisers/prompts.ts`) and saved conversation. Hermes has no calculator tool yet, so it shows its working and says when a proper model is needed |
| 2026-12-02 | Each adviser has a foundation file, `advisers/<name>.md` (identity, principles, how it decides, what it always checks, what it avoids, and UK reference points for Hephaestus, Hermes and Apollo). Drafted by Claude for the founder to edit. Read fresh on every message, so edits apply immediately. Shared rules stay in `src/lib/advisers/prompts.ts`. Each file adds about 1,000 tokens (cached) |
| 2026-12-02 | **Athena leads the rest of the Business OS build** (her plan, adopted by the founder). "Finished" = milestone 5 (collective consultation) working end to end + a per-consultation cost guard with a monthly cap + "Ask all five about this" + advisers propose tasks that the founder approves with one click. Then **feature-freeze**. Deferred until the Career Platform needs them: milestone 6 Knowledge, the full milestone 7 Dashboard, milestone 8 Intelligence, sign-in, web search. Time box: if milestone 5 isn't working within about five working sessions, freeze anyway and move on. Would change if: the same documents keep being pasted into chats (add plain-text notes), phone access is needed (add sign-in first), or consultations prove no better than one-to-one chats (stop investing in them) |
| 2026-12-02 | Build order (Athena): 1 commit and back up to private GitHub · 2 correct milestone/objective status in the database · 3 run `004_consultations.sql` · 4 cheap Haiku test mode for consultations · 5 verify each stage · 6 survive a failed step and allow retry · 7 cost guard · 8 one real Opus consultation (the Career Platform differentiator) · 9 escalation · 10 propose-and-approve tasks · 11 final commit, freeze. Then use Business OS to answer the Career Platform's differentiator, pricing and acquisition questions before building it |

---

## 5. Open questions

### Business OS
- Feedback on the UI prototype: layout, density and wording.
- Git identity (name and email) for commits; GitHub account.
- Will anyone else ever use Business OS? (Assumed: founder only.)
- Monthly budget for AI and hosting beyond the initial £5/month API limit.
- Should agents be able to search the web?
- Confirm the consultation protocol and the "agents propose, user approves" rule.
- When should Career Platform development begin relative to Business OS milestones?

### Career Platform
- The differentiator: why pay monthly instead of using free tools (National Careers Service, ChatGPT)?
- B2C pricing: monthly, termly or annual plans; free tier or trial; usage limits per plan.
- Acquisition channel: how will 50–90+ new subscribers a month be reached with little daily effort?
- Evidence sources for recommendations, e.g. ONS and National Careers Service data. Availability and licence terms need checking.
- Legal structure (sole trader or Ltd), and whether the £2,000 target is before or after corporation tax.
- Is there a co-founder or partner? Existing audience or contacts?
- Timeline to first revenue and to £2,000/month.
- Data location (UK/EU), retention periods, and where the AI processing happens.
- Which operational tasks the founder will do by hand and which must be automated.
- Policy for handling concerning disclosures (e.g. self-harm), even for 18–24s.
- Approach for the native app.

---

## 6. Working agreement
- The founder is relatively new to software development. Explain technical concepts clearly and guide decisions.
- Work incrementally in small, reviewable steps.
- Do not make significant architectural decisions without discussing them first.
- Record decisions in this file.
