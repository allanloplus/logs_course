/* 課程播放器：3D／板書舞台 + 對話 + 隨堂互動 */
(function () {
  "use strict";
  var $ = LG.$, S = LG.S, esc = LG.esc, L, i, playing, scene, locked, root, bcast = null;

  function dash(hot) {
    /* 模擬監控儀表板（SVG 折線） */
    var pts = [], n = 48, max = 100;
    for (var k = 0; k < n; k++) { var h = k / 2, v = 12 + 26 * Math.max(0, Math.sin((h - 7) / 12 * Math.PI)) + (k * 37 % 7); if (hot && k >= 6 && k <= 9) v = [38, 88, 96, 92][k - 6]; pts.push([k / (n - 1) * 560 + 34, 136 - v / max * 120]); }
    var d = pts.map(function (p, k) { return (k ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join("");
    var tile = function (n, v, s, bad) { return '<li class="' + (bad ? "bad" : "") + '"><span>' + n + "</span><b>" + v + "</b><small>" + s + "</small></li>"; };
    return '<h3>日誌監控儀表板</h3><ul class="tiles">' + tile("每秒事件數", hot ? "2,480" : "310", hot ? "平常的 8 倍" : "基準 250 至 400", hot) + tile("來源回報", hot ? "41 / 42" : "42 / 42", hot ? "資料庫已 5 小時未回報" : "全部正常", hot) + tile("儲存使用率", "61%", "門檻 80%") + tile("未結案告警", hot ? "7" : "0", hot ? "其中 2 筆高風險" : "全部已處理", hot) + "</ul>" +
      '<figure><figcaption>過去 24 小時登入失敗次數</figcaption><svg viewBox="0 0 620 164" role="img" aria-label="' + (hot ? "凌晨三點登入失敗次數暴增到平常的八倍" : "登入失敗次數白天高、夜間低，走勢正常") + '"><g class="grid"><path d="M34 16H600M34 56H600M34 96H600M34 136H600"/></g><path class="area" d="' + d + 'L594 136L34 136Z"/><path class="line" d="' + d + '"/>' +
      (hot ? '<circle cx="' + pts[8][0] + '" cy="' + pts[8][1] + '" r="6" class="dot"/><text x="' + (pts[8][0] + 14) + '" y="26" class="em">03:00 暴增為平常的 8 倍</text>' : "") +
      '<g class="ax"><text x="28" y="20" text-anchor="end">100</text><text x="28" y="140" text-anchor="end">0</text><text x="34" y="158">00:00</text><text x="314" y="158" text-anchor="middle">12:00</text><text x="600" y="158" text-anchor="end">24:00</text></g></svg></figure><p class="note">模擬數據，僅供教學。</p>';
  }

  function open(id, el) {
    L = LG_LESSONS[id - 1]; root = el; scene = null; playing = false; locked = false;
    i = Math.min(S.step[id] || 0, L.steps.length - 1); if (S.lesson[id]) i = 0;
    el.innerHTML = '<section class="lesson"><div class="lhead"><a class="back" href="#home">課程地圖</a><h1><span class="pt">' + L.port + "</span>第 " + id + " 關　" + L.title + '</h1><button class="btn ghost" id="listBtn" aria-expanded="false">逐字稿</button></div>' +
      '<div class="stage" id="stage"><div class="v3" id="v3"></div><div class="board" id="board" hidden></div><div class="info" id="info" hidden></div><button class="cover" id="cover"><img alt="" src="assets/char/allan-full.webp"><span><b>' + L.title + "</b><small>" + L.sub + '</small><em>本章目標</em><i>' + L.goal.join("</i><i>") + '</i><u>' + (i ? "從上次的進度繼續" : "開始上課") + "</u></span></button></div>" +
      '<div class="talk" id="talk"><div class="talker" data-w="A" id="ta"><img alt="Allan 講師" src="assets/char/allan-smile.webp"></div><div class="said" aria-live="polite"><b id="who"></b><p id="txt">按下畫面上的「開始上課」，就會播放語音與動畫。</p></div><div class="talker" data-w="R" id="tr"><img alt="阿拉蕾 助教" src="assets/char/arale-happy.webp"></div></div>' +
      '<div class="ctl"><button id="prev" class="ic" aria-label="上一句">◀</button><button id="play" class="btn red">播放</button><button id="next" class="ic" aria-label="下一句">▶</button><input id="seek" type="range" min="0" max="' + (L.steps.length - 1) + '" value="' + i + '" aria-label="進度"><output id="pos"></output><label class="sel">語速<select id="rate">' + [0.8, 1, 1.25, 1.5].map(function (r) { return '<option value="' + r + '"' + (r === S.rate ? " selected" : "") + ">" + r + "×</option>"; }).join("") + '</select></label><button id="mute" class="btn ghost">' + (S.mute ? "開啟語音" : "靜音") + "</button></div>" +
      '<ol class="script" id="script" hidden></ol></section>';
    $("#script").innerHTML = L.steps.map(function (s, k) { return '<li><button data-k="' + k + '"><b>' + LG.WHO[s.w].n.split(" ")[0] + "</b>" + esc(s.t) + "</button></li>"; }).join("");
    $("#script").onclick = function (e) { var b = e.target.closest("button"); if (b) { start(); go(+b.dataset.k); } };
    $("#listBtn").onclick = function () { var s = $("#script"); s.hidden = !s.hidden; this.setAttribute("aria-expanded", !s.hidden); };
    $("#cover").onclick = start0; $("#play").onclick = function () { if (!$("#cover").hidden) start0(); else playing ? pause() : resume(); };
    $("#prev").onclick = function () { start(); go(Math.max(0, i - 1)); }; $("#next").onclick = function () { start(); if (i < L.steps.length - 1) go(i + 1); else finish(); };
    $("#seek").oninput = function () { start(); go(+this.value); };
    $("#rate").onchange = function () { S.rate = +this.value; LG.audio.playbackRate = S.rate; LG.save(); };
    $("#mute").onclick = function () { S.mute = !S.mute; LG.save(); this.textContent = S.mute ? "開啟語音" : "靜音"; if (playing && !locked) go(i); };
    /* 封面後方先擺好第一個場景 */
    for (var k = i; k >= 0; k--) if (L.steps[k].s) { show(L.steps[k]); break; }
    pos();
  }
  function start() { $("#cover").hidden = true; playing = true; label(); }
  function start0() { start(); go(i); }
  function label() { $("#play").textContent = playing ? "暫停" : "播放"; }
  function pause() { playing = false; LG.stop(); label(); }
  function resume() { playing = true; label(); if (!locked) go(i); }
  function pos() { $("#seek").value = i; $("#pos").textContent = (i + 1) + " / " + L.steps.length; LG.$$("#script button").forEach(function (b, k) { b.classList.toggle("on", k === i); }); }

  function mountScene(n) {
    if (scene === n && $("#v3").firstChild) return; scene = n; G3.mount($("#v3"), n, hot);
  }
  function hot(id) {
    var s = L.steps[i];
    if (s.find && locked) { answer(id === s.find.id, s.find.x, id === s.find.id ? null : "這是「" + LG_SPOTS[scene][id][0] + "」，再找找看。"); return; }
    var p = LG_SPOTS[scene][id]; if (!p) return;
    var el = $("#info"); el.hidden = false;
    el.innerHTML = "<b>" + p[0] + "</b><p>" + p[1] + "</p><small>相關控制項：" + p[2] + '</small><button class="x" aria-label="關閉">×</button>'; el.querySelector(".x").onclick = function () { el.hidden = true; };
  }
  function show(s) {
    var b = $("#board"), v = $("#v3");
    if (s.b) { b.hidden = false; v.classList.add("off"); b.innerHTML = '<div class="bin">' + (s.b === "@dash" ? dash() : s.b === "@dash2" ? dash(true) : s.b) + "</div>"; b.scrollTop = 0; }
    else if (s.s) { b.hidden = true; b.innerHTML = ""; v.classList.remove("off"); mountScene(s.s[0]); if (s.s[0] === "device" && G3.current() && G3.current().unplug) G3.current().unplug(); G3.cue(s.s[1]); G3.spots(s.sp || []); }
  }
  /* 跳到某一步時，還原該步應有的舞台 */
  function stageOf(k) { for (; k >= 0; k--) if (L.steps[k].b || L.steps[k].s) return L.steps[k]; return {}; }

  function go(k) {
    i = k; locked = false; var s = L.steps[i], st = stageOf(i); S.step[L.id] = i; LG.save();
    $("#info").hidden = true; var q = $("#qbox"); if (q) q.remove();
    show(st); pos(); face(s);
    if (s.ask || s.find) { locked = true; ask(s); }
    if (playing) LG.say(s, function () { if (!locked && playing) setTimeout(function () { if (playing && L.steps[i] === s && !locked) i < L.steps.length - 1 ? go(i + 1) : finish(); }, 350); }, L.steps[i + 1]);
  }
  function face(s) {
    var guest = s.w === "D", ta = $("#ta");
    $("#talk").className = "talk w" + s.w; ta.dataset.w = guest ? "D" : "A";
    if (guest || s.w === "A") ta.firstChild.src = LG.WHO[s.w].img(s.m); else if (ta.firstChild.src.indexOf("devil") > 0) ta.firstChild.src = LG.WHO.A.img("smile");
    if (s.w === "R") $("#tr").firstChild.src = LG.WHO.R.img(s.m);
    $("#who").textContent = LG.WHO[s.w].n; $("#txt").textContent = s.t;
  }
  function ask(s) {
    var box = document.createElement("div"); box.id = "qbox"; box.className = "qbox" + (s.find ? " find" : "");
    if (s.find) box.innerHTML = "<p>在畫面上點選正確的標籤</p>";
    else {
      box.innerHTML = "<h3>" + esc(s.t) + "</h3>" + LG.shuffle(s.ask.o.map(function (o, k) { return '<button data-k="' + k + '">' + esc(o) + "</button>"; })).join("");
      box.onclick = function (e) { var b = e.target.closest("button[data-k]"); if (!b || !locked) return; var ok = +b.dataset.k === s.ask.a; b.classList.add(ok ? "good" : "wrong"); b.disabled = true; answer(ok, s.ask.x, ok ? null : "再想想看，換一個答案。"); };
    }
    $("#stage").appendChild(box);
  }
  function answer(ok, x, retry) {
    LG.beep(ok ? "ok" : "no"); var box = $("#qbox");
    if (!ok) { var r = box.querySelector(".retry") || box.appendChild(document.createElement("p")); r.className = "retry"; r.textContent = retry; $("#tr").firstChild.src = LG.WHO.R.img("sad"); return; }
    locked = false; LG.$$("button", box).forEach(function (b) { b.disabled = true; });
    if (L.steps[i].find) G3.spots(L.steps[i].sp, L.steps[i].find.id);
    face({ w: x.w, t: x.t, m: "wink" });
    var d = document.createElement("div"); d.className = "exp"; d.innerHTML = "<p>" + esc(x.t) + '</p><button class="btn red">繼續</button>'; box.appendChild(d); box.scrollTop = 9999;
    var cur = i, nx = function () { if (i === cur) i < L.steps.length - 1 ? go(i + 1) : finish(); }; d.lastChild.onclick = nx; d.lastChild.focus({ preventScroll: true });
    playing = true; label(); LG.say(x, function () { setTimeout(function () { if (playing && i === cur) nx(); }, 600); });
  }
  function finish() {
    playing = false; LG.stop(); label(); S.lesson[L.id] = 1; S.step[L.id] = 0; LG.save(); LG.beep("win");
    var o = document.createElement("div"); o.className = "qbox done"; o.id = "qbox";
    o.innerHTML = "<h3>第 " + L.id + " 關課程完成</h3><p>接著挑戰「" + LG_GAMES[L.id].name + '」，拿到一顆星以上就能解鎖下一關。</p><a class="btn red" href="#game' + L.id + '">開始闖關</a><button class="btn ghost" id="again">重看一次</button>';
    var old = $("#qbox"); if (old) old.remove(); $("#stage").appendChild(o); $("#again").onclick = function () { start(); go(0); };
  }
  window.Lesson = { open: open, dash: dash };
})();
