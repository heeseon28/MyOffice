import { initPage, el } from './common.js';
import { tx } from './i18n.js';
import { buildSamples } from './samples.js';
import { THEMES } from './store.js';
import { advisorSVG } from './sprites.js';

// Decorative stage: the three sample advisors standing on the grass.
function renderStage() {
  const stage = document.getElementById('hero-stage');
  stage.replaceChildren(
    ...buildSamples().map((o, i) => {
      const fig = el('a', { className: 'stage-char', href: `/office?id=${o.id}` });
      const sprite = el('span', { className: 'obj-svg bounce' });
      sprite.style.animationDelay = `${i * 0.25}s`;
      sprite.innerHTML = advisorSVG(o.advisor.hair, THEMES[o.theme].door);
      fig.append(sprite, el('span', { className: 'name-tag', textContent: tx(o.name) }));
      return fig;
    })
  );
}

initPage(renderStage);
renderStage();
