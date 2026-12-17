// Vercel Serverless Function: POST /api/ai
// Builds a system prompt from the office context and calls Groq (gpt-oss).
// The API key stays on the server (GROQ_API_KEY environment variable).

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MAX_MESSAGES = 12;
const MAX_MSG_CHARS = 2000;

const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const strList = (v, max = 20) => (Array.isArray(v) ? v.slice(0, max).map((x) => str(x, 600)).filter(Boolean) : []);

const DATE = /^\d{4}-\d{2}-\d{2}$/;

// Input comes from the browser, so never trust its shape or size.
export function validate(body) {
  if (!body || typeof body !== 'object') throw new Error('Invalid JSON body');
  const o = body.office && typeof body.office === 'object' ? body.office : {};
  const office = {
    name: str(o.name, 60),
    advisor: str(o.advisor, 40) || 'Advisor',
    goal: str(o.goal, 400),
    deadline: DATE.test(o.deadline) ? o.deadline : '',
    preferences: str(o.preferences, 400),
    todos: Array.isArray(o.todos)
      ? o.todos
          .slice(0, 30)
          .map((x) => ({ text: str(x?.text, 200), done: x?.done === true, due: DATE.test(x?.due) ? x.due : '' }))
          .filter((x) => x.text)
      : [],
    whiteboard: strList(o.whiteboard, 10),
    cabinet: strList(o.cabinet, 20),
    insights: str(o.insights, 1200),
  };
  const today = DATE.test(body.today) ? body.today : new Date().toISOString().slice(0, 10);

  if (!Array.isArray(body.messages) || body.messages.length === 0) throw new Error('messages is required');
  const messages = body.messages
    .slice(-MAX_MESSAGES)
    .filter((m) => (m?.role === 'user' || m?.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_MSG_CHARS) }));
  if (messages.at(-1)?.role !== 'user') throw new Error('The last message must be from the user');
  return { office, today, messages };
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const utcDate = (ymd) => new Date(`${ymd}T00:00:00Z`);

// The model guesses weekdays and languages badly, so compute them here and state them as facts.
export const replyLanguage = (text) => (/[\uac00-\ud7a3]/.test(text) ? 'Korean' : 'English');

// The chat shows plain text, and the model sometimes uses markdown anyway: drop bold/heading/code-fence marks, turn "* " bullets into "• ".
export const toPlainText = (text) =>
  text.replace(/\*\*(.+?)\*\*/g, '$1').replace(/^(\s*)[*-] /gm, '$1• ').replace(/^#{1,6}\s+/gm, '').replace(/^\s*```\w*\s*$\n?/gm, '');

// The model miscounts, so the app counts and states the numbers as facts.
export function taskCharts(todos) {
  if (!todos.length) return '(no tasks)';
  const done = todos.filter((x) => x.done).length;
  const byDue = {};
  todos.filter((x) => !x.done && x.due).forEach((x) => (byDue[x.due] = (byDue[x.due] || 0) + 1));
  const due = Object.entries(byDue).sort().map(([d, n]) => `${d}: ${n}`).join(', ');
  return `Done: ${done}, Open: ${todos.length - done}${due ? `. Open tasks per due date: ${due}` : ''}`;
}

// Model output is untrusted, so the chart spec is validated here. A small model formats it loosely
// (multi-line JSON, backticks, "5.1%", "1,200"), so the parser is lenient about form and strict about content.
const num = (v) => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v.replace(/[^0-9.eE+-]/g, '')) : NaN);

