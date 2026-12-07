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

## Tech stack

- HTML, CSS, JavaScript (ES modules, no build step)
- Pixel art drawn in code (`js/sprites.js`): each sprite is a character grid rendered as SVG
- Data stored in the browser with `localStorage`
- AI: [Groq API](https://groq.com) with the open gpt-oss model, called from a Vercel Serverless Function (`api/ai.js`) so the API key never reaches the browser
- Deployed on Vercel

## Project structure

```
index.html  lobby.html  office.html  about.html   # pages
css/style.css                                    # all styles
js/i18n.js       # Korean/English text
js/common.js     # shared page setup (language toggle, nav, helpers)
js/store.js      # localStorage, progress, D-day
js/samples.js    # three sample offices
js/sprites.js    # pixel art
js/home.js  js/lobby.js  js/office.js  js/about.js   # page scripts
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
