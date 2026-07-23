# Assessify — Personalized Assessment Platform

## Project Structure

```
assessment-final/
├── assessment-backend/     ← Spring Boot 3 + Java 20 + PostgreSQL
└── assessment-frontend/    ← React 18 + Tailwind CSS + Vite
```


## Prerequisites

- Java 20+  → https://adoptium.net
- Maven 3.9+ → https://maven.apache.org
- Node.js 18+ → https://nodejs.org
- PostgreSQL (local) OR Supabase (free cloud)

---

## Step 1 — Database setup

### Option A — Local PostgreSQL
```sql
CREATE DATABASE assessmentdb;
```
Update `assessment-backend/src/main/resources/application.properties`:
```properties
spring.datasource.url=jdbc:postgresql://localhost:5432/assessmentdb
spring.datasource.username=postgres
spring.datasource.password=your_password
```

### Option B — Supabase (recommended for deployment)
1. Go to https://supabase.com → New project
2. Settings → Database → Connection string → JDBC
3. Paste into application.properties

---

## Step 2 — Gemini API key (for AI features)

1. Go to https://aistudio.google.com → Get API key → Create key
2. Paste into application.properties:
```properties
gemini.api.key=YOUR_KEY_HERE
```
Note: AI features (generate, explain, roadmap, syllabus) will return errors without this key.
All other features work without it.

---

## Step 3 — Run backend

```bash
cd assessment-backend
mvn spring-boot:run
```

Spring auto-creates all tables on first run. Backend runs on http://localhost:8080

Tables created automatically:
- users, subjects, topics, questions, tests, scores
- bookmarks, topic_confidence
- syllabi

---

## Step 4 — Run frontend

```bash
cd assessment-frontend
npm install
npm run dev
```

Frontend runs on http://localhost:5173

---

## Step 5 — First-time setup

1. Go to http://localhost:5173/register → Create account
2. In pgAdmin or psql, make yourself admin:
   ```sql
   UPDATE users SET role = 'ADMIN' WHERE email = 'your@email.com';
   ```
3. Log in → Admin panel → Add subjects → Add topics → Add questions
4. Go to /assessment → Take a test

---

## API Endpoints Reference

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Create account |
| POST | /api/auth/login | Login, returns JWT |
| GET | /api/auth/me | Current user |

### Subjects & Topics
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/subjects | All subjects |
| GET | /api/subjects/{id}/topics | Topics for subject |

### Assessment
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/tests/start | Start test |
| POST | /api/tests/{id}/submit | Submit answers |
| GET | /api/tests/{id}/result | Get result |
| GET | /api/tests/history | Test history |

### Analytics & Confidence
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/analytics | Full analytics |
| GET | /api/confidence/subject/{id} | Topic confidence scores |
| GET | /api/confidence/weak-topics | Weak topic IDs |

### Bookmarks & Leaderboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/bookmarks | All bookmarks |
| POST | /api/bookmarks | Add bookmark |
| DELETE | /api/bookmarks/{questionId} | Remove bookmark |
| GET | /api/leaderboard/{subjectId} | Rankings |

### AI Features
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/ai/generate-questions | Generate MCQs with Gemini |
| POST | /api/ai/explain | Step-by-step explanation |
| GET | /api/ai/roadmap | Personalized study roadmap |

### Syllabus
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/syllabus/upload/pdf | Upload PDF |
| POST | /api/syllabus/upload/image | Upload image |
| POST | /api/syllabus/upload/text | Paste text |
| GET | /api/syllabus | My syllabi |
| POST | /api/syllabus/{id}/generate | Generate test from syllabus |

### Admin (ADMIN role only)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/admin/subjects | Create subject |
| PUT | /api/admin/subjects/{id} | Update subject |
| DELETE | /api/admin/subjects/{id} | Delete subject |
| POST | /api/admin/topics | Create topic |
| PUT | /api/admin/topics/{id} | Update topic |
| DELETE | /api/admin/topics/{id} | Delete topic |
| GET | /api/admin/questions?topicId={id} | List questions |
| POST | /api/admin/questions | Create question |
| PUT | /api/admin/questions/{id} | Update question |
| DELETE | /api/admin/questions/{id} | Delete question |

---

## Frontend Routes

| Route | Page |
|-------|------|
| /login | Login |
| /register | Register |
| /dashboard | Dashboard with stats |
| /assessment | Topic selector (with confidence badges) |
| /quiz/:testId | Live quiz with timer |
| /result/:testId | Results with AI explain |
| /history | Test history |
| /analytics | Charts — score trend, topic accuracy |
| /leaderboard | Student + university rankings |
| /bookmarks | Saved questions + review mode |
| /ai/generate | AI question generator |
| /ai/roadmap | Personalized study roadmap |
| /syllabus | Syllabus upload + test generation |
| /admin | Admin panel |

