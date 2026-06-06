# Requirements Document

## Introduction

SkillForge AI is an MVP platform that bridges the gap between students seeking to prove their skills and companies looking for verified talent. Rather than relying on unverifiable resume claims, SkillForge AI enables companies to post real business tasks with structured evaluation rubrics. Students submit solutions, an AI evaluates each submission against the rubric, and the platform generates a publicly shareable Skill Passport that provides proof of demonstrated ability.

The MVP targets a hackathon delivery timeline and scopes to core role-based flows: Company (task creation, evaluation viewing), Student (task discovery, submission, skill passport), and Admin (company approval, platform oversight). The system is built on the MERN stack with OpenAI GPT-4o for evaluation.

---

## Glossary

- **Platform**: The SkillForge AI web application
- **Student**: A registered user who discovers tasks, submits solutions, and receives evaluated Skill Passports
- **Company**: A registered organization that creates tasks with rubrics and views AI-evaluated submissions
- **Admin**: A seeded superuser who approves company registrations and oversees platform activity
- **Task**: A business challenge posted by a Company, containing a description, rubric, submission type, and deadlines
- **Rubric**: A set of 1–10 weighted criteria used to evaluate a Task submission
- **Criterion**: A single evaluation dimension within a Rubric, defined by a name, description, and weight
- **Submission**: A Student's one-time response to a Task, consisting of text and/or a file upload
- **AI_Evaluator**: The OpenAI GPT-4o-based component that scores submissions against rubrics
- **Skill_Passport**: A per-submission artifact displaying verified scores, feedback, and metadata, accessible via a unique public URL
- **Auth_Service**: The authentication component handling JWT access tokens (24-hour expiry), refresh tokens (7-day expiry), and email/password login
- **Refresh_Token**: A long-lived token (7-day expiry) used to obtain a new JWT access token without requiring the user to re-authenticate; stored in Redis with a TTL of 7 days keyed by userId
- **Task_Scheduler**: The server-side cron job that polls for deadline-triggered Task status transitions every minute and replays missed transitions on server restart
- **File_Processor**: The server-side component that extracts text from PDF/DOCX files using pdf-parse/mammoth, or prepares image files (PNG/JPG) as image_url inputs for GPT-4o vision evaluation
- **Registration_Window**: The time period during which Students may register for a Task
- **Submission_Window**: The time period during which registered Students may submit solutions to a Task
- **Weighted_Score**: The calculated total score: sum(criterion_score × criterion_weight / 100), stored as a full-precision float and displayed rounded to two decimal places
- **Top_Leaderboard**: The ranked list of the top 10 students by raw Weighted_Score for a completed Task, visible to the Company after the submission deadline
- **Nanoid**: A URL-safe, cryptographically random short identifier (21 characters by default) used as the Skill Passport unique identifier
- **Fixed_Category**: One of the platform-defined task field values: Web Development, Mobile Development, Data Science, Design, Teaching, Marketing, Writing, Finance, Engineering, or Other

---

## Requirements

---

### Requirement 1: User Registration and Authentication

**User Story:** As a visitor, I want to register as a Student or Company using email/password, so that I can access role-appropriate features securely.

#### Acceptance Criteria

