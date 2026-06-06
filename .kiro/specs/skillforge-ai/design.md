# Technical Design Document — SkillForge AI MVP

## Overview

SkillForge AI is a single-codebase MERN application that connects companies posting real business tasks with students who submit solutions for AI-based evaluation. The system generates verifiable Skill Passports per submission. The MVP is built as one React SPA with role-based routing served by a Node.js/Express REST API backed by MongoDB Atlas, with OpenAI GPT-4o handling rubric-based scoring.

---

## Architecture

### Stack Summary

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router v6, TanStack Query, Axios, Tailwind CSS |
| Backend | Node.js 20, Express 5, Mongoose 8 |
| Database | MongoDB Atlas |
| Cache / Token Store | Redis (refresh token storage with TTL) |
| AI | OpenAI GPT-4o (text + vision) |
| File Storage | Cloudinary |
| Email | Nodemailer + Gmail SMTP |
| Scheduling | node-cron (server-side) |
| Auth | JWT (24h access token) + Refresh Token (7d, Redis-backed, httpOnly cookie) |

---

## 1. Technical Architecture Details

### Overview

SkillForge AI is a single-codebase MERN application split into two top-level packages:
- `server/` — Node.js + Express REST API
- `client/` — React SPA (Vite)

Both packages share a monorepo root. No separate frontend deployments — one React app handles all three roles (Student, Company, Admin) via role-based routing.

---

### 1.1 Frontend Architecture

**Stack:** React 18, Vite, React Router v6, TanStack Query (React Query), Axios, Tailwind CSS

**Role-Based Routing Pattern:**
```
/                        → Public landing page
/login                   → Login page
/register                → Register page (role selector)
/tasks                   → Public task discovery (students must be logged in)
/passport/:nanoid        → Public Skill Passport (no auth required)

/student/*               → Protected: role=student, status=active
  /student/dashboard     → Registered tasks + statuses (infinite scroll)
  /student/tasks         → Browse open tasks
  /student/tasks/:id     → Task detail + register button
  /student/submit/:id    → Submission form
  /student/profile       → Profile management

/company/*               → Protected: role=company, status=active
  /company/dashboard     → Published tasks overview
  /company/drafts        → Draft tasks list
  /company/tasks/new     → Create task
  /company/tasks/:id/edit → Edit draft task
  /company/tasks/:id/results → Leaderboard + submissions view

/admin/*                 → Protected: role=admin
  /admin/dashboard       → Stats + pending companies
  /admin/companies       → All companies (approve/reject)
  /admin/tasks           → All tasks
  /admin/submissions     → All submissions
```

**State Management:**
- Server state: TanStack Query (caching, infinite scroll, pagination)
- Auth state: React Context + localStorage (access token) + httpOnly cookie (refresh token)
- Forms: React Hook Form + Zod validation

**Infinite Scroll (Student Dashboard):**
TanStack Query `useInfiniteQuery` with cursor-based pagination. Each page fetches 10 items. Intersection Observer triggers next page fetch when sentinel div enters viewport.

**Token Refresh Flow:**
Axios request interceptor checks if access token is expired before each request. If expired, silently calls `POST /api/auth/refresh` using the httpOnly refresh token cookie. The server validates the token against Redis (`GET refresh:<userId>`), and if valid, issues a new access token and resets the Redis TTL to 7 days. On failure (refresh token missing or expired in Redis), redirects to `/login`.

---

### 1.2 Backend Architecture

**Stack:** Node.js 20, Express 5, Mongoose 8, node-cron, Multer, pdf-parse, mammoth, nanoid, bcryptjs, jsonwebtoken, nodemailer, ioredis

**Folder Structure:**
```
server/
├── config/
│   ├── db.js              # MongoDB connection
│   ├── redis.js           # ioredis client init
│   ├── cloudinary.js      # Cloudinary SDK init
│   └── mailer.js          # Nodemailer Gmail SMTP transporter
├── middleware/
│   ├── auth.js            # JWT verification middleware
│   ├── roles.js           # Role + approval status guard
│   └── upload.js          # Multer memory storage config
├── models/
│   ├── User.js
│   ├── CompanyProfile.js
│   ├── StudentProfile.js
│   ├── Task.js
│   ├── Registration.js
│   ├── Submission.js
│   └── SkillPassport.js
├── routes/
│   ├── auth.routes.js
│   ├── company.routes.js
│   ├── student.routes.js
│   ├── task.routes.js
│   ├── submission.routes.js
│   ├── passport.routes.js
│   └── admin.routes.js
├── services/
│   ├── ai/
│   │   ├── AIProvider.interface.js   # Abstract interface
│   │   ├── OpenAIProvider.js         # GPT-4o implementation
│   │   └── evaluator.service.js      # Orchestration + retry logic
│   ├── file.service.js               # pdf-parse / mammoth / image prep
│   ├── passport.service.js           # Skill Passport generation
│   └── mailer.service.js             # Email send helpers
├── scheduler/
│   └── taskScheduler.js              # node-cron + catch-up logic
├── controllers/
│   ├── auth.controller.js
│   ├── company.controller.js
│   ├── student.controller.js
│   ├── task.controller.js
│   ├── submission.controller.js
│   ├── passport.controller.js
│   └── admin.controller.js
└── app.js                            # Express app setup + route mount
└── server.js                         # HTTP server start + scheduler init
```

