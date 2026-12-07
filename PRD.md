# MyOffice — Your Pixel Mini Offices with an AI Advisor

> Introduction to AI Programming · 2026 Fall · Assignment 3<br>
> Date: 2026-12-08 · Version 3.0

---

## 1. Product Overview

**MyOffice** is a web service where users build several small pixel-art offices, one for each goal or team they are working on. Each office remembers its own context, such as goals, deadlines, personal preferences, and notes. An AI advisor character in the office uses that context to give advice tailored to the user.

**Problem**

University students often work on several things at the same time: a team project, a research lab, and their own studying. General-purpose AI chatbots help, but:

- Users must **explain their situation again** every time they start a new chat.
- Advice from different goals gets **mixed together** in one long chat history.
- Advice stays as text in a chat window and **rarely turns into action**.

**Solution**

1. The user creates an **office for each goal** and enters its goal, deadline, and preferences (for example, "I'm a morning person", "Keep answers short", "Beginner in Python").
2. Inside the office, an **AI advisor character** answers questions using that office's saved context, so the user does not need to repeat themselves. The advisor replies **in the language the user writes in** (Korean or English).
3. Useful advice can be **pinned to the whiteboard** as a plan, and tasks go on the **desk memo** as a checklist with a progress bar.

**What makes it different**

| Feature | Benefit |
|---|---|
| Persistent context per office | No need to re-explain the situation |
| Advice becomes objects in the office | Plans and tasks stay visible and trackable |
| Moving between offices = switching context | Goals stay separated and easy to manage |
| A cute game-like world | Planning feels fun instead of like a chore |

---

## 2. Target Users

**Primary users**: KENTECH undergraduate students who manage several goals at once. Both Korean and international students can use the service, since the interface supports **Korean and English**.

| User Type | Example Office | Needs | Pain Points |
|---|---|---|---|
| Team project member | Economics Team | Meeting agendas, role splitting, schedule checks | Team context is scattered across chats; hard to track who does what |
| Research student | Research Lab | Weekly planning, advice on next research steps | Hard to plan a long project; forgets what was discussed before |
| Self-studying student | Study Room | Study plan that fits the remaining days | Generic study tips that ignore personal habits |

**Usage scenario**: A student opens MyOffice a few times a week, enters the office for the goal they are working on, checks the whiteboard and desk memo, and asks the advisor what to do next.

---

## 3. Project Goals

1. **Quick setup**: A user can create a new office and enter it **within 3 minutes**.
2. **Try without input**: Visitors (including graders) can explore **three pre-loaded sample offices** immediately, without typing anything.
3. **Context-aware AI**: The advisor's answers clearly reflect the office's goal, deadline, and preferences. The same question in two different offices gets different, appropriate answers.
4. **Bilingual**: All interface text can be switched between Korean and English, and the AI replies in the user's language.
5. **Persistent data**: Offices, tasks, and chat history remain after refreshing or reopening the browser.
6. **Mobile support**: All core features work on a phone screen.
7. **Deployment**: The service is deployed on Vercel and publicly accessible by 2026-12-17.

---

## 4. Core User Scenario

### Scenario A — Getting a weekly plan in the Research Lab

1. Jiwoo, a third-year student, opens MyOffice and clicks **"New Office"** in the Lobby.
2. She enters:
    - Name: *Research Lab*
    - Goal: *Build a battery-life prediction model and write the final report*
    - Deadline: *2027-06-15*
    - Preferences: *Morning person, keep answers short, beginner in Python*
3. A new office door appears in the Lobby. She enters the office and clicks the **advisor character**.
4. She asks in Korean: *"이번 주에 뭐 해야 해?"* ("What should I do this week?")
5. The advisor answers **in Korean** with a short, beginner-friendly plan for the week, considering her deadline and preference for morning work.
6. She clicks **"Pin to whiteboard"**, and the plan appears on the whiteboard. She adds three items to the **desk memo**.
7. Later, she checks off one task, and the **progress bar** goes up from 0% to 33%.

### Scenario B — Switching context to the Economics Team

1. The next day, Jiwoo returns to the Lobby and enters her **Economics Team** office, where the goal is *"Finish the team presentation on inflation"* and the cabinet holds notes about each member's role.
2. She asks the same question: *"What should I do this week?"*
3. This time, the advisor answers with team tasks based on the presentation date and her role saved in this office, without mixing in anything about her research.

