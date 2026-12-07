# 🏢 MyOffice

**One pixel office for every goal, each with an AI advisor that remembers your context.**
목표마다 하나씩, 맥락을 기억하는 AI 조언자가 있는 나만의 픽셀 사무실.

- **Live demo**: https://myoffice-sand.vercel.app
- **Repository**: https://github.com/heeseon28/MyOffice
- Introduction to AI Programming · 2026 Fall · Assignment 3

## Overview

Students juggle several goals at once: team projects, research, and exams. General AI chatbots make you re-explain your situation every time, and their advice disappears into a long chat log.

MyOffice gives each goal its own **office**. An office stores its goal, deadline, your preferences, and notes. The **AI advisor** in that office answers with that context, in the language you write in (Korean or English). Good advice can be pinned to the **whiteboard**, and tasks go on the **desk memo** with a progress bar.

## Main features

| Feature | Description |
|---|---|
| Lobby | All your offices as doors in a building. Create, edit, delete offices |
| Pixel office | Click the advisor, desk, whiteboard, or cabinet to open its panel |
| AI advisor | Context-aware chat (goal, deadline, preferences, tasks, notes), replies in your language |
| Desk memo | To-do checklist with a progress bar |
| Whiteboard | Pinned AI plans and a D-day counter |
| Cabinet | Notes and links that are also sent to the AI as context |
| Sample offices | Economics Team, Research Lab, Study Room, ready to try without typing |
| KO / EN | The whole interface switches between Korean and English |
| Engine Room | A page that runs every algorithm below live on the selected office's data |

## Under the hood: computer science inside MyOffice

Each concept does a real job in the app (code in `js/engine/`, pure functions tested by `npm test`).

| Feature | Concept | Course | Code |
|---|---|---|---|
| Only the cabinet notes closest to your question are sent to the AI (RAG) | TF-IDF + cosine similarity, k-nearest neighbors; Hangul bigrams so Korean particles still match | Machine Learning | `tfidf.js` |
| Forecast finish date and "N days late/early" on the whiteboard | Least-squares linear regression on (day, tasks finished) | Machine Learning | `regression.js` |
| "Next task" on the desk memo | Binary-heap priority queue, score = importance × urgency | Data Structures | `heap.js`, `tasks.js` |
| Task order that respects "after #2" dependencies, with cycle detection | Topological sort (Kahn's algorithm, BFS) with the heap as its queue | Discrete Math (graphs) | `graph.js` |
| Today's plan that fills your free minutes, in the same order as "Next task"; the Engine Room compares it with EDF (Earliest Deadline First) | Scheduling: priority order vs. EDF | Computer Organization (processes) | `tasks.js` |
| Advisor mood: idle / thinking / talking / celebrate / error | Finite state machine with a transition table | Discrete Math (FSM) | `fsm.js` |
| Repeated questions answered instantly; failed calls retried | LRU cache; exponential backoff with jitter | Computer Organization (caching, TCP) | `net.js` |
| Your character walks around the furniture to the object you click | A* search with the Manhattan heuristic | Artificial Intelligence | `astar.js` |
| New advisor's hair color picked from the office name | FNV-1a hash + modulo | Discrete Math (number theory) | `hash.js` |
| Undo a delete (button or Ctrl/⌘+Z) | Stack | Data Structures | `office.js` |

The AI also receives the app's own analysis (recommended task order and forecast), so its advice matches what the planner computed.

**Quick-add syntax** on the desk memo: `Make slides !3 @12-10 ~45m #2` means importance 3, due Dec 10, about 45 minutes, after task #2. Click a task's text to edit it with the same syntax.

## Tech stack

- HTML, CSS, JavaScript (ES modules, no build step)
- Pixel art drawn in code (`js/sprites.js`): each sprite is a character grid rendered as SVG
- Data stored in the browser with `localStorage`
- AI: [Groq API](https://groq.com) with the open gpt-oss model, called from a Vercel Serverless Function (`api/ai.js`) so the API key never reaches the browser
- Deployed on Vercel

## Project structure

```
index.html  lobby.html  office.html  engine.html  about.html   # pages
css/style.css                                    # all styles
js/i18n.js       # Korean/English text
js/common.js     # shared page setup (language toggle, nav, helpers)
js/store.js      # localStorage, progress, D-day
js/samples.js    # three sample offices
js/sprites.js    # pixel art
js/engine/       # algorithms: tfidf, regression, heap, graph, tasks, fsm, net, astar, hash
js/home.js  js/lobby.js  js/office.js  js/engine-page.js  js/about.js   # page scripts
api/ai.js        # serverless function: validates input, builds the prompt, calls Groq
tests/check.mjs  # self-checks
```

## Run locally

Requirements: Node.js 18+ and a free Groq API key.

```bash
# 1. Install the Vercel CLI once
npm i -g vercel

# 2. Put your key in a local env file (never commit it)
echo "GROQ_API_KEY=your_key_here" > .env.local

# 3. Run the site and the /api/ai function together
vercel dev
# open http://localhost:3000
```

Without a key, every page still works; only the AI advisor shows an error with a retry button.

Run the self-checks:

```bash
npm test
```

## Deploy

1. Push this repository to GitHub.
2. In Vercel, **Add New → Project** and import the repository (no build settings needed).
3. In **Settings → Environment Variables**, add `GROQ_API_KEY`. Optionally add `GROQ_MODEL` (default `openai/gpt-oss-20b`).
4. Deploy, then put the URL at the top of this README.

## Limitations

- Data lives only in the current browser; there is no sync between devices.
- The free Groq tier has rate limits. When it is hit, the advisor asks you to retry.
- AI answers can be wrong. Double-check important dates and facts.

## Credits

- Pixel art: drawn in code for this project
- Font: [Galmuri](https://github.com/quiple/galmuri) (SIL Open Font License)