**Middleware Stack (per request):**
```
Request → CORS → JSON body parser → Rate limiter → Route
  → auth middleware (verify JWT)
  → roles middleware (check role + approval status)
  → controller
  → Response
```

---

### 1.3 Database Architecture

**Database:** MongoDB Atlas (free tier M0 for hackathon)

**Connection:** Mongoose with connection pooling. Single connection string in `.env`.

**Collections:**
- `users` — auth credentials + role + approval status
- `companyprofiles` — company display info
- `studentprofiles` — student display info
- `tasks` — task definitions + embedded rubric criteria
- `registrations` — student ↔ task enrollment records
- `submissions` — student solutions + file URLs + extracted text
- `skillpassports` — evaluation results + nanoid + visibility

**Indexes:**
- `users.email` — unique index
- `tasks.status` + `tasks.registrationDeadline` — compound (Task_Scheduler queries)
- `tasks.status` + `tasks.submissionDeadline` — compound (Task_Scheduler queries)
- `tasks.category` — single field (task discovery filter)
- `registrations.studentId` + `registrations.taskId` — compound unique
- `submissions.taskId` + `submissions.studentId` — compound unique
- `skillpassports.nanoid` — unique index
- `skillpassports.submissionId` — unique index

---

### 1.4 AI Evaluation Flow

```
Task deadline passes
        ↓
Task_Scheduler sets task.status = "Evaluating"
        ↓
evaluator.service.js receives taskId
        ↓
Fetch all submissions for taskId
        ↓
For each submission (processed sequentially to avoid rate limits):
  │
  ├── file.service.js processes attachment:
  │     PDF  → pdf-parse  → extracted text string
  │     DOCX → mammoth    → extracted text string
  │     PNG/JPG → keep Cloudinary URL as image_url
  │     none → text only
  │
  ├── Build OpenAI message payload:
  │     system: rubric evaluation instructions
  │     user:   task description + rubric JSON + submission content
  │             (if image: add image_url content block)
  │
  ├── Call OpenAIProvider.evaluate(payload)
  │     → structured JSON response (criterion scores + justifications + feedback)
  │
  ├── Validate response:
  │     all scores in [0,10]? → proceed
  │     malformed?            → retry (max 3, backoff 2s/4s/8s)
  │     3 retries failed?     → mark submission.evaluationStatus = "failed"
  │
  ├── Calculate Weighted_Score:
  │     sum(score_i × weight_i / 100) — stored as full float
  │
  └── Create SkillPassport document with nanoid
        → set submission.evaluationStatus = "completed"

All submissions processed?
        ↓
Set task.status = "Completed"
```

**AI Provider Abstraction:**
```javascript
// AIProvider.interface.js
class AIProvider {
  async evaluate({ taskDescription, rubric, textContent, imageUrl }) {
    throw new Error('Not implemented');
  }
}

// OpenAIProvider.js extends AIProvider
// Future: AnthropicProvider.js, GeminiProvider.js
```

The `evaluator.service.js` only depends on the `AIProvider` interface. Swapping providers is a config change.

---

### 1.5 Task Scheduler Architecture

```javascript
// server.js startup sequence:
1. Connect to MongoDB
2. Connect to Redis
3. Run catchUpTransitions()   ← executes all missed transitions immediately
4. Start Express server
5. Start node-cron job (every minute)

// catchUpTransitions():
- Query: Open tasks where registrationDeadline < now  → transition to In Progress
- Query: In Progress tasks where submissionDeadline < now → transition to Evaluating
- Query: Evaluating tasks with all submissions resolved → transition to Completed
```

This ensures no transition is permanently missed regardless of server downtime duration.

---

### 1.6 External Services

