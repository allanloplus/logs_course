"""合成課程語音（Microsoft Edge 神經語音，台灣口音），只處理新增或修改過的台詞。
用法：pip install edge-tts && python3 tools/gen_voice.py
      經企業代理時：TTS_CA_BUNDLE=/path/ca.crt HTTPS_PROXY=http://... python3 tools/gen_voice.py
日後要換成 Allan 真人聲音：把錄音存成同檔名的 mp3 覆蓋 audio/a-*.mp3 即可（對照表：audio/lines.json）。
"""
import asyncio, json, os, re, ssl, subprocess, sys
import edge_tts
import edge_tts.communicate as C

if os.environ.get("TTS_CA_BUNDLE"):
    C._SSL_CTX = ssl.create_default_context(cafile=os.environ["TTS_CA_BUNDLE"])
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "audio")
VOICES = {
    "A": dict(voice="zh-TW-YunJheNeural", pitch="-2Hz", rate="+0%"),     # Allan 講師：雲哲（與 ISO27001 3 小時課相同）
    "R": dict(voice="zh-TW-HsiaoYuNeural", pitch="+55Hz", rate="+6%"),   # 阿拉蕾助教（與 ISO27001 3 小時課相同）
    "D": dict(voice="zh-TW-YunJheNeural", pitch="-20Hz", rate="-8%"),    # 大魔王：低沉、慢（與稽核遊戲相同）
    "F": dict(voice="zh-TW-HsiaoChenNeural", pitch="+6Hz", rate="+8%"),  # 受稽人員 阿花
    "M": dict(voice="zh-TW-YunJheNeural", pitch="+24Hz", rate="+9%"),    # 受稽人員 阿發：明亮、急一點
}
D = "零一二三四五六七八九"


def num(n):
    n = int(n)
    if n < 10: return D[n]
    if n < 100: return ("" if n < 20 else D[n // 10]) + "十" + (D[n % 10] if n % 10 else "")
    return "".join(D[int(c)] for c in str(n))


def speak(t):
    t = t.replace("27001:2022", "二七零零一，二零二二年版").replace("27001", "二七零零一")
    t = re.sub(r"(\d+)\.(\d+)", lambda m: num(m[1]) + "點" + num(m[2]), t)
    for k in ("SIEM", "NTP", "UTC", "GMT", "API", "ERP", "VPN", "SOC", "WORM", "GB"):
        t = re.sub(r"(?<![A-Za-z])" + k + r"(?![A-Za-z])", " ".join(k), t)
    return re.sub(r"[「」]", "", t)


async def one(key, l, sem):
    """嘗試一次；服務端偶爾會中斷，失敗的留到下一輪再補。"""
    p = os.path.join(OUT, key + ".mp3")
    async with sem:
        v = VOICES[l["w"]]
        try:
            await asyncio.wait_for(edge_tts.Communicate(speak(l["t"]), v["voice"], pitch=v["pitch"], rate=v["rate"], proxy=os.environ.get("HTTPS_PROXY")).save(p + ".part"), 40)
            if os.path.getsize(p + ".part") > 1500: os.replace(p + ".part", p)
        except Exception:
            await asyncio.sleep(1)


async def main():
    os.makedirs(OUT, exist_ok=True)
    lines = json.loads(subprocess.run(["node", os.path.join(ROOT, "tools", "dump_lines.js")], capture_output=True, text=True, check=True).stdout)
    sem = asyncio.Semaphore(int(os.environ.get("TTS_CONCURRENCY", "6")))
    def missing(): return [k for k in lines if not os.path.exists(os.path.join(OUT, k + ".mp3"))]
    for r in range(int(os.environ.get("TTS_ROUNDS", "25"))):
        if not missing(): break
        await asyncio.gather(*[one(k, lines[k], sem) for k in missing()])
        print(f"第 {r + 1} 輪後尚缺 {len(missing())} 句", flush=True)
    failed = missing()
    for f in os.listdir(OUT):  # 移除不再使用的舊語音與暫存檔
        if f.endswith(".part") or f.endswith(".mp3") and f[:-4] not in lines: os.remove(os.path.join(OUT, f))
    have = sorted(k for k in lines if os.path.exists(os.path.join(OUT, k + ".mp3")))
    json.dump(lines, open(os.path.join(OUT, "lines.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    open(os.path.join(OUT, "manifest.js"), "w").write("/* 由 tools/gen_voice.py 產生 */\nwindow.LG_AUDIO=" + json.dumps(have) + ";\n")
    print(f"台詞 {len(lines)} 句，已有語音 {len(have)} 句，失敗 {len(failed)} 句", *failed)
    sys.exit(1 if failed else 0)

asyncio.run(main())
