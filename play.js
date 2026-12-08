/* Ink Pups: a hellhound is growling at you. Pet it (rub across it) until it calms down and trusts you. */
(function () {
  const G = window.InkPupsGen, { stage, el, svgUrl, done, rnd } = WL;
  const base = String(rnd());
  let n = 1, piece = null, calm = 0, down = false, lastPt = null, raf = 0, won = false, lastT = 0;

  document.head.appendChild(el('style', null, `
    .pp{display:grid;gap:14px;padding:clamp(14px,3vw,24px);justify-items:center}
    .pp-dog{width:min(72vw,330px);aspect-ratio:1;border-radius:22px;overflow:hidden;border:2px solid #ff5a3c66;background:#000;cursor:grab;touch-action:none;position:relative}
    .pp-dog:active{cursor:grabbing}
    .pp-dog img{width:100%;height:100%;display:block;pointer-events:none}
    .pp-dog.calm{border-color:#5dff9a99;box-shadow:0 0 50px -10px #5dff9a}
    .pp .meter{width:min(80vw,360px)}
    .pp-heart{position:absolute;font-size:22px;pointer-events:none;animation:heart .9s ease-out forwards}
    @keyframes heart{from{opacity:1;transform:translate(-50%,-50%) scale(.6)}to{opacity:0;transform:translate(-50%,-160%) scale(1.3)}}`));

  const box = el('div', 'pp');
  box.innerHTML = '<p class="big pp-msg">It\'s growling at you…</p><div class="pp-dog"><img alt="Ink Pup"></div>' +
    '<div class="meter"><i></i></div><p class="muted pp-tip">Rub across the pup to calm it down. Don\'t stop, or it gets angry again.</p>' +
    '<button class="btn ghost pp-next" type="button">Meet another pup</button>';
  stage.appendChild(box);
  const dog = box.querySelector('.pp-dog'), img = dog.querySelector('img'), bar = box.querySelector('.meter i'), msg = box.querySelector('.pp-msg');

  function load() {
    const seed = G.hashSeed(base, n);
    const traits = G.rollTraits(seed, { locks: { vibe: ['feral'] } });
    piece = { seed, traits, index: n };
    img.src = svgUrl(G.renderSVG(piece, { animate: true }));
    calm = 0; won = false; dog.classList.remove('calm'); msg.textContent = 'It\'s growling at you…';
  }

  function rub(e) {
    if (won) return;
    const r = dog.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const touch = e.pointerType !== 'mouse';
    if (!(down || !touch)) return; // mouse: hovering counts; touch: finger must be down
    if (lastPt) {
      const d = Math.hypot(x - lastPt.x, y - lastPt.y);
      calm = Math.min(100, calm + Math.min(d, 40) * 0.04);
      if (calm >= 100) return win();
      if (Math.random() < d / 220) {
        const h = el('span', 'pp-heart', calm > 60 ? '💛' : '✋'); h.style.left = x + 'px'; h.style.top = y + 'px';
        dog.appendChild(h); setTimeout(() => h.remove(), 900);
      }
    }
    lastPt = { x, y };
  }
  dog.addEventListener('pointerdown', (e) => { down = true; lastPt = null; try { dog.setPointerCapture(e.pointerId); } catch (_) {} });
  dog.addEventListener('pointermove', rub);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => dog.addEventListener(ev, () => { down = false; lastPt = null; }));

  function frame(t) {
    const dt = Math.min(64, t - (lastT || t)); lastT = t;
    if (!won) {
      calm = Math.max(0, calm - dt * 0.006); // it winds back up if you stop
      const anger = 1 - calm / 100;
      dog.style.transform = anger > 0.05 ? `translate(${(Math.random() - 0.5) * 7 * anger}px,${(Math.random() - 0.5) * 5 * anger}px) rotate(${(Math.random() - 0.5) * 3 * anger}deg)` : '';
      msg.textContent = calm < 30 ? 'It\'s growling at you…' : calm < 70 ? 'It\'s settling down…' : 'Almost there, keep going…';
      if (calm >= 100) win();
    }
    bar.style.width = calm + '%';
    raf = requestAnimationFrame(frame);
  }

  function win() {
    won = true; dog.style.transform = ''; dog.classList.add('calm'); msg.textContent = 'It trusts you now.';
    const still = G.renderSVG(piece, { animate: false }), anim = G.renderSVG(piece, { animate: true });
    const name = G.characterName ? G.characterName(piece.index, piece.seed) : 'Ink Pup';
    setTimeout(() => done({ name, id: base + ':' + n, svg: anim, svgStatic: still, traits: piece.traits }), 700);
  }

  box.querySelector('.pp-next').onclick = () => { n++; load(); };
  WL.onReplay = () => { n++; load(); };
  load(); raf = requestAnimationFrame(frame);
})();