| Service | Purpose | SDK/Library |
|---|---|---|
| MongoDB Atlas | Primary database | mongoose |
| Redis | Refresh token store (TTL-backed) | ioredis |
| Cloudinary | File + image storage | cloudinary v2 |
| OpenAI API | GPT-4o evaluation + vision | openai (official SDK) |
| Gmail SMTP | Transactional email | nodemailer |

All credentials stored in `.env`, never committed to version control.

## Components and Interfaces

### Backend Service Interfaces

#### AIProvider Interface
```javascript
// services/ai/AIProvider.interface.js
class AIProvider {
  /**
   * Evaluate a student submission against a rubric.
   * @param {object} payload
   * @param {string} payload.taskDescription
   * @param {Array}  payload.rubric  — [{ name, description, weight }]
   * @param {string|null} payload.textContent
   * @param {string|null} payload.imageUrl   — Cloudinary URL for PNG/JPG
   * @returns {Promise<EvaluationResult>}
   */
  async evaluate({ taskDescription, rubric, textContent, imageUrl }) {
    throw new Error('Not implemented');
  }
}

// EvaluationResult shape:
// {
//   criterionScores: [{ criterionName, score, justification }],
//   feedback: string   (2–4 sentences)
// }
```

Implemented by `OpenAIProvider.js`. Future providers (Anthropic, Gemini) extend the same interface. `evaluator.service.js` only depends on this interface — swapping providers is a config change.

#### File_Processor Interface
```javascript
// services/file.service.js
async function processFile(buffer, mimeType) {
  // PDF  → pdf-parse  → { type: 'text', content: string }
  // DOCX → mammoth    → { type: 'text', content: string }
  // PNG/JPG → upload to Cloudinary → { type: 'image', imageUrl: string }
}
```

#### Task_Scheduler
```javascript
// scheduler/taskScheduler.js
function startScheduler() {
  catchUpTransitions();          // run immediately on startup
  cron.schedule('* * * * *', runTransitions);  // then every minute
}

async function runTransitions() {
  // 1. Open → In Progress  (registrationDeadline < now)
  // 2. In Progress → Evaluating  (submissionDeadline < now, submissions exist)
  // 3. In Progress → Completed   (submissionDeadline < now, no submissions)
}
```

---

## 2. System Design Diagram (Text Form)

```
┌─────────────────────────────────────────────────────────┐
│                      CLIENT LAYER                        │
│                                                         │
│  React SPA (Vite)                                       │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐              │
│  │ Student  │  │ Company  │  │  Admin   │              │
│  │  Portal  │  │Dashboard │  │  Panel   │              │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘              │
│       │              │              │                   │
│       └──────────────┴──────────────┘                   │
│                      │                                  │
│              Axios + TanStack Query                      │
│              (access token in memory,                    │
│               refresh token in httpOnly cookie)          │
└──────────────────────┬──────────────────────────────────┘
                       │ HTTPS REST
┌──────────────────────▼──────────────────────────────────┐
│                    API LAYER (Express)                   │
│                                                         │
│  ┌─────────┐  ┌──────────┐  ┌──────────┐  ┌─────────┐  │
│  │  Auth   │  │  Tasks   │  │Submission│  │Passport │  │
│  │ Routes  │  │  Routes  │  │  Routes  │  │ Routes  │  │
│  └────┬────┘  └────┬─────┘  └────┬─────┘  └────┬────┘  │
│       │             │              │              │      │
│  ┌────▼─────────────▼──────────────▼──────────────▼───┐ │
│  │              Middleware Chain                       │ │
│  │   JWT Auth → Role Guard → Controller               │ │
│  └─────────────────────────────────────────────────────┘ │
│                                                         │
│  ┌─────────────────────────────────────────────────────┐ │
│  │              Service Layer                          │ │
│  │  file.service  evaluator.service  passport.service  │ │
│  │  mailer.service                                     │ │
│  └─────────────────────────────────────────────────────┘ │
│                                                         │
│  ┌─────────────────────────────────────────────────────┐ │
│  │           Task_Scheduler (node-cron)                │ │
│  │    Runs every 60s + catch-up on server start        │ │
│  └─────────────────────────────────────────────────────┘ │
└─────────────┬──────────────────┬───────────────┬─────────┘
              │                  │               │
┌─────────────▼───┐  ┌───────────▼──┐  ┌────────▼────────┐
│  MongoDB Atlas  │  │  Cloudinary  │  │   OpenAI API    │
│                 │  │  (files +    │  │   GPT-4o        │
│  6 collections  │  │   images)    │  │   (text+vision) │
└─────────────────┘  └──────────────┘  └─────────────────┘
                                               │
                                    ┌──────────▼──────────┐
                                    │    Gmail SMTP        │
                                    │  (via Nodemailer)    │
                                    └─────────────────────┘
```

