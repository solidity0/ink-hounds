/* Ink Hounds: "Hound Finder", a pet-adoption app for hellhounds.
   - The hero is a swipeable deck of pups: swipe right (or ♥) to pet one, left (or ✕) for the next, "Bark" to hear it.
     Each pup reacts out loud: a happy yip and panting when petted, a whine when skipped, its own bark/growl/howl.
   - The brand gets its own little header, and the old top bar becomes an app-style dock at the bottom of the screen
     holding the sound bell, "Apply" and "Check my spot". */
(function () {
  const G = window.InkPupsGen, art = document.getElementById('hero-art');
  const pretty = (v) => String(v || '').replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  // ---- page frame: brand on top, buttons in a dock at the bottom
  const top = document.querySelector('.top'), brand = top.querySelector('.brand');
  const head = WL.el('header', 'pf-head'); head.appendChild(brand); document.body.prepend(head);
  top.classList.add('dock');
  const apply = WL.el('a', 'dock-apply', '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7.5 6.5a2.5 2.5 0 1 0-3.6 3.4A2.5 2.5 0 1 0 7 14l10-.1a2.5 2.5 0 1 0 3.1-4.1 2.5 2.5 0 1 0-3.6-3.4 2.5 2.5 0 0 0-.4 1.6H7.9a2.5 2.5 0 0 0-.4-1.1z"/></svg><span>Apply</span>');
  apply.href = '#tasks';
  top.appendChild(apply);
  document.body.classList.add('has-dock');

  // ---- the deck
  art.removeAttribute('aria-hidden');
  art.innerHTML = '<div class="pf-stack" aria-live="polite"></div>'
    + '<div class="pf-actions"><button type="button" class="pf-no" aria-label="Next hound">✕</button>'
    + '<button type="button" class="pf-bark">Bark</button>'
    + '<button type="button" class="pf-yes" aria-label="Pet this hound">♥</button></div>'
    + '<p class="pf-hint">Swipe right to pet · left for the next hound</p>';
  const stack = art.querySelector('.pf-stack');
  const VOICES = [
    { snd: 'bark', k: 0.75, say: 'WOOF!' }, { snd: 'bark', k: 1.35, say: 'ARF ARF!' },
    { snd: 'growl', k: 1, say: 'grrrr…' }, { snd: 'howl', k: 1, say: 'AWOOOO!' }, { snd: 'yip', k: 1.15, say: 'YIP!' }
  ];
  const base = WL.rnd() % 100000;
  let n = 0;
  const say = (snd, k) => window.WLMusic && WLMusic.sfx(snd, { k, vol: snd === 'howl' ? 0.16 : snd === 'growl' ? 0.22 : snd === 'pant' ? 0.12 : snd === 'whine' ? 0.12 : 0.32 });

  function makeCard() {
    const i = n++, seed = G.hashSeed(String(base + i * 7919), 1), traits = G.rollTraits(seed, {});
    let name = ''; try { name = G.characterName(i + 1, seed); } catch (e) { /* older engine */ }
    const c = WL.el('article', 'pf-card');
    c.voice = VOICES[i % VOICES.length];
    c.innerHTML = '<div class="pf-art"></div><div class="pf-info"><h3></h3><p class="pf-chips"></p></div>'
      + '<b class="pf-badge yes">PET</b><b class="pf-badge no">NEXT</b><span class="pf-say"></span>';
    const a = c.querySelector('.pf-art');
    a.innerHTML = G.renderSVG({ seed, traits, index: i + 1 }, { animate: true });
    const sv = a.querySelector('svg'); if (sv) { sv.removeAttribute('width'); sv.removeAttribute('height'); }
    c.querySelector('h3').textContent = name || 'Hound #' + (i + 1);
    c.tv = pupItem(seed, traits, i + 1, name, a.innerHTML);
    const chips = c.querySelector('.pf-chips');
    [['Vibe', traits.vibe], ['Coat', traits.coatColor], ['Ears', traits.ears]].forEach(([k, v]) => {
      if (!v || v === 'none') return;
      const s = WL.el('span'); s.textContent = k + ': ' + pretty(v); chips.appendChild(s);
    });
    return c;
  }
  function pupItem(seed, traits, index, name, svg) {
    const rarity = {};
    Object.entries(traits).forEach(([k, v]) => { try { const t = G.findTrait && G.findTrait(k, v); if (t && t.rarity) rarity[k] = t.rarity; } catch (e) { /* not a table trait */ } });
    return { name: name || 'Hound #' + index, sub: 'Ink Hound #' + index, id: seed + ':' + index, svg: svg || G.renderSVG({ seed, traits, index }, { animate: true }), traits, rarity };
  }
  WL.gen = G;
  WL.pool = (n) => Array.from({ length: n }, () => { const k = WL.rnd() % 100000, seed = G.hashSeed(String(k), 1), traits = G.rollTraits(seed, {});
    let nm = ''; try { nm = G.characterName(k + 1, seed); } catch (e) { /* older engine */ }
    return pupItem(seed, traits, k + 1, nm); });
  const topCard = () => stack.lastElementChild;
  function fill() {
    while (stack.children.length < 3) stack.insertBefore(makeCard(), stack.firstChild);
    [...stack.children].forEach((c, i, all) => { c.style.setProperty('--d', all.length - 1 - i); c.classList.toggle('front', i === all.length - 1); });
  }
  function bubble(c, text) {
    const s = c.querySelector('.pf-say'); s.textContent = text;
    c.classList.remove('talk'); void c.offsetWidth; c.classList.add('talk');
  }
  function fling(dir) {
    const c = topCard(); if (!c || c.classList.contains('gone')) return;
    if (dir > 0) { say('yip', 1.2); setTimeout(() => say('pant'), 260); bubble(c, '♥ Good hound!'); }
    else { say('whine'); bubble(c, 'aww…'); }
    c.classList.add('gone'); c.style.transition = 'transform .45s ease, opacity .45s ease';
    c.style.transform = 'translate(' + dir * 140 + '%, -10px) rotate(' + dir * 24 + 'deg)'; c.style.opacity = '0';
    setTimeout(() => { c.remove(); fill(); }, 450);
  }
  function bark() { const c = topCard(); if (!c) return; say(c.voice.snd, c.voice.k); bubble(c, c.voice.say); }

  // drag / swipe the front card
  let drag = null;
  stack.addEventListener('pointerdown', (e) => {
    const c = topCard(); if (!c || !c.contains(e.target) || c.classList.contains('gone')) return;
    drag = { c, x: e.clientX, y: e.clientY, dx: 0, moved: false }; c.setPointerCapture(e.pointerId); c.style.transition = 'none';
  });
  stack.addEventListener('pointermove', (e) => {
    if (!drag) return;
    drag.dx = e.clientX - drag.x; const dy = e.clientY - drag.y;
    if (!drag.moved && Math.abs(drag.dx) < 6) return;
    drag.moved = true;
    drag.c.style.transform = 'translate(' + drag.dx + 'px,' + dy * 0.2 + 'px) rotate(' + drag.dx / 14 + 'deg)';
    drag.c.style.setProperty('--yes', Math.max(0, Math.min(1, drag.dx / 100)));
    drag.c.style.setProperty('--no', Math.max(0, Math.min(1, -drag.dx / 100)));
  });
  const end = () => {
    if (!drag) return;
    const { c, dx, moved } = drag; drag = null;
    c.style.setProperty('--yes', 0); c.style.setProperty('--no', 0);
    if (dx > 90) fling(1);
    else if (dx < -90) fling(-1);
    else { c.style.transition = 'transform .25s ease'; c.style.transform = ''; if (!moved) WL.viewTraits([c.tv], 0); }
  };
  stack.addEventListener('pointerup', end); stack.addEventListener('pointercancel', end);
  art.querySelector('.pf-yes').onclick = () => fling(1);
  art.querySelector('.pf-no').onclick = () => fling(-1);
  art.querySelector('.pf-bark').onclick = bark;
  addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input,textarea')) return;
    const r = stack.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    if (e.key === 'ArrowRight') fling(1); else if (e.key === 'ArrowLeft') fling(-1);
  });
  fill();
})();
