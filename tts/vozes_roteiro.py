"""Grava com edge-tts um roteiro em markdown com blocos **VOZ FEMININA** / **VOZ MASCULINA**.
Saída: pasta com b000.mp3, b001.mp3... e blocos.json. Uso: python vozes_roteiro.py roteiro.md saida/"""
import asyncio, json, os, re, sys
VOZES = {"VOZ FEMININA": ("pt-BR-FranciscaNeural", "+0Hz"),
         "VOZ MASCULINA": ("pt-BR-AntonioNeural", "+0Hz"),
         "VOZ MASCULINA EDITORIAL": ("pt-BR-AntonioNeural", "-4Hz")}
PRON = [("Azzas 2154", "Azzas vinte e um cinquenta e quatro"), ("E175", "E cento e setenta e cinco"),
        ("no X e", "no xis e")]
def blocos(md):
    B, voz, buf = [], None, []
    def fecha():
        if voz and buf: B.append({"voz": voz, "paragrafos": buf[:]})
    for l in md.splitlines():
        l = l.strip()
        m = re.fullmatch(r"\*\*(VOZ [A-Z ]+)\*\*", l)
        if m: fecha(); voz, buf = m.group(1), []; continue
        if l.startswith("#"): fecha(); voz, buf = None, []; continue
        if l and voz: buf.append(l)
    fecha(); return B
async def fala(t, v, p, dst):
    import edge_tts
    for k in range(4):
        try: await edge_tts.Communicate(t, v, pitch=p).save(dst); return
        except Exception as e: print("de novo", e); await asyncio.sleep(3)
    raise SystemExit("falhou " + dst)
def main():
    md, out = open(sys.argv[1], encoding="utf-8").read(), sys.argv[2]
    os.makedirs(out, exist_ok=True); B = blocos(md); n = 0
    for i, b in enumerate(B):
        v, p = VOZES[b["voz"]]; b["arquivos"] = []
        for j, t in enumerate(b["paragrafos"]):
            for a, c in PRON: t = t.replace(a, c)
            f = f"b{i:03d}-{j:02d}.mp3"; asyncio.run(fala(t, v, p, os.path.join(out, f))); b["arquivos"].append(f); n += 1
    json.dump(B, open(os.path.join(out, "blocos.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(len(B), "blocos,", n, "trechos")
if __name__ == "__main__": main()
