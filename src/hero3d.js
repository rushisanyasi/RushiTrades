/* The gold chart. Scroll position is time: candles print as the visitor scrolls,
   price falls into the demand zone, fills an entry, then runs. Simulated prices. */
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, EdgesGeometry, Fog,
  InstancedBufferAttribute, InstancedMesh, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Object3D, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Points, Scene, ShaderMaterial, SphereGeometry, BackSide,
  ACESFilmicToneMapping, DirectionalLight, Vector3, WebGLRenderer
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const N = 64, ZT = 30, ZB = 21, SL = 14, TP = 84, EN = 27, LIME = 0xc6f432;
const Y = p => (p - 45) * .27, X = i => i - 32;

/* price path: a tempting bounce, the drop into the zone, then the run */
const KEY = [[0,70],[7,79],[14,67],[21,63],[27,49],[33,59],[38,45],[42,40],[46,26],[50,25],[54,41],[58,63],[63,90]];
const at = i => { for (let k = 0; k < KEY.length - 1; k++) { const [a, p] = KEY[k], [b, q] = KEY[k + 1]; if (i <= b) return p + (q - p) * (i - a) / (b - a); } return 90; };
let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
const C = []; { let o = at(0); for (let i = 0; i < N; i++) { const c = Math.max(17.5, at(i) + (rnd() - .5) * 9), h = Math.max(o, c) + rnd() * 3.4, l = Math.max(16.5, Math.min(o, c) - rnd() * 3.4); C.push(c >= o ? [o, l, h, c] : [o, h, l, c]); o = c; } }
const live = (c, t) => { const f = Math.min(2.999, Math.max(0, t) * 3), i = f | 0; return c[i] + (c[i + 1] - c[i]) * (f - i); };
const ENTRY = C.findIndex((c, i) => i > 40 && Math.min(...c) <= EN);

/* camera: p (scroll 0..1), t (candles printed), look-at x lag, look-at price, azimuth, elevation, distance */
const CAM = [
  [0,    27, -7.5, 60, -.58, .16, 21],
  [.20,  34, -4,   55,  .46, .12, 14.5],
  [.36,  38, -2.6, 50,  .66, .04, 12.5],
  [.54,  47, -1.2, 28,  .22, .13, 10.5],
  [.62,  50, -1.6, 28, -.34, .08, 10.5],
  [.82,  60, -3.2, 60, -.78, -.2, 16],
  [1,    64, -32,  50,  0,   .03, 60]
];
/* phones: end on the last part of the chart, so the candles stay large */
const TALL = innerWidth < innerHeight; if (TALL) { CAM[6][2] = -11; CAM[6][6] = 62; CAM[0][2] = -5; CAM[3][2] = -2.4; CAM[4][2] = -3.6; }
const ease = x => x * x * (3 - 2 * x);
const cam = p => { let k = 0; while (k < CAM.length - 2 && p > CAM[k + 1][0]) k++; const a = CAM[k], b = CAM[k + 1], f = Math.min(1, Math.max(0, (p - a[0]) / (b[0] - a[0]))), e = ease(f); return a.map((v, i) => v + (b[i] - v) * (i === 1 ? f : e)); };

function studio(renderer) {
  /* a dark photo studio: soft strip lights, so the gold has something to reflect */
  const sc = new Scene(), box = (c, i, sx, sy, sz, x, y, z) => { const m = new Mesh(new BoxGeometry(sx, sy, sz), new MeshBasicMaterial({color: new Color(c).multiplyScalar(i)})); m.position.set(x, y, z); sc.add(m); };
  sc.add(new Mesh(new SphereGeometry(30, 16, 12), new MeshBasicMaterial({color: 0x0a0a0a, side: BackSide})));
  box(0xfff1d6, 9, 14, .5, 5, 0, 13, 2); box(0xffffff, 6, .6, 16, 3, -13, 2, 5); box(0xffd9a0, 4, .6, 12, 5, 13, 3, 1);
  box(0xfff4e0, 4.6, 16, 7, .4, -3, 6, 15); box(0xffe2b0, 2.4, 5, 16, .4, 12, 0, 13); box(LIME, 1.6, 18, .4, 6, 0, -12, 3); box(0x8a90a0, 1.2, 8, 12, .4, -4, 3, -14);
  const g = new PMREMGenerator(renderer), t = g.fromScene(sc, .03).texture; g.dispose(); return t;
}

