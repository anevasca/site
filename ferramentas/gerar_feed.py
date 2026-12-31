"""Gera _site/podcast.xml (feed RSS do podcast "Nevasca em 10 minutos") a partir dos
episódios pod-AAAA-MM-DD.mp3 que já estão em _site/audio/. Cadastre este feed uma vez
no Spotify e no Apple Podcasts: https://anevasca.com.br/podcast.xml"""
import datetime, email.utils, glob, html, json, os, re, subprocess, sys

BASE = "https://anevasca.com.br"
site = sys.argv[1] if len(sys.argv) > 1 else "_site"
DIAS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"]


def dur(arq):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", arq],
                       capture_output=True, text=True)
    s = int(float(r.stdout.strip() or 0))
    return f"{s // 3600:02d}:{s % 3600 // 60:02d}:{s % 60:02d}"


def edicao(data):
    for p in (f"{site}/edicoes/{data}.json", f"edicoes/{data}.json"):
        if os.path.exists(p):
            return json.load(open(p, encoding="utf-8"))
    return None


NOMES_CAP = {"Abertura": "Abertura", "Manchete": "Manchete do dia", "Política": "Brasília", "Economia": "Economia",
             "Negócios": "Negócios", "Mundo": "Mundo", "Tecnologia": "Tecnologia", "Cinema": "Cinema",
             "Cultura": "Cultura e games", "Editorial": "Editorial", "Coluna": "Coluna", "Encerramento": "Encerramento"}


def segundos(arq):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", arq],
                       capture_output=True, text=True)
    return float(r.stdout.strip() or 0)


