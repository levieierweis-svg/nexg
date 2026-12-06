// Re-renders the build viewer turntable from the Sketchfab model and records where each hotspot sits.
// Open http://localhost:8766/tools/capture/capture.html?car=bmw (or golf) with tools/capture/server.py running,
// then run `await captureCar()` in the console. Writes assets/turn-<car>-1600-NNN.webp, -960-NNN.webp and turn-<car>.json.
const CARS = {
  bmw: { uid: 'd4ffe0df9066481fa028eb1e1348c4b0', radius: 6.65, target: [0, 0, .20], side: Math.PI, snippet: 'build-viewer' },
  golf: { uid: '8f5f7258a2c7422f9583cfb51adf5663', radius: 6.0, target: [0, 0, .27], side: 0, snippet: 'golf-build-viewer' },
};
const STOPS = { front: 36, side: 90, rear: 150 };
const FRAMES = 120, STEP = 3, W = 1600, H = 800, SMALL = 960;

const car = new URLSearchParams(location.search).get('car') || 'bmw';
const cfg = CARS[car];
const wait = ms => new Promise(r => setTimeout(r, ms));
const call = (fn, ...args) => new Promise((res, rej) => api[fn](...args, (err, v) => err ? rej(err) : res(v)));
const project = p => new Promise(res => api.getWorldToScreenCoordinates(p, c => res(c && c.canvasCoord ? [c.canvasCoord[0], c.canvasCoord[1]] : null)));
const pick = xy => new Promise(res => api.pickFromScreen(xy, (err, info) => res(!err && info && info.position3D ? [0, 1, 2].map(i => info.position3D[i]) : null)));
async function pickNear(x, y) {
  for (const [dx, dy] of [[0, 0], [0, -8], [0, 8], [-8, 0], [8, 0], [0, -16], [-12, -12], [12, -12], [0, 16]]) {
    const hit = await pick([x + dx, y + dy]);
    if (hit) return hit;
  }
  return null;
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function cameraAt(deg) {
  const phi = cfg.side + (deg - 90) * Math.PI / 180, r = cfg.radius, t = cfg.target;
  return [t[0] + r * Math.cos(phi), t[1] + r * Math.sin(phi), t[2] + r * .19];
}
async function look(deg, settle = 450) { await call('setCameraLookAt', cameraAt(deg), cfg.target, 0); await wait(settle); }

window.ready = new Promise(res => {
  new Sketchfab(document.getElementById('f')).init(cfg.uid, {
    autostart: 1, camera: 0, preload: 1, ui_controls: 0, ui_infos: 0, ui_hint: 0, ui_stop: 0, ui_help: 0, ui_vr: 0, ui_ar: 0,
    ui_settings: 0, ui_inspector: 0, ui_animations: 0, ui_loading: 0, ui_fadeout: 0, ui_watermark: 0, ui_watermark_link: 0,
    success(client) {
      window.api = client;
      client.addEventListener('viewerready', () => res(client));
      client.start();
      // viewerready is sometimes missed with preload; fall back to polling the camera.
      const poll = setInterval(() => client.getCameraLookAt(err => { if (!err) { clearInterval(poll); setTimeout(() => res(client), 3000); } }), 1000);
    },
    error() { res(null); },
  });
});

// Paint and glass overrides applied to the downloaded model before rendering.
function finishMaterials(api,car,done) {
  api.setFov(30);
  api.setBackground({color:[.18,.20,.20]});
  api.getMaterialList((error,materials)=>{
    if(error){done();return;}
    for(const m of materials){
      let color,metal=.2,rough=.38;
      if(car==='bmw'&&m.name.startsWith('remap__prim_env_2_spec') || car==='golf'&&m.name==='int-steer-centre-stripe'){color=[.012,.068,.30];metal=.65;rough=.22;}
      if(car==='golf'){
        if(['AMBIENT_1','AMBIENT_2','kswindscreen'].includes(m.name)){color=[.024,.033,.040];metal=.65;rough=.12;}
        if(['michelin-ps4-kunos','gls_frosted','misc-plasticyellow','VANTA','int_plastic_gloss','int_plastic_gloss_0'].includes(m.name)){color=[.012,.014,.015];metal=.05;rough=m.name==='michelin-ps4-kunos'?.85:.35;}
        if(m.name.includes('TL_GLASS_RED')||m.name==='tl-bulbs-vray'){color=[.22,.004,.006];rough=.23;}
        if(['AMBIENT_3','AMBIENT','ext_glass_lights'].includes(m.name)){color=[.085,.103,.12];metal=.65;rough=.15;}
      }
      if(!color)continue;
      const ch=m.channels;
      delete ch.AlbedoPBR.texture;
      Object.assign(ch.AlbedoPBR,{color,factor:1,enable:true});
      Object.assign(ch.MetalnessPBR,{factor:metal,enable:true});
      Object.assign(ch.RoughnessPBR,{factor:rough,enable:true});
      api.setMaterial(m);
    }
    done();
  });
}

async function prepare() {
  await ready;
  await call('setEnableCameraConstraints', false, { preventCameraConstraintsFocus: true });
  await new Promise(r => finishMaterials(api, car, r));
  await call('setFov', 30);
  await wait(2500);
}

async function encode(url, width, q) {
  const img = new Image(); img.src = url; await img.decode();
  const c = document.createElement('canvas'); c.width = width; c.height = width / 2;
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/webp', q));
}
async function save(name, blob) { await fetch('/save/' + name, { method: 'POST', body: blob }); }

async function readPins() {
  const text = await (await fetch(`/snippets/${cfg.snippet}.liquid`)).text();
  const pins = [];
  for (const sec of text.matchAll(/<section id="(\w+)"([\s\S]*?)<\/section>/g)) {
    if (!(sec[1] in STOPS)) continue;
    for (const m of sec[2].matchAll(/<a class="build-pin" data-match="(\d+)" style="left:([\d.]+)%;top:([\d.]+)%" data-open-part="([^"]+)"[^>]*aria-label="([^"]+)"/g))
      pins.push({ id: `${sec[1]}-${m[1]}`, panel: sec[1], match: m[1], x: +m[2] / 100, y: +m[3] / 100, part: m[4], label: m[5] });
  }
  return pins;
}

window.status = '';
window.captureCar = async function ({ images = true } = {}) {
  await prepare();
  const frame = document.getElementById('f');
  const cw = frame.clientWidth, ch = frame.clientHeight;
  const pins = await readPins();
  // The car is close to symmetric, so each pin is also picked on the far side (angle -stop, x mirrored).
  const mirrored = pins.map(p => ({ ...p, id: p.id + '-m', x: 1 - p.x, mirror: true }));
  for (const panel of Object.keys(STOPS)) {
    await look(STOPS[panel], 900);
    for (const p of pins.filter(p => p.panel === panel)) p.world = await pickNear(p.x * cw, p.y * ch);
    await look(-STOPS[panel], 900);
    for (const p of mirrored.filter(p => p.panel === panel)) p.world = await pickNear(p.x * cw, p.y * ch);
  }
  const anchors = [...pins, ...mirrored].filter(p => p.world);
  const tracks = Object.fromEntries(anchors.map(a => [a.id, []]));
  for (let i = 0; i < FRAMES; i++) {
    window.status = `frame ${i + 1}/${FRAMES}`;
    await look(i * STEP, images ? 450 : 120);
    if (images) {
      const url = await call('getScreenShot', W, H, 'image/png');
      const n = String(i).padStart(3, '0');
      await save(`turn-${car}-1600-${n}.webp`, await encode(url, W, .8));
      await save(`turn-${car}-960-${n}.webp`, await encode(url, SMALL, .78));
    }
    for (const a of anchors) {
      const xy = await project(a.world);
      let vis = 0;
      if (xy && xy[0] > 0 && xy[0] < cw && xy[1] > 0 && xy[1] < ch) {
        const hit = await pick(xy);
        vis = hit && dist(hit, a.world) < .14 ? 1 : 0;
      }
      tracks[a.id].push(xy ? [+(xy[0] / cw * 100).toFixed(2), +(xy[1] / ch * 100).toFixed(2), vis] : [0, 0, 0]);
    }
  }
  const data = { car, frames: FRAMES, step: STEP, stops: STOPS,
    anchors: anchors.map(({ id, panel, match, part, label, mirror }) => ({ id, panel, match, part, label, mirror: !!mirror })), tracks };
  await save(`turn-${car}.json`, new Blob([JSON.stringify(data)], { type: 'application/json' }));
  window.status = 'done';
  return { anchors: anchors.length, missing: [...pins, ...mirrored].filter(p => !p.world).map(p => p.id) };
};
