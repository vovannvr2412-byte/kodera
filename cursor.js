(() => {
  const enabled = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)');
  const root = document.documentElement;
  const dot = document.createElement('span');
  const ring = document.createElement('span');
  dot.className = 'pointer-dot';
  ring.className = 'pointer-ring';
  dot.setAttribute('aria-hidden', 'true');
  ring.setAttribute('aria-hidden', 'true');
  document.body.append(dot, ring);

  let x, y, rx, ry, lastTime, frame;
  let active = false;
  const move = (el, left, top) => {
    el.style.transform = 'translate3d(' + left + 'px,' + top + 'px,0)';
  };
  function follow(time) {
    const blend = 1 - Math.exp(-Math.max(0, time - lastTime) / 58);
    lastTime = time;
    rx += (x - rx) * blend;
    ry += (y - ry) * blend;
    const settled = Math.hypot(x - rx, y - ry) < .15;
    move(ring, settled ? x : rx, settled ? y : ry);
    frame = settled ? 0 : requestAnimationFrame(follow);
  }
  function hide() {
    active = false;
    root.classList.remove('has-pointer');
    ring.classList.remove('pressed', 'over-link');
    cancelAnimationFrame(frame);
    frame = 0;
  }
  function track(event) {
    if (!enabled.matches || event.pointerType !== 'mouse') {
      if (active) hide();
      return;
    }
    const target = event.target;
    if (target.closest('input, textarea, select, option, label, [contenteditable], iframe, :disabled')) {
      hide();
      return;
    }
    x = event.clientX;
    y = event.clientY;
    if (!active) {
      move(ring, rx = x, ry = y);
      root.classList.add('has-pointer');
      active = true;
    }
    move(dot, x, y);
    ring.classList.toggle('over-link', !!target.closest('a, button, summary, [role="button"], [role="option"]'));
    if (!frame) {
      lastTime = performance.now();
      frame = requestAnimationFrame(follow);
    }
  }
  document.addEventListener('pointermove', track, { passive: true });
  document.addEventListener('pointerover', track);
  document.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse') hide();
    else if (active) ring.classList.add('pressed');
  });
  document.addEventListener('pointerup', () => ring.classList.remove('pressed'));
  document.addEventListener('pointercancel', hide);
  root.addEventListener('pointerleave', hide);
  window.addEventListener('blur', hide);
  window.addEventListener('pagehide', hide);
  enabled.addEventListener('change', hide);
})();
