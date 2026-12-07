import { lang, setLang, t } from './i18n.js';
import { daysLeft } from './store.js';

export function applyI18n(root = document) {
  document.documentElement.lang = lang;
  root.querySelectorAll('[data-i18n]').forEach((el) => (el.textContent = t(el.dataset.i18n)));
  root.querySelectorAll('[data-i18n-ph]').forEach((el) => (el.placeholder = t(el.dataset.i18nPh)));
}

// Shared setup for every page: translate, language toggle, active nav link.
export function initPage(onLangChange) {
  const btn = document.getElementById('lang-toggle');
  const paint = () => {
    applyI18n();
    btn.textContent = lang === 'ko' ? 'EN' : '한국어';
    btn.setAttribute('aria-label', lang === 'ko' ? 'Switch to English' : '한국어로 보기');
  };
  btn.addEventListener('click', () => {
    setLang(lang === 'ko' ? 'en' : 'ko');
    paint();
    onLangChange?.();
  });
  const path = location.pathname.replace(/\.html$/, '').replace(/\/index$/, '/');
  document.querySelectorAll('.topbar nav a').forEach((a) => {
    if (a.getAttribute('href') === path) a.setAttribute('aria-current', 'page');
  });
  paint();
}

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  Object.assign(node, props);
  node.append(...children);
  return node;
}

// action: optional { label, onClick } shown as a button inside the toast (e.g. Undo).
export function toast(msg, action) {
  const box = document.getElementById('toast');
  if (!box) return;
  box.replaceChildren(msg);
  if (action) {
    const btn = el('button', { type: 'button', className: 'toast-btn', textContent: action.label });
    btn.onclick = () => {
      box.classList.remove('show');
      action.onClick();
    };
    box.append(btn);
  }
  box.classList.toggle('actionable', Boolean(action));
  box.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => box.classList.remove('show'), action ? 4500 : 1800);
}

export function ddayText(deadline) {
  const n = daysLeft(deadline);
  if (n === null) return '';
  return n > 0 ? t('dday.left', { n }) : n === 0 ? t('dday.today') : t('dday.past', { n: -n });
}
