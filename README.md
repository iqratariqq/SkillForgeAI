# SkillForge AI

> **Prove your skills through real work — not resume claims.**

SkillForge AI is an AI-powered skill verification platform where companies post real business challenges, students submit solutions, and an AI evaluates every submission against a rubric. The result is a verifiable, shareable **Skill Passport** — proof of what a candidate can actually do.

---

## Problem Statement

The hiring process is fundamentally broken on both sides:

**For students:** A resume is a list of claims. There is no way to prove you can actually build something, teach effectively, or solve a real business problem. Degrees and certifications tell employers what you studied, not what you can deliver.

**For companies:** Screening CVs is slow, expensive, and unreliable. Hiring managers spend hours reviewing applications only to discover — after interviews or even after hiring — that a candidate cannot perform the role. The signal-to-noise ratio in traditional hiring is extremely low.

The core problem: **there is no standardized, verifiable proof of practical skill**.

---

## Solution

SkillForge AI creates a closed loop between companies and candidates through real task-based evaluation:

1. **Companies** post real business tasks with a structured evaluation rubric (criteria + weights)
2. **Students** browse, register, and submit solutions before the deadline
3. **AI** evaluates every submission against the rubric — scoring each criterion, calculating a weighted total, and generating feedback
4. **Skill Passports** are auto-generated per submission — a public, shareable, verified credential that proves performance through actual work

No fake interviews. No unverifiable claims. Just proof.

---

## Features

### Company Portal
- Company profile with name, industry, description
- Create tasks with title, description, category, submission type, and deadlines
- Rubric builder: 1–10 weighted criteria (weights must sum to 100%)
- Draft → Publish workflow
- Edit draft tasks with pre-filled form
- View task results: registration count, submission count, evaluation count
- Top 10 leaderboard ranked by AI score
- Admin approval required before publishing

### Student Portal
- Browse open tasks with category filter
- Register for tasks during the registration window
- Submit text solutions (up to 10,000 characters)
- View submission status: Not Submitted → Submitted → Evaluating → Evaluated
- Dashboard with all registered tasks and passport links
- **My Passports portfolio** — all earned passports, average score, best score
- Download full portfolio as a clean PDF (all passports in one document)
- Share individual passport links via clipboard copy
- Editable student profile (name, field of interest, bio)

### AI Evaluation
- Powered by **Groq (Llama 3.3 70B)** via provider-agnostic abstraction layer
- Scores each criterion 0–10 with a written justification
- Calculates weighted total score stored as full-precision float
- Generates 2–4 sentence overall feedback summary
- Automatic retry on failure (up to 3 attempts)

### Skill Passport
- Auto-generated after evaluation completes
- Unique public URL: `/passport/:nanoid`
- Visual score ring, criterion breakdown with bars, AI feedback
- Public/private toggle per passport
- Shareable link — suitable for LinkedIn, resume, or portfolio

### Admin Panel
- Approve or reject company registrations with reason
- Platform-wide stats (students, companies, tasks, submissions)
- Pending approvals list

### Task Lifecycle (Automated)
- `Open` → `In Progress` when registration deadline passes (cron every minute)
- `In Progress` → `Evaluating` when submission deadline passes (triggers AI evaluation)
- `Evaluating` → `Completed` when all submissions are resolved
- Catch-up mechanism on server restart for missed transitions

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite, React Router v6, TanStack Query, Tailwind CSS |
| Backend | Node.js 20, Express 5, Mongoose 8 |
| Database | MongoDB Atlas |
| AI Provider | Groq SDK (Llama 3.3 70B Versatile) |
| Auth | JWT access tokens (24h) |
| Scheduling | node-cron + catch-up on startup |
| PDF Export | jsPDF + html2canvas (client-side) |
| Icons | Lucide React |
| Deployment | Vercel (frontend + backend) |

---

## Deployment

| Service | URL |
|---|---|
| Frontend | `https://your-frontend.vercel.app` |
| Backend API | `https://your-backend.vercel.app/api` |

> Replace with your actual Vercel deployment URLs after deploying.

**Test credentials (after running seed):**
```
Admin:   admin@skillforge.ai  /  Admin@123456
```
Create student and company accounts via the Register page.

