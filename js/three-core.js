/* 3D 共用核心：單一 WebGL 畫布在各場景間搬移；標籤用 HTML 按鈕，文字清楚且可用鍵盤操作 */
(function () {
  "use strict";
  var T = window.THREE, scenes = {}, cache = {}, renderer = null, env = null, ok = null;
  var cur = null, box = null, layer = null, ro = null, raf = 0, last = 0, onHot = null, tween = null;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function init() {
    if (ok !== null) return ok;
    try {
      renderer = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFSoftShadowMap;
      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.92;
      var pm = new T.PMREMGenerator(renderer);
      env = pm.fromScene(new T.RoomEnvironment(), 0.04).texture;
      ok = true;
    } catch (e) { ok = false; }
    return ok;
  }

  /* ── 建模小工具 ── */
  var mats = {};
  function mat(color, o) {
    o = o || {};
    var k = color + JSON.stringify(o);
    return mats[k] || (mats[k] = new T.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.65, metalness: 0.05 }, o)));
  }
  function add(parent, geo, m, x, y, z, noShadow) {
    var o = new T.Mesh(geo, typeof m === "string" ? mat(m) : m);
    o.position.set(x || 0, y || 0, z || 0);
    if (!noShadow) { o.castShadow = true; o.receiveShadow = true; }
    parent.add(o); return o;
  }
  var geos = {};
  function B(w, h, d) { var k = "b" + [w, h, d]; return geos[k] || (geos[k] = new T.BoxGeometry(w, h, d)); }
  function R(w, h, d, r) { var k = "r" + [w, h, d, r]; return geos[k] || (geos[k] = new T.RoundedBoxGeometry(w, h, d, 3, r || 0.05)); }
  function C(r, h, n) { var k = "c" + [r, h, n]; return geos[k] || (geos[k] = new T.CylinderGeometry(r, r, h, n || 24)); }
  function tex(w, h, draw, repeat) {
    var c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    return t;
  }
  function tube(parent, pts, r, color, o) {
    var c = new T.CatmullRomCurve3(pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); }));
    var m = add(parent, new T.TubeGeometry(c, 40, r, 10), mat(color, Object.assign({ roughness: 0.5 }, o || {})));
    m.userData.curve = c; return m;
  }
  function base(bg, sun) {
    var s = new T.Scene(); s.background = new T.Color(bg); s.environment = env; s.environmentIntensity = 0.55;
    var l = new T.DirectionalLight(0xffffff, 2.1); l.position.set(sun[0], sun[1], sun[2]); l.castShadow = true;
    var d = sun[3]; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0005; l.shadow.normalBias = 0.03;
    Object.assign(l.shadow.camera, { left: -d, right: d, top: d, bottom: -d, near: 0.5, far: 60 });
    s.add(l); s.add(new T.HemisphereLight(0xffffff, 0xb8bfc6, 0.7));
    return s;
  }
  function person(parent, x, z, shirt, hair, sit) {
    var g = new T.Group(); g.position.set(x, sit ? -0.32 : 0, z); parent.add(g);
    add(g, new T.CapsuleGeometry(0.17, 0.42, 6, 14), shirt, 0, 1.0, 0);
    add(g, new T.SphereGeometry(0.15, 20, 16), "#f0c39a", 0, 1.52, 0);
    var h = add(g, new T.SphereGeometry(0.162, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), hair, 0, 1.54, -0.015);
    h.rotation.x = -0.25;
    if (!sit) { add(g, C(0.07, 0.75), "#3a4350", -0.09, 0.4, 0); add(g, C(0.07, 0.75), "#3a4350", 0.09, 0.4, 0); }
    return g;
  }

  /* ── 場景掛載 ── */
  function def(name, build) { scenes[name] = build; }
  function get(name) {
    if (!cache[name]) {
      var s = cache[name] = scenes[name]();
      s.camera = new T.PerspectiveCamera(s.fov || 38, 1, 0.1, 200);
      s.controls = new T.OrbitControls(s.camera, renderer.domElement);
      Object.assign(s.controls, { enableDamping: true, dampingFactor: 0.09, enablePan: false, maxPolarAngle: s.maxPolar || 1.5, minDistance: s.near || 2, maxDistance: s.far || 34 });
      s.controls.enabled = false;
      s.controls.addEventListener("start", function () { tween = null; });
    }
    return cache[name];
  }
  function mount(el, name, hot) {
    unmount();
    if (!init()) { fallback(el, name, hot); return null; }
    box = el; onHot = hot || null; cur = get(name); cur.name = name;
    el.appendChild(renderer.domElement);
    renderer.domElement.setAttribute("aria-hidden", "true");
    layer = document.createElement("div"); layer.className = "spots"; el.appendChild(layer);
    (cur.spots || []).forEach(function (p) {
      p.on = false; var b = document.createElement("button"); b.type = "button"; b.className = "spot"; b.dataset.id = p.id;
      b.innerHTML = "<i></i><span></span>"; b.lastChild.textContent = p.label;
      b.addEventListener("click", function () { if (onHot) onHot(p.id); });
      layer.appendChild(b); p.el = b;
    });
    cur.controls.enabled = true; cur.controls.enableZoom = true;
    ro = new ResizeObserver(size); ro.observe(el); size();
    last = performance.now(); raf = requestAnimationFrame(loop);
    return cur;
  }
  function unmount() {
    cancelAnimationFrame(raf); if (ro) ro.disconnect(); ro = null;
    if (cur) cur.controls.enabled = false;
    if (layer) layer.remove(); layer = null;
    if (renderer && renderer.domElement.parentNode) renderer.domElement.remove();
    cur = box = null; tween = null;
  }
  function fallback(el, name, hot) {
    var info = window.LG_SPOTS && LG_SPOTS[name] || {};
    el.innerHTML = '<div class="nogl"><p>這個瀏覽器無法顯示 3D 畫面，改用清單操作。</p></div>';
    Object.keys(info).forEach(function (id) {
      var b = document.createElement("button"); b.className = "btn"; b.type = "button"; b.textContent = info[id][0];
      b.onclick = function () { if (hot) hot(id); }; el.firstChild.appendChild(b);
    });
  }
  function size() {
    if (!box || !cur) return;
    var w = Math.max(10, box.clientWidth), h = Math.max(10, box.clientHeight);
    renderer.setSize(w, h); cur.camera.aspect = w / h; cur.camera.updateProjectionMatrix();
    if (cur.view) go(cur.view, true);
  }
  /* 視角：{p:[相機], t:[目標]}；畫面較窄時自動拉遠 */
  function go(view, snap) {
    if (!cur) return;
    var v = cur.views[view]; if (!v) return;
    cur.view = view;
    var t = new T.Vector3().fromArray(v.t), p = new T.Vector3().fromArray(v.p), a = cur.camera.aspect;
    var k = a < 1.6 ? Math.pow(1.6 / a, v.k || 1) : 1;
    if (cur.controls) cur.controls.maxDistance = (cur.far || 40) * k;
    p.sub(t).multiplyScalar(k).add(t);
    if (snap || reduce) { cur.camera.position.copy(p); cur.controls.target.copy(t); tween = null; }
    else tween = { p: p, t: t };
  }
  function cue(c) {
    if (!cur) return;
    var had = !!cur.view;
    var v = cur.cue ? cur.cue(c) : c;
    if (v) go(v, !had);
  }
  function showSpots(ids, mark) {
    if (!cur || !cur.spots) return;
    cur.spots.forEach(function (p) {
      p.on = ids === true || (ids && ids.indexOf(p.id) >= 0);
      if (p.el) p.el.classList.toggle("hit", mark === p.id);
    });
  }
  var v3 = null;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (document.hidden || !cur) return;
    if (tween) {
      var f = 1 - Math.exp(-dt * 3.4);
      cur.camera.position.lerp(tween.p, f); cur.controls.target.lerp(tween.t, f);
      if (cur.camera.position.distanceTo(tween.p) < 0.01) tween = null;
    }
    if (cur.update) cur.update(dt, now / 1000);
    cur.controls.update();
    renderer.render(cur.scene, cur.camera);
    if (cur.spots && layer) {
      v3 = v3 || new T.Vector3();
      var w = box.clientWidth, h = box.clientHeight;
      cur.spots.forEach(function (p) {
        if (!p.el) return;
        v3.copy(p.pos).project(cur.camera);
        var vis = p.on && v3.z < 1 && Math.abs(v3.x) < 0.97 && Math.abs(v3.y) < 0.97;
        if (vis && p.face) vis = cur.camera.position.clone().sub(p.pos).dot(p.face) > 0;
        p.el.style.display = vis ? "" : "none";
        if (vis) p.el.style.transform = "translate(" + ((v3.x + 1) / 2 * w).toFixed(1) + "px," + ((1 - v3.y) / 2 * h).toFixed(1) + "px)";
      });
    }
  }
  window.G3 = { def: def, mount: mount, unmount: unmount, cue: cue, spots: showSpots, current: function () { return cur; }, reduce: reduce,
    k: { mat: mat, add: add, B: B, R: R, C: C, tex: tex, tube: tube, base: base, person: person } };
})();
