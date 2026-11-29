// Section motion for sabr: a chunked download bar; a click cuts the link and sabr resumes from the last verified offset while git falls back to zero.
// Lives in "How sabr clone works" (.how) because the hero already has its own dune/caravan canvas (.sky, fx.js).
(() => {
  const hero = document.querySelector('.how');
  if (!hero) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'site-motion';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;border-radius:inherit';
  hero.style.position = 'relative';
  hero.style.isolation = 'isolate';
  hero.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0.5, y: 0.5, inside: false };
  let w = 0, h = 0, dpr = 1, raf = 0, visible = true, t = 0;
  const color = (name, fb) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fb;

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = hero.clientWidth; h = hero.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  // --- subject-specific state and drawing ---
  const CHUNKS = 16;
  let sabr = 0.62, git = 0.62, verified = 0.5625, cut = 0, cutAt = 0, hold = 0, drops = 0;

  function cutLink() {
    cut = 50; cutAt = sabr; drops++;
    sabr = verified; // resume from the last checksum-verified chunk, never from zero
    git = 0;
  }

  function bar(x0, y, len, p, fill, track, alpha) {
    ctx.globalAlpha = alpha * 0.5; ctx.fillStyle = track; ctx.fillRect(x0, y, len, 8);
    ctx.globalAlpha = alpha; ctx.fillStyle = fill; ctx.fillRect(x0, y, len * p, 8);
  }

  function draw() {
    const accent = color('--accent', '#c2410c'), good = color('--good', '#15803d'), bad = color('--bad', '#b91c1c');
    const line = color('--line', '#ecd3b4'), muted = color('--muted', '#7c5a3d');
    const rtl = document.documentElement.dir === 'rtl';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    // bandwidth follows the pointer: further toward the inline end = faster link
    const bw = 0.0012 + (pointer.inside ? (rtl ? 1 - pointer.x : pointer.x) : 0.4) * 0.004;
    if (cut > 0) cut--;
    else if (hold > 0) { if (--hold === 0) { sabr = git = verified = 0; } }
    else {
      sabr = Math.min(1, sabr + bw); git = Math.min(1, git + bw);
      verified = Math.floor(sabr * CHUNKS) / CHUNKS;
      if (sabr >= 1) { verified = 1; hold = 90; }
      else if (!reduced.matches && Math.random() < 0.002) cutLink(); // the link drops on its own now and then
    }
    const len = Math.min(w * 0.42, 420), x0 = w - len - Math.max(16, w * 0.04), y = Math.min(Math.max(28, h * 0.06), 72);
    // mirror for RTL so the bars sit on the inline-end (left) side and fill right-to-left
    if (rtl) ctx.setTransform(-dpr, 0, 0, dpr, w * dpr, 0);
    bar(x0, y, len, sabr, accent, line, 0.28);
    for (let i = 1; i < CHUNKS; i++) { // verified chunk boundaries
      ctx.globalAlpha = i / CHUNKS <= verified ? 0.35 : 0.12;
      ctx.fillStyle = i / CHUNKS <= verified ? good : muted;
      ctx.fillRect(x0 + len * i / CHUNKS - 1, y - 4, 2, 16);
    }
    bar(x0, y + 22, len, git, muted, line, 0.16);
    if (cut > 0) {
      const cx = x0 + len * cutAt, k = cut / 50;
      ctx.globalAlpha = 0.5 * k; ctx.strokeStyle = bad; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - 6, y - 8); ctx.lineTo(cx + 6, y + 38); ctx.stroke();
      ctx.globalAlpha = 0.3 * k; ctx.fillStyle = bad; ctx.fillRect(x0 + len * verified, y, len * (cutAt - verified), 8); // only the in-flight chunk is lost
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 0.3; ctx.fillStyle = muted; ctx.font = '11px ui-monospace,Menlo,Consolas,monospace';
    const lx = rtl ? w - x0 - len : x0;
    ctx.textAlign = 'left';
    ctx.fillText(cut > 0 ? `↻ resume @ ${Math.round(verified * 100)}%` : `sabr ${Math.round(sabr * 100)}%  ·  ${drops} drops`, lx, y - 10);
    ctx.fillText(cut > 0 ? 'git: back to 0%' : `git ${Math.round(git * 100)}%`, lx, y + 46);
    ctx.globalAlpha = 1;
  }

  function loop() {
    raf = 0;
    if (!visible || document.hidden || reduced.matches) return;
    t++; draw();
    raf = requestAnimationFrame(loop);
  }
  const start = () => { if (!raf) raf = requestAnimationFrame(loop); };

  hero.addEventListener('pointermove', e => {
    const b = hero.getBoundingClientRect();
    pointer.x = (e.clientX - b.left) / b.width; pointer.y = (e.clientY - b.top) / b.height; pointer.inside = true;
  });
  hero.addEventListener('pointerleave', () => { pointer.inside = false; });
  hero.addEventListener('pointerdown', () => { if (hold === 0 && cut === 0) cutLink(); if (reduced.matches) draw(); });
  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }).observe(hero);
  document.addEventListener('visibilitychange', start);
  reduced.addEventListener('change', () => { draw(); start(); });
  resize(); start();
})();