export function parseChart(text) {
  const at = text.search(/CHART\s*:/);
  const open = at < 0 ? -1 : text.indexOf('{', at);
  if (open < 0 || !/^CHART\s*:[\s`]*$/.test(text.slice(at, open))) return { text, chart: null };
  let depth = 0;
  let end = -1;
  // shortcut: ignores braces inside JSON strings; chart titles do not use them
  for (let i = open; i < text.length && end < 0; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}' && --depth === 0) end = i;
  }
  if (end < 0) return { text, chart: null };
  const lineEnd = text.indexOf('\n', end);
  const rest = (text.slice(0, text.lastIndexOf('\n', at) + 1) + (lineEnd < 0 ? '' : text.slice(lineEnd + 1))).replace(/^[ \t]*`+[ \t]*(?:\n|$)/gm, '').trim();
  try {
    const c = JSON.parse(text.slice(open, end + 1));
    const labels = Array.isArray(c.labels) ? c.labels.slice(0, 12).map((x) => String(x).slice(0, 30)) : [];
    const values = Array.isArray(c.values) ? c.values.slice(0, 12).map(num) : [];
    const ok =
      ['bar', 'line', 'pie'].includes(c.type) &&
      labels.length >= 2 &&
      labels.length === values.length &&
      values.every(Number.isFinite) &&
      (c.type !== 'pie' || (values.every((v) => v >= 0) && values.some((v) => v > 0)));
    // A line needs a trend: with fewer than 3 points it says nothing a bar does not
    const type = c.type === 'line' && labels.length < 3 ? 'bar' : c.type;
    return { text: rest, chart: ok ? { type, title: str(c.title, 80), unit: str(c.unit, 12), labels, values } : null };
  } catch {
    return { text: rest, chart: null };
  }
}

// Optional last line "NEXT: a | b | c" becomes one-click follow-up questions.
export function parseNext(text) {
  const m = text.match(/^[ \t•*-]*NEXT\s*:\s*(.+)$/m);
  if (!m) return { text, next: [] };
  // The advisor cannot style charts, so never offer it
  const next = m[1].split('|').map((x) => x.trim().slice(0, 60)).filter((x) => x && !/색|colou?r|스타일|style/i.test(x)).slice(0, 3);
  return { text: text.replace(m[0], '').trim(), next };
}

export function buildSystemPrompt(office, today, language = 'English') {
  const daysLeft = office.deadline ? Math.round((utcDate(office.deadline) - utcDate(today)) / 864e5) : null;
  const lines = [
    `You are "${office.advisor}", a friendly advisor character in the user's personal pixel office "${office.name}" in the MyOffice app.`,
    '',
    'OFFICE CONTEXT',
    `- Today: ${today} (${WEEKDAYS[utcDate(today).getUTCDay()]})`,
    `- Goal: ${office.goal || '(not set)'}`,
    `- Deadline: ${office.deadline ? `${office.deadline} (${WEEKDAYS[utcDate(office.deadline).getUTCDay()]}, ${daysLeft} days from today)` : '(none)'}`,
    `- User preferences and context: ${office.preferences || '(none)'}`,
    `- Desk memo tasks: ${office.todos.length ? office.todos.map((x) => `[${x.done ? 'x' : ' '}] ${x.text}${x.due ? ` (due ${x.due})` : ''}`).join('; ') : '(none)'}`,
    `- Whiteboard plans: ${office.whiteboard.length ? office.whiteboard.join(' | ') : '(none)'}`,
    `- Cabinet notes most relevant to the question: ${office.cabinet.length ? office.cabinet.join(' | ') : '(none)'}`,
    `- Planner analysis computed by the app: ${office.insights ? office.insights.replace(/\n/g, ' | ') : '(none)'}`,
    '',
    'TASK DATA (exact counts computed by the app)',
    taskCharts(office.todos),
    '',
    'RULES',
    `- The user's latest message is in ${language}. Reply ONLY in ${language}, even if the context above is in another language.`,
    '- Tailor every answer to the goal, deadline, tasks, and notes above. Follow the user preferences, including answer length and level.',
    '- Keep it short: at most 4 sentences or 5 bullets (about 80 words) unless the user asks for detail. No greeting, no restating the question.',
    '- Be concrete and actionable. For plans, use a short numbered list with days or steps.',
    '- Use the dates and weekdays given above exactly; do not compute weekdays yourself.',
    '- When suggesting what to do next, follow the recommended task order from the planner analysis unless the user asks otherwise.',
    '- Stay in character as a supportive mentor, but keep role-play light.',
    '- Do what the user asks yourself, right now, in this reply. Never hand the work back (no "try making...", "you could use Excel", "first tell me..."). Only give the user tasks when they ask for advice or a plan.',
    '- Use plain text only: no markdown tables, headings, or bold markers.',
    '- If information is missing, make a sensible assumption, say it in one short line, and still answer.',
    '',
    'CHART FORMAT (the app draws it; never draw text bars or tell the user to make a chart)',
    '- Any request for a graph, chart, plot, visual, 그래프, 차트 or 시각화, on any topic (their tasks, study, budgets, economics, science), MUST include exactly one line like:',
    'CHART: {"type":"line","title":"한국 물가상승률 2019-2023 (approx.)","unit":"%","labels":["2019","2020","2021","2022","2023"],"values":[0.4,0.5,2.5,5.1,3.6]}',
    '- One line of JSON, no code block, no backticks. values are bare numbers (5.1, not "5.1%"); the unit goes in "unit". 2-12 items, labels at most 8 characters.',
    '- "line" for change over time, "pie" for shares of a whole, "bar" to compare items. Title and labels in the reply language.',
    '- Numbers about the user\'s tasks come only from TASK DATA. For general knowledge use well-known approximate figures with the period and "approx." in the title. You have no internet: never present figures as live or today\'s data.',
    '- You may also add a chart unasked when numbers are clearer as a picture.',
    '- When you include a chart, do not list its numbers again in the text: give only the one- or two-sentence takeaway.',
    '',
    'FOLLOW-UPS',
    `- Your reply MUST end with one last line that starts with "NEXT:" and lists 3 short follow-up questions (under 20 characters each) the user would click next, in ${language}, separated by " | ". At least one asks for a chart. Only suggest things you can do in text and charts (never chart colors or styling).`,
    language === 'Korean' ? '- Example last line: NEXT: 원 그래프로 바꿔줘 | 이번 주 계획 짜줘 | 절약 팁 알려줘' : '- Example last line: NEXT: Make it a pie chart | Plan my week | Tips to save',
  ];
  return lines.join('\n');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  // Other websites may not use this endpoint (scripts can still fake Origin; shortcut: no per-user rate limit, add one if abused)
  const origin = req.headers.origin;
  if (origin && origin.replace(/^https?:\/\//, '') !== req.headers.host) return res.status(403).json({ error: 'Forbidden' });
  const key = process.env.GROQ_API_KEY;
  if (!key) return res.status(500).json({ error: 'Server is missing GROQ_API_KEY' });

  let input;
  try {
    input = validate(typeof req.body === 'string' ? JSON.parse(req.body) : req.body);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  try {
    const upstream = await fetch(GROQ_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(25000), // a stuck provider call should not hold the function until Vercel kills it
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
        messages: [{ role: 'system', content: buildSystemPrompt(input.office, input.today, replyLanguage(input.messages.at(-1).content)) }, ...input.messages],
        temperature: 0.4,
        // gpt-oss reasons first and that counts toward max_tokens; low effort keeps room for the reply and the CHART line
        ...(/gpt-oss/.test(process.env.GROQ_MODEL || 'openai/gpt-oss-20b') && { reasoning_effort: 'low' }),
        max_tokens: 2048,
      }),
    });
    if (!upstream.ok) {
      console.error('Groq error', upstream.status, await upstream.text().catch(() => ''));
      return res.status(upstream.status === 429 ? 429 : 502).json({ error: 'AI provider error' });
    }
    const data = await upstream.json();
    const { text, next } = parseNext(toPlainText(data.choices?.[0]?.message?.content ?? '').trim());
    const { text: reply, chart } = parseChart(text);
    if (!reply && !chart) return res.status(502).json({ error: 'Empty AI reply' });
    return res.status(200).json({ reply: reply || chart.title, chart, next });
  } catch (err) {
    console.error('AI request failed', err);
    return res.status(502).json({ error: 'AI request failed' });
  }
}
