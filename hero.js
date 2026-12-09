/* Ink Pups hero: a snarling pup inside a ring of fire, embers drifting up the whole page. */
(function () {
  const G = window.InkPupsGen, art = document.getElementById('hero-art');
  const seed = G.hashSeed(String(WL.rnd()), 1);
  const traits = G.rollTraits(seed, { locks: { vibe: ['feral'] } });
  // the pup is drawn straight into the page so it keeps moving on iPhones too
  art.innerHTML = '<div class="ring"></div><div class="pup" role="img" aria-label="An Ink Pup"></div>';
  const pup = art.querySelector('.pup');
  pup.innerHTML = G.renderSVG({ seed, traits, index: 1 }, { animate: true });
  const sv = pup.querySelector('svg'); if (sv) { sv.removeAttribute('width'); sv.removeAttribute('height'); }
  const embers = WL.el('div', 'embers');
  const n = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 26;
  for (let i = 0; i < n; i++) {
    const e = WL.el('i');
    e.style.cssText = `left:${Math.random() * 100}%;--dx:${(Math.random() - 0.5) * 160}px;animation-duration:${7 + Math.random() * 9}s;animation-delay:${-Math.random() * 14}s;opacity:${0.4 + Math.random() * 0.6};transform:scale(${0.5 + Math.random()})`;
    embers.appendChild(e);
  }
  document.body.prepend(embers);
})();