**Data Flow — Submission Evaluation:**
```
Student submits file
       ↓
Multer buffers file in memory
       ↓
file.service.js extracts text (PDF/DOCX) or flags as image (PNG/JPG)
       ↓
File uploaded to Cloudinary → URL stored on Submission
       ↓
submission.evaluationStatus = "pending"
       ↓
[at submission deadline] Task_Scheduler triggers evaluator.service.js
       ↓
evaluator sends payload to OpenAIProvider
       ↓
OpenAI returns structured JSON scores
       ↓
Weighted_Score calculated + SkillPassport created with nanoid
       ↓
submission.evaluationStatus = "completed"
       ↓
task.status = "Completed" (when all submissions resolved)
```

---

## 3. API Design

Base URL: `/api`

All protected routes require `Authorization: Bearer <accessToken>` header.
Refresh token is stored in an httpOnly cookie named `refreshToken`.

---

### 3.1 Auth Routes

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | None | Register student or company |
| POST | `/auth/login` | None | Login, returns access + refresh tokens |
| POST | `/auth/refresh` | Cookie | Exchange refresh token for new access token |
| POST | `/auth/logout` | Bearer | Clear refresh token cookie |

**POST /auth/register**
```json
// Request
{
  "email": "user@example.com",
  "password": "securepass123",
  "role": "student" | "company"
}

// Response 201 (student)
{
  "accessToken": "eyJ...",
  "user": { "id": "...", "email": "...", "role": "student" }
}

// Response 201 (company)
{
  "message": "Registration submitted. Awaiting admin approval."
}
```

**POST /auth/login**
```json
// Request
{ "email": "user@example.com", "password": "securepass123" }

// Response 200
{
  "accessToken": "eyJ...",
  "user": { "id": "...", "email": "...", "role": "student" | "company" | "admin" }
}
// httpOnly cookie: refreshToken=<token>; HttpOnly; Secure; SameSite=Strict; Max-Age=604800
```

**POST /auth/refresh**
```json
// No body — reads refreshToken cookie automatically

// Response 200
{ "accessToken": "eyJ..." }
```

---

### 3.2 Profile Routes

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/profile/company` | Company | Get own company profile |
| PUT | `/profile/company` | Company | Update company profile |
| POST | `/profile/company/logo` | Company | Upload company logo |
| GET | `/profile/student` | Student | Get own student profile |
| PUT | `/profile/student` | Student | Update student profile |
| POST | `/profile/student/photo` | Student | Upload profile photo |

**PUT /profile/company**
```json
// Request
{
  "name": "Acme Corp",
  "industry": "Technology",
  "description": "We build great products.",
  "website": "https://acme.com"
}

// Response 200
{ "message": "Profile updated", "profile": { ... } }
```

---

### 3.3 Task Routes

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/tasks` | Company | Create task (saved as Draft) |
| PUT | `/tasks/:id` | Company | Update draft task |
| POST | `/tasks/:id/publish` | Company | Publish draft → Open |
| DELETE | `/tasks/:id` | Company | Delete draft task only |
| GET | `/tasks` | Student | Browse open tasks (filter + sort) |
| GET | `/tasks/:id` | Student | Get task detail (criteria names, no weights) |
| GET | `/company/tasks` | Company | Get all own tasks (all statuses) |
| GET | `/company/tasks/drafts` | Company | Get draft tasks only |
| GET | `/company/tasks/:id` | Company | Get own task detail (full rubric) |

**POST /tasks**
```json
// Request
{
  "title": "Build a REST API",
  "description": "Create a Node.js REST API with...",
  "category": "Web Development",
  "submissionType": "both",
  "registrationDeadline": "2026-06-10T23:59:00Z",
  "submissionDeadline": "2026-06-15T23:59:00Z",
  "rubric": [
    { "name": "Code Quality", "description": "Clean, readable code", "weight": 40 },
    { "name": "Functionality", "description": "All endpoints work correctly", "weight": 60 }
  ]
}

// Response 201
{ "message": "Task saved as draft", "task": { "id": "...", "status": "Draft", ... } }
```

**GET /tasks** (Student — task discovery)
```
Query params:
  category=Web Development   (optional, Fixed_Category filter)
  page=1                     (default 1)
  limit=12                   (default 12)

Response 200:
{
  "tasks": [
    {
      "id": "...",
      "title": "...",
      "category": "Web Development",
      "company": { "name": "Acme Corp", "logoUrl": "..." },
      "registrationDeadline": "...",
      "submissionDeadline": "...",
      "submissionType": "both"
    }
  ],
  "total": 45,
  "page": 1,
  "totalPages": 4
}
```

