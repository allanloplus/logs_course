/* 兩個 3D 場景：flow 日誌流水線（來源 → 集中收容 → 保存與監控）、clock 時間同步 */
(function () {
  "use strict";
  var T = window.THREE, K = G3.k, mat = K.mat, add = K.add, B = K.B, R = K.R, C = K.C, tex = K.tex, tube = K.tube;
  var RED = "#d63a1e", GREEN = "#1f9d55", YEL = "#ffc414", INK = "#20262e", BLUE = "#2f6fde", TEAL = "#0f766e";
  function V(x, y, z) { return new T.Vector3(x, y, z); }
  function own(color, o) { return new T.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.6, metalness: 0.05 }, o || {})); }
  function spotsOf(scene, pos) {
    return Object.keys(LG_SPOTS[scene]).filter(function (id) { return pos[id]; }).map(function (id) {
      var p = pos[id]; return { id: id, label: LG_SPOTS[scene][id][0], pos: V(p[0], p[1], p[2]), face: null, on: false };
    });
  }
  function led(c, x, y, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); }
  /* 正面有貼圖的方塊（+z 面） */
  function faced(parent, w, h, d, map, x, y, z, side) {
    var sd = mat(side || "#262c34", { metalness: 0.4, roughness: 0.5 });
    var m = new T.Mesh(B(w, h, d), [sd, sd, sd, sd, new T.MeshStandardMaterial({ map: map, roughness: 0.55, metalness: 0.15 }), sd]);
    m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  }
  function label(text, bg, fg, w, h, size) {
    return tex(w || 256, h || 96, function (c, W, H) { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = fg || "#fff"; c.font = "900 " + (size || 54) + "px Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, W / 2, H / 2 + 2); });
  }
  function screenTex(kind) {
    return tex(256, 160, function (c, w, h) {
      if (kind === "dark") { c.fillStyle = "#0c0f12"; c.fillRect(0, 0, w, h); return; }
      if (kind === "alarm") { c.fillStyle = "#b3170a"; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.font = "900 92px Arial"; c.textAlign = "center"; c.fillText("!", w / 2, 96); c.font = "700 26px Arial"; c.fillText("ALERT", w / 2, 138); return; }
      if (kind === "warn") { c.fillStyle = "#8a5a00"; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.font = "900 92px Arial"; c.textAlign = "center"; c.fillText("?", w / 2, 96); c.font = "700 24px Arial"; c.fillText("NO DATA", w / 2, 138); return; }
      c.fillStyle = "#0f1a20"; c.fillRect(0, 0, w, h); c.fillStyle = TEAL; c.fillRect(0, 0, w, 20);
      if (kind === "list") { for (var i = 0; i < 9; i++) { c.fillStyle = i % 4 === 2 ? "#ffc414" : "#5eead4"; c.fillRect(12, 32 + i * 14, 40, 6); c.fillStyle = "#8fa3ad"; c.fillRect(60, 32 + i * 14, 60 + (i * 53) % 110, 6); } }
      else { c.strokeStyle = "#5eead4"; c.lineWidth = 4; c.beginPath(); [70, 62, 80, 58, 66, 40, 72, 60, 76, 64].forEach(function (v, i) { c[i ? "lineTo" : "moveTo"](14 + i * 25, 40 + v); }); c.stroke(); c.fillStyle = "#35e07f"; [30, 52, 44, 66].forEach(function (v, i) { c.fillRect(160 + i * 22, 150 - v, 14, v); }); }
    });
  }

  /* ── flow：日誌流水線 ── */
  G3.def("flow", function () {
    var s = K.base("#e6ecee", [-6, 16, 9, 17]), packs = [], flows = [], mode = "main", slabs = {}, pulses = [];
    var fl = add(s, new T.PlaneGeometry(90, 70), mat("#c9d3d8", { roughness: 0.95 }), 0, 0, 0); fl.rotation.x = -Math.PI / 2;
    var P = { srv: [-8.6, -5.1], fw: [-8.6, -1.7], db: [-8.6, 1.7], pc: [-8.6, 5.1], cloud: [-4.3, -7.4], door: [-4.3, 7.4], col: [0, 0], vault: [7.2, -3.7], soc: [7.2, 3.9], ntp: [1.8, -7.6] };
    var SC = { srv: "#2f6fde", fw: RED, db: "#8a5bd6", pc: "#e08b1e", cloud: "#2a9aa8", door: "#6d7682", col: TEAL, vault: "#3b444f", soc: "#1c2a4a", ntp: "#c94f7c" };
    var SZ = { col: [4, 4], vault: [3.6, 3], soc: [4, 2.8] };
    Object.keys(P).forEach(function (k) {
      var g = new T.Group(); g.position.set(P[k][0], 0, P[k][1]); s.add(g);
      var z = SZ[k] || [2.6, 2.3], m = own(SC[k]); add(g, R(z[0], 0.22, z[1], 0.1), m, 0, 0.11, 0); add(g, R(z[0] - 0.3, 0.06, z[1] - 0.3, 0.02), "#ffffff", 0, 0.23, 0);
      slabs[k] = { g: g, m: m, c: SC[k] };
    });
    /* 管線 */
    ["srv", "fw", "db", "pc", "cloud", "door"].forEach(function (k) { var L = tube(s, [[P[k][0], 0.1, P[k][1]], [P[k][0] * 0.6, 0.1, P[k][1] * 0.6], [P[k][0] * 0.25, 0.1, P[k][1] * 0.25], [0, 0.1, 0]], 0.07, SC[k]); L.castShadow = false; });
    ["vault", "soc"].forEach(function (k) { var L = tube(s, [[0, 0.1, 0], [P[k][0] * 0.5, 0.1, P[k][1] * 0.5], [P[k][0], 0.1, P[k][1]]], 0.1, TEAL); L.castShadow = false; });
    var nl = tube(s, [[P.ntp[0], 0.1, P.ntp[1]], [1, 0.1, -3.8], [0, 0.1, 0]], 0.04, SC.ntp, { transparent: true, opacity: 0.6 }); nl.castShadow = false;
    /* 來源模型 */
    var rackT = tex(256, 512, function (c, w, h) { c.fillStyle = "#1a1f25"; c.fillRect(0, 0, w, h); for (var i = 0; i < 9; i++) { c.fillStyle = "#2c343d"; c.fillRect(14, 14 + i * 54, w - 28, 44); c.fillStyle = "#11151a"; for (var j = 0; j < 6; j++) c.fillRect(24 + j * 26, 22 + i * 54, 20, 28); led(c, 206, 36 + i * 54, "#35e07f"); led(c, 226, 36 + i * 54, i % 3 ? "#4aa8ff" : "#ffc414"); } });
    faced(slabs.srv.g, 1.2, 2.3, 1.1, rackT, -0.3, 1.41, 0); faced(slabs.srv.g, 0.5, 1.2, 0.9, rackT, 0.75, 0.86, 0.05);
    var fwT = tex(512, 96, function (c, w, h) { c.fillStyle = RED; c.fillRect(0, 0, w, h); c.fillStyle = "#1a1e23"; c.fillRect(130, 14, 366, 68); c.fillStyle = "#fff"; c.font = "900 30px Arial"; c.fillText("FIRE", 18, 44); c.fillText("WALL", 18, 74); for (var i = 0; i < 12; i++) { c.fillStyle = "#c4cad0"; c.fillRect(146 + i * 28, 22, 22, 22); c.fillRect(146 + i * 28, 52, 22, 22); } });
    faced(slabs.fw.g, 2, 0.42, 1.2, fwT, 0, 0.6, 0); faced(slabs.fw.g, 2, 0.42, 1.2, fwT, 0, 1.12, 0); add(slabs.fw.g, B(1.9, 0.08, 1.1), INK, 0, 0.86, 0);
    [0, 1, 2].forEach(function (i) { add(slabs.db.g, C(0.62, 0.42, 36), i === 1 ? "#ffffff" : "#8a5bd6", 0, 0.5 + i * 0.47, 0); });
    add(slabs.pc.g, B(1.9, 0.08, 0.9), "#b98b5e", 0, 0.95, 0); [[-0.85, -0.38], [0.85, -0.38], [-0.85, 0.38], [0.85, 0.38]].forEach(function (p) { add(slabs.pc.g, B(0.07, 0.7, 0.07), "#6d7682", p[0], 0.58, p[1]); });
    var scrOk = new T.MeshBasicMaterial({ map: screenTex("list") }); add(slabs.pc.g, B(0.8, 0.52, 0.05), INK, 0.2, 1.38, -0.2); add(slabs.pc.g, B(0.72, 0.44, 0.01), scrOk, 0.2, 1.38, -0.17, true); add(slabs.pc.g, B(0.08, 0.16, 0.06), INK, 0.2, 1.05, -0.2);
    K.person(slabs.pc.g, -0.6, 0.75, "#e08b1e", "#4c3426", true);
    add(slabs.cloud.g, C(0.06, 1.5), "#9aa5ae", 0, 0.98, 0); [[0, 2.1, 0, .62], [.6, 1.98, .05, .45], [-.6, 1.98, 0, .45], [.2, 2.4, 0, .42], [0, 1.9, .35, .42]].forEach(function (p) { add(slabs.cloud.g, new T.SphereGeometry(p[3], 24, 18), mat("#ffffff", { roughness: 1 }), p[0], p[1], p[2]); });
    add(slabs.door.g, B(0.14, 2.1, 0.14), "#4a525d", -0.75, 1.29, 0); add(slabs.door.g, B(0.14, 2.1, 0.14), "#4a525d", 0.35, 1.29, 0); add(slabs.door.g, B(1.24, 0.14, 0.14), "#4a525d", -0.2, 2.4, 0);
    var dr = add(slabs.door.g, B(0.96, 1.98, 0.06), "#aab5bd", -0.2, 1.24, 0); add(slabs.door.g, R(0.2, 0.3, 0.08, 0.03), INK, 0.75, 1.3, 0.05); var dled = add(slabs.door.g, B(0.08, 0.05, 0.02), new T.MeshBasicMaterial({ color: "#35e07f" }), 0.75, 1.38, 0.1, true);
    /* 集中收容 */
    var col = slabs.col.g; add(col, C(1.55, 0.26, 48), INK, 0, 0.36, 0);
    var tw = faced(col, 1.7, 2.5, 1.5, tex(256, 384, function (c, w, h) { c.fillStyle = TEAL; c.fillRect(0, 0, w, h); c.fillStyle = "#083b37"; c.fillRect(18, 96, w - 36, h - 116); c.fillStyle = "#fff"; c.font = "900 56px Arial"; c.textAlign = "center"; c.fillText("SIEM", w / 2, 68); for (var i = 0; i < 10; i++) { c.fillStyle = i % 3 ? "#5eead4" : "#ffc414"; c.fillRect(30, 112 + i * 25, 30, 10); c.fillStyle = "#9fd8d1"; c.fillRect(70, 112 + i * 25, 70 + (i * 47) % 90, 10); } }), 0, 1.74, 0, TEAL);
    var ring = add(col, new T.TorusGeometry(1.05, 0.06, 10, 48), mat("#5eead4", { emissive: "#0f766e", emissiveIntensity: 0.6 }), 0, 3.25, 0); ring.rotation.x = Math.PI / 2;
    /* 保存區（金庫） */
    var vt = slabs.vault.g, vm = own("#8c98a3", { metalness: 0.55, roughness: 0.35 }); add(vt, R(2.6, 2.3, 1.9, 0.12), vm, 0, 1.39, 0);
    var vd = add(vt, C(0.8, 0.12, 40), mat("#c4cad0", { metalness: 0.7, roughness: 0.3 }), 0, 1.45, 0.98); vd.rotation.x = Math.PI / 2;
    var wheel = new T.Group(); wheel.position.set(0, 1.45, 1.08); vt.add(wheel); [0, 1, 2].forEach(function (i) { var sp = add(wheel, B(0.9, 0.07, 0.07), INK, 0, 0, 0); sp.rotation.z = i * Math.PI / 3; }); var hub = add(wheel, C(0.14, 0.12, 20), INK, 0, 0, 0); hub.rotation.x = Math.PI / 2;
    var wl = add(vt, B(1.3, 0.34, 0.02), new T.MeshBasicMaterial({ map: label("WORM", "#20262e", "#5eead4", 256, 68, 50) }), 0, 2.3, 0.96, true);
    /* 監控台 */
    var so = slabs.soc.g; add(so, B(3.2, 0.1, 1), "#3a4350", 0, 0.95, -0.2); [[-1.5, -0.6], [1.5, -0.6], [-1.5, 0.2], [1.5, 0.2]].forEach(function (p) { add(so, B(0.08, 0.7, 0.08), "#6d7682", p[0], 0.58, p[1]); });
    var SM = { ok: [screenTex("chart"), screenTex("list"), screenTex("chart")], alarm: screenTex("alarm"), dark: screenTex("dark"), warn: screenTex("warn") }, scr = [];
    [-1.05, 0, 1.05].forEach(function (x, i) { add(so, B(0.98, 0.66, 0.06), INK, x, 1.5, -0.5); var m = new T.MeshBasicMaterial({ map: SM.ok[i] }); add(so, B(0.9, 0.58, 0.01), m, x, 1.5, -0.46, true); add(so, B(0.08, 0.22, 0.06), INK, x, 1.1, -0.5); scr.push(m); });
    K.person(so, -0.45, 0.6, TEAL, "#2b2b2b", true); K.person(so, 0.65, 0.6, "#c94f7c", "#5a3a22", true);
    /* 時間伺服器 */
    var nt = slabs.ntp.g; add(nt, C(0.09, 2.5), "#4a525d", 0, 1.48, 0); var dial = add(nt, C(0.72, 0.12, 40), "#ffffff", 0, 3.1, 0); dial.rotation.x = Math.PI / 2; var rim = add(nt, new T.TorusGeometry(0.72, 0.07, 10, 40), SC.ntp, 0, 3.1, 0);
    var hh = new T.Group(), mh = new T.Group(); hh.position.set(0, 3.1, 0.08); mh.position.set(0, 3.1, 0.1); nt.add(hh); nt.add(mh); add(hh, B(0.07, 0.36, 0.02), INK, 0, 0.18, 0, true); add(mh, B(0.05, 0.56, 0.02), INK, 0, 0.28, 0, true);
    /* 不記錄的回收桶（遊戲用） */
    var bin = new T.Group(); bin.position.set(-2.6, 0, 4.6); s.add(bin); add(bin, C(0.55, 0.9, 28), "#6d7682", 0, 0.45, 0); add(bin, C(0.6, 0.08, 28), INK, 0, 0.92, 0); bin.visible = false;
    var pk = R(0.34, 0.22, 0.3, 0.05), burst = add(s, new T.TorusGeometry(0.6, 0.1, 10, 32), new T.MeshBasicMaterial({ color: "#ff3b1f", transparent: true, opacity: 0 }), 0, 0.8, 0, true); burst.rotation.x = Math.PI / 2;
    var ALL = ["srv", "fw", "db", "pc", "cloud", "door"], TO = { srv: "vault", fw: "soc", db: "vault", pc: "soc", cloud: "vault", door: "vault" };
    function norm(skip, stop) { return ALL.filter(function (k) { return k !== skip; }).map(function (k) { return { k: [k, "col", stop ? "vault" : TO[k]], c: SC[k], stop: stop }; }); }
    var F = {
      main: norm(), off: [{ k: ["fw", "db", "srv", "pc"], c: RED, direct: 1, every: 2.6 }],
      tamper: norm().concat([{ k: ["fw", "srv"], c: RED, direct: 1, stop: 1, every: 2.2 }]),
      alarm: norm("fw").concat([{ k: ["fw", "col", "soc"], c: RED, every: 0.7 }]), full: norm(null, 1), down: norm("db"), manual: []
    };
    function pos(k, y) { return V(P[k][0], y || 0.75, P[k][1]); }
    function path(f) { return f.k.map(function (k) { return pos(k, k === "col" ? 1.5 : 0.75); }); }
    function spawn(pts, color, stop, speed) { var m = add(s, pk, mat(color, { roughness: 0.35 })); m.position.copy(pts[0]); var p = { m: m, pts: pts, i: 0, stop: stop, v: speed || 5 }; packs.push(p); return p; }
    function clear() { packs.forEach(function (p) { s.remove(p.m); }); packs.length = 0; pulses.forEach(function (p) { s.remove(p); }); pulses.length = 0; }
    var views = { main: { p: [-2.5, 13.5, 18], t: [-0.3, 0.6, 0] }, hero: { p: [-7.5, 10.5, 18], t: [-3.6, 0.6, 0.6] }, sources: { p: [-10.5, 6.4, 11], t: [-7.4, 0.8, 0] }, collect: { p: [-2.2, 4.8, 8], t: [0, 1.5, 0] }, store: { p: [4.6, 4.6, 5], t: [7.2, 1.2, -3.7] }, soc: { p: [5.2, 4.2, 11], t: [7.2, 1.1, 3.9] }, ntp: { p: [-1.4, 4.6, 0.4], t: [1.8, 2.2, -7.6] }, game: { p: [-1.5, 8, 13.5], t: [1.6, 1, 0] } };
    var cur = null;
    return {
      scene: s, fov: 36, near: 4, far: 40, maxPolar: 1.38, views: views,
      spots: spotsOf("flow", { srv: [-8.6, 3.3, -5.1], fw: [-8.6, 2.2, -1.7], db: [-8.6, 2.6, 1.7], pc: [-8.6, 2.5, 5.1], cloud: [-4.3, 3.5, -7.4], door: [-4.3, 3.2, 7.4], col: [0, 4, 0], vault: [7.2, 3.4, -3.7], soc: [7.2, 2.8, 3.9], ntp: [1.8, 4.4, -7.6], bin: [-2.6, 1.6, 4.6] }),
      cue: function (c) {
        clear(); mode = F[c] ? c : c === "ntp" ? "ntp" : "main"; flows = (F[mode] || F.main).map(function (f, i) { return { f: f, t: i * 0.35 }; }); cur = null;
        Object.keys(slabs).forEach(function (k) { slabs[k].m.color.set(mode === "off" ? "#8d979f" : slabs[k].c); }); if (mode === "down") slabs.db.m.color.set("#8d979f");
        vm.color.set("#8c98a3"); bin.visible = mode === "manual"; ring.visible = mode !== "off";
        scr.forEach(function (m, i) { m.map = mode === "off" ? SM.dark : mode === "down" && i === 1 ? SM.warn : SM.ok[i]; m.needsUpdate = true; });
        return { main: "main", hero: "hero", off: "main", tamper: "main", alarm: "soc", full: "store", down: "sources", manual: "game" }[c] || (views[c] ? c : "main");
      },
      /* 遊戲：送出一筆待判斷的紀錄；judge(keep, wrong) 決定去向 */
      present: function () { if (cur) { s.remove(cur.m); packs.splice(packs.indexOf(cur), 1); } cur = spawn([V(-6.5, 1.2, 3.6), V(-2.6, 1.9, 2.6)], YEL, 0, 6); cur.hold = true; cur.m.scale.setScalar(2.4); },
      judge: function (keep, wrong) {
        if (!cur) return; var p = cur; cur = null; p.hold = false; p.m.material = mat(wrong ? RED : keep ? GREEN : "#8d979f", { roughness: 0.35 });
        p.pts = keep ? [p.m.position.clone(), V(0, 1.5, 0), pos("vault")] : [p.m.position.clone(), V(-2.6, 2.3, 4.2), V(-2.6, 0.9, 4.6)]; p.i = 0; p.stop = wrong;
      },
      update: function (dt, t) {
        ring.rotation.z += dt * (mode === "off" ? 0 : 1.2); wheel.rotation.z = Math.sin(t * 0.6) * 0.5; hh.rotation.z = -t * 0.05; mh.rotation.z = -t * 0.6;
        burst.material.opacity *= 1 - Math.min(1, dt * 3); burst.scale.setScalar(1 + (1 - burst.material.opacity) * 1.6);
        var blink = Math.sin(t * 6) > 0; dled.material.color.set(Math.sin(t * 2) > 0.9 ? "#ffc414" : "#35e07f");
        if (mode === "alarm") scr.forEach(function (m, i) { var want = blink || i !== 1 ? (i === 1 ? SM.alarm : SM.ok[i]) : SM.ok[1]; if (m.map !== want) { m.map = want; m.needsUpdate = true; } });
        if (mode === "tamper") { slabs.srv.m.color.set(blink ? "#ff2a10" : "#a3150a"); vm.color.set(blink ? "#35e07f" : "#8c98a3"); }
        if (mode === "full") vm.color.set(blink ? "#ffc414" : "#8c98a3");
        if (mode === "ntp") { rim.scale.setScalar(1 + 0.06 * Math.sin(t * 5)); if (Math.floor(t * 1.2) !== Math.floor((t - dt) * 1.2)) { var q = add(s, new T.TorusGeometry(0.4, 0.05, 8, 32), new T.MeshBasicMaterial({ color: SC.ntp, transparent: true, opacity: 0.9 }), P.ntp[0], 0.3, P.ntp[1], true); q.rotation.x = Math.PI / 2; pulses.push(q); } } else rim.scale.setScalar(1);
        for (var j = pulses.length - 1; j >= 0; j--) { var u = pulses[j]; u.scale.multiplyScalar(1 + dt * 2.2); u.material.opacity -= dt * 0.45; if (u.material.opacity <= 0) { s.remove(u); pulses.splice(j, 1); } }
        flows.forEach(function (o) { o.t -= dt; if (o.t <= 0) { o.t = o.f.every || 2.1; spawn(o.f.direct ? o.f.k.map(function (k) { return pos(k, 1.1); }) : path(o.f), o.f.c, o.f.stop); } });
        for (var i = packs.length - 1; i >= 0; i--) {
          var p = packs[i], q2 = p.pts[p.i + 1]; if (!q2) { if (!p.hold) { s.remove(p.m); packs.splice(i, 1); } else p.m.rotation.y += dt * 2; continue; }
          var d = q2.clone().sub(p.m.position), L = d.length(), st = dt * p.v;
          if (p.stop && p.i === p.pts.length - 2 && L < 1.5) { burst.position.copy(q2); burst.material.opacity = 0.9; s.remove(p.m); packs.splice(i, 1); continue; }
          if (L <= st) { p.m.position.copy(q2); p.i++; } else { p.m.position.add(d.multiplyScalar(st / L)); p.m.rotation.y += dt * 3; }
        }
      }
    };
  });

  /* ── clock：時間同步 ── */
  G3.def("clock", function () {
    var s = K.base("#e9ecf0", [-5, 15, 10, 14]), mode = "drift", base = 10 * 3600, packs = [], tick = 0;
    var fl = add(s, new T.PlaneGeometry(80, 60), mat("#cdd4da", { roughness: 0.95 }), 0, 0, 0); fl.rotation.x = -Math.PI / 2;
    var D = [
      { id: "ad", x: -6.4, c: "#2f6fde", off: -7 * 60 }, { id: "fw", x: -3.2, c: RED, off: 200 }, { id: "db", x: 0, c: "#8a5bd6", off: -8 * 3600, utc: 1 },
      { id: "app", x: 3.2, c: "#e08b1e", off: -45 }, { id: "cam", x: 6.4, c: "#6d7682", off: 12 * 60 }
    ], NZ = -4.2, DZ = 1.6;
    function clockOf(parent, x, y, z, r, color) {
      var g = new T.Group(); g.position.set(x, y, z); parent.add(g);
      var f = add(g, C(r, 0.1, 40), "#ffffff", 0, 0, 0); f.rotation.x = Math.PI / 2; var rm = own(color), rim = add(g, new T.TorusGeometry(r, r * 0.09, 10, 40), rm, 0, 0, 0);
      for (var i = 0; i < 12; i++) { var a = i * Math.PI / 6, tk = add(g, B(r * 0.04, r * (i % 3 ? 0.08 : 0.16), 0.01), INK, Math.sin(a) * r * 0.82, Math.cos(a) * r * 0.82, 0.06, true); tk.rotation.z = -a; }
      var h = new T.Group(), m = new T.Group(); h.position.z = 0.07; m.position.z = 0.09; g.add(h); g.add(m);
      add(h, B(r * 0.1, r * 0.5, 0.02), INK, 0, r * 0.25, 0, true); add(m, B(r * 0.07, r * 0.78, 0.02), INK, 0, r * 0.39, 0, true);
      return { h: h, m: m, rim: rm };
    }
    function plate(parent, x, y, z, w) {
      var c = document.createElement("canvas"); c.width = 320; c.height = 72; var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
      add(parent, B(w, w * 0.225, 0.04), new T.MeshBasicMaterial({ map: t }), x, y, z, true);
      return function (txt, bad) { var k = c.getContext("2d"); k.fillStyle = bad ? "#5b1208" : "#0f1a20"; k.fillRect(0, 0, 320, 72); k.fillStyle = bad ? "#ffb4a6" : "#5eead4"; k.font = "700 40px 'Courier New',monospace"; k.textAlign = "center"; k.textBaseline = "middle"; k.fillText(txt, 160, 38); t.needsUpdate = true; };
    }
    /* 時間伺服器 */
    add(s, R(3.4, 0.22, 2.2, 0.1), "#c94f7c", 0, 0.11, NZ); add(s, C(0.14, 5), "#4a525d", 0, 2.7, NZ); add(s, R(1.5, 0.7, 1.1, 0.06), INK, 0, 0.57, NZ);
    var nc = clockOf(s, 0, 6.3, NZ, 1.15, "#c94f7c"), np = plate(s, 0, 4.75, NZ + 0.1, 1.9), dish = add(s, new T.SphereGeometry(0.34, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), "#c4cad0", 0, 7.62, NZ); dish.rotation.x = Math.PI;
    D.forEach(function (d) {
      add(s, R(2.5, 0.22, 2.1, 0.1), d.c, d.x, 0.11, DZ); add(s, R(1.5, 1.1, 1.1, 0.07), mat("#2a3038", { metalness: 0.3 }), d.x, 0.77, DZ); add(s, B(1.3, 0.1, 0.02), d.c, d.x, 1.05, DZ + 0.56, true);
      add(s, C(0.06, 0.9), "#4a525d", d.x, 1.75, DZ); d.ck = clockOf(s, d.x, 2.95, DZ, 0.72, d.c); d.pl = plate(s, d.x, 1.78, DZ + 0.12, 1.5); d.cur = d.off;
      var L = tube(s, [[0, 0.1, NZ], [d.x * 0.5, 0.1, (NZ + DZ) / 2], [d.x, 0.1, DZ]], 0.05, "#c94f7c", { transparent: true, opacity: 0.7 }); L.castShadow = false;
    });
    function setHands(ck, sec) { var hrs = sec / 3600 % 12, min = sec / 60 % 60; ck.h.rotation.z = -hrs / 12 * Math.PI * 2; ck.m.rotation.z = -min / 60 * Math.PI * 2; }
    function fmt(sec) { sec = ((Math.floor(sec) % 86400) + 86400) % 86400; var p = function (n) { return ("0" + n).slice(-2); }; return p(Math.floor(sec / 3600)) + ":" + p(Math.floor(sec / 60) % 60) + ":" + p(sec % 60); }
    var pk = R(0.2, 0.2, 0.2, 0.04), views = { main: { p: [0, 8.2, 17], t: [0, 3.1, -0.8] }, ntp: { p: [-3.6, 7, 4.6], t: [0, 5.2, NZ] }, dev: { p: [0, 4.4, 10.5], t: [0, 2, DZ] } };
    return {
      scene: s, fov: 36, near: 4, far: 34, maxPolar: 1.45, views: views,
      spots: spotsOf("clock", { ntp: [0, 8.2, NZ], ad: [-6.4, 4, DZ], fw: [-3.2, 4, DZ], db: [0, 4, DZ], app: [3.2, 4, DZ], cam: [6.4, 4, DZ] }),
      cue: function (c) {
        mode = c === "sync" || c === "tz" ? c : "drift"; packs.forEach(function (p) { s.remove(p.m); }); packs.length = 0;
        D.forEach(function (d) { d.cur = mode === "drift" ? d.off : mode === "tz" ? (d.utc ? d.off : 0) : d.cur; }); tick = 0;
        return { drift: "main", sync: "main", tz: "dev", ntp: "ntp" }[c] || (views[c] ? c : "main");
      },
      update: function (dt, t) {
        base += dt * 20; setHands(nc, base); tick -= dt;
        D.forEach(function (d) {
          if (mode === "sync") { d.cur *= Math.exp(-dt * 1.1); if (Math.abs(d.cur) < 1.5) d.cur = 0; }
          var bad = mode !== "tz" && Math.abs(d.cur) >= 1.5; setHands(d.ck, base + d.cur); d.ck.rim.color.set(bad ? (Math.sin(t * 6) > 0 ? "#ff2a10" : "#a3150a") : mode === "drift" ? d.c : GREEN);
          if (tick <= 0) d.pl(fmt(base + d.cur) + (mode === "tz" ? (d.utc ? " UTC" : " +08") : ""), bad);
        });
        if (tick <= 0) { np(fmt(base) + (mode === "tz" ? " +08" : ""), false); tick = 0.2; }
        if (mode === "sync" && Math.floor(t * 2) !== Math.floor((t - dt) * 2)) D.forEach(function (d) { var m = add(s, pk, mat("#c94f7c", { roughness: 0.3 }), 0, 0.5, NZ, true); packs.push({ m: m, to: V(d.x, 0.5, DZ) }); });
        for (var i = packs.length - 1; i >= 0; i--) { var p = packs[i], dv = p.to.clone().sub(p.m.position), L = dv.length(), st = dt * 7; if (L <= st) { s.remove(p.m); packs.splice(i, 1); } else { p.m.position.add(dv.multiplyScalar(st / L)); p.m.rotation.y += dt * 4; } }
      }
    };
  });
})();
