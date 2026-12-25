/* 八個闖關遊戲 */
(function () {
  "use strict";
  var $ = LG.$, $$ = LG.$$, S = LG.S, esc = LG.esc, G, id, root, alive = 0, tm = 0;
  function say(l, done) { LG.bubble($("#gsay"), l, done); }
  function ok() { LG.beep("ok"); say(LG.pick(LG_GAMES.fb.ok)); }
  function no() { LG.beep("no"); say(LG.pick(LG_GAMES.fb.no)); }

  function open(n, el) {
    id = n; G = LG_GAMES[n]; root = el; alive++; clearInterval(tm);
    el.innerHTML = '<section class="game g' + n + '"><div class="lhead"><a class="back" href="#home">課程地圖</a><h1><span class="pt">' + LG_LESSONS[n - 1].port + "</span>" + G.name + '</h1><a class="btn ghost" href="#ch' + n + '">回到課程</a></div><div id="gsay" class="say"></div><div id="gbody" class="gbody"></div></section>';
    $("#gbody").innerHTML = '<div class="how"><h2>怎麼玩</h2><p>' + G.how + "</p>" + (n === 8 ? '<div class="who2"><button data-p="F"><img alt="" src="assets/char/auditee-f.webp"><b>阿花</b><small>文件整理派</small></button><button data-p="M"><img alt="" src="assets/char/auditee-m.webp"><b>阿發</b><small>機房現場派</small></button></div>' : '<button class="btn red big" id="gstart">開始</button>') + (S.best[n] != null ? '<p class="note">最佳成績 ' + S.best[n] + " 分 " + LG.stars(S.stars[n] || 0) + "</p>" : "") + "</div>";
    LG.bubble($("#gsay"), G.intro);
    var run = { 1: g1, 2: g2, 3: g3, 4: g4, 5: g5, 6: g6, 7: g7, 8: g8 }[n];
    if (n === 8) $$(".who2 button").forEach(function (b) { b.onclick = function () { g8(b.dataset.p); }; });
    else $("#gstart").onclick = function () { run(); };
  }
  function close() { alive++; clearInterval(tm); }
  /* 結算：60 分一星、75 分二星、90 分三星 */
  function end(score, extra, line) {
    clearInterval(tm); score = Math.max(0, Math.min(100, Math.round(score))); var st = score >= 90 ? 3 : score >= 75 ? 2 : score >= 60 ? 1 : 0;
    S.best[id] = Math.max(S.best[id] || 0, score); S.stars[id] = Math.max(S.stars[id] || 0, st); if (st) S.lesson[id] = 1; LG.save();
    LG.beep(st ? "win" : "no"); say(line || (st === 3 ? LG_GAMES.fb.perfect : st ? LG_GAMES.fb.clear : LG_GAMES.fb.fail));
    $("#gbody").innerHTML = '<div class="result ' + (st ? "win" : "") + '">' + LG.stars(st) + "<h2>" + score + " 分</h2><p>" + (st ? (id < 8 ? "第 " + id + " 關過關，下一關已解鎖。" : "八關全破！可以參加課後測驗了。") : "60 分以上過關，再試一次吧。") + '</p><div class="row">' + (st ? '<a class="btn red" href="#' + (id < 8 ? "ch" + (id + 1) : "exam") + '">' + (id < 8 ? "前往第 " + (id + 1) + " 關" : "參加課後測驗") + "</a>" : "") + '<button class="btn ' + (st ? "ghost" : "red") + '" id="re">再玩一次</button><a class="btn ghost" href="#home">課程地圖</a></div></div>' + (extra || "");
    $("#re").onclick = function () { open(id, root); }; LG.into($("#gbody"));
  }
  function why(good, t, next, label) {
    var d = document.createElement("div"); d.className = "why " + (good ? "good" : "wrong"); d.innerHTML = "<b>" + (good ? "正確" : "不對") + "</b><p>" + esc(t) + '</p><button class="btn red">' + (label || "下一題") + "</button>";
    d.lastChild.onclick = next; return d;
  }

  /* 1 記錄守門員：要記，還是不該記 */
  function g1() {
    var q = LG.shuffle(G.packets), i = 0, right = 0, combo = 0, wait = false, left, my = alive;
    $("#gbody").innerHTML = '<div class="g1w"><div class="v3" id="gv"></div><aside><h3>記錄原則</h3><ol>' + G.policy.map(function (p) { return "<li>" + p + "</li>"; }).join("") + '</ol></aside></div><div class="pk" id="pk"></div>';
    G3.mount($("#gv"), "flow"); G3.cue("manual"); G3.spots(["vault", "bin"]); next();
    function next() {
      if (my !== alive) return; if (i >= q.length) { document.onkeydown = null; return end(right / q.length * 100); }
      wait = false; left = 15; var p = q[i], sc = G3.current(); if (sc) sc.present();
      $("#pk").innerHTML = '<div class="meta"><span>第 ' + (i + 1) + " / " + q.length + " 筆</span><span>連對 " + combo + '</span></div><div class="bar"><i id="tb"></i></div><dl><div><dt>來源</dt><dd>' + p.s + "</dd></div><div><dt>內容</dt><dd>" + p.d + "</dd></div><div><dt>類型</dt><dd>" + p.v + '</dd></div></dl><div class="row two"><button class="btn deny" data-a="0">不記錄</button><button class="btn allow" data-a="1">要記錄</button></div>';
      $$("#pk [data-a]").forEach(function (b) { b.onclick = function () { judge(b.dataset.a === "1"); }; });
      clearInterval(tm); tm = setInterval(function () { if (my !== alive) return clearInterval(tm); left -= 0.1; var t = $("#tb"); if (t) t.style.width = Math.max(0, left / 15 * 100) + "%"; if (left <= 0) judge(null); }, 100);
    }
    function judge(a) {
      if (wait) return; wait = true; clearInterval(tm); var p = q[i], good = a === p.ok, sc = G3.current(); if (sc) sc.judge(a === null ? false : a, !good);
      if (good) { right++; combo++; LG.beep("ok"); } else { combo = 0; LG.beep("no"); }
      $("#pk .two").remove(); $("#pk").appendChild(why(good, (a === null ? "時間到。" : "") + (p.ok ? "要記錄" : "不可以記錄") + "：" + p.why, function () { i++; next(); }, i === q.length - 1 ? "看結果" : "下一筆")); $("#pk .btn").focus({ preventScroll: true });
    }
    document.onkeydown = function (e) { if (my !== alive) { document.onkeydown = null; return; } if (!wait && e.key === "ArrowLeft") { e.preventDefault(); judge(false); } if (!wait && e.key === "ArrowRight") { e.preventDefault(); judge(true); } };
  }

  /* 2 等級對對碰：把措施放到開始適用的等級 */
  function g2() {
    var place = {}, sel = null, items = LG.shuffle(G.items);
    $("#gbody").innerHTML = '<div class="zones">' + G.zones.map(function (z) { return '<button class="zone z-' + z[0] + '" data-z="' + z[0] + '"><b>' + z[1] + "</b><span></span></button>"; }).join("") + '</div><div class="tray" id="tray"></div><div class="row"><button class="btn red" id="atk" disabled>送出</button></div>';
    function draw() {
      $("#tray").innerHTML = items.filter(function (t) { return !place[t[0]]; }).map(chip).join("") || "<p>全部放好了。點等級裡的措施可以收回。</p>";
      $$(".zone").forEach(function (z) { z.lastChild.innerHTML = items.filter(function (t) { return place[t[0]] === z.dataset.z; }).map(chip).join(""); });
      $("#atk").disabled = Object.keys(place).length < items.length;
      $$(".chip").forEach(function (c) { c.ondragstart = function (e) { sel = c.dataset.i; e.dataTransfer.setData("text", sel); }; });
    }
    function chip(t) { return '<span class="chip' + (sel === t[0] ? " on" : "") + '" draggable="true" role="button" tabindex="0" data-i="' + t[0] + '">' + t[0] + "</span>"; }
    function put(z) { if (sel) { place[sel] = z; sel = null; LG.beep("tick"); draw(); } }
    $("#gbody").onclick = function (e) {
      var c = e.target.closest(".chip"), z = e.target.closest(".zone");
      if (c && !sel) { sel = c.dataset.i; if (place[sel]) delete place[sel]; draw(); } else if (c && !z) { sel = sel === c.dataset.i ? null : c.dataset.i; draw(); } else if (z) put(z.dataset.z);
    };
    $("#gbody").onkeydown = function (e) { if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("chip")) { e.preventDefault(); e.target.click(); } };
    $$(".zone").forEach(function (z) { z.ondragover = function (e) { e.preventDefault(); }; z.ondrop = function (e) { e.preventDefault(); put(z.dataset.z); }; });
    draw();
    $("#atk").onclick = function (e) {
      e.stopPropagation(); $("#gbody").onclick = null; var bad = items.filter(function (t) { return place[t[0]] !== t[1]; }), nm = {}; G.zones.forEach(function (z) { nm[z[0]] = z[1]; });
      end(100 - bad.length * 9, '<div class="rev"><h3>逐項檢討</h3><ul>' + items.map(function (t) { var g = place[t[0]] === t[1]; return '<li class="' + (g ? "good" : "wrong") + '"><b>' + t[0] + "：" + nm[t[1]] + "</b><p>" + (g ? "" : "你放在「" + nm[place[t[0]]] + "」。") + t[2] + "</p></li>"; }).join("") + '</ul><p class="note">依 115 年 1 月 7 日修正發布之資通系統防護基準整理，實際以法規原文為準。</p></div>');
    };
  }

  /* 3 日誌健檢：逐筆判斷問題類型 */
  function g3() {
    var q = LG.shuffle(G.rules), i = 0, right = 0, log = []; show();
    function show() {
      var r = q[i]; $("#gbody").innerHTML = '<div class="g5w"><div class="card"><div class="meta"><span>樣本 ' + (i + 1) + " / " + q.length + "</span><span>判斷正確 " + right + '</span></div><p class="logline">' + r.r + '</p><ul class="facts">' + r.m.map(function (m) { return "<li>" + m + "</li>"; }).join("") + '</ul><div class="acts">' + G.acts.map(function (a) { return '<button data-a="' + a[0] + '">' + a[1] + "</button>"; }).join("") + '</div></div><aside><h3>一筆日誌該有的內容</h3><ol>' + G.policy.map(function (p) { return "<li>" + p + "</li>"; }).join("") + "</ol></aside></div>";
      $$(".acts button").forEach(function (b) { b.onclick = function () {
        var g = b.dataset.a === r.a, nm = G.acts.filter(function (a) { return a[0] === r.a; })[0][1]; if (g) { right++; ok(); } else no(); log.push([r.r, nm, g]);
        $$(".acts button").forEach(function (x) { x.disabled = true; x.classList.toggle("good", x.dataset.a === r.a); x.classList.toggle("wrong", x === b && !g); });
        $(".card").appendChild(why(g, "判定：" + nm + "。" + r.why, function () { i++; i < q.length ? show() : done(); }, i === q.length - 1 ? "產生健檢報告" : "下一筆"));
      }; });
    }
    function done() { end(right / q.length * 100, '<div class="rev"><h3>日誌健檢報告</h3><div class="scroll"><table><thead><tr><th>日誌樣本</th><th>判定</th><th>你的判斷</th></tr></thead><tbody>' + log.map(function (l) { return '<tr><td class="logline">' + l[0] + "</td><td>" + l[1] + "</td><td>" + (l[2] ? "正確" : "需複習") + "</td></tr>"; }).join("") + '</tbody></table></div><p class="note">真實的健檢還要回到來源設備修正設定，並在修正後重新抽樣確認。</p></div>'); }
  }

  /* 4 時間軸重建：換算各設備的誤差與時區後排序 */
  function g4() {
    var lv = 0, tries = 0, total = 0, rs; load();
    function load() { rs = G.levels[lv].rows.slice().sort(function (a, b) { return a[1] < b[1] ? -1 : 1; }); tries = 0; draw(); }
    function draw(msg) {
      var L = G.levels[lv];
      $("#gbody").innerHTML = '<div class="case"><div class="meta"><span>案件 ' + (lv + 1) + " / " + G.levels.length + "</span><span>確認次數 " + tries + "</span></div><h2>" + L.t + "</h2><p>" + L.d + '</p><div class="scroll"><table class="rt"><thead><tr><th>順序</th><th>來源</th><th>畫面顯示的時間</th><th>這台設備的時間</th><th>事件</th><th>調整</th></tr></thead><tbody>' +
        rs.map(function (r, k) { return '<tr><td data-l="順序">' + (k + 1) + '</td><td data-l="來源"><b>' + r[0] + '</b></td><td data-l="顯示時間"><code>' + r[1] + '</code></td><td data-l="設備時間">' + r[2] + '</td><td data-l="事件">' + r[3] + '</td><td class="ops"><button data-u="' + k + '" aria-label="上移"' + (k ? "" : " disabled") + '>▲</button><button data-d="' + k + '" aria-label="下移"' + (k < rs.length - 1 ? "" : " disabled") + ">▼</button></td></tr>"; }).join("") +
        '</tbody></table></div>' + (msg ? '<p class="banner bad">' + msg + "</p>" : "") + '<div class="row"><button class="btn red" id="run">確認時間軸</button><button class="btn ghost" id="rst">還原順序</button></div></div>';
      $("#rst").onclick = load; $("#run").onclick = run;
      $(".case").onclick = function (e) {
        var b = e.target.closest("[data-u],[data-d]"); if (!b) return; var k;
        if (b.dataset.u != null) { k = +b.dataset.u; rs.splice(k - 1, 0, rs.splice(k, 1)[0]); } else { k = +b.dataset.d; rs.splice(k + 1, 0, rs.splice(k, 1)[0]); }
        LG.beep("tick"); draw();
      };
    }
    function run() {
      var L = G.levels[lv], want = L.rows.slice().sort(function (a, b) { return a[4] - b[4]; }), hit = rs.filter(function (r, k) { return r === want[k]; }).length; tries++;
      if (hit < rs.length) { no(); draw("有 " + hit + " 筆在正確的位置。先把每一筆換算成同一個時區的標準時間，再比較先後。"); return; }
      ok(); total += Math.max(60, 100 - (tries - 1) * 15); draw(); $("#run").disabled = true; $("#rst").disabled = true; $(".case").onclick = null; $$(".ops button").forEach(function (b) { b.disabled = true; });
      $(".case").appendChild(why(true, L.win, function () { lv++; lv < G.levels.length ? load() : end(total / G.levels.length); }, lv === G.levels.length - 1 ? "看結果" : "下一個案件"));
    }
  }

  /* 5 保存架構師：情境選擇 */
  function g5() {
    var i = 0, sum = 0, log = []; show();
    function show() {
      var c = G.cases[i]; $("#gbody").innerHTML = '<div class="case"><div class="meta"><span>情境 ' + (i + 1) + " / " + G.cases.length + "</span><span>目前 " + Math.round(sum / G.cases.length * 10) + " 分</span></div><h2>" + c.t + "</h2><p>" + c.d + '</p><div class="opts">' + LG.shuffle(c.o.map(function (o, k) { return '<button data-k="' + k + '">' + esc(o[0]) + "</button>"; })).join("") + "</div></div>";
      $$(".opts button").forEach(function (b) { b.onclick = function () {
        var o = c.o[+b.dataset.k], g = +b.dataset.k === 0; sum += o[1]; log.push([c.t, c.o[0][0], g]); if (g) ok(); else no();
        $$(".opts button").forEach(function (x) { x.disabled = true; x.classList.toggle("good", +x.dataset.k === 0); }); if (!g) b.classList.add("wrong");
        $(".case").appendChild(why(g, o[2] + (g ? "" : " 較好的做法：" + c.o[0][0] + "。"), function () { i++; i < G.cases.length ? show() : end(sum / G.cases.length * 10, '<div class="rev"><h3>保存架構檢討</h3><div class="scroll"><table class="stack"><thead><tr><th>情境</th><th>建議做法</th><th>你的選擇</th></tr></thead><tbody>' + log.map(function (l) { return '<tr><td data-l="情境"><b>' + l[0] + '</b></td><td data-l="建議">' + esc(l[1]) + '</td><td data-l="選擇">' + (l[2] ? "相同" : "需複習") + "</td></tr>"; }).join("") + "</tbody></table></div></div>"); }, i === G.cases.length - 1 ? "看結果" : "下一個情境"));
      }; });
    }
  }

  /* 6 值班 24 小時 */
  function g6() {
    var i = 0, m = [50, 50, 50], N = G.meters, good = 0; show();
    function meters() { return '<ul class="meters">' + N.map(function (n, k) { return "<li><span>" + n + "</span><b>" + m[k] + '</b><i style="--v:' + m[k] + '%"></i></li>'; }).join("") + "</ul>"; }
    function show() {
      var e = G.events[i]; $("#gbody").innerHTML = '<div class="shift">' + meters() + '<div class="clock">' + e.h + '</div><div class="opts">' + LG.shuffle(e.o.map(function (o, k) { return '<button data-k="' + k + '">' + o[0] + "</button>"; })).join("") + "</div></div>"; say(e.e);
      $$(".opts button").forEach(function (b) { b.onclick = function () {
        var o = e.o[+b.dataset.k], best = e.o.reduce(function (a, x) { return x[1][0] + x[1][1] + x[1][2] > a[1][0] + a[1][1] + a[1][2] ? x : a; }), g = o === best; if (g) good++; m = m.map(function (v, k) { return Math.max(0, Math.min(100, v + o[1][k])); });
        LG.beep(g ? "ok" : "no"); $(".meters").outerHTML = meters(); $$(".opts button").forEach(function (x) { x.disabled = true; x.classList.toggle("good", e.o[+x.dataset.k] === best); }); if (!g) b.classList.add("wrong");
        $(".shift").appendChild(why(g, o[2], function () { i++; i < G.events.length ? show() : end((good / G.events.length) * 70 + (m[0] + m[1] + m[2]) / 10, '<div class="rev">' + meters() + "</div>"); }, i === G.events.length - 1 ? "交班" : "下一個時段"));
      }; });
    }
  }

  /* 7 證據配對 */
  function g7() {
    var i = 0, sum = 0; show();
    function show() {
      var r = G.rounds[i], sel = {}; say(r.q);
      $("#gbody").innerHTML = '<div class="case"><div class="meta"><span>要求 ' + (i + 1) + " / " + G.rounds.length + "</span><span>" + r.c + '</span></div><h2>' + r.q.t + '</h2><div class="evs">' + LG.shuffle(r.e.map(function (e, k) { return '<button data-k="' + k + '" aria-pressed="false">' + e[0] + "</button>"; })).join("") + '</div><div class="row"><button class="btn red" id="give" disabled>提交證據</button></div></div>';
      $$(".evs button").forEach(function (b) { b.onclick = function () { var k = b.dataset.k; sel[k] = !sel[k]; b.setAttribute("aria-pressed", sel[k]); LG.beep("tick"); $("#give").disabled = !Object.keys(sel).some(function (x) { return sel[x]; }); }; });
      $("#give").onclick = function () {
        var err = 0; $$(".evs button").forEach(function (b) { var e = r.e[+b.dataset.k], c = !!sel[b.dataset.k]; b.disabled = true; if (e[1]) b.classList.add("good"); else if (c) b.classList.add("wrong"); if (!!e[1] !== c) err++; });
        sum += Math.max(0, 100 - err * 34); $("#give").parentNode.remove(); if (err) no(); else ok(); $(".case").appendChild(why(!err, (err ? "綠框的三項才是有效證據。" : "") + r.why, function () { i++; i < G.rounds.length ? show() : end(sum / G.rounds.length); }, i === G.rounds.length - 1 ? "看結果" : "下一個要求"));
      };
    }
  }

  /* 8 大魔王稽核戰 */
  var LV = ["無稽核發現", "觀察事項", "次要不符合", "重大不符合"];
  function g8(p) {
    var i = 0, hp = 100, find = [], step = 100 / G.qs.length; LG.bubble($("#gsay"), G.hello[p], show); show(true);
    function arena() { return '<div class="arena"><figure><img alt="受稽人員" src="' + LG.WHO[p].img() + '"><figcaption>' + (p === "F" ? "阿花" : "阿發") + '</figcaption></figure><div class="hp"><b>大魔王的疑慮</b><span><i style="width:' + hp + '%"></i></span><em>' + Math.round(hp) + '</em></div><figure class="dv"><img alt="大魔王稽核員" src="assets/char/devil.webp"><figcaption>大魔王</figcaption></figure></div>'; }
    function show(hold) {
      if (hold === true) { $("#gbody").innerHTML = arena() + '<div class="row"><button class="btn red" id="go8">迎接第一題</button></div>'; $("#go8").onclick = function () { show(); }; return; }
      if ($("#go8") || i || !$(".case")) draw();
    }
    function draw() {
      var q = G.qs[i], n = q.head ? q.head.length : 0; say(q.q); var body = q.type === "rows"
        ? '<div class="scroll"><table class="pickt"><thead><tr><th>選</th>' + q.head.map(function (h) { return "<th>" + h + "</th>"; }).join("") + "</tr></thead><tbody>" + q.rows.map(function (r, k) { return '<tr><td><input type="checkbox" id="rw' + k + '" aria-label="標示 ' + r[0] + ' 有問題"></td>' + r.slice(0, n).map(function (c, j) { return '<td data-l="' + q.head[j] + '">' + c + "</td>"; }).join("") + "</tr>"; }).join("") + '</tbody></table></div><p class="note">稽核日期為 2026/12/22。</p><div class="row"><button class="btn red" id="give">指出問題</button></div>'
        : '<div class="opts">' + LG.shuffle(q.o.map(function (o, k) { return '<button data-k="' + k + '">' + o[0] + "</button>"; })).join("") + "</div>";
      $("#gbody").innerHTML = arena() + '<div class="case"><div class="meta"><span>第 ' + (i + 1) + " / " + G.qs.length + " 題</span><span>" + q.c + "</span></div><h2>" + q.q.t + "</h2>" + body + "</div>";
      if (q.type === "rows") {
        $$(".pickt tbody tr").forEach(function (tr) { tr.onclick = function (e) { var c = $("input", tr); if (c.disabled) return; if (e.target !== c) c.checked = !c.checked; tr.classList.toggle("on", c.checked); }; });
        $("#give").onclick = function () { var hit = 0, fa = 0, need = 0; q.rows.forEach(function (r, k) { var c = $("#rw" + k).checked; if (r[n]) need++; if (r[n] && c) hit++; if (!r[n] && c) fa++; $("#rw" + k).disabled = true; $$(".pickt tbody tr")[k].className = r[n] ? "bad" : ""; }); $("#give").parentNode.remove(); var lv = hit === need && !fa ? 0 : hit >= need - 1 && fa <= 1 ? 1 : 2; res(lv, lv === 0, q.why, G.rowsText[lv]); };
      } else $$(".opts button").forEach(function (b) { b.onclick = function () {
        var o = q.o[+b.dataset.k], bi = q.best || 0, g = +b.dataset.k === bi; $$(".opts button").forEach(function (x) { x.disabled = true; x.classList.toggle("good", +x.dataset.k === bi); }); if (!g) b.classList.add("wrong"); res(o[1], g, "", o[2]);
      }; });
    }
    function res(lv, best, w, text) {
      var q = G.qs[i]; find.push({ c: q.c, lv: lv, t: text, tip: q.tip.t, best: best }); hp = Math.max(0, hp - (best ? step : lv === 1 ? step * 0.6 : lv === 2 ? step * 0.2 : 0));
      $(".hp i").style.width = hp + "%"; $(".hp em").textContent = Math.round(hp); $(".dv").classList.add(best ? "hurt" : "mad"); LG.beep(best ? "ok" : "no");
      var d = document.createElement("div"); d.className = "why " + (best ? "good" : "wrong"); d.innerHTML = "<b>判定：" + LV[lv] + "</b><p>" + (w ? w + "<br>" : "") + "稽核敘述：" + text + '</p><p class="tip">Allan 提醒：' + q.tip.t + '</p><button class="btn red">' + (i === G.qs.length - 1 ? "結束會議" : "下一題") + "</button>"; $(".case").appendChild(d); LG.into(d);
      var cur = i; d.querySelector(".btn").onclick = next; say(G.say[lv], function () { if (i === cur && $(".case .why")) say(q.tip); });
    }
    function next() { i++; if (i < G.qs.length) return draw(); var cnt = [0, 0, 0, 0]; find.forEach(function (f) { cnt[f.lv]++; }); var sc = 100 - hp, maj = cnt[3];
      if (maj) sc = Math.min(sc, 74); end(sc, '<div class="rev report"><h3>稽核發現報告</h3><ul class="cnt">' + LV.map(function (n, k) { return '<li class="l' + k + '"><b>' + cnt[k] + "</b>" + n + '</li>'; }).join("") + '</ul><div class="scroll"><table class="stack"><thead><tr><th>條款／控制項</th><th>判定</th><th>稽核敘述</th><th>建議</th></tr></thead><tbody>' + find.map(function (f) { return '<tr><td data-l="條款">' + f.c + '</td><td data-l="判定"><b class="lv l' + f.lv + '">' + LV[f.lv] + '</b></td><td data-l="敘述">' + f.t + '</td><td data-l="建議">' + f.tip + "</td></tr>"; }).join("") + '</tbody></table></div><p class="note">情境與公司皆為虛構。有重大不符合時最多一顆星；實際判定依驗證機構規定及稽核員專業判斷。</p></div>', sc >= 85 && !maj ? G.end.good : sc >= 60 ? G.end.mid : G.end.bad); }
  }
  window.Games = { open: open, close: close };
})();