---

### 3.4 Registration Routes

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/registrations` | Student | Register for a task |
| GET | `/registrations/my` | Student | Get student's registered tasks (paginated, cursor-based for infinite scroll) |

**POST /registrations**
```json
// Request
{ "taskId": "abc123" }

// Response 201
{ "message": "Successfully registered", "registration": { ... } }

// Response 400 (past deadline)
{ "error": "Registration deadline has passed" }

// Response 409 (duplicate)
{ "error": "You are already registered for this task" }
```

**GET /registrations/my** (infinite scroll)
```
Query params:
  cursor=<lastItemId>   (optional, for pagination)
  limit=10              (default 10)

Response 200:
{
  "registrations": [
    {
      "task": { "id": "...", "title": "...", "status": "In Progress", "company": "Acme Corp" },
      "submissionStatus": "Not Submitted" | "Submitted" | "Evaluating" | "Evaluated" | "Evaluation Failed",
      "passportUrl": "/passport/abc21chars" | null
    }
  ],
  "nextCursor": "<lastItemId>" | null,
  "hasMore": true | false
}
```

---

### 3.5 Submission Routes

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/submissions` | Student | Submit solution (multipart/form-data) |
| GET | `/submissions/task/:taskId` | Company | Get all submissions for a task (paginated) |
| GET | `/submissions/task/:taskId/leaderboard` | Company | Get top 10 leaderboard |
| GET | `/submissions/task/:taskId/stats` | Company | Get registration + submission counts |

**POST /submissions** (multipart/form-data)
```
Fields:
  taskId: string (required)
  textContent: string (optional, max 10,000 chars)
  file: File (optional, PDF/DOCX/PNG/JPG, max 10MB)

Response 201:
{ "message": "Submission received", "submission": { "id": "...", "status": "Submitted" } }
```

**GET /submissions/task/:taskId** (Company — paginated)
```
Query params:
  page=1
  limit=20

Response 200:
{
  "submissions": [
    {
      "id": "...",
      "student": { "name": "Jane Doe" },
      "submittedAt": "...",
      "evaluationStatus": "completed",
      "weightedScore": 7.85,
      "criterionScores": [
        { "criterionName": "Code Quality", "score": 8.5, "justification": "..." }
      ],
      "feedback": "Overall strong submission..."
    }
  ],
  "total": 82,
  "page": 1,
  "totalPages": 5
}
```

**GET /submissions/task/:taskId/leaderboard**
```json
// Response 200
{
  "leaderboard": [
    {
      "rank": 1,
      "student": { "name": "Jane Doe" },
      "weightedScore": 9.24,
      "passportUrl": "/passport/abc21nanoidchars"
    }
  ]
}
// Max 10 entries, sorted by raw weightedScore DESC, ties broken by submittedAt ASC
```

---

### 3.6 Skill Passport Routes

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/passport/:nanoid` | None | Get public passport (404 if private) |
| PATCH | `/passport/:nanoid/visibility` | Student (owner) | Toggle public/private |
| GET | `/passport/my` | Student | Get all own passports |

**PATCH /passport/:nanoid/visibility**
```json
// Request
{ "visibility": "private" | "public" }

// Response 200
{ "message": "Passport visibility updated", "visibility": "private" }
```

---

### 3.7 Admin Routes

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/admin/stats` | Admin | Platform-wide counts |
| GET | `/admin/companies` | Admin | All companies (paginated, filterable) |
| PATCH | `/admin/companies/:id/approve` | Admin | Approve company |
| PATCH | `/admin/companies/:id/reject` | Admin | Reject company with reason |
| GET | `/admin/tasks` | Admin | All tasks (paginated) |
| GET | `/admin/submissions` | Admin | All submissions (paginated) |

**PATCH /admin/companies/:id/reject**
```json
// Request
{ "reason": "Unable to verify company legitimacy." }

// Response 200
{ "message": "Company rejected", "company": { "id": "...", "approvalStatus": "rejected" } }
```

**GET /admin/stats**
```json
// Response 200
{
  "companies": { "total": 24, "pending": 3, "approved": 19, "rejected": 2 },
  "students": 150,
  "tasks": 41,
  "submissions": 312
}
```

---

## Data Models

### 4.1 User

