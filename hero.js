/* Ink Hounds: "The Kennel Ledger".
   The hero is one hound portrait on a ledger plate (live, animated), with its name, number and traits underneath.
   It turns to the next hound on its own every few seconds, or on "Next hound" / the arrow keys; clicking the
   portrait opens the full trait sheet. */
(function () {
  const G = window.InkPupsGen, art = document.getElementById('hero-art');
  const pretty = (v) => String(v || '').replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  art.removeAttribute('aria-hidden');
  art.innerHTML = '<figure class="ih-plate"><div class="ih-art" role="button" tabindex="0" aria-label="See this hound’s traits"></div>'
    + '<figcaption><div class="ih-cap"><h3 class="ih-name"></h3><span class="ih-no"></span></div><p class="ih-traits"></p></figcaption></figure>'
    + '<div class="ih-next"><small>From the kennel ledger</small><button type="button">Next hound</button></div>';
  const box = art.querySelector('.ih-art'), nameEl = art.querySelector('.ih-name'), noEl = art.querySelector('.ih-no'), trEl = art.querySelector('.ih-traits');

  function houndItem(seed, traits, index, name, svg) {
    const rarity = {};
    Object.entries(traits).forEach(([k, v]) => { try { const t = G.findTrait && G.findTrait(k, v); if (t && t.rarity) rarity[k] = t.rarity; } catch (e) { /* not a table trait */ } });
    return { name: name || 'Hound #' + index, sub: 'Ink Hound #' + index, id: seed + ':' + index, svg: svg || G.renderSVG({ seed, traits, index }, { animate: true }), traits, rarity };
  }
  WL.gen = G;
  WL.pool = (n) => Array.from({ length: n }, () => { const k = WL.rnd() % 100000, seed = G.hashSeed(String(k), 1), traits = G.rollTraits(seed, {});
    let nm = ''; try { nm = G.characterName(k + 1, seed); } catch (e) { /* older engine */ }
    return houndItem(seed, traits, k + 1, nm); });

  const base = WL.rnd() % 100000;
  let n = 0, current = null, timer = 0;
  function show() {
    const i = n++, no = (base + i * 7919) % 10000, seed = G.hashSeed(String(base + i * 7919), 1), traits = G.rollTraits(seed, {});
    let name = ''; try { name = G.characterName(no + 1, seed); } catch (e) { /* older engine */ }
    const svg = G.renderSVG({ seed, traits, index: no + 1 }, { animate: true });
    current = houndItem(seed, traits, no + 1, name, svg);
    const old = [...box.querySelectorAll('svg')];
    box.insertAdjacentHTML('beforeend', svg);
    const sv = box.lastElementChild; sv.removeAttribute('width'); sv.removeAttribute('height');
    if (old.length) { sv.classList.add('out'); requestAnimationFrame(() => requestAnimationFrame(() => sv.classList.remove('out'))); setTimeout(() => old.forEach((o) => o.remove()), 950); }
    nameEl.textContent = current.name;
    noEl.textContent = 'No. ' + String(no + 1).padStart(4, '0');
    trEl.textContent = [traits.vibe && pretty(traits.vibe), traits.coatColor && pretty(traits.coatColor) + ' coat', traits.ears && traits.ears !== 'none' && pretty(traits.ears) + ' ears']
      .filter(Boolean).join(' · ');
    clearTimeout(timer); timer = setTimeout(show, 9000);
  }
  art.querySelector('.ih-next button').onclick = show;
  const open = () => current && WL.viewTraits([current], 0);
  box.addEventListener('click', open);
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input,textarea')) return;
    const r = box.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    if (e.key === 'ArrowRight') show();
  });
  document.addEventListener('visibilitychange', () => { clearTimeout(timer); if (!document.hidden) timer = setTimeout(show, 9000); });
  show();
})();