---

## 5. Feature List

| # | Feature | Description | Priority |
|---|---|---|---|
| F1 | Office management | Create, edit, and delete offices with name, goal, deadline, and preferences | **Must-have** |
| F2 | Lobby | Shows all of the user's offices as doors in a building; click to enter | **Must-have** |
| F3 | Pixel office scene | A pixel-art office where clicking an object (advisor, desk memo, whiteboard, cabinet) opens its panel | **Must-have** |
| F4 | AI advisor | Chat with an AI that receives the office's context and preferences with every question, and replies in the user's language | **Must-have** |
| F5 | Desk memo | To-do checklist with a progress bar | **Must-have** |
| F6 | Sample offices | Three pre-loaded offices: **Economics Team, Research Lab, Study Room** | **Must-have** |
| F7 | Language toggle | Switch all interface text between Korean and English; the choice is remembered | **Must-have** |
| F8 | Whiteboard | Pin AI answers as plans; show the deadline as a D-day counter | Should-have |
| F9 | Cabinet | Save notes and links; saved notes are included in the AI's context | Should-have |
| F10 | Character movement | Your character walks to the clicked object along the shortest path around the furniture (A* search) | Nice-to-have |
| F11 | Office decoration | Change theme colors; a new advisor's look is generated from the office name (hash) | Nice-to-have |
| F12 | Smart note retrieval | Only the cabinet notes most similar to the question are sent to the AI (TF-IDF + cosine similarity) | Should-have |
| F13 | Task planning | Importance, due date, time estimate, and dependencies per task (quick-add syntax); "Next task" from a priority queue; dependency-aware order (topological sort) | Should-have |
| F14 | Finish forecast | Predicts the finish date from past progress (linear regression) and compares it with the deadline | Should-have |
| F15 | Today's plan | Fills the user's free time today in the recommended order; the Engine Room compares this order with EDF scheduling | Should-have |
| F16 | Advisor states, cache, undo | Advisor reacts through a finite state machine; repeated questions come from an LRU cache with retry and backoff; deletes can be undone | Nice-to-have |
| F17 | Engine Room page | Shows every algorithm above running live on an office's data, with the course it comes from | Should-have |

**Sample offices**

| Office | Advisor | Context |
|---|---|---|
| Economics Team | Team leader | Team presentation on inflation, member roles, meeting schedule |
| Research Lab | Senior researcher | Graduation research project, weekly progress, lab rules |
| Study Room | Tutor | Final exam subjects, exam dates, preferred study style |

---

## 6. Page Structure

| Page | Path | Main Contents |
|---|---|---|
| **Home** | `/` | Service introduction, how it works in 3 steps, "Try a sample office" and "Go to Lobby" buttons |
| **Lobby** | `/lobby` | Building view with one door per office, "New Office" form, edit/delete options |
| **Office** | `/office?id=...` | Pixel office scene; panels for the AI advisor, desk memo, whiteboard, and cabinet |
| **Engine Room** | `/engine` | Live demos of the algorithms inside MyOffice (retrieval, regression, heap, topological sort, EDF, FSM, LRU cache, A*, hash) |
| **Guide** | `/about` | How to use MyOffice, tips for writing good preferences, FAQ |

A **KO / EN language toggle** is in the top bar on every page.

**User flow**

```
Home ──▶ Lobby ──(create or choose office)──▶ Office
          ▲                                     │
          └───────────(back to Lobby)───────────┘
Office: click Advisor → chat → "Pin to whiteboard" → add tasks to Desk Memo → check off
```

---

## 7. Technical Requirements

| Area | Technology | Reason |
|---|---|---|
| Frontend | HTML / CSS / JavaScript (no build tools) | Simple structure; every part of the code can be explained |
| Pixel art | Hand-made with CSS and SVG (no external image assets) | Original artwork with no license issues |
| Storage | Browser `localStorage` | Personal service with no sharing, so no server database is needed |
| Languages | A Korean/English text dictionary in JavaScript | Simple bilingual interface without extra libraries |
| AI | **Groq API** (gpt-oss open model) | Free tier and fast responses |
| AI call path | Vercel Serverless Function (`api/ai.js`) | Keeps the API key hidden from the browser |
| Deployment | GitHub → Vercel auto-deploy | Every push is deployed automatically |

