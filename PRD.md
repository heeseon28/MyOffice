# MyOffice — Your Pixel Mini Offices with an AI Advisor

> Introduction to AI Programming · 2026 Fall · Assignment 3<br>
> First draft 2026-12-07 · Final version 2026-12-17 (v4.0)<br>
> Live site: https://myoffice-sand.vercel.app · Code: https://github.com/heeseon28/MyOffice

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
3. Useful advice can be **pinned to the Plan tab**, tasks go on the **Tasks tab** as a checklist with a progress bar, and the advisor can **draw charts** (bar, line, pie) for any topic.
4. The advisor is **proactive**: it opens with a briefing (next task, overdue tasks, finish forecast) and suggests follow-up questions after every answer.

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

**Usage scenario**: A student opens MyOffice a few times a week, enters the office for the goal they are working on, reads the advisor's briefing, checks the Tasks and Plan tabs, and asks the advisor what to do next.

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
6. She clicks **📌 (Pin to Plan)**, and the plan appears on the Plan tab. She adds three items on the **Tasks tab**, using the ★ 📅 ⏱ buttons for importance, due date, and time.
7. Later, she checks off one task. The **progress bar** goes from 0% to 33%, and the advisor says what to do next.
8. She asks *"진행 상황 그래프로 보여줘"* ("Show my progress as a chart"), and the advisor answers with a **bar chart** and three follow-up question buttons.

### Scenario B — Switching context to the Economics Team

1. The next day, Jiwoo returns to the Lobby and enters her **Economics Team** office, where the goal is *"Finish the team presentation on inflation"* and the Notes tab holds notes about each member's role.
2. She asks the same question: *"What should I do this week?"*
3. This time, the advisor answers with team tasks based on the presentation date and her role saved in this office, without mixing in anything about her research.

---

## 5. Feature List

| # | Feature | Description | Priority |
|---|---|---|---|
| F1 | Office management | Create, edit, and delete offices with name, goal, deadline, and preferences | **Must-have** |
| F2 | Lobby | Shows all of the user's offices as doors in a building; click to enter | **Must-have** |
| F3 | Pixel office scene | A pixel-art office where clicking an object (advisor, desk, whiteboard, cabinet) opens its tab (Chat, Tasks, Plan, Notes); objects show live count badges | **Must-have** |
| F4 | AI advisor | Chat with an AI that receives the office's context and preferences with every question, and replies in the user's language | **Must-have** |
| F5 | Tasks tab | To-do checklist with a progress bar; click a task to edit it | **Must-have** |
| F6 | Sample offices | Three pre-loaded offices: **Economics Team, Research Lab, Study Room** | **Must-have** |
| F7 | Language toggle | Switch all interface text between Korean and English; the choice is remembered | **Must-have** |
| F8 | Plan tab | Finish forecast chart, today's plan, and pinned AI answers; D-day counter in the header | Should-have |
| F9 | Notes tab | Save notes and links; the most relevant notes are included in the AI's context | Should-have |
| F10 | Character movement | Click an object and your character walks there along the shortest path around the furniture (A* search) | Nice-to-have |
| F11 | Office themes | Pick one of four theme colors; a new advisor's look is generated from the office name (hash) | Nice-to-have |
| F12 | Smart note retrieval | Only the notes most similar to the question are sent to the AI (TF-IDF + cosine similarity) | Should-have |
| F13 | Task planning | Importance, due date, time estimate, and dependencies per task (quick-add syntax); "Next task" from a priority queue; dependency-aware order (topological sort) | Should-have |
| F14 | Finish forecast | Predicts the finish date from past progress (linear regression) and compares it with the deadline | Should-have |
| F15 | Today's plan | Fills the user's free time today in the recommended order; the Engine Room compares this order with EDF scheduling | Should-have |
| F16 | Advisor states, cache, undo | Advisor reacts through a finite state machine; an identical request (same question and context) in the same session comes from an LRU cache; failed calls retry with backoff; deleted tasks, notes, and pins can be undone | Nice-to-have |
| F17 | Engine Room page | Shows every algorithm above running live on an office's data, with the course it comes from | Should-have |
| F18 | AI charts | The advisor returns a chart spec; the server validates it and the browser draws a bar, line, or pie chart (SVG). Each chart carries an "AI estimate" caption | Should-have |
| F19 | Proactive advisor | Briefing card (next task with one-tap ✓, overdue tasks, forecast) and three AI-suggested follow-up questions after each answer | Should-have |
| F20 | Icon-first interface | Icons for navigation, tabs, and actions (➤ 📌 🗑 ＋ ✎); every icon keeps a text label for hover and screen readers | Nice-to-have |
| F21 | Start over | A Lobby button deletes this browser's offices and restores the three samples (with confirmation) | Nice-to-have |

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
| **Home** | `/` | Tagline, three icon steps (🏢 Create → 💬 Ask → ✅ Do), "Try a sample" and "My office" buttons |
| **Lobby** | `/lobby` | Building view with one door per office, "New Office" form, edit/delete icons, "Start over" button |
| **Office** | `/office?id=...` | Pixel office scene; tabs for Chat (AI advisor), Tasks, Plan, and Notes |
| **Engine Room** | `/engine` | Live demos of the algorithms inside MyOffice (retrieval, regression, heap, topological sort, EDF, FSM, LRU cache, A*, hash) |
| **Guide** | `/about` | How to use MyOffice in three icon lines, FAQ, credits |

