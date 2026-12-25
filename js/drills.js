/* 情境演練：分支式決策，選錯會走進岔路，最後產生復盤報告 */
(function () {
  "use strict";
  var $ = LG.$, $$ = LG.$$, S = LG.S, esc = LG.esc, VD = ["符合", "觀察事項", "不符合"], run = 0;
  function get(n) { return LG_DRILLS.filter(function (d) { return d.id === n; })[0]; }
  function title(d) { return d.t.split("：").map(function (x, i, a) { return '<span class="nb">' + x + (i < a.length - 1 ? "：" : "") + "</span>"; }).join(""); }
  function aud(d) { return d.type === "稽核實務"; }
  function main(d) { return d.steps.filter(function (s) { return !s.id; }); }

  function list(M) {
    M.innerHTML = '<section class="page wrap"><h1>情境演練</h1><p class="lead">四個 IT 管理實務的突發狀況，兩場日誌管理稽核：一次當稽核員，一次當受稽人員。每個決定都有後果，選錯了，情況會變得更糟。</p><div class="drs">' + LG_DRILLS.map(function (d) {
      var b = S.drill[d.id];
      return '<a class="dr' + (aud(d) ? " aud4" : "") + '" href="#drill' + d.id + '"><small>' + d.type + "</small><h2>" + title(d) + "</h2><p>" + d.brief + '</p><span class="dm">' + main(d).length + " 個決定" + (b != null ? "，最佳 " + b + " 分" : "") + '</span><span class="btn red">' + (b != null ? "再演練一次" : "開始演練") + "</span></a>";
    }).join("") + '</div><p class="note">情境、公司、人員與位址皆為虛構。做法為常見實務，實際請依貴公司的程序。</p></section>';
  }

  function open(n, M) {
    var d = get(n), my = ++run, val = 0, score = 0, det = 0, log = [], qn = 0, scene = null, total = main(d).length, i = 0;
    M.innerHTML = '<section class="game drill"><div class="lhead"><a class="back" href="#drill">情境演練</a><h1>' + title(d) + '</h1><a class="btn ghost" href="#drill">離開演練</a></div><div id="gsay" class="say"></div><div id="gbody" class="gbody"><div class="how"><p><b>' + d.role + "</b></p><p>" + d.brief + "</p><p>右上角的「" + d.m.n + "」會隨著你的決定變動，" + (d.m.up ? "越高越好" : "越低越好") + '。做決定之前，記得先看現場資料。</p><button class="btn red big" id="go">進入現場</button></div></div></section>';
    LG.bubble($("#gsay"), d.hi); $("#go").onclick = function () { step(0); };

    function step(k) {
      if (my !== run) return; i = k; var s = d.steps[k]; if (!s.id) qn++;
      if (!$("#dv")) $("#gbody").innerHTML = '<div class="dw"><div class="dl"><div class="v3" id="dv"></div><div class="dk"><b id="dk"></b><span>' + d.m.n + ' <b id="dn"></b> ' + d.m.u + '</span></div></div><div class="dev"><div class="et" role="tablist" id="et"></div><div class="ep" id="ep"></div></div></div><div class="case" id="dc"></div><div class="rev"><h3>你的決定紀錄</h3><ol class="tl" id="tl"><li>還沒有任何決定。</li></ol></div>';
      if (scene !== s.s[0]) { scene = s.s[0]; G3.mount($("#dv"), scene); var c3 = G3.current(); if (c3) c3.controls.enableZoom = false; } G3.cue(s.s[1]);
      $("#dk").textContent = s.k; $("#dn").textContent = val; LG.bubble($("#gsay"), s.l);
      $("#et").innerHTML = s.ev.map(function (e, j) { return '<button role="tab" data-j="' + j + '">' + e[0] + "</button>"; }).join("");
      function tab(j) { $$("#et button").forEach(function (b, x) { b.setAttribute("aria-selected", x === j); }); $("#ep").innerHTML = s.ev[j][1]; }
      $("#et").onclick = function (e) { var b = e.target.closest("button"); if (b) tab(+b.dataset.j); }; tab(0);
      var head = '<div class="meta"><span>' + (s.id ? "突發狀況" : "決定 " + qn + " / " + total) + (s.a ? "：" + s.a : "") + "</span><span>" + s.c + "</span></div><h2>" + s.q + "</h2>";
      if (s.cls) return classify(s, head);
      $("#dc").innerHTML = head + '<div class="opts">' + LG.shuffle(s.o.map(function (o, j) { return '<button data-j="' + j + '">' + esc(o[0]) + "</button>"; })).join("") + "</div>";
      $$("#dc .opts button").forEach(function (b) { b.onclick = function () {
        var o = s.o[+b.dataset.j], best = o[1] === 10; $$("#dc .opts button").forEach(function (x) { x.disabled = true; x.classList.toggle("good", s.o[+x.dataset.j][1] === 10); }); if (!best) b.classList.add("wrong");
        if (!s.id) score += o[1]; else det++;
        done(s, best, o[0], s.o[0][0], o[2], o[3], o[4]);
      }; });
    }
    /* 逐項判定 */
    function classify(s, head) {
      var pick = {}, V = s.vd || VD; $("#dc").innerHTML = head + '<div class="cls">' + s.cls.map(function (r, j) { return '<div class="cr" data-r="' + j + '"><p><b>' + r[0] + "</b>" + r[1] + '</p><div role="group" aria-label="' + r[0] + '">' + V.map(function (v, x) { return '<button data-x="' + x + '" aria-pressed="false">' + v + "</button>"; }).join("") + "</div></div>"; }).join("") + '</div><div class="row"><button class="btn red" id="ck" disabled>送出</button></div>';
      $("#dc .cls").onclick = function (e) { var b = e.target.closest("button"); if (!b || b.disabled) return; var r = b.closest(".cr"); pick[r.dataset.r] = +b.dataset.x; $$("button", r).forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); $("#ck").disabled = Object.keys(pick).length < s.cls.length; };
      $("#ck").onclick = function () {
        var ok = 0; s.cls.forEach(function (r, j) { var g = pick[j] === r[2], el = $('.cr[data-r="' + j + '"]'); if (g) ok++; el.classList.add(g ? "good" : "wrong"); $$("button", el).forEach(function (x) { x.disabled = true; }); $("p", el).insertAdjacentHTML("beforeend", "<br><small>" + (g ? "" : "應為「" + V[r[2]] + "」。") + r[3] + "</small>"); });
        $("#ck").parentNode.remove(); score += ok / s.cls.length * 10;
        done(s, ok === s.cls.length, (s.vd ? "分類" : "判定") + "正確 " + ok + " / " + s.cls.length + " 項", s.cls.map(function (r) { return r[0] + "：" + V[r[2]]; }).join("、"), Math.round(s.best * ok / s.cls.length), s.fb);
      };
    }
    function done(s, best, mine, rec, delta, text, go) {
      val += delta; LG.beep(best ? "ok" : "no"); $("#dn").textContent = val; log.push({ s: s, best: best, mine: mine, rec: rec });
      $("#tl").innerHTML = log.map(function (l) { return "<li><b>" + l.s.k + "</b>" + esc(l.mine) + "</li>"; }).join("");
      var nx = i + 1; if (go) d.steps.forEach(function (x, j) { if (x.id === go) nx = j; }); else while (d.steps[nx] && d.steps[nx].id) nx++;
      var w = document.createElement("div"); w.className = "why " + (best ? "good" : "wrong"); w.innerHTML = "<b>" + (best ? "好決定" : "還有更好的做法") + (delta ? "，" + d.m.n + "增加 " + delta + " " + d.m.u : "") + "</b><p>" + text + '</p><button class="btn red">' + (nx >= d.steps.length ? "看復盤報告" : go ? "看看發生什麼事" : s.back || "繼續") + "</button>";
      $("#dc").appendChild(w); $(".btn", w).onclick = function () { nx < d.steps.length ? (step(nx), LG.into($("#gsay"))) : end(); };
      LG.into(w);
    }
    function end() {
      G3.unmount(); var sc = Math.max(0, Math.round(score / total * 10 - det * 5)), st = sc >= 90 ? 3 : sc >= 75 ? 2 : sc >= 60 ? 1 : 0; S.drill[n] = Math.max(S.drill[n] || 0, sc); LG.save(); LG.beep(st ? "win" : "no"); LG.bubble($("#gsay"), d.end);
      var next = LG_DRILLS[LG_DRILLS.indexOf(d) + 1];
      $("#gbody").innerHTML = '<div class="result">' + LG.stars(st) + "<h2>" + sc + " 分</h2><p>" + d.m.n + " " + val + " " + d.m.u + "，最佳做法是 " + d.best + " " + d.m.u + "。" + (det ? "你走進了 " + det + " 次突發狀況。" : "") + '</p><div class="row">' + (next ? '<a class="btn red" href="#drill' + next.id + '">下一個情境</a>' : '<a class="btn red" href="#drill">回到情境演練</a>') + '<button class="btn ghost" id="re">再演練一次</button></div></div><div class="rev"><h3>復盤報告</h3><table class="stack"><thead><tr><th>' + (aud(d) ? "領域" : "時間") + "</th><th>你的決定</th><th>較好的做法</th><th>相關要求</th></tr></thead><tbody>" +
        log.map(function (l) { return "<tr" + (l.best ? "" : ' class="hl"') + '><td data-l="' + (aud(d) ? "領域" : "時間") + '"><b>' + (l.s.a || l.s.k) + '</b></td><td data-l="決定">' + esc(l.mine) + '</td><td data-l="較好">' + (l.best ? "相同" : esc(l.rec)) + '</td><td data-l="要求">' + l.s.c + "</td></tr>"; }).join("") + '</tbody></table></div><div class="rev"><div class="mh"><h3>' + (d.tt || "帶回公司的檢查表") + '</h3><button class="btn ghost" id="cp">複製</button></div><ul class="tk">' + d.take.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul></div>";
      $("#re").onclick = function () { open(n, M); }; $("#cp").onclick = function () { LG.copy(this, d.t + "\n" + d.take.map(function (t) { return "□ " + t; }).join("\n")); }; scrollTo(0, 0);
    }
  }
  window.Drills = { list: list, open: open, close: function () { run++; } };
})();