export function mount(canvas, {labels, onframe}) {
  const renderer = new WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const scene = new Scene(); scene.background = new Color(0x0b0b0c); scene.fog = new Fog(0x0b0b0c, 24, 60); scene.environment = studio(renderer);
  const key = new DirectionalLight(0xfff0d8, 3.2), rim = new DirectionalLight(0xffffff, 2); key.position.set(-6, 9, 12); rim.position.set(8, 4, -10); scene.add(key, rim);
  const camera = new PerspectiveCamera(38, 1, .1, 140), o3 = new Object3D(), v = new Vector3();

  /* candle bodies: rounded corners stay round at any height because the shader moves, not scales, the ends */
  const inst = (geo, mat, n) => {
    const h = new InstancedBufferAttribute(new Float32Array(n), 1); h.setUsage(DynamicDrawUsage); geo.setAttribute('aH', h);
    mat.onBeforeCompile = sh => { sh.vertexShader = 'attribute float aH;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position; transformed.y += sign(position.y) * (aH - 1.0) * .5;'); };
    const m = new InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(DynamicDrawUsage); m.frustumCulled = false; scene.add(m); return m;
  };
  const mat = (c, r, m = 1) => new MeshStandardMaterial({color: c, roughness: r, metalness: m});
  const gold = mat(0xffc65c, .27), dark = mat(0x74747d, .32), hot = mat(LIME, .4, .1); hot.emissive = new Color(LIME); hot.emissiveIntensity = .34;
  const body = () => new RoundedBoxGeometry(.66, 1, .66, 3, .09), wick = () => new BoxGeometry(.075, 1, .075);
  const M = {up: inst(body(), gold, N), dn: inst(body(), dark, N), hot: inst(body(), hot, 1), wu: inst(wick(), gold, N), wd: inst(wick(), dark, N), wh: inst(wick(), hot, 1)};
  const put = (m, i, x, y0, y1) => { const h = Math.max(.02, y1 - y0); o3.position.set(x, (y0 + y1) / 2, 0); o3.scale.set(h > .021 ? 1 : 0, 1, h > .021 ? 1 : 0); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); m.geometry.attributes.aH.array[i] = h; };

  /* demand zone: a slab of lit glass */
  const zx0 = X(20), zx1 = X(76), zw = zx1 - zx0, zh = Y(ZT) - Y(ZB), zd = 9;
  const zoneU = {k: {value: 0}, pulse: {value: 9}, col: {value: new Color(LIME)}, ex: {value: X(ENTRY)}};
  const zoneM = new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: zoneU,
    vertexShader: 'varying vec3 p; varying float d; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; vec4 m=modelViewMatrix*vec4(position,1.); d=-m.z; gl_Position=projectionMatrix*m; }',
    fragmentShader: `uniform float k,pulse; uniform vec3 col; uniform float ex; varying vec3 p; varying float d;
      void main(){ float r=length(vec2(p.x-ex,p.z)); float ring=exp(-pow((r-pulse*11.)*1.1,2.))*max(0.,1.-pulse)*.7;
        float near=exp(-r*r*.022)*k; float side=smoothstep(${zx0.toFixed(1)},${(zx0 + 12).toFixed(1)},p.x)*smoothstep(${zx1.toFixed(1)},${(zx1 - 10).toFixed(1)},p.x);
        float a=(.006+.005*k+near*.085+ring*.16)*side*smoothstep(62.,26.,d); gl_FragColor=vec4(col*a,1.);
        #include <colorspace_fragment>
      }`
  });
  const slab = new Mesh(new BoxGeometry(zw, zh, zd), zoneM); slab.position.set((zx0 + zx1) / 2, (Y(ZT) + Y(ZB)) / 2, 0); slab.renderOrder = 3; scene.add(slab);
  const edge = new LineSegments(new EdgesGeometry(slab.geometry), new LineBasicMaterial({color: LIME, transparent: true, opacity: .5})); edge.position.copy(slab.position); scene.add(edge);

  /* level lines */
  const line = (p, c) => { const m = new Mesh(new BoxGeometry(1, .035, .035), new MeshBasicMaterial({color: c, transparent: true, opacity: 0, fog: false})); m.position.y = Y(p); scene.add(m); return m; };
  const L = {tp: line(TP, 0xf5f5f2), en: line(EN, LIME), sl: line(SL, 0xe2675e)};

  /* floor grid and gold dust */
  { const g = new BufferGeometry(), a = []; for (let i = -60; i <= 60; i += 4) a.push(i, 0, -26, i, 0, 26); for (let z = -26; z <= 26; z += 4) a.push(-60, 0, z, 60, 0, z);
    g.setAttribute('position', new BufferAttribute(new Float32Array(a), 3)); const f = new LineSegments(g, new LineBasicMaterial({color: 0xf5f5f2, transparent: true, opacity: .07})); f.position.y = Y(6); scene.add(f); }
  const dustU = {t: {value: 0}, r: {value: 1}};
  { const n = 260, g = new BufferGeometry(), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = (rnd() - .5) * 74; a[i * 3 + 1] = Y(8) + rnd() * 26; a[i * 3 + 2] = (rnd() - .5) * 30; } g.setAttribute('position', new BufferAttribute(a, 3));
    const d = new Points(g, new ShaderMaterial({transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: dustU,
      vertexShader: 'uniform float t,r; varying float a; void main(){ vec3 p=position; p.y+=sin(t*.25+p.x*1.7)*.7; p.x+=cos(t*.18+p.z)*.6; vec4 m=modelViewMatrix*vec4(p,1.); a=(.35+.65*sin(t*.8+position.x*9.)*.5+.3)*smoothstep(50.,14.,-m.z); gl_PointSize=min(7.,r*34./-m.z); gl_Position=projectionMatrix*m; }',
      fragmentShader: 'varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.8,.42)*a*smoothstep(.5,.1,d)*.55,1.); }'})); d.frustumCulled = false; scene.add(d); }

  let W = 1, H = 1, dpr = 1, target = 0, p = 0, t0 = 0, mx = 0, my = 0, tx = 0, ty = 0, raf = 0, last = 0, on = true, slow = 0, frames = 0, hit = -9;
  const size = () => { W = canvas.clientWidth; H = canvas.clientHeight; if (!W) return; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); camera.aspect = W / H; dustU.r.value = dpr * H / 700; };
  dpr = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.6 : 1.75);

  function candles(t) {
    for (let i = 0; i < N; i++) {
      const c = C[i], f = t - i, x = X(i); let up = 0, y0 = 0, y1 = 0, w0 = 0, w1 = 0;
      if (f > 0) { const n = live(c, Math.min(1, f)); up = n >= c[0]; let hi = Math.max(c[0], n), lo = Math.min(c[0], n); y0 = Y(lo); y1 = Math.max(Y(hi), y0 + .3); if (f > 1/3) { hi = Math.max(hi, c[1]); lo = Math.min(lo, c[1]); } if (f > 2/3) { hi = Math.max(hi, c[2]); lo = Math.min(lo, c[2]); } w0 = Y(lo); w1 = Y(hi); }
      const isE = i === ENTRY && f > .3;
      if (i === ENTRY) { put(M.hot, 0, x, isE ? y0 : 0, isE ? y1 : 0); put(M.wh, 0, x, isE ? w0 : 0, isE ? w1 : 0); }
      const a = !isE && up, b = !isE && !up;
      put(M.up, i, x, a ? y0 : 0, a ? y1 : 0); put(M.wu, i, x, a ? w0 : 0, a ? w1 : 0);
      put(M.dn, i, x, b ? y0 : 0, b ? y1 : 0); put(M.wd, i, x, b ? w0 : 0, b ? w1 : 0);
    }
    for (const k in M) { M[k].instanceMatrix.needsUpdate = true; M[k].geometry.attributes.aH.needsUpdate = true; }
  }
  const place = (el, price, k, x) => { v.set(x, Y(price), 0).project(camera); el.style.opacity = v.z < 1 ? k : 0; el.style.transform = `translate3d(${Math.min(W - el.offsetWidth - 16, Math.max(16, (v.x * .5 + .5) * W))}px,${(-v.y * .5 + .5) * H}px,0) translateY(-50%)`; };
  const step = (a, b, x) => ease(Math.min(1, Math.max(0, (x - a) / (b - a))));

  function render(now, dt) {
    const time = now / 1000, intro = Math.min(1, (now - t0) / 2200), io = 1 - (1 - intro) ** 3;
    p += (target - p) * (1 - Math.exp(-dt / 110)); if (Math.abs(target - p) < 1e-4) p = target;
    mx += (tx - mx) * .05; my += (ty - my) * .05;
    const [, ts, lag, price, az, el, dist] = cam(p), t = ts * io + (p < .02 ? Math.sin(time * .9) * .12 * io : 0);
    candles(t);
    const portrait = W / H < 1, flat = step(.86, 1, p);
    const D = dist * (portrait ? 1 + .42 * (1 - flat) : Math.max(1, 1.5 / (W / H))) * (1 + (1 - io) * .35);
    const A = az + mx * .07 * (1 - flat) + Math.sin(time * .22) * .025 * (1 - flat) + (1 - io) * -.5, E = el - my * .05 * (1 - flat);
    const lx = X(Math.max(ts, 27)) + lag, ly = Y(price);
    /* lift the chart above the headline at the start; centre it later */
    const lift = (portrait ? .19 : .115) * (1 - step(.02, .2, p)) + (portrait ? .1 : .02) * step(.02, .2, p);
    camera.position.set(lx + D * Math.sin(A) * Math.cos(E), ly + D * Math.sin(E), D * Math.cos(A) * Math.cos(E)); camera.lookAt(lx, ly, 0);
    camera.setViewOffset(W, H, 0, H * lift, W, H);
    scene.fog.near = 24 + flat * 60; scene.fog.far = 60 + flat * 120;
    const inZ = step(43, 47, t) * (1 - .55 * step(52, 60, t)); zoneU.k.value = inZ; edge.material.opacity = .28 + inZ * .6;
    if (t > ENTRY + .3) { if (hit < 0) hit = now; } else hit = -9; zoneU.pulse.value = hit < 0 ? 9 : Math.min(1.2, (now - hit) / 1500);
    const lv = step(47, 50, t), tpv = step(.86, .97, p), x0 = X(ENTRY), x1 = X(20) + (X(ENTRY) - X(20)) * 1; for (const k of ['tp', 'en', 'sl']) { const w = 30 * lv; L[k].scale.x = Math.max(.001, w); L[k].position.x = x1 + w / 2; L[k].material.opacity = lv * (k === 'en' ? .9 : k === 'tp' ? .7 * tpv : .7); }
    dustU.t.value = time; camera.updateMatrixWorld();
    const lab = lv * step(.8, .97, p); place(labels.tp, TP, lab, x0 + 22); place(labels.en, EN, step(ENTRY + .4, ENTRY + 1.4, t) * Math.max(lab, 1 - step(.66, .74, p)), p > .78 ? x0 + 22 : x0 + 1.2); place(labels.sl, SL, lab, x0 + 22);
    renderer.render(scene, camera); onframe && onframe(p, inZ);
  }
  function loop(now) {
    raf = 0; if (!on || document.hidden) return; const dt = Math.min(60, now - last); last = now;
    render(now, dt);
    /* slower phones: drop resolution instead of dropping frames */
    if (++frames > 20 && frames < 400) { slow += dt > 26 ? 1 : 0; if (frames % 60 === 0) { if (slow > 30 && dpr > .9) { dpr = Math.max(.9, dpr * .75); size(); } slow = 0; } }
    raf = requestAnimationFrame(loop);
  }
  const wake = () => { if (!raf && on) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  new ResizeObserver(size).observe(canvas); size(); t0 = performance.now(); wake();
  document.addEventListener('visibilitychange', wake);
  if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; }, {passive: true});
  return {set: x => { target = x; }, active: x => { on = x; if (x) wake(); }, still: x => { target = p = x; t0 = -1e5; render(performance.now(), 16); }};
}
