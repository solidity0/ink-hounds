/* Ink Pups: tame a hellhound.
   Stroke it slowly and steadily to build trust. Too rough and it gets angrier.
   It snaps without much warning: when the ring flashes, get your hand off it, or you get bitten.
   Three bites and it runs off. Each stage of trust makes it snap faster. */
(function () {
  const G = window.InkPupsGen, { stage, el, svgUrl, done, rnd, toast } = WL;
  const base = String(rnd());
  const BITES = 3;
  let n = 1, piece = null, calm = 0, down = false, over = false, lastPt = null, lastMoveT = 0, raf = 0, won = false, lost = false, lastT = 0;
  let bites = 0, snapAt = 0, warnAt = 0, snapping = false, warned = false, roughT = 0, avg = 0;

  document.head.appendChild(el('style', null, `
    .pp{display:grid;gap:12px;padding:clamp(14px,3vw,24px);justify-items:center}
    .pp-top{display:flex;gap:16px;align-items:center;justify-content:center;flex-wrap:wrap}
    .pp-bites{display:flex;gap:6px;font-size:22px}.pp-bites span{transition:opacity .2s,filter .2s}.pp-bites span.gone{opacity:.25;filter:grayscale(1)}
    .pp-dog{width:min(72vw,330px);aspect-ratio:1;border-radius:22px;overflow:hidden;border:3px solid #ff5a3c66;background:#000;cursor:grab;touch-action:none;position:relative;transition:box-shadow .15s}
    .pp-dog:active{cursor:grabbing}
    .pp-dog img{width:100%;height:100%;display:block;pointer-events:none;transition:transform .12s}
    .pp-dog.warn{animation:warn .18s steps(2) infinite}
    @keyframes warn{0%{box-shadow:0 0 0 6px #ff2a00,0 0 40px #ff2a00}100%{box-shadow:0 0 0 2px #ff2a0055}}
    .pp-dog.snap img{transform:scale(1.18) translateY(4%)}
    .pp-dog.bit{animation:bit .4s}
    @keyframes bit{0%,100%{filter:none}30%{filter:brightness(2) saturate(3) hue-rotate(-20deg)}}
    .pp-dog.calm{border-color:#ffae00!important;box-shadow:0 0 60px #ffae0088!important}
    .pp-stage{font:700 12px/1 ui-monospace,Menlo,monospace;letter-spacing:.14em;text-transform:uppercase;opacity:.75}
    .pp .meter{width:min(80vw,360px)}
    .pp-speed{width:min(80vw,360px);height:6px;border-radius:9px;background:linear-gradient(90deg,#555 0 2%,#3ddc84 2% 65%,#ff3b1f 65%);position:relative;opacity:.85}
    .pp-speed b{position:absolute;top:-4px;width:4px;height:14px;background:#fff;border-radius:2px;left:0;transition:left .1s}
    .pp-heart{position:absolute;font-size:22px;pointer-events:none;animation:heart .9s ease-out forwards}
    @keyframes heart{from{opacity:1;transform:translate(-50%,-50%) scale(.6)}to{opacity:0;transform:translate(-50%,-160%) scale(1.3)}}
    .pp{transition:background .8s;border-radius:14px}
    .pp.tamed{background:radial-gradient(circle at 50% 45%,#2fbf5f,#0f5a2a 70%,#06301a)}
    .pp.tamed .meter>i{background:#3ddc84!important;box-shadow:0 0 14px #3ddc84!important}
    .pp.tamed .pp-dog{border-color:#3ddc84!important;box-shadow:0 0 70px #3ddc84aa!important}
    .pp.tamed .big{color:#eaffef!important}
    .pp-over{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:#000c;text-align:center;padding:16px}`));

  const box = el('div', 'pp');
  box.innerHTML = '<div class="pp-top"><span class="pp-stage"></span><span class="pp-bites"></span></div><p class="big pp-msg"></p>' +
    '<div class="pp-dog"><img alt="Ink Pup"></div>' +
    '<div class="meter"><i></i></div><div class="pp-speed" title="Stroke speed"><b></b></div>' +
    '<p class="muted pp-tip">Stroke it steadily, keep the needle in the green. When the ring flashes red, get your hand off it fast.</p>' +
    '<button class="btn ghost pp-next" type="button">Meet another pup</button>';
  stage.appendChild(box);
  const dog = box.querySelector('.pp-dog'), img = dog.querySelector('img'), bar = box.querySelector('.meter i'), msg = box.querySelector('.pp-msg'),
    needle = box.querySelector('.pp-speed b'), stg = box.querySelector('.pp-stage'), bitesEl = box.querySelector('.pp-bites');

  const level = () => (calm < 34 ? 0 : calm < 67 ? 1 : 2);
  const STAGES = ['Stage 1 · Hostile', 'Stage 2 · Wary', 'Stage 3 · Testing you'];
  function scheduleSnap(now) {
    // the calmer it gets, the more it tests you: shorter gaps and shorter warnings
    const lv = level();
    const gap = [3200, 2600, 2100][lv] + Math.random() * [2400, 2000, 1500][lv];
    const warn = [1000, 850, 700][lv];
    warnAt = now + gap; snapAt = warnAt + warn; warned = false;
  }
  function drawBites() { bitesEl.innerHTML = Array.from({ length: BITES }, (_, i) => '<span class="' + (i < bites ? 'gone' : '') + '">🩸</span>').join(''); }
  const touching = () => over || down;

  function load() {
    const seed = G.hashSeed(base, n);
    const traits = G.rollTraits(seed, { locks: { vibe: ['feral'] } });
    piece = { seed, traits, index: n };
    img.src = svgUrl(G.renderSVG(piece, { animate: true }));
    calm = 0; bites = 0; won = lost = false; snapping = false; avg = 0; box.classList.remove('tamed');
    dog.classList.remove('calm', 'warn', 'snap'); dog.querySelectorAll('.pp-over').forEach((o) => o.remove());
    drawBites(); scheduleSnap(performance.now());
  }

  function rub(e) {
    if (won || lost) return;
    const r = dog.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, now = performance.now();
    if (e.pointerType !== 'mouse' && !down) return;
    if (lastPt && !snapping) {
      const d = Math.hypot(x - lastPt.x, y - lastPt.y), dt = Math.max(8, now - lastMoveT);
      avg = avg * 0.8 + (d / dt) * 0.2; // smoothed stroke speed, px per ms (one jerky move doesn't count as rough)
      const speed = avg;
      needle.style.left = Math.min(100, (speed / 4) * 100) + '%';
      if (speed > 2.6) { // too rough
        calm = Math.max(0, calm - d * 0.03);
        if (now - roughT > 900) { roughT = now; toast('Too rough! Slow down.'); }
      } else if (speed > 0.08) {
        calm = Math.min(100, calm + Math.min(dt, 50) * 0.0085); // trust grows with time spent stroking steadily, not with how fast you scribble
        if (Math.random() < d / 260) {
          const h = el('span', 'pp-heart', calm > 66 ? '💛' : '✋'); h.style.left = x + 'px'; h.style.top = y + 'px';
          dog.appendChild(h); setTimeout(() => h.remove(), 900);
        }
      }
      if (calm >= 100) return win();
    }
    lastPt = { x, y }; lastMoveT = now;
  }
  dog.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') over = true; });
  dog.addEventListener('pointerleave', () => { over = false; down = false; lastPt = null; });
  dog.addEventListener('pointerdown', (e) => { down = true; lastPt = null; try { dog.setPointerCapture(e.pointerId); } catch (_) {} });
  dog.addEventListener('pointermove', rub);
  ['pointerup', 'pointercancel'].forEach((ev) => dog.addEventListener(ev, (e) => { down = false; lastPt = null; if (e.pointerType !== 'mouse') over = false; }));

  function bitten() {
    bites++; drawBites();
    calm = Math.max(0, calm - 20);
    dog.classList.remove('bit'); void dog.offsetWidth; dog.classList.add('bit');
    if (bites >= BITES) {
      lost = true; dog.classList.remove('warn', 'snap');
      const o = el('div', 'pp-over', '<p class="big">It ran off.</p><p class="muted">Three bites. Watch for the red ring and pull away.</p><button class="btn primary" type="button">Try another pup</button>');
      o.querySelector('button').onclick = () => { n++; load(); };
      dog.appendChild(o);
    } else toast('Bitten! ' + (BITES - bites) + ' left');
  }

  function frame(t) {
    const dt = Math.min(64, t - (lastT || t)); lastT = t;
    if (!won && !lost) {
      if (!touching()) needle.style.left = '0%';
      calm = Math.max(0, calm - dt * (touching() ? 0.002 : 0.004)); // trust fades fast if you leave it alone
      if (!warned && t >= warnAt) { warned = true; dog.classList.add('warn'); }
      if (warned && !snapping && t >= snapAt) {
        snapping = true; dog.classList.remove('warn'); dog.classList.add('snap');
        if (touching()) bitten();
        setTimeout(() => { snapping = false; dog.classList.remove('snap'); scheduleSnap(performance.now()); }, 380);
      }
      const anger = 1 - calm / 100;
      if (!snapping) dog.style.transform = anger > 0.05 ? `translate(${(Math.random() - 0.5) * 7 * anger}px,${(Math.random() - 0.5) * 5 * anger}px) rotate(${(Math.random() - 0.5) * 3 * anger}deg)` : '';
      stg.textContent = STAGES[level()];
      msg.textContent = ['It\'s growling at you…', 'It\'s watching your hand…', 'Almost. Don\'t get careless…'][level()];
    }
    bar.style.width = calm + '%';
    raf = requestAnimationFrame(frame);
  }

  function win() {
    won = true; dog.style.transform = ''; dog.classList.remove('warn', 'snap'); dog.classList.add('calm'); box.classList.add('tamed'); msg.textContent = 'Tamed! It trusts you now.'; stg.textContent = 'Passed';
    const still = G.renderSVG(piece, { animate: false }), anim = G.renderSVG(piece, { animate: true });
    const name = G.characterName ? G.characterName(piece.index, piece.seed) : 'Ink Pup';
    setTimeout(() => done({ name, id: base + ':' + n, svg: anim, svgStatic: still, traits: piece.traits }), 700);
  }

  box.querySelector('.pp-next').onclick = () => { n++; load(); };
  WL.onReplay = () => { n++; load(); };
  load(); raf = requestAnimationFrame(frame);
})();
