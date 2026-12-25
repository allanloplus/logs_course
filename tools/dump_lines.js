// 從課程資料找出所有會說出口的台詞（含 w、t 的物件），輸出 JSON：node tools/dump_lines.js
const path = require("path"), out = {}, VOICE = require("../js/voice-key.js");
global.window = {};
["lessons", "games", "drills-a", "drills-b", "findings"].forEach(f => require(path.join(__dirname, "../js/data-" + f + ".js")));
(function walk(o) {
  if (!o || typeof o !== "object") return;
  if (typeof o.w === "string" && typeof o.t === "string") out[VOICE.key(o.w, o.t)] = { w: o.w, t: o.t };
  Object.values(o).forEach(walk);
})([window.LG_LESSONS, window.LG_GAMES, window.LG_DRILLS, window.LG_TALKS]);
process.stdout.write(JSON.stringify(out, null, 1));
