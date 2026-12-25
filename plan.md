# TOEFL Writing Assistant: Implementation Plan

## Goal
Build a web-based TOEFL writing assistant that supports two task types (Email and Academic Discussion). Users practice writing, get AI-generated scores and grammar feedback through the Google Gemini API, track changes between drafts with a Git-like diff view, and keep one central log of grammar and spelling errors.

## Tech stack
*   **Frontend:** React (TypeScript) built with Vite
*   **Backend:** Node.js (Express)
*   **Database:** SQLite (with the Prisma ORM, for local development and single-machine use)
*   **AI integration:** Google Gemini API
*   **User authentication:** a single user (no complex login system)

## Core features and scope
... (omitted) ...

## Implementation steps

### Phase 1: Environment setup and database design
*   Initialize the frontend app with Vite (React TS).
*   Initialize the Node.js Express backend project.
*   Set up the SQLite connection with Prisma.
*   **Database schema design:**
    *   `Question` (id, task type, question content, created at)
    *   `Submission` (id, question_id, current essay content, latest score, created at, updated at)
    *   `SubmissionRevision` (id, submission_id, essay content, score, created at) - *used for diff tracking*
    *   `ErrorLog` (id, submission_id, error type, error text, suggested fix, explanation)

... (remaining steps unchanged from the above) ...
