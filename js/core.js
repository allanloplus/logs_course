/* 共用工具：進度儲存、語音、對話列 */
(function () {
  "use strict";
  var KEY = "logcourse.v1", S = { lesson: {}, step: {}, stars: {}, best: {}, free: false, rate: 1, mute: false, checks: {}, drill: {}, exam: null, me: {} };
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  /* ── 角色 ── */
  var WHO = {
    A: { n: "Allan 講師", img: function (m) { return "assets/char/allan-" + (m || "smile") + ".webp"; } },
    R: { n: "阿拉蕾 助教", img: function (m) { return "assets/char/arale-" + (m || "happy") + ".webp"; } },
    D: { n: "大魔王 稽核員", img: function () { return "assets/char/devil.webp"; } },
    F: { n: "阿花 受稽人員", img: function () { return "assets/char/auditee-f.webp"; } },
    M: { n: "阿發 受稽人員", img: function () { return "assets/char/auditee-m.webp"; } }
  };

  /* ── 語音：預錄 mp3 → 瀏覽器內建語音 → 依字數計時 ── */
  var have = {}, au = new Audio(), tok = 0, timer = 0, preload = {};
  (window.LG_AUDIO || []).forEach(function (k) { have[k] = 1; });
  /* Allan 的聲音：預設本人（audio/allan/），可切換回雲哲（audio/a-*.mp3）；還沒有本人聲音的句子一律用雲哲。網址加 ?v=yunjhe 或 ?v=allan 可直接指定 */
  var own = {}, now = null, ask = (/[?&]v=(yunjhe|allan)\b/.exec(location.search) || [])[1];
  (window.LG_ALLAN || []).forEach(function (k) { own[k] = 1; });
  if (ask) S.yunjhe = ask === "yunjhe";
  function src(l) { var k = VoiceKey.key(l.w, l.t); return have[k] ? "audio/" + (own[k] && !S.yunjhe ? "allan/" : "") + k + ".mp3" : null; }
  function voiceButton() {
    var b = document.createElement("button"); b.type = "button"; b.className = "vsw";
    function paint() { b.textContent = "Allan：" + (S.yunjhe ? "雲哲" : "本人聲音") + " ⇄"; b.title = "切換 Allan 的聲音：改用" + (S.yunjhe ? "本人聲音" : "雲哲（系統語音）"); }
    b.onclick = function () { S.yunjhe = !S.yunjhe; save(); paint(); if (now && now[0].w === "A" && !au.paused) say.apply(null, now); };
    paint(); return b;
  }
  function stop() { tok++; clearTimeout(timer); au.pause(); au.onended = au.onerror = null; if (window.speechSynthesis) speechSynthesis.cancel(); talking(null); }
  function talking(w) { $$(".talker").forEach(function (e) { e.classList.toggle("talk", !!w && e.dataset.w === w); }); }
  function wait(l, my, done) { timer = setTimeout(function () { if (my === tok) { talking(null); done && done(); } }, Math.max(1600, l.t.length * 190 / S.rate)); }
  function tts(l, my, done) {
    var ss = window.speechSynthesis, v = ss && ss.getVoices().filter(function (x) { return /zh[-_]TW/i.test(x.lang); })[0];
    if (!v) return wait(l, my, done);
    var u = new SpeechSynthesisUtterance(l.t); u.voice = v; u.lang = "zh-TW"; u.rate = S.rate; u.pitch = { A: 0.9, R: 1.5, D: 0.6, F: 1.2, M: 1.05 }[l.w] || 1;
    u.onend = function () { if (my === tok) { talking(null); done && done(); } }; u.onerror = function () { if (my === tok) wait(l, my, done); }; ss.speak(u);
  }
  function say(l, done, next) {
    stop(); var my = tok; now = [l, done, next]; talking(l.w);
    if (S.mute) { wait(l, my, done); return; }
    var f = src(l); if (!f) { tts(l, my, done); return; }
    au.src = f; au.playbackRate = au.defaultPlaybackRate = S.rate;
    au.onended = function () { if (my === tok) { talking(null); done && done(); } };
    au.onerror = function () { if (my === tok) tts(l, my, done); };
    var p = au.play(); if (p) p.catch(function (e) { if (my === tok && e.name !== "AbortError") wait(l, my, done); });
    if (next) { var n = src(next); if (n && !preload[n]) { preload[n] = new Audio(); preload[n].preload = "auto"; preload[n].src = n; } }
  }
  /* 小音效（合成，不需檔案） */
  var ac = null;
  function beep(kind) {
    if (S.mute) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      ({ ok: [[660, 0], [990, .09]], no: [[220, 0], [160, .12]], tick: [[880, 0]], win: [[523, 0], [659, .1], [784, .2], [1046, .3]] }[kind] || []).forEach(function (n) {
        var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + n[1]; o.type = kind === "no" ? "square" : "triangle"; o.frequency.value = n[0];
        g.gain.setValueAtTime(kind === "tick" ? 0.03 : 0.09, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.22);
      });
    } catch (e) { }
  }
  /* 對話列（遊戲用）：顯示頭像與台詞並播放 */
  function bubble(el, l, done) {
    el.innerHTML = '<div class="talker" data-w="' + l.w + '"><img alt="" src="' + WHO[l.w].img(l.m) + '"></div><div class="said"><b>' + WHO[l.w].n + "</b><p>" + esc(l.t) + "</p></div>";
    el.className = "say w" + l.w; say(l, done);
  }
  function starStr(n) { return '<span class="stars" role="img" aria-label="' + n + ' 顆星，滿分三顆">' + [0, 1, 2].map(function (i) { return '<svg viewBox="0 0 24 24" class="' + (i < n ? "on" : "") + '"><path d="M12 2l3 6.6 7 .8-5.2 4.8 1.5 7L12 17.6 5.700 21.200l1.500-7L2 9.400l7-.8z"/></svg>'; }).join("") + "</span>"; }
  /* 只捲動本頁，不牽動嵌入本課程的外層網頁；start 為 true 時對齊頂端 */
  function into(el, start) {
    var r = el.getBoundingClientRect(), bar = $(".top"), top = bar && getComputedStyle(bar).position === "sticky" ? bar.offsetHeight + 8 : 8, d = 0;
    if (start || r.top < top || r.height > innerHeight - top) d = r.top - top; else if (r.bottom > innerHeight - 8) d = r.bottom - innerHeight + 8;
    if (d) scrollBy({ top: d, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  window.LG = { voiceButton: voiceButton, into: into, S: S, save: save, $: $, $$: $$, esc: esc, shuffle: shuffle, pick: pick, WHO: WHO, say: say, stop: stop, audio: au, beep: beep, bubble: bubble, stars: starStr };
})();
