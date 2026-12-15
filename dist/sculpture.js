// The camera looks down at a stack of machined plates. Positive z faces the viewer.
(() => {
  const holder = document.querySelector('.sculpture');
  const header = document.querySelector('.nav');
  const contours = document.querySelector('.contours');
  const canvas = holder.querySelector('canvas');
  const motion = matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Rounded crown and inner arch, in the local xy plane of each plate.
  const plate = new Path2D();
  plate.moveTo(-216, 207);
  plate.lineTo(-72, -162);
  plate.bezierCurveTo(-59, -196, -43, -207, -13, -207);
  plate.lineTo(13, -207);
  plate.bezierCurveTo(43, -207, 59, -196, 72, -162);
  plate.lineTo(216, 207);
  plate.lineTo(128, 207);
  plate.lineTo(10, -122);
  plate.quadraticCurveTo(0, -146, -10, -122);
  plate.lineTo(-128, 207);
  plate.closePath();

  function metal(x0, y0, x1, y1, stops) {
    const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([offset, color]) => gradient.addColorStop(offset, color));
    return gradient;
  }

  // A small fixed grain tile keeps the brushed finish stable during rotation.
  const tile = document.createElement('canvas');
  tile.width = tile.height = 128;
  const brush = tile.getContext('2d');
  for (let i = 0; i < 1600; i++) {
    brush.fillStyle = i % 2 ? '#ffffff0a' : '#10182008';
    brush.fillRect(Math.random() * 128, Math.random() * 128, 3 + Math.random() * 21, .5);
  }
  const grain = ctx.createPattern(tile, 'repeat');

  function draw(x, y) {
    const yaw = -.405 + .34 * x;
    const pitch = .365 + .29 * y;
    const a = Math.cos(yaw), b = Math.sin(yaw);
    const c = Math.cos(pitch), d = Math.sin(pitch);
    const scale = canvas.width / 626;
    const cx = canvas.width / 2 + x * 26 * scale;
    const cy = canvas.height / 2 + (y * 19 - 10) * scale;
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Project the plane at depth z using two rotations about the stack's centre.
    function atDepth(z) {
      ctx.setTransform(scale * a, -scale * b * d, 0, scale * c,
        cx + scale * b * z, cy + scale * a * d * z);
    }

    const edge = metal(0, -207, 0, 207, [
      [0, '#9c9fa6'], [.06, '#62646b'], [.19, '#37393e'],
      [.39, '#54565b'], [.68, '#34363a'], [.92, '#73767d'], [1, '#46484d']
    ]);
    const reflected = metal(-180, -207, 175, 207, [
      [0, '#656972'], [.32, '#3c3e45'], [.52, '#a3a5ab'], [.6, '#56585d'], [1, '#98999c']
    ]);
    const shine = x * 85 + y * 30;
    const face = metal(-204 + shine, -55, 188 + shine, 45, [
      [0, '#777a81'], [.18, '#bfc1c6'], [.32, '#a3a5ab'], [.52, '#efeff1'],
      [.64, '#cdcfd3'], [.86, '#95979d'], [1, '#c7c9cd']
    ]);
    const light = metal(0, -207, 0, 207, [
      [0, '#ffffff38'], [.18, '#23222a28'], [.48 + y * .13, '#ffffff80'],
      [.78, '#16152030'], [1, '#ffffff24']
    ]);
    const bevel = metal(-140, -207, 100, 207, [
      [0, '#ffffff'], [.29, '#ffffffa3'], [.46, '#5e6069'], [.61, '#ffffff'],
      [.8, '#bcbec4'], [1, '#f8fafc']
    ]);

    for (let i = 0; i < 10; i++) {
      const z = i * 30 - 135;
      // Sweep the outline through the thickness, then polish the leading edge.
      ctx.fillStyle = edge;
      for (let t = -8; t < 8; t += 2) {
        atDepth(z + t);
        ctx.fill(plate);
      }
      atDepth(z + 8);
      ctx.fillStyle = i === 9 ? face : reflected;
      ctx.fill(plate);
      if (i === 9) {
        ctx.fillStyle = light;
        ctx.fill(plate);
        ctx.fillStyle = grain;
        ctx.fill(plate);
      }
      ctx.strokeStyle = bevel;
      ctx.lineWidth = i === 9 ? 2.8 : 2;
      ctx.lineJoin = 'round';
      ctx.stroke(plate);
    }
    holder.style.setProperty('--shadow-x', (x * 5) + '%');
    contours.style.transform = `translate(${-x * 12}px, ${-y * 8}px)`;
  }

  let targetX = 0, targetY = 0, x = 0, y = 0;
  let frame = 0, lastTime = 0;
  let pointer = null;
  let visible = false;
  let bounds;

  function schedule() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(animate);
  }

  function invalidateBounds() {
    bounds = null;
    schedule();
  }

  function animate(now) {
    frame = 0;
    if (!bounds) {
      bounds = holder.getBoundingClientRect();
      visible = bounds.bottom > header.getBoundingClientRect().bottom && bounds.top < innerHeight;
      if (!visible) {
        lastTime = 0;
        return;
      }
      const side = Math.round(bounds.width * 1.16 * Math.min(devicePixelRatio, 2));
      if (canvas.width !== side) canvas.width = canvas.height = side;
    }

    // Measure from the model's resting centre. The pointer can be over any section.
    if (pointer) {
      const dx = pointer.x - (bounds.left + bounds.width / 2);
      const dy = pointer.y - (bounds.top + bounds.height / 2);
      const reach = bounds.width * .72;
      targetX = dx / Math.hypot(dx, reach);
      targetY = dy / Math.hypot(dy, reach);
    } else {
      targetX = targetY = 0;
    }
    const dt = lastTime ? Math.min(50, now - lastTime) : 16;
    lastTime = now;
    const follow = 1 - Math.exp(-dt / 105);
    x += (targetX - x) * follow;
    y += (targetY - y) * follow;
    const moving = Math.abs(targetX - x) + Math.abs(targetY - y) > .001;
    if (!moving) {
      x = targetX;
      y = targetY;
      lastTime = 0;
    }
    draw(x, y);
    if (moving) schedule();
  }

  function track(event) {
    if (event.pointerType === 'touch') return reset();
    pointer = { x: event.clientX, y: event.clientY };
    if (visible) schedule();
  }

  function reset() {
    pointer = null;
    if (visible) schedule();
  }

  const observer = new ResizeObserver(invalidateBounds);
  let events;
  function configure() {
    events?.abort();
    observer.disconnect();
    cancelAnimationFrame(frame);
    frame = lastTime = x = y = targetX = targetY = 0;
    pointer = null;
    visible = false;
    canvas.hidden = !motion.matches;
    holder.style.removeProperty('--shadow-x');
    contours.style.removeProperty('transform');
    if (!motion.matches) return;
    invalidateBounds();
    observer.observe(holder);
    observer.observe(header);
    events = new AbortController();
    const options = { passive: true, signal: events.signal };
    window.addEventListener('pointermove', track, options);
    document.documentElement.addEventListener('pointerleave', reset, options);
    document.addEventListener('pointercancel', reset, options);
    window.addEventListener('blur', reset, options);
    window.addEventListener('scroll', invalidateBounds, options);
    window.addEventListener('resize', invalidateBounds, options);
    holder.addEventListener('animationend', invalidateBounds, options);
    document.addEventListener('visibilitychange', invalidateBounds, options);
  }
  motion.addEventListener('change', configure);
  configure();
})();
