/* 台詞 → 語音檔名（FNV-1a）。網頁與語音工具共用；台詞一改，檔名就跟著變，不會播到舊語音。 */
(function (root) {
  function key(w, t) {
    var h = 0x811c9dc5; t = w + "|" + t;
    for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return w.toLowerCase() + "-" + ("0000000" + h.toString(16)).slice(-8);
  }
  var api = { key: key };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.VoiceKey = api;
})(this);