A **KO / EN language toggle** is in the top bar on every page.

**User flow**

```
Home ──▶ Lobby ──(create or choose office)──▶ Office
          ▲                                     │
          └───────────(back to Lobby)───────────┘
Office: read briefing → ask (or tap a follow-up) → 📌 pin to Plan → add tasks → ✓ check off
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

- Key `myoffice.offices.v1`: list of `{ id, name, goal, deadline, preferences, theme, advisor: { name, hair }, todos[], whiteboard[], cabinet[], chat[] }`
- `todos[]`: `{ id, text, done, doneAt, importance, due, est, deps[] }`
- `chat[]`: `{ role, content, chart?, next? }` (`chart` = `{ type, title, unit, labels[], values[] }`, `next` = follow-up questions)
- Sample offices store text as `{ ko, en }` so they switch language; text the user types is stored as typed
- Key `lang`: `"ko"` or `"en"`
- Loading repairs damaged entries instead of wiping all data

**How the AI uses context**

- Every request sends a system prompt built from the office's goal, deadline (with weekday and days left, computed on the server), preferences, advisor role, tasks with due dates, pinned plans, the 3 most relevant notes, exact task counts, and the app's planner analysis (recommended order and forecast).
- The server detects the language of the user's message (Hangul or not) and tells the model to reply only in that language.
- Rules in the prompt: do the work instead of handing it back, keep answers short (about 80 words), add one `CHART:` line when a chart helps, and end with `NEXT:` follow-up questions.
- The server parses and validates `CHART:` and `NEXT:` from the reply; the browser never trusts model output as HTML.
- Only the 12 most recent messages are sent (earlier charts included, so "make it a pie chart" works). Model: `openai/gpt-oss-20b`, temperature 0.4, low reasoning effort, 25-second timeout.

**Security and error handling**

- The Groq API key is stored only in Vercel environment variables and never included in frontend code or GitHub.
- The free API has rate limits. Rate-limited calls retry automatically with backoff; if a call still fails, the chat shows a message and a **↻ retry button**.
- Input from the browser is size-checked on the server (field lengths, date format, 12 messages × 2000 characters).
- All non-AI features (offices, tasks, plan, notes) work even when the AI is unavailable.

**Algorithms inside the app** (all hand-written in `js/engine/`, no libraries)

| Concept | Where it is used |
|---|---|
| TF-IDF + cosine similarity (k-nearest neighbors) | Picks the 3 notes most relevant to each question for the AI prompt |
| Least-squares linear regression | Forecasts the finish date from completed tasks |
| Binary heap (priority queue) | "Next task": score = importance × urgency |
| Topological sort (Kahn's algorithm) | Task order that respects dependencies; detects cycles |
| Priority scheduling vs. EDF | Today's plan on the Plan tab; Engine Room compares it with Earliest Deadline First |
| Finite state machine | Advisor states (idle, thinking, talking, celebrate, error) |
| LRU cache, exponential backoff | Reuses the answer to an identical request within a session; retries failed calls |
| A* search | Character walks around furniture |
| FNV-1a hash | Stable advisor look from the office name |

The AI prompt also includes the app's recommended task order and forecast, so the advice matches the planner.

**Known limitations**

- Data is saved only in the current browser; there is no login and no sync between devices.
- The AI has no internet access: chart figures about the world (prices, rates) come from the model's memory and can be wrong, so every AI chart is labeled as an estimate.
- Undo works for tasks, notes, and pins inside an office until the page is reloaded; deleting a whole office cannot be undone.
- `/api/ai` has no login or per-user rate limit; it relies on the provider's free-tier limits.

---

## 8. Design Requirements

- **Visual style**: A bright, cute **side-view 2D pixel RPG** style. Offices look like small rooms in a fantasy-casual game world, with chibi-style characters and rounded furniture. All artwork is original and drawn by hand.
- **Colors**: Bright and saturated: sky blue backgrounds, warm wood floors, and soft pastel furniture. One accent color (orange) is used for buttons, progress bars, and highlights.
- **UI windows**: Game-style panels with rounded corners, thick borders, and a title bar, like item or quest windows in an RPG.
- **Characters**: Each advisor is a chibi character with a speech bubble. The advisor gently bounces when idle to show that it can be clicked.
- **Typography**: A pixel font for titles and labels; body text and chat use a readable font that supports Korean.
- **Interaction feedback**: Objects glow on hover or tap, so users know what is clickable.
- **Layout**: On desktop, the office scene is on the left and the open panel is on the right. On mobile, the scene is on top and the panel is below.
- **Navigation**: A top bar (🏠 Home / 🚪 Lobby / ⚙️ Engine Room / ❓ Guide / KO·EN) on every page; on phones it shows icons only. A ← button returns to the Lobby from each office.
- **Icon-first, little text**: Actions are icons (➤ send, 📌 pin, 🗑 clear, ＋ add, ✎ edit, ✓ done, ★ 📅 ⏱ quick-add). Every icon keeps its name as a tooltip and an accessible label.
- **UX principles**
    1. The office remembers, so **the user does not repeat themselves**.
    2. Advice should **become something visible** (a plan or a task), not just text.
    3. New visitors can **understand the service within one click** through sample offices.
    4. Planning should **feel like playing**, not like filling out a form.

---

## 9. Milestones

The plan spread the work over ten days. With AI help the core was built on the first day, so the actual dates are earlier; the git history shows each step.

| Planned | Actual | Milestone | Completion Criteria |
|---|---|---|---|
| 12/08 | 12/07 | PRD complete | First draft of this document, written before any code |
| 12/10 | 12/07 | First prototype | Home, Lobby, Office, Guide pages; offices in `localStorage`; KO/EN toggle (commit `b1ae80c`) |
| 12/12 | 12/07 | Office features | Pixel scene, tasks, plan, and notes working |
| 12/14 | 12/07 | AI integration + first deploy | Context-aware advisor on Vercel (commits `d3a2459`, `00edcac`) |
| — | 12/07 | CS engine + Engine Room (added scope) | Algorithms in `js/engine/` with tests (commit `9c2fd69`), UX review pass (`1e537a5`) |
| 12/16 | 12/17 | Finishing | AI charts, proactive advisor, icon-first UI, QA fixes, Start over (commits `164cfb0`–`ef7622a`) |
| 12/17 | 12/17 | Submission | PRD and AI report PDF, GitHub link, Vercel link |

---

## 10. AI Development Report

### 10.1 AI tools used

| Tool | What it was used for |
|---|---|
| **Claude Code** (Anthropic, model Claude Opus) | Main coding agent: read the handout, proposed topics, wrote the PRD and all code, ran tests, committed and pushed |
| Claude Code sub-agents | Parallel reviewers: three rounds of five reviewers each (UX, copy, AI behavior, accessibility, QA, grading, security, docs, deployment) |
| Claude in Chrome | Opened the live site in a real browser, clicked through offices, asked the advisor questions, and read the results |
| Notion connector | Read my own course notes (Machine Learning, Discrete Math, Computer Organization, Data Structures) to choose which CS concepts to build into the app |
| Context7 | Checked current Groq API documentation (for example, the `reasoning_effort` parameter) |
| Headless Chrome (DevTools protocol) | Automated screenshots and checks at desktop and phone sizes |
| **Groq API, `openai/gpt-oss-20b`** | The AI inside the product: the office advisor |

### 10.2 Tasks AI helped with

- Summarizing the handout and turning it into a checklist; brainstorming and narrowing down the topic.
- Writing and revising this PRD.
- Building all pages, the pixel art (drawn in code as SVG), the Korean/English dictionary, and the Vercel function.
- Designing the CS engine (`js/engine/`) from my course notes, with unit tests (`npm test`).
- Reviewing the site with several AI reviewers, then fixing what they found.
- Testing the deployed site in Chrome, including real advisor answers.

### 10.3 Representative prompts (quoted as typed, with English translation)

1. **Choosing the topic**
   > "ㅇㅋ. 뭔가 신박한데, 뭔가 학생들이 사용하기 좋으면서, 교수들도 활용할 수 있고 이전까진 없었는데, 켄텍 대학생들에게 특화된 무언가의 주제. 어때? CNN, RNN, API 호출 이런거 다 활용하면 좋겠어"

   *"Something new that students would like to use, that professors could use too, that didn't exist before, made for KENTECH students. Ideally it uses CNN, RNN, and API calls."* Later I asked whether CNN/RNN were required, found they were not, and dropped them instead of forcing them in.

2. **Fixing the concept**
   > "인수인계 컨셉은 버리고. 걍 나만의 사무실 여러개를 만들어주고, 내가 나만의 선호도 혹은 맥락을 제공해주면 그거에 맞춤형으로 조언을 해주는 사무실을 구성해주는 컨셉 어떰?"

   *"Drop the hand-over idea. Just let me make several offices of my own; when I give my preferences or context, the office gives advice tailored to them."* This became MyOffice.

3. **Setting the requirements**
   > "MyOffice로 ㄱㄱ. 사이트 언어는 한국어 영어 둘다. ai 답변언어는 사용자의 언어에 맞춰서. … 디자인은 직접 만들어봐. … 예시 사무실은 경제 팀, 연구실, 공부방."

   *"Go with MyOffice. Site in both Korean and English; AI replies in the user's language. Make the design yourself. Sample offices: Economics Team, Research Lab, Study Room."*

4. **Packing in computer science**
   > "너 노션이랑 다른거 접속할 수 있냐? 거기 보면 여러개의 컴퓨터 사이언스 지식들이 있잖아. 그런거 융합체로 가능한한 고봉밥처럼 눌러담고 싶음. 지식의 집약체 느낌으로. 뭐뭐 채택하면 좋을지 분석해봐."

   *"Can you read my Notion? There is a lot of CS knowledge there. I want to pack in as much as possible, like a heaping bowl of rice. Analyze what to adopt."* Result: the algorithms in section 7 and the Engine Room page. Concepts with no real job in the app (assembly, SVM, PCA) were rejected on purpose.

5. **Reviewing with many agents**
   > "깐깐한 보조 에이전트 5명을 소환해서 마개조해보도록해. 난잡한 느낌을 없애고 최대한 ux ui를 개선하도록!"

   *"Summon five strict helper agents and overhaul it. Remove the cluttered feel and improve the UX/UI as much as possible."*

6. **Making the advisor useful**
   > "애가 너무 멍청한데? 그래프를 만들어달라 했는데 자꾸 날 뭔가 시키려고 함" … "chartgpt 알지? 약간 그런 느낌으로 해야해. 다만 다양한 분야에 있어서 그런 느낌으로 가도록"

   *"It's too dumb. I asked for a graph and it keeps telling me to do things." … "You know ChartGPT? It should feel like that, across many topics."* This led to real charts (F18) and the proactive advisor (F19).

7. **Less text**
   > "전반적으로 텍스트양을 줄이고, 아이콘만으로도 직관적으로 사이트 기능을 확인할 수 있도록 할 것"

   *"Reduce the amount of text overall, so the site's functions are clear from icons alone."* This led to F20.

### 10.4 What I changed or improved in the AI's output

- **Topic and concept.** The first ideas were a lab hand-over tool and features built around CNN/RNN. I rejected both and steered toward a general personal-office service that a grader can try without typing anything (sample offices).
- **Design.** I asked for a game-like look, but the artwork had to be original. All sprites are drawn in code, with no copied game assets.
- **Advisor behavior.** The first advisor told me how to make a chart in Excel instead of making it. When I asked for a graph, it drew text bars with wrong lengths (1 done was shown as 7 blocks). I pushed for real charts: the model now returns numbers only, the server counts my tasks and validates the chart, and the browser draws it.
- **Too much text.** The AI-written interface had long explanations everywhere. I had it cut copy on every page and replace buttons with icons.
- **Honesty about AI numbers.** On the live site the advisor drew Korean interest rates that did not match reality. I added an "AI estimate" caption under every AI chart instead of pretending the numbers are facts.
- **Login.** I asked whether there was a login. Instead of adding one on the deadline day, I chose a "Start over" button (F21) and documented the limitation.

### 10.5 Bugs and limitations found, and how they were fixed

| # | Problem | Fix |
|---|---|---|
| 1 | AI replies showed raw markdown and code fences in the plain-text chat | Server strips markdown before replying (`toPlainText`, commit `00edcac`) |
| 2 | Opening an office id that does not exist showed a broken page | "Office not found" view with a link back (`00edcac`) |
| 3 | The model computed weekdays and "days left" wrongly | The server computes dates and weekdays and states them as facts in the prompt |
| 4 | A stray `}` in the CSS silently disabled every rule after it | Removed it and checked brace balance |
| 5 | Quick-add `@02-30` (an impossible date) threw an error | Dates are validated and left as text if invalid; covered by a test |
| 6 | An English question did not find a Korean sample note | Sample notes are indexed in both languages |
| 7 | Advisor charts were drawn as wrong text bars | Chart spec (`CHART:`) validated on the server and drawn as SVG (`0522095`) |
| 8 | The model formatted the chart loosely (multi-line JSON, backticks, `"5.1%"`) | Lenient parser that is still strict about content, with tests (`5956eb4`) |
| 9 | The ✓ "done" buttons did nothing: they changed a copy of the task | Look up the stored task by id (`5d66f74`) |
| 10 | One broken chart saved in the chat froze the whole Chat tab, even after reload | The browser re-validates stored charts and skips bad ones (`5d66f74`) |
| 11 | Removing `@date` while editing a task kept the old due date; editing a sample office lost its other language | Clear the due date before applying edits; keep `{ko, en}` text unless the field really changed (`5d66f74`) |
| 12 | The advisor repeated chart numbers as a list and skipped follow-up questions | Prompt rules with a literal example line; checked again on the live site (`8d055b8`) |
| 13 | The API key was pasted into the AI chat during setup | I replaced the key at once; the key lives only in Vercel environment variables and the history was checked for secrets |
| 14 | `git push` failed with keychain error `-25308` over remote desktop | Unlocked the macOS keychain and pushed again |

Remaining limitations are listed in section 7 (no login or sync, AI figures can be wrong, open API endpoint).

### 10.6 Final deployment

- **Live site**: https://myoffice-sand.vercel.app
- **GitHub**: https://github.com/heeseon28/MyOffice