```javascript
// models/User.js
{
  _id: ObjectId,
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: 254
  },
  passwordHash: {
    type: String,
    required: true          // bcryptjs hash, rounds: 12
  },
  role: {
    type: String,
    enum: ['student', 'company', 'admin'],
    required: true
  },
  approvalStatus: {
    type: String,
    enum: ['active', 'pending', 'rejected'],
    default: function() {
      return this.role === 'company' ? 'pending' : 'active';
    }
  },
  rejectionReason: {
    type: String,
    maxlength: 500,
    default: null
  },
  refreshTokenHash: {
    type: String,
    default: null             // NOT USED — refresh tokens stored in Redis, not MongoDB
  },
  refreshTokenExpiresAt: {
    type: Date,
    default: null             // NOT USED — TTL managed by Redis
  },
  createdAt: Date,
  updatedAt: Date
}

// Indexes: email (unique)
```

---

### 4.2 CompanyProfile

```javascript
// models/CompanyProfile.js
{
  _id: ObjectId,
  userId: {
    type: ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 100
  },
  industry: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 100
  },
  description: {
    type: String,
    required: true,
    minlength: 1,
    maxlength: 1000
  },
  logoUrl: {
    type: String,
    default: null             // Cloudinary URL
  },
  website: {
    type: String,
    default: null,
    validate: {
      validator: (v) => !v || /^https?:\/\//.test(v),
      message: 'Website must begin with http:// or https://'
    }
  },
  isProfileComplete: {
    type: Boolean,
    default: false            // true when name + industry + description all set
  },
  createdAt: Date,
  updatedAt: Date
}
```

---

### 4.3 StudentProfile

```javascript
// models/StudentProfile.js
{
  _id: ObjectId,
  userId: {
    type: ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  fullName: {
    type: String,
    trim: true,
    minlength: 1,
    maxlength: 100,
    default: null
  },
  photoUrl: {
    type: String,
    default: null             // Cloudinary URL
  },
  bio: {
    type: String,
    maxlength: 500,
    default: null
  },
  fieldOfInterest: {
    type: String,
    maxlength: 100,
    default: null
  },
  createdAt: Date,
  updatedAt: Date
}
```

---

### 4.4 Task

```javascript
// models/Task.js

const CriterionSchema = new Schema({
  name: {
    type: String,
    required: true,
    minlength: 1,
    maxlength: 200
  },
  description: {
    type: String,
    required: true,
    minlength: 1,
    maxlength: 1000
  },
  weight: {
    type: Number,
    required: true,
    min: 1,
    max: 100,
    validate: {
      validator: Number.isInteger,
      message: 'Weight must be a whole number'
    }
  }
}, { _id: true });

const TaskSchema = new Schema({
  _id: ObjectId,
  companyId: {
    type: ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 200
  },
  description: {
    type: String,
    required: true,
    minlength: 1,
    maxlength: 5000
  },
  category: {
    type: String,
    required: true,
    enum: [
      'Web Development', 'Mobile Development', 'Data Science',
      'Design', 'Teaching', 'Marketing', 'Writing',
      'Finance', 'Engineering', 'Other'
    ]
  },
  submissionType: {
    type: String,
    required: true,
    enum: ['text', 'file', 'both']
  },
  status: {
    type: String,
    enum: ['Draft', 'Open', 'In Progress', 'Evaluating', 'Completed'],
    default: 'Draft'
  },
  registrationDeadline: {
    type: Date,
    required: true
  },
  submissionDeadline: {
    type: Date,
    required: true
  },
  rubric: {
    type: [CriterionSchema],
    validate: [
      {
        validator: (arr) => arr.length >= 1 && arr.length <= 10,
        message: 'Rubric must have between 1 and 10 criteria'
      },
      {
        validator: (arr) => arr.reduce((sum, c) => sum + c.weight, 0) === 100,
        message: 'Criterion weights must sum to 100'
      }
    ]
  },
  createdAt: Date,
  updatedAt: Date
});

// Indexes:
// { status: 1, registrationDeadline: 1 }  — scheduler query
// { status: 1, submissionDeadline: 1 }    — scheduler query
// { category: 1 }                          — discovery filter
// { companyId: 1, status: 1 }             — company dashboard
```

---

### 4.5 Registration

```javascript
// models/Registration.js
{
  _id: ObjectId,
  studentId: {
    type: ObjectId,
    ref: 'User',
    required: true
  },
  taskId: {
    type: ObjectId,
    ref: 'Task',
    required: true
  },
  registeredAt: {
    type: Date,
    default: Date.now
  }
}

// Indexes:
// { studentId: 1, taskId: 1 }  — compound unique (prevents duplicate registration)
```

---

### 4.6 Submission

