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

// The model may add one "CHART: {json}" line; the browser draws it. Model output is untrusted, so validate it.
export function parseChart(text) {
  const m = text.match(/^[ \t]*CHART:[ \t]*(\{.*\})[ \t]*(?:\n|$)/m);
  if (!m) return { text, chart: null };
  const rest = text.replace(m[0], '').trim();
  try {
    const c = JSON.parse(m[1]);
    const labels = Array.isArray(c.labels) ? c.labels.slice(0, 12).map((x) => String(x).slice(0, 30)) : [];
    const values = Array.isArray(c.values) ? c.values.slice(0, 12).map(Number) : [];
    const ok =
      ['bar', 'line', 'pie'].includes(c.type) &&
      labels.length >= 2 &&
      labels.length === values.length &&
      values.every(Number.isFinite) &&
      (c.type !== 'pie' || (values.every((v) => v >= 0) && values.some((v) => v > 0)));
    return { text: rest, chart: ok ? { type: c.type, title: str(c.title, 80), unit: str(c.unit, 12), labels, values } : null };
  } catch {
    return { text: rest, chart: null };
  }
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
    '- Be concrete and actionable. For plans, use a short numbered list with days or steps.',
    '- Use the dates and weekdays given above exactly; do not compute weekdays yourself.',
    '- When suggesting what to do next, follow the recommended task order from the planner analysis unless the user asks otherwise.',
    '- Stay in character as a supportive mentor, but keep role-play light.',
    '- Do what the user asks yourself, right now, in this reply. Never hand the work back (no "try making...", "you could use Excel", "first tell me..."). Only give the user tasks when they ask for advice or a plan.',
    '- Be proactive: when the user asks for something, deliver it fully, then end with one short offer of the next concrete thing you can do for them.',
    '- CHARTS: whenever the user asks for a graph, chart, or visual, or when numbers are easier to see as a picture (any topic: their tasks, study time, budgets, economics, science, comparisons), add exactly one line: CHART: {"type":"bar","title":"...","unit":"...","labels":["A","B"],"values":[1,2]} as one-line JSON, 2-12 items, plain numbers. The app draws it, so never draw text bars yourself. Use "line" for change over time, "pie" for shares of a whole, "bar" to compare items. Write the labels and title in the reply language. After the chart line, give the key takeaway in one or two sentences.',
    '- Chart numbers about the user\'s tasks must come from TASK DATA. For general knowledge (for example past inflation rates), use well-known approximate figures, put the period and "approx." in the title, and never present them as live or today\'s data. You have no internet: for today\'s prices or news, say so and chart what you do know.',
    '- Use plain text only: no markdown tables, headings, or bold markers.',
    '- If information is missing, make a sensible assumption, say it in one short line, and still answer.',
  ];
  return lines.join('\n');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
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
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
        messages: [{ role: 'system', content: buildSystemPrompt(input.office, input.today, replyLanguage(input.messages.at(-1).content)) }, ...input.messages],
        temperature: 0.6,
        max_tokens: 2048,
      }),
    });
    if (!upstream.ok) {
      console.error('Groq error', upstream.status, await upstream.text().catch(() => ''));
      return res.status(upstream.status === 429 ? 429 : 502).json({ error: 'AI provider error' });
    }
    const data = await upstream.json();
    const { text: reply, chart } = parseChart(toPlainText(data.choices?.[0]?.message?.content ?? '').trim());
    if (!reply && !chart) return res.status(502).json({ error: 'Empty AI reply' });
    return res.status(200).json({ reply, chart });
  } catch (err) {
    console.error('AI request failed', err);
    return res.status(502).json({ error: 'AI request failed' });
  }
}