1. WHEN a visitor submits a registration form with a valid email (RFC 5321 format), a password between 8 and 64 characters inclusive, and a role (Student or Company), THE Auth_Service SHALL create a new user account, issue a JWT access token valid for 24 hours, and issue a Refresh_Token valid for 7 days.
2. WHEN a visitor registers as a Student, THE Auth_Service SHALL automatically approve the account and grant immediate access to Student features.
3. WHEN a visitor registers as a Company, THE Auth_Service SHALL create the account in a pending-approval state, return a message indicating the account is awaiting admin approval, and NOT issue a JWT access token or Refresh_Token.
4. IF a user submits a registration form with an email that is already registered, THEN THE Auth_Service SHALL return a descriptive error message indicating the email is already in use without creating a duplicate account.
5. IF a user provides a password shorter than 8 characters or longer than 64 characters during registration, THEN THE Auth_Service SHALL return a validation error before creating the account.
6. WHEN an authenticated user presents a valid Refresh_Token, THE Auth_Service SHALL verify the token against the Redis store, issue a new JWT access token valid for 24 hours, and reset the Refresh_Token TTL to 7 days in Redis.
7. WHEN a JWT access token that has passed its 24-hour expiry is used on a protected route and no valid Refresh_Token is presented, THE Auth_Service SHALL reject the request with a 401 response.
8. IF an unauthenticated user attempts to access a protected route, THEN THE Auth_Service SHALL return a 401 response and redirect the user to the login page without exposing the protected resource.
9. IF a Company user whose account is in pending-approval state attempts to log in, THEN THE Auth_Service SHALL reject the login attempt, return a descriptive error indicating the account is pending approval, and NOT issue a JWT access token or Refresh_Token.
10. WHEN an authenticated user logs out, THE Auth_Service SHALL delete the user's Refresh_Token from Redis immediately, invalidating any further refresh attempts.

---

### Requirement 2: Company Profile Management

**User Story:** As a Company user, I want to create and manage my company profile, so that Students can understand who is posting tasks.

#### Acceptance Criteria