---

## Local Setup

### Prerequisites
- Node.js 20+
- MongoDB Atlas account (free tier works)
- Groq API key — free at [console.groq.com](https://console.groq.com)

### Backend

```bash
cd server
npm install
```

Create `server/.env`:
```env
PORT=5000
NODE_ENV=development
MONGO_URL=mongodb+srv://...
JWT_SECRET=your_secret_min_32_chars
JWT_EXPIRES_IN=24h
GROQ_API_KEY=gsk_...
GROQ_MODEL=llama-3.3-70b-versatile
ADMIN_EMAIL=admin@skillforge.ai
ADMIN_PASSWORD=Admin@123456
```

```bash
npm run seed    # creates admin account
npm run dev     # starts server on :5000
```

### Frontend

```bash
cd client
npm install
```

Create `client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

```bash
npm run dev     # starts on :5173
```

---

## Screenshots

![Login Panel](Screenshots/Login.png)
[Company DashBoard](Screenshots/Company%20Dashboard.png)
[Task results in company dashboard](Screenshots/Task%20_Result%20_Company_Panel.png)
[Student Panel](Screenshots/Student_panel.png)
[My Passport](Screenshots/Student_panel.png)
[Admin approval panel](Screenshots/Admin.png)


---

## Kiro Usage — How This Project Was Built

This project was built **entirely using Kiro**, Amazon's AI-powered development environment. What follows is a detailed walkthrough of the strategy used — from initial idea to a fully working product — demonstrating how Kiro was used not just as a code generator, but as a genuine technical co-founder and project manager.

---

### Phase 0: Problem Discussion and Idea Validation

The process started with a raw idea — students can't prove skills, companies waste time screening CVs. Rather than jumping straight to code, Kiro was used as a **thought partner** to pressure-test the idea.

Kiro asked clarifying questions about the problem space:
- Who are the exact users and what is their core frustration?
- What does "proof of skill" actually mean in practice?
- Why don't existing solutions (LinkedIn, portfolios, certificates) solve this?

This conversation shaped the product direction: the platform needed to be **task-based** (real work), **AI-evaluated** (objective), and **credential-generating** (shareable proof). Not just another job board.

---

### Phase 1: Requirements Gathering Through QA

Before a single line of code was written, Kiro ran a structured requirements interview — asking 14 specific questions covering:

- Platform type (web-only for MVP)
- User roles and their separation
- File submission formats and AI handling
- Task lifecycle and deadline enforcement
- AI provider choice and model
- Scoring model (numeric, rubric-based)
- Token strategy (JWT + refresh)
- Pagination models (infinite scroll vs pagination by role)
- Category system (fixed vs free text)

Each answer shaped a specific requirement. For example, the question about file types led to the decision to use Groq's vision model for images and `pdf-parse`/`mammoth` for documents — a technically meaningful decision that would have been missed without this discovery phase.

---

### Phase 2: PRD Generation

After requirements were gathered and clarified, Kiro generated a full **Product Requirements Document** using the EARS (Easy Approach to Requirements Syntax) format — a formal requirements methodology where each criterion follows a strict `WHEN / IF / WHILE / WHERE...THE system SHALL...` pattern.

The PRD covered **15 requirements** across:
- Auth & User Management
- Admin Company Approval
- Task Creation with Rubric Validation
- Task Lifecycle (state machine)
- Student Registration and Submission
- AI Evaluation Pipeline
- Skill Passport Generation and Sharing
- Company Leaderboard
- Role-Based Access Control

Each requirement had 4–10 acceptance criteria. Kiro then ran a **requirement detailing pass** on all 15 requirements in parallel — identifying gaps like missing edge cases (empty submissions, private passport owner access, evaluation failure surfacing) and adding them before any design work began.

---

### Phase 3: Technical Design

With a complete requirements document in place, Kiro produced a full **Technical Design Document** covering:

- Full stack architecture (MERN + Groq + Redis [planned] + node-cron)
- MongoDB schema for all 7 collections with compound indexes
- API route structure (20 endpoints across 7 route files)
- AI evaluation flow (sequence diagram in text form)
- Task_Scheduler architecture (cron + catch-up on restart)
- Provider-agnostic AI abstraction layer
- Weighted score calculation formula with float storage / display rounding separation
- Error handling patterns (retry logic, malformed response detection)
- Correctness properties (invariants the system must always maintain)

This design document served as the **source of truth** for all implementation decisions throughout the build.

---

### Phase 4: Hackathon Roadmap and Scope Adjustment

Given a ~14 hour deadline, Kiro was used as a project manager to produce a prioritized **MVP Roadmap**:

**Core features (must ship):**
- Auth, profiles, task creation, AI evaluation, Skill Passport

**Postponed features (cut for time):**
- Redis for refresh tokens (plain JWT used instead)
- Email notifications (skipped for demo)
- File upload and parsing (text-only submissions for MVP)
- Exponential retry (single attempt)

**Build order:** Foundation → Admin/Company flow → Student flow → AI Pipeline → Polish

This roadmap was then used as a live tracking document throughout the build, with each completed phase checked off.

---

### Phase 5: Implementation (4 Phases)

#### Phase 1 — Foundation
- MERN project scaffold (monorepo with `server/` and `client/`)
- All 7 Mongoose models with correct indexes
- JWT auth with ESM imports throughout (Kiro converted all `require()` to `import` on request)
- Role middleware (requireRole, requireApproved)
- Token blacklist for logout

#### Phase 2 — Admin + Company Flow  
- Company profile management
- Task creation with rubric builder (weight validation)
- Task publish workflow (Draft → Open)
- Admin dashboard with approve/reject
- Company dashboard with draft management and edit capability

#### Phase 3 — Student Flow
- Task discovery with category filter (fixed category enum)
- Registration window enforcement (server-side, not just frontend)
- One-time text submission
- Student dashboard with submission status tracking

#### Phase 4 — AI Evaluation + Skill Passport
- GroqProvider implementation (switched from OpenAI to Groq for free tier)
- Provider-agnostic abstraction (AIProvider base class)
- Evaluator service with sequential processing to avoid rate limits
- Passport service with nanoid generation
- Task scheduler (node-cron every minute + catch-up on startup)
- Public passport endpoint with visibility toggle

---

### Phase 6: Design System and UI

After all backend features were functional, Kiro designed and implemented a complete **dark-mode design system** from scratch:

- Color palette: `surface` layers (GitHub-style depth) + indigo/violet accent
- Inter font via Google Fonts
- Custom Tailwind config with semantic color tokens
- Component library in CSS: `.btn`, `.card`, `.badge`, `.alert`, `.input-field`, `.empty-state`, `.table-base`, `.skeleton`, `.score-bar`
- Animation keyframes: fade-in-up, scale-in, pulse-slow (for Evaluating badge), shimmer (for skeleton loaders)
- Lucide icons throughout — no emoji logos

**UI pages rebuilt:**
- Split-panel auth pages (no navbar on login/register)
- Dashboards with skeleton card loaders
- Task creation: two-column sticky rubric builder with live weight progress bar
- Task detail: collapsible criteria with expand/collapse
- Submit task: split layout with task context sidebar + confirmation checkbox
- Profile pages: view card → edit toggle (no separate edit page)
- Skill Passport: SVG score ring with animated fill
- My Passports portfolio with PDF export

---

### Phase 7: Architecture Refactor (Phase 3)

After the UI was complete, Kiro refactored the entire frontend to a clean architecture:

**API service layer:** 7 typed API modules (`auth.api.js`, `tasks.api.js`, etc.) — no raw URLs in components

**Custom hooks:** 7 hook files (`useTasks`, `useSubmissions`, `useRegistrations`, `useProfile`, `usePassport`, `useAdmin`, `useToast`) — all TanStack Query boilerplate encapsulated

**Global Toast Context:** Single toast renderer at app root, any component calls `toast.success()` / `toast.error()`

**Error Boundary:** React class component wrapping the entire app — dark-mode friendly crash screen

**404 page:** Role-aware routing back to the correct dashboard

---

### The Development Roadmap (Reference)

This is the exact implementation roadmap Kiro produced and then executed against:

```
Phase 1 — Foundation (2 hours)
  1. Project scaffold: monorepo, server/ + client/
  2. MongoDB + User model
  3. Auth endpoints: register, login, logout
  4. Auth middleware: verifyToken, roleGuard
  5. React: login + register pages
  6. Auth context + protected route wrapper

Phase 2 — Admin + Company Flow (2 hours)
  7. CompanyProfile model + GET/PUT endpoints
  8. Admin endpoints: stats, companies, approve/reject
  9. Admin dashboard page
  10. Company profile setup page
  11. Task model + task creation (POST /tasks → Draft)
  12. Task publish endpoint (Draft → Open)
  13. Company dashboard + task creation form with rubric builder

Phase 3 — Student Flow (2 hours)
  14. StudentProfile model + endpoints
  15. Registration model + POST /registrations
  16. GET /tasks (discovery) + GET /tasks/:id
  17. Student task discovery + task detail pages
  18. Register button logic (disabled if not registered)
  19. Submission model + POST /submissions (text only)
  20. Submission form page
  21. GET /registrations/my
  22. Student dashboard (tasks + status badges)

Phase 4 — AI Evaluation + Skill Passport (3 hours)
  23. file.service.js (text extraction)
  24. AIProvider interface + GroqProvider implementation
  25. evaluator.service.js (prompt, call AI, parse, weighted score)
  26. SkillPassport model + passport.service.js (nanoid)
  27. Task_Scheduler (cron + catch-up on startup)
  28. GET /passport/:nanoid endpoint (public)
  29. Skill Passport page (public, no auth)
  30. Leaderboard + stats endpoints
  31. Company results page (top 10 + stats)
  32. Student dashboard: passport link when evaluated

Phase 5 — Polish (1 hour)
  33. Loading states + error messages
  34. Empty states with CTA links
  35. Category filter on task discovery
  36. Status badges (color-coded)
  37. Responsive layout
  38. Admin seed script
  39. Demo run-through + fixes
```

**Demo script Kiro produced:**
1. Register as company → pending approval message
2. Login as admin → approve company
3. Login as company → complete profile → create task with rubric → publish
4. Register as student → browse tasks → register → submit text
5. Manually set `registrationDeadline` to past in MongoDB
6. Restart server → catch-up runs → task → `In Progress`
7. Set `submissionDeadline` to past → restart → task → `Evaluating` → `Completed`
8. Open `/passport/:nanoid` — shareable Skill Passport
9. Go to My Passports → Download Portfolio PDF
10. Company views leaderboard → top 10 ranked students

---

### Key Observations on Using Kiro Effectively

**1. Front-load the thinking.** The PRD + design phases took ~30% of the total conversation before any code was written. This prevented costly rewrites. The rubric weight validation, task state machine, and AI evaluation retry logic were all designed on paper first.

**2. Treat Kiro as a co-founder, not a code monkey.** Kiro was asked to challenge decisions, suggest better approaches, and identify risks — not just implement what was described. This led to changes like switching from Google OAuth to simple JWT (simpler), cutting Redis for the hackathon (faster), and using Groq instead of OpenAI (free tier).

**3. Scope management is critical.** The roadmap explicitly separated "core" from "postponed" features. Without this, a hackathon project tries to build everything and finishes nothing.

**4. Ask approval before coding.** For every non-trivial UI change, Kiro presented a proposal with specific design decisions listed — and waited for approval before writing code. This prevented rework and kept the direction intentional.

**5. Architecture refactoring is a first-class activity.** Phase 3 was purely a refactor — no new features. Moving from inline API calls to a typed service layer + custom hooks made the codebase maintainable and consistent. Kiro treated this as a priority, not an afterthought.

*5. Kiro Usage Proof*
[1st step in kiro for effective usage requiremt](Screenshots/kiro1.png)

[Q/A with kiro so that we can understand project better](Screenshots/Kiro2.png)

[Technical design](Screenshots/kiro3.png)
[SkillForge AI — Hackathon MVP Roadmap](Screenshots/kiro4.png)

---

*Built with [Kiro](https://kiro.dev) — the AI development environment.*
wh