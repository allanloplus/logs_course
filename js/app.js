/* 路由、首頁、政策與規則、控制項百科、課後測驗 */
(function () {
  "use strict";
  var $ = LG.$, $$ = LG.$$, S = LG.S, esc = LG.esc, M = $("#main"), dl = null;
  if (window.claude && claude.use) claude.use("downloads").then(function (d) { dl = d; }).catch(function () { });
  var framed = false; try { framed = self !== top; } catch (e) { framed = true; }
  /* 嵌入其他網站（例如 Google Sites）：對話框、剪貼簿 API 會被擋，下載與新分頁可用 */
  var embed = framed && !window.claude;
  if (embed) {
    document.documentElement.classList.add("embed");
    var nt = document.createElement("a"); nt.className = "nt"; nt.target = "_blank"; nt.rel = "noopener"; nt.textContent = "新分頁開啟"; nt.title = "用完整畫面上課。學習進度和嵌入頁分開儲存。";
    nt.href = location.href; nt.onclick = function () { nt.href = location.href; LG.stop(); }; $(".top").insertBefore(nt, $(".top nav"));
    /* 嵌入時滾輪留給頁面捲動，按住 Ctrl 才縮放 3D */
    addEventListener("wheel", function (e) { if (!e.ctrlKey && e.target.tagName === "CANVAS") e.stopPropagation(); }, { capture: true, passive: true });
  }
  if ((window.LG_ALLAN || []).length) $(".top").insertBefore(LG.voiceButton(), $(".top nav"));
  function unlocked(n) { return S.free || n === 1 || (S.stars[n - 1] || 0) > 0; }
  function cleared() { return LG_LESSONS.filter(function (l) { return S.stars[l.id]; }).length; }
  function toBlob(u) { var b = atob(u.split(",")[1]), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Blob([a], { type: "image/png" }); }
  function save(name, url) {
    var b = toBlob(url);
    if (dl) return dl.save({ filename: name, data: b }).then(function () { return true; }, function () { return false; });
    if (framed && !embed) return Promise.resolve(false);
    var a = document.createElement("a"), u = URL.createObjectURL(b); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 9000); return Promise.resolve(true);
  }
  /* 稽核發現問題集 */
  function findings() {
    var F = LG_FINDINGS, r = "全部", g = "全部", q = "", R = { MC: "主要不符合", NC: "次要不符合", OBS: "觀察事項" }, K = { MC: "M", NC: "N", OBS: "O" }, gs = ["全部"];
    F.forEach(function (f) { if (gs.indexOf(f.g) < 0) gs.push(f.g); });
    function can(f) { return Object.keys(R).filter(function (x) { return f[K[x]]; }); }
    function tag(x, on) { return '<i class="tg t' + x + (on ? " on" : "") + '">' + x + "</i>"; }
    M.innerHTML = '<section class="page wrap"><h1>稽核發現問題集</h1><p class="lead">' + F.length + ' 個日誌管理常見的稽核發現。每一項都有可能的判定、分界、管理上的因應，還有可以參考的敘述寫法。</p><section class="duo" id="duo" aria-label="Allan 顧問與阿拉蕾的說明"></section><div class="pills" id="fg">' + gs.map(function (x) { return '<button data-v="' + x + '">' + (x === "全部" ? "全部領域" : x) + '</button>'; }).join("") + '</div><details class="lvd"' + (innerWidth > 800 ? " open" : "") + '><summary><span>MC、NC、OBS 怎麼分，收到之後怎麼做</span></summary><div class="lvl">' +
      [["MC", "管理系統的能力受到影響，或制度整體沒有運作。例如完全沒做、大範圍失效、重複發生。", "先控制影響，全面清查，由管理階層督導。通常要在期限內完成矯正並經驗證，才能取得或維持證書。"], ["NC", "有明確要求，證據也證明沒有做到，但屬於個別情況，制度仍在運作。", "處理個案，分析原因，提出矯正措施，並確認成效。多個同類的 NC，可能合併升級為 MC。"], ["OBS", "沒有證據顯示違反要求，但看得到具體的潛在風險或改善空間。", "自行評估要不要採用，並留下決定的理由。不採用也不會因此變成不符合。"]].map(function (x) { return "<div>" + tag(x[0], 1) + "<h2>" + R[x[0]] + "</h2><p>" + x[1] + "</p><p><b>怎麼因應：</b>" + x[2] + "</p></div>"; }).join("") +
      '</div><p class="note">MC、NC、OBS 的名稱、分級條件和回覆期限，依各驗證機構的規定。這裡的判定是常見實務參考，同一個現象會因為要求、證據和影響範圍而有不同結果。相關要求標示「本文」的是條款 4 到 10，其餘是附錄 A 控制項。</p></details>' +
      '<div class="fb"><input id="fq" type="search" placeholder="搜尋，例如：校時、保存、雲端" aria-label="搜尋稽核發現"><button class="btn ghost" id="fc">複製成表格</button></div><div class="pills" id="fr">' + ["全部", "MC", "NC", "OBS"].map(function (x) { return '<button data-v="' + x + '">' + (x === "全部" ? "全部判定" : "可能是 " + x) + "</button>"; }).join("") + '</div><p id="fn" class="note" aria-live="polite"></p><div class="fds" id="fl"></div></section>';
    function rows() { return F.filter(function (f) { return (r === "全部" || f[K[r]]) && (g === "全部" || f.g === g) && (!q || JSON.stringify(f).toLowerCase().indexOf(q) >= 0); }); }
    function draw() {
      $$("#fr button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.v === r); }); $$("#fg button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.v === g); });
      var L = rows(); $("#fn").textContent = "共 " + L.length + " 項。實心標籤是最常見的判定，空心是視情況也可能的判定。";
      $("#fl").innerHTML = L.map(function (f) { return '<details><summary><b>' + f.n + "</b><span>" + f.t + "<small>" + f.g + "，相關要求 " + f.c + '</small></span><em>' + can(f).map(function (x) { return tag(x, x === f.r); }).join("") + '</em></summary><div class="fd"><p class="see"><img alt="" src="assets/char/arale-explain.webp"><span><b>阿拉蕾說現況：</b>' + f.see + '</span></p><dl class="lim">' + can(f).map(function (x) { return "<dt>" + tag(x, x === f.r) + "</dt><dd>" + f[K[x]] + "</dd>"; }).join("") + '</dl><div class="f3"><div><h3>立即處置</h3><p>' + f.now + "</p></div><div><h3>管理因應與矯正</h3><p>" + f.fix + "</p></div><div><h3>回覆時的證據</h3><p>" + f.ev + "</p></div></div>" + (f.tip ? '<div class="fw tip"><img alt="" src="assets/char/allan-smile.webp"><h3>Allan 顧問提醒</h3><p>' + f.tip + "</p></div>" : "") + '<div class="fw"><img alt="" src="assets/char/allan-' + (f.r === "OBS" ? "think" : "point") + '.webp"><div class="mh"><h3>Allan 顧問的 ' + f.r + " 敘述參考</h3><button class=\"btn ghost\" data-n=\"" + f.n + '">複製敘述</button></div><p>' + f.w + "</p></div></div></details>"; }).join("") || "<p>沒有符合條件的項目，請換一個關鍵字。</p>";
    }
    /* 兩位角色對談：選領域時換話題 */
    var ti = 0, T, face = { A: "smile", R: "happy" };
    function talk(i, play) {
      ti = i; var l = T[i], last = i === T.length - 1; face[l.w] = l.m; LG.stop();
      $("#duo").innerHTML = ["A", "R"].map(function (w) { return '<figure class="' + (l.w === w ? "on" : "") + '" data-w="' + w + '"><img alt="" src="' + LG.WHO[w].img(face[w]) + '"><figcaption>' + (w === "A" ? "Allan 顧問" : "阿拉蕾助教") + "</figcaption></figure>"; }).join("") +
        '<div class="dq d' + l.w + '" aria-live="polite"><small>' + (g === "全部" ? "開場" : g) + " " + (i + 1) + " / " + T.length + "</small><p>" + l.t + '</p><div class="row"><button class="btn red" data-a="p">' + (play ? "重聽這句" : "聽兩位說明") + "</button>" + '<button class="btn" data-a="n">' + (last ? "從頭再聽" : "下一句") + "</button></div></div>";
      if (play) LG.say(l, function () { if ($("#duo") && !last) talk(i + 1, 1); });
    }
    function topic(play) { T = LG_TALKS[g]; face = { A: "smile", R: "happy" }; talk(0, play); }
    $("#duo").onclick = function (e) { var b = e.target.closest("button"); if (b) talk(b.dataset.a === "p" ? ti : (ti + 1) % T.length, 1); };
    $("#fr").onclick = function (e) { var b = e.target.closest("button"); if (b) { r = b.dataset.v; draw(); } };
    $("#fg").onclick = function (e) { var b = e.target.closest("button"); if (b) { g = b.dataset.v; draw(); topic(1); LG.into($("#duo")); } };
    $("#fq").oninput = function () { q = this.value.trim().toLowerCase(); draw(); };
    $("#fl").onclick = function (e) { var b = e.target.closest("button[data-n]"); if (b) copy(b, F.filter(function (f) { return f.n === b.dataset.n; })[0].w); };
    $("#fc").onclick = function () { copy(this, [["編號", "領域", "稽核發現", "最常見判定", "可能判定", "相關要求", "稽核員看到", "MC 分界", "NC 分界", "OBS 分界", "立即處置", "管理因應與矯正", "回覆證據", "顧問提醒", "敘述參考"]].concat(rows().map(function (f) { return [f.n, f.g, f.t, f.r, can(f).join("、"), f.c, f.see, f.M || "", f.N || "", f.O || "", f.now, f.fix, f.ev, f.tip || "", f.w]; })).map(function (x) { return x.join("\t"); }).join("\n")); };
    draw(); topic(0);
  }
  function copy(btn, text) {
    var o = btn.dataset.o || (btn.dataset.o = btn.textContent); function done(m) { btn.textContent = m; setTimeout(function () { btn.textContent = o; }, 2200); }
function manual() {
      var d = document.createElement("div"); d.className = "cpd"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "手動複製"); d.innerHTML = '<div><p>這個環境不能自動複製。文字已選取，請按 Ctrl+C（Mac 按 ⌘C），手機請長按後複製。</p><textarea readonly></textarea><button class="btn red">關閉</button></div>';
      document.body.appendChild(d); var t = $("textarea", d); t.value = text; t.focus({ preventScroll: true }); t.select();
      function off() { d.remove(); btn.focus({ preventScroll: true }); } $("button", d).onclick = off; d.onkeydown = function (e) { if (e.key === "Escape") off(); };
    }
    function old() {
      var t = document.createElement("textarea"), ok = false; t.value = text; t.style.cssText = "position:fixed;top:0;left:0;opacity:0"; document.body.appendChild(t); t.focus({ preventScroll: true }); t.select();
      try { ok = document.execCommand("copy"); } catch (e) { } t.remove(); btn.focus({ preventScroll: true }); ok ? done("已複製") : manual();
    }
    if (embed || !navigator.clipboard) return old();
    navigator.clipboard.writeText(text).then(function () { done("已複製"); }, old);
  }

  LG.copy = copy;

  function home() {
    var c = cleared(), nx = LG_LESSONS.filter(function (l) { return !S.stars[l.id]; })[0], tot = LG_LESSONS.reduce(function (a, l) { return a + (S.stars[l.id] || 0); }, 0);
    M.innerHTML = '<section class="hero"><div class="v3" id="hv"></div><div class="htxt"><h1>留下紀錄，<br>也通過稽核</h1><p>跟著 Allan 講師和阿拉蕾，看懂 ISO 27001 與資通安全法對日誌的要求，學會收容、保護、校時與審查，最後面對大魔王稽核員。</p><div class="row"><a class="btn red big" href="#' + (nx ? "ch" + nx.id : "exam") + '">' + (c ? nx ? "繼續第 " + nx.id + " 關" : "參加課後測驗" : "開始第 1 關") + '</a></div></div><img class="hc a" alt="Allan 講師" src="assets/char/allan-full.webp"><img class="hc r" alt="阿拉蕾助教" src="assets/char/arale-full.webp"></section>' +
      '<section class="map"><div class="wrap"><div class="mh"><h2>課程地圖：把八個日誌來源都接上線</h2><p>已過關 ' + c + " / 8，累積 " + tot + ' / 24 顆星</p></div><div class="unit"><div class="ear"></div><div class="face">' +
      LG_LESSONS.map(function (l) { var u = unlocked(l.id), s = S.stars[l.id] || 0; return '<a class="jack ' + (s ? "done" : u ? "now" : "lock") + '" href="#ch' + l.id + '"' + (u ? "" : ' aria-disabled="true"') + '><span class="lab">' + l.port + '</span><span class="rj"><i></i></span><b>' + l.id + ". " + l.title + "</b><small>" + (u ? l.sub : "完成上一關後解鎖") + "</small>" + LG.stars(s) + "</a>"; }).join("") +
      '</div><div class="ear"></div></div><label class="free"><input type="checkbox" id="free"' + (S.free ? " checked" : "") + '> 自由選章（講師授課或複習時使用，解鎖全部關卡與測驗）</label></div></section>' +
      '<section class="dband"><div class="wrap"><div class="mh"><div><h2>情境演練：遇到狀況，你怎麼決定</h2><p>四個管理實務的突發狀況，兩場日誌管理稽核：一次當稽核員，一次當受稽人員。</p></div><a class="btn red" href="#drill">進入情境演練</a></div><ul>' + LG_DRILLS.map(function (d) { return '<li><a href="#drill' + d.id + '"><small>' + d.type + "</small>" + d.t + (S.drill[d.id] != null ? "<em>最佳 " + S.drill[d.id] + " 分</em>" : "") + "</a></li>"; }).join("") + '</ul></div></section>' +
      '<section class="meet"><div class="wrap"><h2>在稽核現場遇到的人</h2><div class="cast"><figure><img alt="" src="assets/char/devil.webp"><figcaption><b>大魔王</b>稽核員。不聽故事，只看證據。</figcaption></figure><figure><img alt="" src="assets/char/auditee-f.webp"><figcaption><b>阿花</b>受稽人員。資料很多，常常找不到那一張。</figcaption></figure><figure><img alt="" src="assets/char/auditee-m.webp"><figcaption><b>阿發</b>受稽人員。日誌平台最熟，文件最怕。</figcaption></figure></div></div></section>' +
      ((window.LG_PHOTOS || []).length ? '<section class="photos"><div class="wrap"><h2>真實設備長這樣</h2><div class="ph">' + LG_PHOTOS.map(function (p) { return '<figure><img loading="lazy" alt="' + esc(p.h) + '" src="assets/photos/' + p.f + '"><figcaption><b>' + p.h + "</b><p>" + p.t + '</p><small>照片：<a target="_blank" rel="noopener" href="' + p.url + '">' + esc(p.by) + "</a>，" + p.lic + "，經縮圖</small></figcaption></figure>"; }).join("") + "</div></div></section>" : "");
    G3.mount($("#hv"), "flow"); G3.cue("hero"); var cur = G3.current(); if (cur) cur.controls.enableZoom = false;
    $("#free").onchange = function () { S.free = this.checked; LG.save(); var y = scrollY; home(); scrollTo(0, y); };
    $$(".jack").forEach(function (a) { a.onclick = function (e) { if (a.getAttribute("aria-disabled")) e.preventDefault(); }; });
  }

  function policy() {
    var P = LG_POLICY, cur = "off";
    M.innerHTML = '<section class="page wrap"><h1>程序與盤點</h1><p class="lead">用一張盤點表把問題日誌找出來，再用一份可以查核的程序，讓它們不再發生。</p><div class="tabs" role="tablist"><button role="tab" data-t="0" aria-selected="true">問題日誌圖鑑</button><button role="tab" data-t="1" aria-selected="false">程序範本</button><button role="tab" data-t="2" aria-selected="false">稽核會怎麼問</button></div><div class="tab" id="t0"></div><div class="tab" id="t1" hidden></div><div class="tab" id="t2" hidden></div></section>';
    $$(".tabs button").forEach(function (b) { b.onclick = function () { $$(".tabs button").forEach(function (x) { x.setAttribute("aria-selected", x === b); $("#t" + x.dataset.t).hidden = x !== b; }); }; });
    $("#t0").innerHTML = '<div class="pills">' + P.types.map(function (t) { return '<button data-id="' + t.id + '">' + t.n + "<b>" + P.rows.filter(function (r) { return r[9].indexOf(t.id) >= 0; }).length + '</b></button>'; }).join("") + '</div><div class="atlas"><div class="scroll"><table class="rt demo"><thead><tr>' + P.head.map(function (h) { return "<th>" + h + "</th>"; }).join("") + "</tr></thead><tbody>" + P.rows.map(function (r) { return '<tr data-f="' + r[9].join(" ") + '">' + r.slice(0, 9).map(function (c) { return "<td>" + c + "</td>"; }).join("") + "</tr>"; }).join("") + '</tbody></table></div><article id="det" aria-live="polite"></article></div><p class="note">虛構的日誌來源盤點表，以 2026/12/22 為審查日；程序規定保存 12 個月、每週審查。同一個來源可能同時有好幾個問題。</p>';
    function sel(id) {
      cur = id; var t = P.types.filter(function (x) { return x.id === id; })[0]; $$(".pills button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.id === id); });
      $$(".demo tbody tr").forEach(function (r) { r.className = r.dataset.f.split(" ").indexOf(id) >= 0 ? "bad" : "dim"; });
      $("#det").innerHTML = "<h2>" + t.n + '</h2><p class="lead">' + t.why + "</p><div class=\"dg\"><div><h3>怎麼找</h3><p>" + t.find + "</p><h3>怎麼判斷</h3><p>" + t.judge + "</p></div><div><h3>怎麼安全處理</h3><ol>" + t.fix.map(function (f) { return "<li>" + f + "</li>"; }).join("") + '</ol></div><div class="aud"><img alt="" src="assets/char/devil.webp"><h3>稽核員會問</h3><p>「' + t.ask + "」</p><h3>請準備</h3><p>" + t.ev + "</p></div></div>";
    }
    $(".pills").onclick = function (e) { var b = e.target.closest("button"); if (b) sel(b.dataset.id); }; sel(cur);
    $("#t1").innerHTML = '<div class="mh"><div><h2>日誌管理程序（範本）</h2><p>【】內的數字與名稱請依貴公司風險評鑑、法規與合約調整。寫得到，也要做得到。</p></div><button class="btn red" id="cp">複製全文</button></div><div class="tpl">' + P.tpl.map(function (s) { return "<section><h3>" + s[0] + "</h3><p>" + esc(s[1]).replace(/\n/g, "<br>") + "</p></section>"; }).join("") + "</div>";
    $("#cp").onclick = function () { copy(this, "日誌管理程序（範本）\n文件編號：\u3000版本：\u3000核准人：\u3000生效日期：\n\n" + P.tpl.map(function (s) { return s[0] + "\n" + s[1]; }).join("\n\n")); };
    $("#t2").innerHTML = '<div class="scroll"><table class="stack"><thead><tr><th>主題</th><th>稽核員會問</th><th>要準備的證據</th><th>常見缺失</th></tr></thead><tbody>' + P.qa.map(function (q) { return '<tr><td data-l="主題"><b>' + q[0] + '</b></td><td data-l="會問">' + q[1] + '</td><td data-l="證據">' + q[2] + '</td><td data-l="缺失">' + q[3] + "</td></tr>"; }).join("") + "</tbody></table></div>";
  }

  function controls() {
    var g = "全部", gs = ["全部"]; LG_CONTROLS.forEach(function (c) { if (gs.indexOf(c[2]) < 0) gs.push(c[2]); });
    var all = LG_CONTROLS.reduce(function (a, c) { return a + c[5].length; }, 0);
    M.innerHTML = '<section class="page wrap"><h1>要求百科</h1><p class="lead">' + LG_CONTROLS.length + " 組和日誌管理有關的要求，包含 ISO 27001 控制項、本文條款與法規要求。勾選已備妥的證據，就是你的稽核準備清單。</p><div class=\"prog\"><span id=\"pc\"></span><i><u id=\"pb\"></u></i><button class=\"btn ghost\" id=\"cpc\">複製未備妥清單</button></div><div class=\"pills\">" + gs.map(function (x) { return '<button data-g="' + x + '">' + x + "</button>"; }).join("") + '</div><div class="ctls" id="cl"></div></section>';
    function key(c, k) { return c[0] + "#" + k; }
    function prog() { var n = 0; LG_CONTROLS.forEach(function (c) { c[5].forEach(function (_, k) { if (S.checks[key(c, k)]) n++; }); }); $("#pc").textContent = "證據備妥 " + n + " / " + all; $("#pb").style.width = n / all * 100 + "%"; }
    function draw() {
      $$(".pills button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.g === g); });
      $("#cl").innerHTML = LG_CONTROLS.filter(function (c) { return g === "全部" || c[2] === g; }).map(function (c) { return '<details><summary><b>' + c[0] + "</b><span>" + c[1] + "<small>" + c[3] + '</small></span></summary><div class="dg"><div><h3>日誌管理要做什麼</h3><ul>' + c[4].map(function (x) { return "<li>" + x + "</li>"; }).join("") + '</ul></div><div><h3>要準備的證據</h3>' + c[5].map(function (x, k) { return '<label><input type="checkbox" data-k="' + key(c, k) + '"' + (S.checks[key(c, k)] ? " checked" : "") + "> " + x + "</label>"; }).join("") + "</div><div class=\"aud\"><img alt=\"\" src=\"assets/char/devil.webp\"><h3>稽核員會問</h3><p>「" + c[6] + "」</p><h3>常見缺失</h3><p>" + c[7] + "</p></div></div></details>"; }).join("");
    }
    $(".pills").onclick = function (e) { var b = e.target.closest("button"); if (b) { g = b.dataset.g; draw(); } };
    $("#cl").onchange = function (e) { if (e.target.dataset.k) { S.checks[e.target.dataset.k] = e.target.checked; LG.save(); prog(); } };
    $("#cpc").onclick = function () { copy(this, "日誌管理稽核準備：未備妥證據\n" + LG_CONTROLS.map(function (c) { var m = c[5].filter(function (_, k) { return !S.checks[key(c, k)]; }); return m.length ? c[0] + " " + c[1] + "\n" + m.map(function (x) { return "□ " + x; }).join("\n") : ""; }).filter(Boolean).join("\n")); };
    draw(); prog();
  }

  /* ── 課後測驗 ── */
  function exam() {
    var c = cleared(), ok = S.free || c >= 8;
    M.innerHTML = '<section class="page wrap exam"><div id="gsay" class="say"></div><div id="ex"></div></section>';
    if (S.exam && S.exam.pass) return result(S.exam, true);
    $("#ex").innerHTML = '<div class="how"><h1>課後測驗</h1><p>從 ' + LG_QUIZ.bank.length + " 題中隨機抽 " + LG_QUIZ.pick + " 題，每題 10 分，" + LG_QUIZ.pass + " 分通過。通過後可以領取通過證明書。</p>" + (ok ? '<button class="btn red big" id="st">開始測驗</button>' : "<p><b>還需要通過 " + (8 - c) + ' 關才能參加測驗。</b></p><a class="btn red" href="#home">回到課程地圖</a>') + "</div>";
    if (ok) $("#st").onclick = start;
  }
  function start() {
    /* 每章至少一題，其餘隨機 */
    var by = {}, bank = LG.shuffle(LG_QUIZ.bank); bank.forEach(function (q) { (by[q.ch] = by[q.ch] || []).push(q); });
    var qs = Object.keys(by).map(function (k) { return by[k][0]; }); bank.forEach(function (q) { if (qs.length < LG_QUIZ.pick && qs.indexOf(q) < 0) qs.push(q); });
    qs = LG.shuffle(qs).map(function (q) { return { q: q, o: LG.shuffle(q.o.map(function (_, k) { return k; })), v: null }; }); var i = 0; draw();
    function draw() {
      var x = qs[i]; $("#ex").innerHTML = '<div class="case"><div class="meta"><span>第 ' + (i + 1) + " / " + qs.length + ' 題</span></div><div class="bar"><i style="width:' + (i + 1) / qs.length * 100 + '%"></i></div><h2>' + x.q.q + '</h2><div class="opts">' + x.o.map(function (k) { return '<button data-k="' + k + '" aria-pressed="' + (x.v === k) + '">' + x.q.o[k] + "</button>"; }).join("") + '</div><div class="row"><button class="btn ghost" id="pv"' + (i ? "" : " disabled") + '>上一題</button><button class="btn red" id="nx"' + (x.v === null ? " disabled" : "") + ">" + (i === qs.length - 1 ? "交卷" : "下一題") + "</button></div></div>";
      $$(".opts button").forEach(function (b) { b.onclick = function () { x.v = +b.dataset.k; $$(".opts button").forEach(function (y) { y.setAttribute("aria-pressed", y === b); }); $("#nx").disabled = false; LG.beep("tick"); }; });
      $("#pv").onclick = function () { i--; draw(); }; $("#nx").onclick = function () { if (++i < qs.length) draw(); else grade(); };
    }
    function grade() {
      var n = qs.filter(function (x) { return x.v === x.q.a; }).length, sc = Math.round(n / qs.length * 100), d = new Date();
      var r = { score: sc, pass: sc >= LG_QUIZ.pass, date: d.getFullYear() + "/" + ("0" + (d.getMonth() + 1)).slice(-2) + "/" + ("0" + d.getDate()).slice(-2), no: Cert.no(), a: qs.map(function (x) { return [LG_QUIZ.bank.indexOf(x.q), x.v]; }) };
      if (r.pass) { S.exam = r; LG.save(); } result(r);
    }
  }
  function result(r, quiet) {
    var bad = r.a.map(function (x) { return [LG_QUIZ.bank[x[0]], x[1]]; }).filter(function (x) { return x[0] && x[0].a !== x[1]; });
    if (!quiet) { LG.beep(r.pass ? "win" : "no"); LG.bubble($("#gsay"), r.pass ? LG_GAMES.fb.pass : LG_GAMES.fb.flunk); }
    if (!r.pass) {
      var ch = []; bad.forEach(function (x) { if (ch.indexOf(x[0].ch) < 0) ch.push(x[0].ch); }); ch.sort();
      $("#ex").innerHTML = '<div class="result"><h2>' + r.score + " 分</h2><p>80 分通過。建議複習下列章節後再挑戰，題目會重新抽選。</p><div class=\"row\">" + ch.map(function (n) { return '<a class="btn ghost" href="#ch' + n + '">第 ' + n + " 關　" + LG_LESSONS[n - 1].title + "</a>"; }).join("") + '</div><div class="row"><button class="btn red" id="re">重新測驗</button></div></div>'; $("#re").onclick = start; return;
    }
    var me = S.me || {};
    $("#ex").innerHTML = '<div class="result win"><h2>' + r.score + ' 分，通過！</h2><form id="cf"><label>姓名（必填）<input id="cn" required maxlength="30" autocomplete="name"></label><label>公司名稱（必填）<input id="cc" required maxlength="40" autocomplete="organization"></label><label>單位<input id="cd" maxlength="30"></label><label>職稱<input id="cj" maxlength="30" autocomplete="organization-title"></label><button class="btn red">產生通過證明書</button></form><p class="note">資料只留在這個瀏覽器，用來印在證明書上，不會上傳。</p></div><div id="co"></div>' +
      '<div class="rev"><h3>題目與解答</h3><ol class="ans">' + r.a.map(function (x) { var q = LG_QUIZ.bank[x[0]]; if (!q) return ""; var g = q.a === x[1]; return '<li class="' + (g ? "good" : "wrong") + '"><b>' + q.q + "</b><p>正解：" + q.o[q.a] + (g ? "" : "<br>你的答案：" + q.o[x[1]]) + "</p><small>" + q.x + "</small></li>"; }).join("") + '</ol><button class="btn ghost" id="re">重新測驗</button></div>';
    [["cn", "name"], ["cc", "co"], ["cd", "dept"], ["cj", "job"]].forEach(function (f) { $("#" + f[0]).value = me[f[1]] || ""; });
    $("#re").onclick = function () { S.exam = null; LG.save(); start(); };
    $("#cf").onsubmit = function (e) {
      e.preventDefault(); S.me = { name: $("#cn").value.trim(), co: $("#cc").value.trim(), dept: $("#cd").value.trim(), job: $("#cj").value.trim() }; if (!S.me.name || !S.me.co) return; LG.save(); $("#co").innerHTML = "<p>證明書產生中…</p>";
      Cert.draw(Object.assign({ score: r.score, date: r.date, no: r.no }, S.me)).then(function (u) {
        $("#co").innerHTML = '<figure class="cert"><img alt="通過證明書：' + esc(S.me.name) + '" src="' + u + '"></figure><div class="row"><button class="btn red" id="ds">下載證明書（PNG）</button>' + (framed && !embed ? "" : '<button class="btn ghost" id="pr">' + (embed ? "開新分頁列印" : "列印或另存 PDF") + "</button>") + '</div><p class="note" id="dn"></p>';
        $("#ds").onclick = function () { save("日誌管理課程通過證明書_" + S.me.name + ".png", u).then(function (k) { $("#dn").textContent = k ? (embed ? "若沒有看到下載，請在證明書圖片上按右鍵（手機長按）另存圖片。" : "") : "這個環境不能直接下載，請在證明書圖片上按右鍵（手機長按）另存圖片。"; }); };
        if ($("#pr")) $("#pr").onclick = function () {
          if (embed) {
            var w = window.open("", "_blank"); if (!w) { $("#dn").textContent = "新分頁被瀏覽器擋下了。請允許彈出視窗，或在證明書圖片上按右鍵另存圖片後列印。"; return; }
            w.document.write('<!DOCTYPE html><html lang="zh-Hant-TW"><meta charset="utf-8"><title>通過證明書</title><style>@page{size:A4 landscape;margin:0}body{margin:0;text-align:center;font-family:sans-serif}img{width:100%;max-height:100vh;object-fit:contain}button{margin:14px;padding:10px 22px;font-size:17px}@media print{button{display:none}}</style><button onclick="print()">列印或另存 PDF</button><br><img alt="通過證明書" src="' + u + '"></html>'); w.document.close(); return;
          }
          document.body.classList.add("pc"); print(); document.body.classList.remove("pc"); }; LG.into($("#co"), true);
      });
    };
  }

  function route() {
    var h = location.hash.slice(1) || "home", m; if (h === "main") return; LG.stop(); Games.close(); Drills.close(); G3.unmount(); document.onkeydown = null; scrollTo(0, 0);
    if ((m = /^(ch|game)([1-8])$/.exec(h))) { var n = +m[2]; if (!unlocked(n)) { location.hash = "home"; return; } M.className = m[1]; m[1] === "ch" ? Lesson.open(n, M) : Games.open(n, M); }
    else if ((m = /^drill([1-6])$/.exec(h))) { M.className = "game"; Drills.open(+m[1], M); }
    else if (h === "drill") { M.className = h; Drills.list(M); }
    else { M.className = h; ({ policy: policy, controls: controls, findings: findings, exam: exam }[h] || home)(); }
    $$(".top nav a").forEach(function (a) { a.toggleAttribute("aria-current", a.hash === "#" + h || a.hash === "#drill" && /^drill/.test(h)); });
  }
  addEventListener("hashchange", route); route();
})();