1. THE Platform SHALL require every Company account to have a name (1–100 characters), an industry (1–100 characters), and a description (1–1000 characters) before the Company can publish a Task.
2. WHEN a Company user submits a valid profile with name, industry, and description meeting the length requirements, THE Platform SHALL save the profile and associate it with the Company account.
3. WHEN a Company user provides a logo image in JPEG, PNG, or WEBP format with a file size no greater than 5 MB, THE Platform SHALL upload the image to Cloudinary and store the returned URL on the Company profile.
4. IF the Cloudinary upload for a logo fails, THEN THE Platform SHALL return an error message indicating the upload failed and SHALL NOT update the Company profile logo field.
5. WHERE a Company user provides a website URL, THE Platform SHALL validate the URL format (must begin with http:// or https://) and store it on the Company profile; if the URL format is invalid, THE Platform SHALL return a validation error and leave the existing website value unchanged.
6. WHEN a Company user updates any profile field, THE Platform SHALL persist the updated values and reflect them on all Tasks associated with that Company.

---

### Requirement 3: Admin Company Approval

**User Story:** As an Admin, I want to approve or reject Company registrations, so that only legitimate organizations can post tasks on the platform.

#### Acceptance Criteria

1. THE Platform SHALL seed one Admin account at deployment time without exposing a self-registration path for Admin accounts.
2. WHEN a new Company registration is submitted, THE Platform SHALL place the Company account in a pending state and display the new registration on the Admin dashboard pending-approvals list.
3. WHEN the Admin approves a Company registration, THE Platform SHALL transition the Company account to an active state and grant the Company user access to the Company Dashboard.
4. WHEN the Admin rejects a Company registration, THE Platform SHALL transition the Company account to a rejected state and prevent the Company user from accessing Company Dashboard features.
5. WHERE the Admin provides a rejection reason (maximum 500 characters), THE Platform SHALL store the reason and associate it with the rejected Company account.
6. WHILE the Admin is viewing the Admin Dashboard, THE Platform SHALL display the current count of pending, approved, and rejected Company registrations, refreshed on each page load.
7. IF a Company user in pending-approval state attempts to log in, THEN THE Auth_Service SHALL reject the login, return a message indicating the account is pending admin review, and NOT issue a JWT token.
8. WHEN the Admin approves or rejects a Company registration, THE Platform SHALL send an email notification to the Company's registered email address indicating the outcome, using Nodemailer configured with Gmail SMTP.

---

### Requirement 4: Admin Platform Oversight

**User Story:** As an Admin, I want to view all tasks and submissions with summary statistics, so that I can monitor platform health and activity.

#### Acceptance Criteria

1. WHEN the Admin loads the Admin Dashboard, THE Platform SHALL display the total count of registered Companies, registered Students, created Tasks, and received Submissions, refreshed on each page load.
2. WHEN the Admin navigates to the Tasks view, THE Platform SHALL display all Tasks regardless of status or Company, showing at minimum: task title, company name, field/category, status, and submission deadline; results SHALL be paginated at a maximum of 50 records per page.
3. WHEN the Admin navigates to the Submissions view, THE Platform SHALL display all Submissions regardless of Task or Student, showing at minimum: student name, task title, submission date, and evaluation status; results SHALL be paginated at a maximum of 50 records per page.
4. WHEN the Admin applies a filter or search term on the Tasks or Submissions view, THE Platform SHALL return only the records matching the filter criteria on the current page.

---

### Requirement 5: Task Creation

**User Story:** As a Company user, I want to create a Task with a rubric and deadlines, so that Students can discover and attempt real business challenges.

#### Acceptance Criteria

1. WHEN an approved Company user submits a valid Task creation form, THE Platform SHALL create the Task in Draft status associated with the Company.
2. THE Platform SHALL require every Task to include a title (1–200 characters), a description (1–5000 characters), a field/category selected from the Fixed_Category list, a submission type (text, file, or both), a registration deadline, and a submission deadline.
3. THE Platform SHALL require every Task to include a Rubric with between 1 and 10 Criteria, where each Criterion has a name (1–200 characters), a description (1–1000 characters), and a weight expressed as a whole-number percentage between 1 and 100.
4. IF a Company user submits a Rubric where the sum of all Criterion weights does not equal 100, THEN THE Platform SHALL return a validation error indicating the weight discrepancy and prevent Task creation.
5. IF a Company user sets a registration deadline that is not at least 1 day in the future, or sets a submission deadline that is not strictly after the registration deadline, THEN THE Platform SHALL return a validation error and prevent Task creation.
6. WHEN a Company user publishes a Task from Draft status, THE Platform SHALL transition the Task to Open status, making it visible to Students on the task discovery page.
7. WHILE a Task is in Draft status, THE Platform SHALL allow the Company user to edit all Task fields including the Rubric.
8. WHILE a Task status is Open, In Progress, Evaluating, or Completed, THE Platform SHALL prevent the Company user from modifying the Rubric or deadlines and return a validation error if such a modification is attempted.
9. IF a Company user attempts to publish a Task from Draft status that is missing any required field, THEN THE Platform SHALL return a validation error listing the missing fields and prevent the status transition.

---

### Requirement 6: Task Lifecycle Management

**User Story:** As the Platform, I want to automatically manage Task status transitions based on deadlines, so that each phase of a Task is enforced consistently.

#### Acceptance Criteria

1. THE Platform SHALL run a Task_Scheduler (cron job) every minute on the server that queries for Open Tasks whose registration deadline has passed and transitions each to In Progress status.
2. WHEN the Task_Scheduler detects that the submission deadline of an In Progress Task has passed and at least one Submission exists for the Task, THE Platform SHALL transition the Task status from In Progress to Evaluating and trigger AI evaluation for all Submissions associated with the Task.
3. WHEN the server starts or restarts, THE Task_Scheduler SHALL immediately replay any deadline transitions that were missed while the server was offline before resuming the regular polling interval.
4. WHEN the AI_Evaluator completes evaluation of all Submissions for an Evaluating Task and no Submission has a status of evaluation_failed, THE Platform SHALL transition the Task status to Completed.
5. IF one or more Submissions for an Evaluating Task reach evaluation_failed status after all retries are exhausted, THEN THE Platform SHALL still transition the Task status to Completed and surface the failed submission statuses on both the Company and Student dashboards.
6. WHEN the Task_Scheduler detects that the submission deadline of an In Progress Task has passed and no Submissions exist for the Task, THE Platform SHALL transition the Task status directly to Completed without triggering AI evaluation.
7. THE Platform SHALL enforce all deadline logic on the server side without relying on client-side clocks.

---

### Requirement 7: Student Task Discovery and Registration

**User Story:** As a Student, I want to browse and register for open Tasks, so that I can participate in challenges relevant to my interests.

#### Acceptance Criteria

1. WHEN a Student navigates to the task discovery page, THE Platform SHALL display all Tasks with a status of Open, including title, company name, field/category, and registration deadline, sorted in ascending order by registration deadline.
2. WHERE a Student provides a field/category filter, THE Platform SHALL display only the Tasks whose field/category exactly matches the selected Fixed_Category value.
3. WHEN a Student views a Task detail page, THE Platform SHALL display the task title, description, field/category, submission type, registration deadline, submission deadline, and Rubric criterion names without revealing criterion weights.
4. WHEN a Student registers for a Task during the Registration_Window, THE Platform SHALL record the registration and display an active Submit button on the Task detail page to that Student during the Submission_Window.
4a. WHEN a Student who is NOT registered for a Task views the Task detail page, THE Platform SHALL display the Submit button in a disabled state with a label indicating registration is required to submit.
5. IF a Student attempts to register for a Task whose status is not Open, THEN THE Platform SHALL return an error indicating the task is not open for registration and leave all existing registrations unchanged.
6. IF a Student attempts to register for a Task after the registration deadline has passed, THEN THE Platform SHALL return an error indicating the registration deadline has passed and leave all existing registrations unchanged.
7. IF a Student attempts to register for a Task the Student is already registered for, THEN THE Platform SHALL return an error indicating the Student is already registered and leave all existing registrations unchanged.

---

### Requirement 8: Student Submission

**User Story:** As a Student, I want to submit my solution to a Task I am registered for, so that my work can be AI-evaluated and added to my Skill Passport.

#### Acceptance Criteria

1. WHEN a registered Student submits a solution before the submission deadline, THE Platform SHALL record the Submission associated with the Student and Task with a status of Submitted.
2. THE Platform SHALL accept Submission content according to the Task's submission type: text only (maximum 10,000 characters), file only, or both; IF a Student submits content that does not match the Task's required submission type, THEN THE Platform SHALL return an error indicating the accepted submission format.
3. WHERE a Submission includes a file, THE Platform SHALL accept only files in PDF, DOCX, PNG, or JPG format with a maximum size of 10 MB, upload the file to Cloudinary, and store the returned URL on the Submission record; THE File_Processor SHALL extract text from PDF files using pdf-parse and from DOCX files using mammoth for AI evaluation input; PNG and JPG files SHALL be passed to GPT-4o as image_url vision inputs.
4. WHEN a registered Student attempts to submit a second solution to the same Task, THE Platform SHALL return an error indicating only one submission is permitted per Task and leave the original Submission unchanged.
5. WHEN a Student attempts to submit a solution after the submission deadline has passed, THE Platform SHALL return an error indicating the submission deadline has passed and leave any existing Submission unchanged.
6. WHEN a Student attempts to submit a solution to a Task the Student is not registered for, THE Platform SHALL return an error indicating the Student is not registered for the Task.

---

### Requirement 9: Student Dashboard

**User Story:** As a Student, I want a dashboard showing my registered tasks and submission statuses, so that I can track my activity on the platform.

#### Acceptance Criteria

1. WHEN a Student loads their dashboard, THE Platform SHALL display all Tasks the Student has registered for, including Task title, Company name, and current Task status (one of: Open, In Progress, Evaluating, or Completed), using infinite scroll (lazy loading) to load additional records as the Student scrolls.
2. THE Platform SHALL display the Student's submission status for each registered Task as one of: Not Submitted, Submitted, Evaluating, Evaluated, or Evaluation Failed.
3. WHEN a Task the Student is registered for reaches Completed status and the Student has a successfully evaluated Submission, THE Student Dashboard SHALL display a link to the Student's Skill Passport for that Submission.
4. WHEN a Task the Student is registered for reaches Completed status but the Student's Submission has a status of evaluation_failed, THE Student Dashboard SHALL display the evaluation_failed status without a Skill Passport link.
5. WHEN a Task the Student registered for reaches Completed status and the Student has not submitted a solution, THE Student Dashboard SHALL display a Not Submitted status for that Task with no Skill Passport link.
6. WHEN a Student has no registered Tasks, THE Student Dashboard SHALL display an empty state message indicating no tasks have been registered, with a link to the task discovery page.

---

### Requirement 10: AI Evaluation

**User Story:** As the Platform, I want to automatically evaluate all submissions using OpenAI GPT-4o after the submission deadline, so that each submission receives an objective, rubric-based score.

#### Acceptance Criteria

1. WHEN a Task transitions to Evaluating status, THE AI_Evaluator SHALL begin processing each Submission associated with the Task.
2. WHEN processing a Submission, THE AI_Evaluator SHALL send the task description, full Rubric (criterion names, descriptions, and weights), and student submission content to OpenAI GPT-4o via the provider abstraction layer; text and extracted document content SHALL be sent as text input; image files (PNG/JPG) SHALL be sent as image_url vision inputs alongside the rubric and task description.
3. THE AI_Evaluator SHALL produce a score between 0 and 10 inclusive (stored as a full-precision float) for each Criterion in the Rubric; IF the AI provider returns a score outside this range or in a non-numeric format, THEN THE AI_Evaluator SHALL treat the response as malformed and not persist the score.
4. THE AI_Evaluator SHALL produce a justification string of no more than 500 characters for each Criterion score.
5. THE AI_Evaluator SHALL calculate the Weighted_Score as the sum of (criterion_score × criterion_weight / 100) across all Criteria, rounded to two decimal places.
6. THE AI_Evaluator SHALL produce an overall feedback summary of 2 to 4 sentences for the Submission.
7. THE Platform SHALL implement a provider-agnostic abstraction layer so that the AI provider can be swapped without changes to evaluation business logic.
8. IF an AI evaluation API call fails due to a network error, timeout, or rate-limit response, OR returns a malformed response (missing criteria scores or out-of-range values), THEN THE AI_Evaluator SHALL retry the call up to 3 times with exponential backoff intervals of 2 s, 4 s, and 8 s before marking the Submission with an evaluation_failed status.
9. WHEN a Submission is marked evaluation_failed after 3 retries, THE Platform SHALL record the failure reason (distinguishing between API error and malformed response) and surface the evaluation_failed status on both the Student and Company dashboards.
10. IF a Submission has empty text content and no file URL at the time evaluation is triggered, THEN THE AI_Evaluator SHALL skip the API call, immediately mark the Submission as evaluation_failed, and record the reason as "empty submission".

---

### Requirement 11: Skill Passport Generation and Sharing

**User Story:** As a Student, I want an auto-generated, shareable Skill Passport for each evaluated submission, so that I can prove my verified skills to employers and on my resume.

#### Acceptance Criteria

1. WHEN a Submission evaluation is successfully completed, THE Platform SHALL automatically generate a Skill Passport for the Submission with a default visibility of public.
2. THE Skill Passport SHALL display the student's full name, task title, company name, submission date, evaluation date, per-criterion scores (rounded to one decimal place) with criterion names, Weighted_Score (rounded to two decimal places), and the AI feedback summary (2–4 sentences).
3. THE Platform SHALL assign each Skill Passport a Nanoid (URL-safe, 21-character cryptographically random identifier) and a permanent URL of the form /passport/:nanoid that cannot be changed after generation.
4. WHEN a visitor accesses a public Skill Passport URL, THE Platform SHALL display the Skill Passport page without requiring authentication.
5. WHEN a Student sets their Skill Passport visibility to private, THE Platform SHALL return a 404 response to any request for that Skill Passport URL from unauthenticated users or users who are not the passport owner.
6. WHEN a Student who owns a Skill Passport requests their own private Skill Passport URL while authenticated, THE Platform SHALL display the Skill Passport page regardless of the visibility setting.
7. WHEN a Student sets their Skill Passport to public after it was private, THE Platform SHALL resume serving the Skill Passport page at its original URL to all visitors.
8. THE Skill Passport page SHALL render all required fields in a structured, visually scannable layout using consistent typography, adequate whitespace, and a clear score display section suitable for screenshot or link sharing on LinkedIn or in a resume.

---

### Requirement 12: Company Submission Review and Leaderboard

**User Story:** As a Company user, I want to view evaluated submissions with scores and a ranked leaderboard after the submission deadline, so that I can identify top-performing candidates.

#### Acceptance Criteria

1. WHEN a Task reaches Completed status, THE Company Dashboard SHALL display a summary showing: total registered students, total submissions received, and total evaluated submissions for that Task.
2. WHEN a Company user views a Task in Completed status, THE Platform SHALL display a Top_Leaderboard showing the top 10 students ranked by raw Weighted_Score in descending order, with each entry showing the Student's full name, rank position, Weighted_Score (displayed to two decimal places), and a link to the Student's public Skill Passport; Submissions with evaluation_failed status SHALL be excluded from the leaderboard.
3. WHEN a Company user views the full submission list for a Completed Task, THE Platform SHALL display all Submissions paginated at 20 records per page, sorted by Weighted_Score descending; successfully evaluated Submissions SHALL show per-criterion scores, Weighted_Score, and AI feedback; Submissions with evaluation_failed status SHALL show the failure status without scores.
4. WHILE a Task status is Open, In Progress, or Evaluating, THE Platform SHALL not reveal individual Submission scores or the leaderboard to the Company user.
5. WHEN two or more Submissions have the same raw Weighted_Score on the leaderboard, THE Platform SHALL rank them by submission timestamp in ascending order (earlier submission ranked higher).

---

### Requirement 13: Student Profile Management

**User Story:** As a Student, I want to manage my profile with my name and interests, so that my identity is correctly represented on my Skill Passport and the platform.

#### Acceptance Criteria

1. THE Platform SHALL require every Student account to have a full name (1–100 characters, non-empty) before the Student can register for a Task.
2. WHEN a Student submits a valid profile update with a full name meeting the length requirement, THE Platform SHALL persist the update and reflect the new name on all Skill Passports associated with that Student.
3. WHEN a Student provides a profile photo in JPEG, PNG, or WEBP format with a file size no greater than 5 MB, THE Platform SHALL upload the image to Cloudinary and store the returned URL on the Student profile.
4. IF the Cloudinary upload for a profile photo fails, THEN THE Platform SHALL return an error message indicating the upload failed and SHALL NOT update the Student profile photo field.
5. WHERE a Student provides a bio (maximum 500 characters) or field of interest (maximum 100 characters), THE Platform SHALL store the value and display it on the Student profile page.

---

### Requirement 14: Role-Based Access Control

**User Story:** As the Platform, I want to enforce role-based access so that Students, Companies, and Admins can only access features appropriate to their role.

#### Acceptance Criteria

1. WHEN an authenticated Student attempts to access a Company-scoped route, THE Platform SHALL return a 403 Forbidden response with a message indicating the route requires Company role access.
2. WHEN an authenticated Company user attempts to access a Student-scoped route, THE Platform SHALL return a 403 Forbidden response with a message indicating the route requires Student role access.
3. WHEN an authenticated non-Admin user attempts to access an Admin-scoped route, THE Platform SHALL return a 403 Forbidden response with a message indicating the route requires Admin role access.
4. WHEN a Company user in pending-approval state attempts to access Task creation or management routes, THE Platform SHALL return a 403 Forbidden response with a message indicating the Company account is pending admin approval.
5. WHEN a Company user in rejected state attempts to access any Company-scoped route, THE Platform SHALL return a 403 Forbidden response with a message indicating the Company account registration was rejected.

---

### Requirement 15: Company Draft Task Management

**User Story:** As a Company user, I want a drafts section on my dashboard so that I can save tasks in progress and return to complete them before publishing.

#### Acceptance Criteria

1. WHEN an approved Company user saves a Task without publishing it, THE Platform SHALL persist the Task in Draft status and display it in a Drafts section on the Company Dashboard.
2. THE Company Dashboard SHALL display Draft Tasks separately from published Tasks (Open, In Progress, Evaluating, Completed), showing task title, field/category, and the date last updated.
3. WHEN a Company user opens a Draft Task from the Drafts section, THE Platform SHALL load the task creation form pre-populated with all previously saved field values including the Rubric.
4. WHEN a Company user deletes a Draft Task, THE Platform SHALL permanently remove the Task and all associated Rubric data and return a confirmation; this action SHALL NOT be available for Tasks in any non-Draft status.
5. THE Platform SHALL allow a Company to have multiple Draft Tasks simultaneously with no upper limit enforced at the MVP stage.
