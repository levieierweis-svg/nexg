// NEXG build viewer: pre-rendered 3° turntable (rendered by tools/capture) drawn on a canvas,
// with frame blending, drag inertia, spring snapping to the front / side / rear views and
// hotspots that follow the car while it turns.
(() => {
const STOPS = {front:36, side:90, rear:150, engine:0};
const STEP = 3, FRAMES = 120;
const wrap = n => (n % 360 + 360) % 360;
const closestDelta = (from,to) => wrap(to - from + 180) - 180;
const exteriorIds = ['front','side','rear'];
function nearestExterior(angle) {
  const folded = Math.min(wrap(angle),360-wrap(angle));
  return exteriorIds.reduce((best,id) => Math.abs(folded-STOPS[id]) < Math.abs(folded-STOPS[best]) ? id : best,'front');
}
// The turntable mirrors front/side/rear across 0°, so the nearest detent angle may be negative.
function stopAngle(id, from) {
  const a = STOPS[id];
  return id==='engine' || Math.abs(closestDelta(from,a)) <= Math.abs(closestDelta(from,-a)) ? a : -a;
}

window.createCarOrbit = function(viewer, onDragEnd) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stage = document.createElement('div');
  stage.className = 'orbit-stage';
  stage.setAttribute('aria-hidden','true');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  stage.append(canvas);
  viewer.prepend(stage);
  const layer = document.createElement('div');
  layer.className = 'orbit-hotspots';
  viewer.append(layer);

  // ---------- frames
  let size = 0, frames = [];
  function frameUrl(i, sz = size) {
    const base = viewer.dataset['turn' + sz];
    return base.replace(/-\d{3}\.webp/, '-' + String(i).padStart(3,'0') + '.webp');
  }
  // 4K stills for the frames the car comes to rest on, swapped in once it settles.
  const hires = new Map();
  function wantHires() { return canvas.width > 2400 && track && track.hires && viewer.dataset.turn3840; }
  function loadHires(i) {
    if (!wantHires() || !track.hires.includes(i) || hires.has(i)) return;
    const img = new Image();
    img.decoding = 'async';
    hires.set(i, null);
    img.onload = () => { hires.set(i, img); requestPaint(); };
    img.src = frameUrl(i, 3840);
  }
  function pickSize() {
    const want = canvas.width > 1800 && viewer.dataset.turn2560 ? 2560 : canvas.width > 1100 ? 1600 : 960;
    if (want <= size) return;
    size = want;
    frames = Array.from({length:FRAMES}, () => null);
    // Detents first, then progressively finer passes so rotation works early.
    const order = [];
    const add = i => { i = (i % FRAMES + FRAMES) % FRAMES; if (!order.includes(i)) order.push(i); };
    [STOPS.front, STOPS.side, STOPS.rear, -STOPS.front, -STOPS.side, -STOPS.rear, 0].forEach(a => add(Math.round(wrap(a)/STEP)));
    [8,4,2,1].forEach(stepN => { for (let i=0;i<FRAMES;i+=stepN) add(i); });
    let active = 0, next = 0;
    const pump = () => {
      while (active < 6 && next < order.length) {
        const i = order[next++], img = new Image();
        img.decoding = 'async';
        active++;
        img.onload = () => { active--; frames[i] = img; if (Math.abs(i*STEP - wrap(yaw)) < 6 || !painted) requestPaint(); pump(); };
        img.onerror = () => { active--; pump(); };
        img.src = frameUrl(i);
      }
    };
    pump();
  }
  function nearestLoaded(i, dir) {
    for (let d=0; d<FRAMES/2; d++) {
      const a = frames[(i + d*dir + FRAMES*2) % FRAMES]; if (a) return a;
      const b = frames[(i - d*dir + FRAMES*2) % FRAMES]; if (b) return b;
    }
    return null;
  }
  function resize() {
    const r = stage.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (w && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; pickSize(); requestPaint(); }
  }
  new ResizeObserver(resize).observe(stage);

  // ---------- hotspot tracks
  let track = null;
  const hotspots = new Map();   // part -> {el, anchors:[{panel, id}]}
  fetch(viewer.dataset.turnJson).then(r => r.ok ? r.json() : null).then(data => {
    if (!data) return;
    track = data;
    for (const a of data.anchors) {
      if (!hotspots.has(a.part)) {
        const source = viewer.querySelector(`.build-panel#${a.panel} .build-pin[data-match="${a.match}"]`);
        const el = document.createElement('a');
        el.className = 'orbit-hotspot';
        el.href = source ? source.getAttribute('href') : '#';
        el.dataset.openPart = a.part;
        el.setAttribute('aria-label', a.label);
        el.tabIndex = -1; // keyboard users use the parts menu
        el.innerHTML = `<em>${a.label}</em>`;
        layer.append(el);
        hotspots.set(a.part, {el, anchors:[]});
      }
      hotspots.get(a.part).anchors.push(a);
    }
    viewer.classList.add('tracked');
    requestPaint();
  }).catch(() => {});

  function sampleTrack(id, f) {
    const t = track.tracks[id];
    const i0 = Math.floor(f) % FRAMES, i1 = (i0 + 1) % FRAMES, k = f - Math.floor(f);
    const a = t[i0], b = t[i1];
    if (!a[2] && !b[2]) return null;
    const vis = a[2]*(1-k) + b[2]*k;
    if (!a[2]) return [b[0], b[1], vis];
    if (!b[2]) return [a[0], a[1], vis];
    return [a[0] + (b[0]-a[0])*k, a[1] + (b[1]-a[1])*k, vis];
  }
  let litPart = null;
  function placeHotspots(f) {
    if (!track) return;
    const w = stage.clientWidth, h = stage.clientHeight;
    const yawNow = wrap(yaw);
    // Only show the parts that belong to the nearest view, so each view stays uncluttered.
    const viewNow = nearestExterior(yaw);
    for (const [part, spot] of hotspots) {
      if (!spot.anchors.some(a => a.panel === viewNow)) { spot.el.style.opacity = 0; spot.el.style.visibility = 'hidden'; spot.pos = null; continue; }
      // Use the anchor whose home view is closest to the current angle.
      let best = null, bestGap = 1e9;
      for (const a of spot.anchors) {
        if (a.panel !== viewNow) continue;
        const s = sampleTrack(a.id, f);
        if (!s) continue;
        // Near-side anchors belong to +stop, mirrored (far-side) anchors to -stop.
        const gap = Math.abs(closestDelta(yawNow, a.mirror ? -STOPS[a.panel] : STOPS[a.panel]));
        if (gap > 75) continue;
        if (gap < bestGap) { bestGap = gap; best = {s, a}; }
      }
      if (!best) { spot.el.style.opacity = 0; spot.el.style.visibility = 'hidden'; spot.pos = null; continue; }
      const [x, y, vis] = best.s;
      spot.pos = {x: x/100*w, y: y/100*h, anchor: best.a, vis};
      spot.el.style.transform = `translate3d(${spot.pos.x}px,${spot.pos.y}px,0)`;
      spot.el.style.opacity = Math.max(0, Math.min(1, (vis - .25) / .5));
      spot.el.style.visibility = vis > .3 ? 'visible' : 'hidden';
    }
  }
  function light(part) {
    if (part === litPart) return;
    litPart = part;
    for (const [p, spot] of hotspots) spot.el.classList.toggle('is-lit', p === part);
    // At a detent, also light the matching outline in the visible panel.
    const panel = viewer.querySelector('.build-panel:not([hidden])');
    panel?.querySelectorAll('[data-outline]').forEach(o => o.classList.remove('is-lit'));
    // Outlines were drawn for the near-side detents only.
    if (part && panel && atStop() && Math.abs(closestDelta(yaw, STOPS[panel.id] ?? 999)) < .5) {
      const spot = hotspots.get(part);
      const anchor = spot?.anchors.find(a => a.panel === panel.id && !a.mirror);
      if (anchor) panel.querySelector(`[data-outline="${anchor.match}"]`)?.classList.add('is-lit');
    }
    viewer.classList.toggle('orbit-pointing', !!part);
  }
  function nearestHotspot(clientX, clientY, radius) {
    const r = stage.getBoundingClientRect();
    const x = clientX - r.left, y = clientY - r.top;
    let best = null, bestD = radius;
    for (const [part, spot] of hotspots) {
      if (!spot.pos || spot.pos.vis < .5) continue;
      const d = Math.hypot(spot.pos.x - x, spot.pos.y - y);
      if (d < bestD) { bestD = d; best = part; }
    }
    return best;
  }

  // ---------- painting
  let yaw = STOPS.front, view = 'front', painted = false, pending = false;
  function requestPaint() { if (!pending) { pending = true; requestAnimationFrame(() => { pending = false; paint(); }); } }
  function paint() {
    if (!canvas.width) return;
    const f = wrap(yaw) / STEP;
    const i0 = Math.floor(f) % FRAMES, i1 = (i0 + 1) % FRAMES, k = f - Math.floor(f);
    const a = frames[i0], b = frames[i1];
    ctx.imageSmoothingQuality = 'high';
    const still = !moving && (k < .02 || k > .98) ? hires.get(k < .5 ? i0 : i1) : null;
    if (still) {
      ctx.drawImage(still, 0, 0, canvas.width, canvas.height);
    } else if (a && b && k > .02 && k < .98) {
      ctx.globalAlpha = 1; ctx.drawImage(a, 0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = k; ctx.drawImage(b, 0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 1;
    } else {
      const img = (k < .5 ? a : b) || a || b || nearestLoaded(Math.round(f) % FRAMES, 1);
      if (!img) return;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    }
    if (!painted) { painted = true; stage.classList.add('painted'); }
    if (!moving) loadHires(Math.round(f) % FRAMES);
    placeHotspots(f);
  }

  // ---------- motion
  let raf = 0, velocity = 0, pointer = null, moving = false;
  const atStop = () => !moving && view !== 'engine' && Math.abs(closestDelta(yaw, stopAngle(view, yaw))) < .5;
  function setMoving(on) {
    moving = on;
    viewer.classList.toggle('orbit-moving', on);
    if (on) light(null);
  }
  function settle(id) {
    cancelAnimationFrame(raf);
    velocity = 0;
    view = id;
    setMoving(false);
    viewer.classList.toggle('orbit-engine', id === 'engine');
    viewer.classList.remove('orbit-free');
    requestPaint();
  }
  // Critically damped spring towards a detent, starting from the current velocity.
  function springTo(id, then) {
    cancelAnimationFrame(raf);
    const target = yaw + closestDelta(yaw, stopAngle(id, yaw));
    const k = 0.00018, c = 2 * Math.sqrt(k);
    let last = performance.now();
    setMoving(true);
    const tick = now => {
      let dt = Math.min(32, now - last); last = now;
      // integrate in small steps for stability
      while (dt > 0) {
        const h = Math.min(4, dt); dt -= h;
        const acc = -k * (yaw - target) - c * velocity;
        velocity += acc * h; yaw += velocity * h;
      }
      paint();
      if (Math.abs(yaw - target) < .06 && Math.abs(velocity) < .002) { yaw = target; settle(id); then && then(id); }
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  function goTo(id, step, keepYaw) {
    if (keepYaw && Math.abs(closestDelta(yaw, stopAngle(id, yaw))) < .5) { settle(id); return; }
    cancelAnimationFrame(raf);
    const from = yaw;
    let travel = closestDelta(yaw, stopAngle(id, yaw));
    // Come around to the nose for the engine bay, and back out the same way.
    if (id === 'engine' && step > 0 && travel < 0) travel += 360;
    if (view === 'engine' && step < 0 && travel > 0) travel -= 360;
    if (!step || reduced.matches || Math.abs(travel) < .1) { yaw = from + travel; settle(id); return; }
    viewer.classList.remove('orbit-engine');
    setMoving(true);
    const start = performance.now();
    const duration = Math.min(1250, 520 + Math.abs(travel) * 2.8);
    const tick = now => {
      const t = Math.min(1, (now - start) / duration);
      const e = t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2; // easeInOutCubic
      yaw = from + travel * e;
      paint();
      if (t < 1) raf = requestAnimationFrame(tick); else settle(id);
    };
    raf = requestAnimationFrame(tick);
  }

  // ---------- input
  const degPerPx = () => 300 / Math.max(320, stage.clientWidth);
  viewer.addEventListener('pointerdown', e => {
    if (view === 'engine' || pointer || e.button !== 0 ||
        e.target.closest('button,details,dialog,.viewer-title,.parts-menu,.view-switch') ||
        (e.target.closest('a') && !e.target.closest('.orbit-hotspot'))) return;
    pointer = {id:e.pointerId, startX:e.clientX, startY:e.clientY, x:e.clientX, t:performance.now(), drag:false, type:e.pointerType, samples:[]};
  });
  viewer.addEventListener('pointermove', e => {
    if (!pointer) {
      if (e.pointerType === 'mouse' && atStop()) light(nearestHotspot(e.clientX, e.clientY, 70));
      return;
    }
    if (e.pointerId !== pointer.id) return;
    if (!pointer.drag) {
      const dx = e.clientX - pointer.startX, dy = e.clientY - pointer.startY;
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { pointer = null; return; } // let the page scroll
      if (Math.abs(dx) < 6) return;
      pointer.drag = true;
      cancelAnimationFrame(raf);
      try { viewer.setPointerCapture(pointer.id); } catch {}
      viewer.classList.add('orbit-dragging');
      viewer.classList.remove('orbit-engine');
      setMoving(true);
    }
    const now = performance.now();
    const d = (pointer.x - e.clientX) * degPerPx();
    pointer.x = e.clientX;
    yaw += d;
    pointer.samples.push([now, d]);
    while (pointer.samples.length && now - pointer.samples[0][0] > 90) pointer.samples.shift();
    requestPaint();
  });
  function release(e) {
    if (!pointer || e.pointerId !== pointer.id) return;
    const p = pointer; pointer = null;
    viewer.classList.remove('orbit-dragging');
    if (!p.drag) {
      // A tap or click near a hotspot opens that part.
      const part = nearestHotspot(e.clientX, e.clientY, p.type === 'mouse' ? 70 : 46);
      if (part && atStop() && !e.target.closest('.orbit-hotspot')) hotspots.get(part).el.click();
      return;
    }
    const span = p.samples.length > 1 ? p.samples[p.samples.length-1][0] - p.samples[0][0] : 0;
    velocity = span > 0 ? p.samples.reduce((s, x) => s + x[1], 0) / span : 0; // deg per ms
    velocity = Math.max(-1.2, Math.min(1.2, velocity));
    if (reduced.matches) velocity = 0;
    // Pick the detent the throw is heading for, then spring into it.
    const id = nearestExterior(yaw + velocity * 180);
    springTo(id, onDragEnd);
  }
  viewer.addEventListener('pointerup', release);
  viewer.addEventListener('pointercancel', release);
  viewer.addEventListener('pointerleave', e => { if (!pointer && e.pointerType === 'mouse') light(null); });
  // Swallow the click that follows a drag so it doesn't open a part.
  viewer.addEventListener('click', e => { if (viewer.classList.contains('orbit-moving') && e.target.closest('.orbit-hotspot')) { e.preventDefault(); e.stopPropagation(); } }, true);

  // Hovering the parts menu lights the hotspot on the car.
  viewer.querySelectorAll('.menu-content a[data-open-part]').forEach(link => {
    link.addEventListener('pointerenter', () => { if (atStop()) light(link.dataset.openPart); });
    link.addEventListener('pointerleave', () => light(null));
    link.addEventListener('focus', () => { if (atStop()) light(link.dataset.openPart); });
    link.addEventListener('blur', () => light(null));
  });
  layer.addEventListener('pointerover', e => { const h = e.target.closest('.orbit-hotspot'); if (h && atStop()) light(h.dataset.openPart); });

  resize();
  return {goTo};
};
})();