```javascript
// models/Submission.js
{
  _id: ObjectId,
  studentId: {
    type: ObjectId,
    ref: 'User',
    required: true
  },
  taskId: {
    type: ObjectId,
    ref: 'Task',
    required: true
  },
  textContent: {
    type: String,
    maxlength: 10000,
    default: null
  },
  fileUrl: {
    type: String,               // Cloudinary URL
    default: null
  },
  fileType: {
    type: String,
    enum: ['pdf', 'docx', 'png', 'jpg', null],
    default: null
  },
  extractedText: {
    type: String,               // Populated by File_Processor for PDF/DOCX
    default: null
  },
  submittedAt: {
    type: Date,
    default: Date.now
  },
  evaluationStatus: {
    type: String,
    enum: ['pending', 'evaluating', 'completed', 'failed'],
    default: 'pending'
  },
  evaluationFailureReason: {
    type: String,               // 'api_error' | 'malformed_response' | 'empty_submission'
    default: null
  },
  retryCount: {
    type: Number,
    default: 0,
    max: 3
  },
  createdAt: Date,
  updatedAt: Date
}

// Indexes:
// { studentId: 1, taskId: 1 }  — compound unique (one submission per student per task)
// { taskId: 1, evaluationStatus: 1 }  — evaluator query
```

---

### 4.7 SkillPassport

```javascript
// models/SkillPassport.js
{
  _id: ObjectId,
  nanoid: {
    type: String,
    required: true,
    unique: true,
    length: 21                  // nanoid default
  },
  submissionId: {
    type: ObjectId,
    ref: 'Submission',
    required: true,
    unique: true                // one passport per submission
  },
  studentId: {
    type: ObjectId,
    ref: 'User',
    required: true
  },
  taskId: {
    type: ObjectId,
    ref: 'Task',
    required: true
  },

  // Denormalized snapshot — preserved even if task/student data changes
  snapshot: {
    studentName: String,
    taskTitle: String,
    companyName: String,
    taskCategory: String,
    submissionDate: Date,
    evaluationDate: Date
  },

  criterionResults: [
    {
      criterionName: String,
      score: Number,            // full-precision float, display rounds to 1dp
      justification: String     // max 500 chars
    }
  ],
  weightedScore: {
    type: Number,               // full-precision float, display rounds to 2dp
    required: true
  },
  feedback: {
    type: String,               // 2–4 sentence AI summary
    required: true
  },
  visibility: {
    type: String,
    enum: ['public', 'private'],
    default: 'public'
  },
  generatedAt: {
    type: Date,
    default: Date.now
  }
}

// Indexes:
// { nanoid: 1 }         — unique, public URL lookup
// { studentId: 1 }      — "my passports" query
// { submissionId: 1 }   — unique
```

---

## 5. Environment Variables

```env
# Server
PORT=5000
NODE_ENV=development

# MongoDB
MONGODB_URI=mongodb+srv://...

# Redis
REDIS_URL=redis://localhost:6379   # or Redis Cloud URL in production

# JWT
JWT_ACCESS_SECRET=<random-256-bit-hex>
JWT_REFRESH_SECRET=<random-256-bit-hex>
JWT_ACCESS_EXPIRES_IN=24h
JWT_REFRESH_EXPIRES_IN=7d

# Cloudinary
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...

# OpenAI
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o

# Nodemailer Gmail SMTP
GMAIL_USER=your-app@gmail.com
GMAIL_APP_PASSWORD=...        # Gmail App Password (not account password)

# Admin Seed
ADMIN_EMAIL=admin@skillforge.ai
ADMIN_PASSWORD=...
```

---

## 6. Key Design Decisions

| Decision | Choice | Reason |
|---|---|---|
| Rubric stored embedded in Task | Embedded array | Rubric never queried independently; embedding keeps Task atomic and fast |
| SkillPassport stores denormalized snapshot | Yes | Passport must remain accurate even if student renames or task is edited |
| Refresh token stored in Redis | ioredis, key: `refresh:<userId>`, TTL: 7d | Fast O(1) lookup, built-in TTL expiry, instant revocation on logout by DEL key — no DB query needed |
| Weighted_Score stored as full float | Yes | Leaderboard sorting uses raw value; display rounding is UI responsibility |
| AI evaluation sequential per task | Yes | Avoids OpenAI rate limit errors from concurrent requests |
| File text extracted server-side before AI call | Yes | GPT-4o text window is more reliable and cheaper than vision for documents |
| Passport nanoid immutable after generation | Yes | External links (LinkedIn, resume) must remain stable |
| Category as fixed enum | Yes | Enables reliable filtering; no fuzzy matching needed |