**Data model** (stored in `localStorage` as JSON)

- `offices`: list of `{ id, name, goal, deadline, preferences, theme, advisor, todos[], whiteboard[], cabinet[], chat[] }`
- `todos[]`: `{ id, text, done, doneAt, importance, due, est, deps[] }`
- `lang`: `"ko"` or `"en"`

**How the AI uses context**

- Every request sends a system prompt built from the office's goal, deadline, preferences, advisor role, and cabinet notes.
- The system prompt tells the AI to reply in the same language as the user's message.
- Only the most recent messages are sent, to keep requests small and fast.

**Security and error handling**

- The Groq API key is stored only in Vercel environment variables and never included in frontend code or GitHub.
- The free API has rate limits. If an AI call fails, the panel shows a message and a **retry button**.
- All non-AI features (offices, memo, whiteboard, cabinet) work even when the AI is unavailable.

**Algorithms inside the app** (all hand-written in `js/engine/`, no libraries)

| Concept | Where it is used |
|---|---|
| TF-IDF + cosine similarity (k-nearest neighbors) | Picks the 3 cabinet notes most relevant to each question for the AI prompt |
| Least-squares linear regression | Forecasts the finish date from completed tasks |
| Binary heap (priority queue) | "Next task": score = importance × urgency |
| Topological sort (Kahn's algorithm) | Task order that respects dependencies; detects cycles |
| Priority scheduling vs. EDF | Today's plan on the whiteboard; Engine Room compares it with Earliest Deadline First |
| Finite state machine | Advisor states (idle, thinking, talking, celebrate, error) |
| LRU cache, exponential backoff | Reuses identical AI answers; retries failed calls |
| A* search | Character walks around furniture |
| FNV-1a hash | Stable advisor look from the office name |

The AI prompt also includes the app's recommended task order and forecast, so the advice matches the planner.

**Known limitations**

- Data is saved only in the current browser; there is no sync between devices.

---

## 8. Design Requirements

- **Visual style**: A bright, cute **side-view 2D pixel RPG** style. Offices look like small rooms in a fantasy-casual game world, with chibi-style characters and rounded furniture. All artwork is original and drawn by hand.
- **Colors**: Bright and saturated: sky blue backgrounds, warm wood floors, and soft pastel furniture. One accent color (orange) is used for buttons, progress bars, and highlights.
- **UI windows**: Game-style panels with rounded corners, thick borders, and a title bar, like item or quest windows in an RPG.
- **Characters**: Each advisor is a chibi character with a speech bubble. The advisor gently bounces when idle to show that it can be clicked.
- **Typography**: A pixel font for titles and labels; body text and chat use a readable font that supports Korean.
- **Interaction feedback**: Objects glow on hover or tap, so users know what is clickable.
- **Layout**: On desktop, the office scene is on the left and the open panel is on the right. On mobile, the scene is on top and the panel is below.
- **Navigation**: A top bar (Home / Lobby / Guide / KO·EN) on every page, and a "Back to Lobby" button inside each office.
- **UX principles**
    1. The office remembers, so **the user does not repeat themselves**.
    2. Advice should **become something visible** (a plan or a task), not just text.
    3. New visitors can **understand the service within one click** through sample offices.
    4. Planning should **feel like playing**, not like filling out a form.

---

## 9. Milestones

| Date | Milestone | Completion Criteria |
|---|---|---|
| 12/08 | PRD complete | This document |
| 12/10 | First prototype | Home, Lobby, Office, Guide pages; create/edit/delete offices with `localStorage`; KO/EN toggle |
| 12/12 | Office features | Pixel office scene and characters; desk memo, whiteboard, and cabinet panels working |
| 12/14 | AI integration + first deploy | Context-aware AI advisor working; Vercel URL created |
| 12/16 | Finishing | Three sample offices, mobile testing, design polish, README, AI development report |
| 12/17 | Submission | PRD & report PDF, GitHub link, Vercel link |

---

## 10. AI Development Report

*(To be written after implementation)*

- AI tools used
- Tasks AI helped with
- Representative prompts (at least 3)
- Parts of the AI output that were modified or improved
- Bugs, errors, or limitations found and how they were fixed
- Final Vercel deployment URL