def pausas(arq):
    """Pontos (s) onde termina uma pausa de fala: ali começa um bloco novo."""
    r = subprocess.run(["ffmpeg", "-nostats", "-i", arq, "-af", "silencedetect=noise=-35dB:d=0.3", "-f", "null", "-"],
                       capture_output=True, text=True)
    return [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", r.stderr)]


def capitulos(data, arq):
    """Capítulos do Spotify (marcas de tempo na descrição): o roteiro diz quantas palavras vêm antes de cada seção;
    o instante estimado é ajustado para a pausa de fala mais próxima. Se algo não bater, não gera (melhor sem que errado)."""
    caminho = next((c for c in (f"podcast/roteiro-{data}.json", f"{site}/podcast/roteiro-{data}.json") if os.path.exists(c)), None)
    if not caminho:
        return ""
    try:
        blocos = json.load(open(caminho, encoding="utf-8"))["blocos"]
        total = segundos(arq)
        palavras = [len(b["texto"].split()) for b in blocos]
        soma = sum(palavras)
        if not soma or total < 120:
            return ""
        # abertura/encerramento musicais: a fala ocupa o miolo do arquivo
        t0 = min(12.0, total * 0.03)
        t1 = total - min(10.0, total * 0.03)
        marcas, acum = [], 0
        for b, n in zip(blocos, palavras):
            if b.get("secao"):
                marcas.append((b["secao"], t0 + (t1 - t0) * acum / soma))
            acum += n
        fins = pausas(arq)
        out, ultimo = [], -999.0
        for i, (nome, est) in enumerate(marcas):
            if i == 0:
                t = 0.0
            else:
                perto = [f for f in fins if abs(f - est) <= 12]
                t = min(perto, key=lambda f: abs(f - est)) - 0.15 if perto else est
            if t - ultimo < 35 and out:          # o Spotify exige 30 s entre capítulos
                continue
            if total - t < 20:
                continue
            out.append((t, NOMES_CAP.get(nome, nome)))
            ultimo = t
        if len(out) < 3:
            return ""
        return "\n".join(f"{int(t) // 60:02d}:{int(t) % 60:02d} {nome}" for t, nome in out)
    except Exception as ex:                        # nunca derruba o feed por causa dos capítulos
        print("capítulos de", data, "não gerados:", ex)
        return ""


e = lambda t: html.escape(str(t or ""), quote=True)
LIMITE_TITULO = 100  # o YouTube corta título de episódio acima de 100 caracteres
MIUDAS = {"de", "da", "do", "das", "dos", "a", "o", "as", "os", "e", "em", "no", "na", "nos", "nas",
          "ao", "aos", "à", "às", "para", "por", "com", "que", "um", "uma", "mas"}


def titulo_episodio(data_txt, man):
    """Data + manchete em até 100 caracteres (limite do YouTube), sem cortar palavra."""
    if not man:
        return data_txt
    titulo = f"{data_txt} — {man}"
    if len(titulo) <= LIMITE_TITULO:
        return titulo
    # 1º: tirar o dia da semana ("Quarta, 23/12" -> "23/12") e manter a manchete inteira
    data_curta = data_txt.split(", ")[-1]
    if len(f"{data_curta} — {man}") <= LIMITE_TITULO:
        return f"{data_curta} — {man}"
    espaco = LIMITE_TITULO - len(data_curta) - 3  # " — "
    # 2º: cortar numa pausa natural (vírgula ou ponto e vírgula), sem reticências
    trecho = man[:espaco]
    pausa = max(trecho.rfind(", "), trecho.rfind("; "))
    antes = man[:pausa] if pausa > 0 else ""
    fim_frase = re.split(r"\se,?\s", antes)[-1]  # a oração que a pausa fecha precisa estar completa
    if pausa >= 35 and len(fim_frase) >= 15 and ", " not in fim_frase and antes.split(" ")[-1].lower() not in MIUDAS:
        return f"{data_curta} — {antes}"
    # 3º: cortar na última palavra inteira, com reticências, sem terminar em "de", "a", "para"...
    palavras = man[:espaco].split(" ")[:-1]
    while palavras and palavras[-1].lower().strip(",;:") in MIUDAS:
        palavras.pop()
    corte = " ".join(palavras).rstrip(" ,;:—-")
    return f"{data_curta} — {corte}…"


itens = []
for arq in sorted(glob.glob(f"{site}/audio/pod-*.mp3"), reverse=True)[:120]:
    data = os.path.basename(arq)[4:14]
    d = datetime.date.fromisoformat(data)
    ed = edicao(data) or {}
    man = (ed.get("manchete") or {}).get("titulo", "")
    outros = [x["titulo"] for k in ("politica", "destaques", "mundo", "negocios", "tecnologia", "cultura", "marketing", "moda", "filosofia") for x in ed.get(k, [])][:5]
    resumo = (f"Manchete: {man}. " if man else "") + ("Também: " + "; ".join(outros) + ". " if outros else "")
    sintetico = " Este episódio usou vozes sintéticas, geradas por computador." if data <= "2026-11-23" else ""
    cap = capitulos(data, arq)
    # texto puro (itunes:summary) e HTML organizado (description): blocos separados, como nos programas grandes
    partes_txt = [resumo.strip(), f"Matérias completas, com fontes: {BASE}/#ed-{data}" + sintetico]
    partes_html = [f"<p>{e(resumo.strip())}</p>", f'<p>Matérias completas, com fontes: <a href="{BASE}/#ed-{data}">{BASE}/#ed-{data}</a>{e(sintetico)}</p>']
    if data > "2026-11-23":
        partes_txt.append("Quem fala neste episódio:\n🎙️ Maressa Neves, apresentadora\n🎙️ Junior Neves, editor do jornal e apresentador")
        partes_html.append("<p><b>Quem fala neste episódio:</b><br>Maressa Neves, apresentadora<br>Junior Neves, editor do jornal e apresentador</p>")
    if cap:
        partes_txt.append("Capítulos:\n" + cap)
        partes_html.append("<p><b>Capítulos:</b><br>" + "<br>".join(e(l) for l in cap.split("\n")) + "</p>")
    desc = "\n\n".join(partes_txt)
    desc_html = "".join(partes_html)
    quando = email.utils.format_datetime(datetime.datetime(d.year, d.month, d.day, 5, 0,
                                                           tzinfo=datetime.timezone(datetime.timedelta(hours=-3))))
    titulo = titulo_episodio(f"{DIAS[d.weekday()]}, {d.day:02d}/{d.month:02d}", man)
    itens.append(f"""    <item>
      <title>{e(titulo)}</title>
      <description>{e(desc)}</description>
      <link>{BASE}/#ed-{data}</link>
      <guid isPermaLink="false">anevasca-pod-{data}</guid>
      <pubDate>{quando}</pubDate>
      <enclosure url="{BASE}/audio/pod-{data}.mp3?v={os.path.getsize(arq)}" length="{os.path.getsize(arq)}" type="audio/mpeg"/>
      <itunes:duration>{dur(arq)}</itunes:duration>
      <itunes:explicit>false</itunes:explicit>
      <itunes:episodeType>full</itunes:episodeType>
    </item>""")

sobre = ("O resumo diário do jornal A Nevasca: a manchete e as principais notícias do Brasil e do mundo, "
         "apresentado por Junior Neves e Maressa Neves. As notícias são checadas em pelo menos dois veículos, com as "
         f"fontes no site. Saiba como fazemos: {BASE}/#como-fazemos")
# Capa de Natal até 5/1/2027 (Dia de Reis volta a capa normal sozinha, na publicação de 6/1).
_hoje_br = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=3)).date()
CAPA = "podcast-capa-natal-2026.jpg" if _hoje_br <= datetime.date(2027, 1, 5) else "podcast-capa-v3.jpg"
xml = f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Nevasca em 10 minutos</title>
    <link>{BASE}/</link>
    <atom:link href="{BASE}/podcast.xml" rel="self" type="application/rss+xml"/>
    <language>pt-br</language>
    <description>{e(sobre)}</description>
    <itunes:summary>{e(sobre)}</itunes:summary>
    <itunes:author>A Nevasca · Junior Neves e Maressa Neves</itunes:author>
    <itunes:owner><itunes:name>A Nevasca</itunes:name><itunes:email>redacaoanevasca@gmail.com</itunes:email></itunes:owner>
    <itunes:image href="{BASE}/{CAPA}"/>
    <image><url>{BASE}/{CAPA}</url><title>Nevasca em 10 minutos</title><link>{BASE}/</link></image>
    <itunes:category text="News"><itunes:category text="Daily News"/></itunes:category>
    <itunes:explicit>false</itunes:explicit>
    <itunes:type>episodic</itunes:type>
{chr(10).join(itens)}
  </channel>
</rss>
"""
open(f"{site}/podcast.xml", "w", encoding="utf-8").write(xml)
print(len(itens), "episódio(s) no feed")