---

## Correctness Properties

These invariants must hold at all times:

### Property 1: One submission per student per task
Enforced by a compound unique index on `{ studentId, taskId }` in the Submission collection. The application layer also validates before inserting.
**Validates: Requirements 8.4**

### Property 2: Rubric weights always sum to 100
Enforced by a Mongoose schema-level validator on `Task.rubric` before any save. The API also validates on task creation and update.
**Validates: Requirements 5.4**

### Property 3: Weighted_Score formula is deterministic
Calculated server-side only in `evaluator.service.js` using raw criterion scores and weights from the same Task document. Never recalculated client-side.
**Validates: Requirements 10.5**

### Property 4: Passport nanoid is immutable
The `nanoid` field on `SkillPassport` is set once at creation. No update path exposes this field. Public URLs are permanently stable.
**Validates: Requirements 11.3**

### Property 5: Task status only moves forward
Status transitions are: Draft → Open → In Progress → Evaluating → Completed. No backward transitions exist. The scheduler and evaluator service both check current status before applying a transition.
**Validates: Requirements 6.1, 6.2, 6.4**

### Property 6: Deadline enforcement is server-side only
All deadline comparisons use `Date.now()` on the server. Client-submitted values are never trusted for enforcement decisions.
**Validates: Requirements 6.7**

### Property 7: Refresh token is stored in Redis with TTL
On login, the refresh token is stored in Redis with key `refresh:<userId>` and a TTL of 7 days. On refresh, the server does `GET refresh:<userId>` and compares. On logout, the server calls `DEL refresh:<userId>` for immediate revocation. MongoDB User document has no token fields.
**Validates: Requirements 1.6, 1.10**

### Property 8: Pending and rejected companies never receive a JWT
Auth middleware checks `approvalStatus` before issuing tokens. This is validated both at registration and at every login attempt.
**Validates: Requirements 1.3, 1.9, 3.7**

---

## Error Handling

### API Error Response Shape
All errors return a consistent JSON envelope:
```json
{
  "error": "Human-readable message",
  "code": "MACHINE_READABLE_CODE",
  "details": {}    // optional, field-level validation errors
}
```

### HTTP Status Code Conventions
| Status | When used |
|---|---|
| 400 | Validation error (bad input, rubric weights, deadline order) |
| 401 | Missing or expired access token, no valid refresh token |
| 403 | Correct role but wrong approval status or wrong resource ownership |
| 404 | Resource not found, or private passport accessed by non-owner |
| 409 | Duplicate (email already registered, already registered for task, second submission) |
| 500 | Unhandled server error (logged, generic message returned to client) |

### AI Evaluation Failure Handling
- API error (network/timeout/rate-limit) → retry with exponential backoff (2s, 4s, 8s)
- Malformed response (missing scores, out-of-range values) → same retry path
- After 3 retries → `submission.evaluationStatus = 'failed'`, reason recorded
- Task still transitions to Completed regardless of individual submission failures
- Failed submissions surface on both student and company dashboards

### File Processing Failure Handling
- Cloudinary upload failure → return 500 with specific error, do not save file URL
- pdf-parse or mammoth extraction failure → mark extractedText as null, log error, continue with empty text (AI will receive reduced context)
- File exceeds 10MB → reject at Multer middleware level with 400 before upload attempt

### Scheduler Error Handling
- If a transition throws during catch-up → log error, continue processing remaining tasks (no single failure blocks the rest)
- If OpenAI key is invalid at evaluation time → all evaluations fail immediately with `api_error` reason

---

## Testing Strategy

For the hackathon MVP, focus on the following test priorities in order:

### 1. Critical Path Manual Tests (must pass before demo)
- User registers as student → lands on student dashboard
- User registers as company → sees pending message, cannot access dashboard
- Admin approves company → company can now create tasks
- Company creates task with rubric → publishes → visible to students
- Student registers for task → submits text solution
- Deadline passes (manually update DB date for testing) → Task_Scheduler transitions status
- AI evaluation runs → Skill Passport generated
- Student views passport at `/passport/:nanoid` without login
- Company sees top 10 leaderboard

### 2. API Validation Tests (Postman / Thunder Client)
- Rubric weights not summing to 100 → 400 error
- Registration after deadline → 400 error
- Second submission attempt → 409 error
- Accessing company route as student → 403 error
- Private passport URL without auth → 404 error

### 3. Unit Tests (if time permits)
- `evaluator.service.js` — Weighted_Score calculation with known inputs
- `file.service.js` — PDF text extraction returns string
- Task status transition logic — correct state machine behavior
