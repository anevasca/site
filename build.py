"""Gera as páginas de compartilhamento (m/*.html) e o sitemap.xml de A Nevasca.

Gera páginas completas com endereço canônico próprio e metadados para
compartilhamento. Rode depois de atualizar edicao.json, edicoes/, ultimas/ ou colunas.json:

    python3 build.py
"""
import datetime, glob, hashlib, html, json, os, re
from pathlib import Path

BASE = "https://anevasca.com.br"
e = lambda s: html.escape(str(s or ""), quote=True)


_ROTULO_FALA = re.compile(r"^(Junior Neves|Reverendo Jeferson):\s")



def selo_exc(artigo):
    """Selo de apuração própria (campo "exclusivo": true na matéria)."""
    if isinstance(artigo, dict) and artigo.get("exclusivo"):
        return '<span class="selo-urg selo-exc" style="display:inline-block;background:var(--azul,#1d3a6e);color:#fff;font-family:var(--sans,sans-serif);font-size:10.5px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;padding:2px 6px;margin-right:6px;vertical-align:1px">Apuração própria</span>'
    return ""

def par(texto):
    """Parágrafo em HTML; em entrevistas, o nome de quem fala vai em negrito."""
    m = _ROTULO_FALA.match(str(texto or ""))
    if m:
        return f"<strong>{e(m.group(1))}:</strong> {e(texto[m.end():])}"
    return e(texto)


def resumo(t, n=200):
    t = " ".join(str(t or "").split())
    return t if len(t) <= n else t[: n - 1].rsplit(" ", 1)[0] + "…"


NOVAS_SECOES = [("tecnologia", "Tecnologia"), ("negocios", "Negócios"), ("marketing", "Marketing & Publicidade"),
                ("moda", "Moda"), ("filosofia", "Teologia & Filosofia")]


def artigos(ed):
    """Gera (pid, titulo, descricao, imagem, rotulo do cartão) de cada matéria da edição."""
    pre = f"ed-{ed['data']}-"
    m, ed_ = ed["manchete"], ed["editorial"]
    img = lambda a: (a.get("imagem") or {}).get("arquivo")
    yield pre + "manchete", m["titulo"], m.get("linhaFina") or m["texto"][0], img(m), "Manchete · " + m.get("secao", ""), m
    for i, a in enumerate(ed.get("politica", []), 1):
        yield f"{pre}politica-{i}", a["titulo"], a["resumo"], img(a), "Brasília · " + a.get("secao", ""), a
    for i, a in enumerate(ed.get("destaques", []), 1):
        yield f"{pre}destaque-{i}", a["titulo"], a["resumo"], img(a), "Economia · " + a.get("secao", ""), a
    for i, a in enumerate(ed.get("mundo", []), 1):
        yield f"{pre}mundo-{i}", a["titulo"], a["resumo"], img(a), "Mundo · " + a.get("secao", ""), a
    for i, a in enumerate(ed.get("cultura", []), 1):
        yield f"{pre}cultura-{i}", a["titulo"], a["resumo"], img(a), "Cultura & Games · " + a.get("secao", ""), a
    for k, nome in NOVAS_SECOES:
        for i, a in enumerate(ed.get(k, []), 1):
            yield f"{pre}{k}-{i}", a["titulo"], a["resumo"], img(a), f"{nome} · " + a.get("secao", ""), a
    yield pre + "editorial", "Editorial: " + ed_["titulo"], ed_["texto"][0], None, "Editorial", ed_


# ---------- Cartão de compartilhamento (imagem 1200x630 com o título) ----------
CREME, PRETO, CINZA, VINHO = (251, 250, 246), (17, 17, 17), (90, 90, 90), (122, 31, 31)
USADOS = set()
MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho",
         "agosto", "setembro", "outubro", "novembro", "dezembro"]


def _quebra(draw, texto, fonte, largura):
    linhas, atual = [], ""
    for p in texto.split():
        t = (atual + " " + p).strip()
        if draw.textlength(t, font=fonte) <= largura:
            atual = t
        else:
            if atual:
                linhas.append(atual)
            atual = p
    if atual:
        linhas.append(atual)
    return linhas


def _fundo_coluna(W, H, foto_autor="img/autor/doido-neves-quadrado.jpg", lado="direita", pw=None):
    """Foto do autor à direita (ou à esquerda, com lado="esquerda") e o fundo prolongado para o
    outro lado, sem emenda visível. A foto é recortada (nunca esticada) para pw x H."""
    import numpy as np
    from PIL import Image, ImageFilter, ImageOps
    pw = pw or H
    foto = ImageOps.fit(Image.open(foto_autor).convert("RGB"), (pw, H), Image.LANCZOS, centering=(0.5, 0.3))
    if lado == "esquerda":
        foto = ImageOps.mirror(foto)  # monta como se fosse à direita e espelha o cartão inteiro no fim
    px = W - pw
    arr = np.zeros((H, W, 3), np.float32)
    arr[:, px:] = np.asarray(foto, np.float32)
    borda = np.asarray(foto, np.float32)[:, :6].mean(axis=1)          # coluna média da borda esquerda
    if foto_autor != "img/autor/doido-neves-quadrado.jpg":
        k = max(3, H // 12)
        ker = np.ones(k, np.float32) / k
        borda = np.stack([np.convolve(np.pad(borda[:, c], k, mode="edge"), ker, "same")[k:-k] for c in range(3)], axis=1)
    arr[:, :px] = borda[:, None, :]
    base = Image.fromarray(arr.astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))
    b_ = np.asarray(base).copy()  # o desfoque é só para o fundo prolongado: a foto volta nítida
    b_[:, px + 2:] = arr[:, px + 2:].astype(np.uint8)
    base = Image.fromarray(b_)
    # grão leve para casar com a foto
    out = np.asarray(base, np.float32)
    ruido = np.random.RandomState(7).normal(0, 2.2, (H, px, 1)).astype(np.float32)
    out[:, :px] += ruido
    if lado == "esquerda":
        # O fundo prolongado escurece aos poucos e a borda da foto se funde nele,
        # para a roupa não virar uma faixa nem aparecer emenda.
        quadrado = pw != H  # na arte quadrada o texto fica sobre a emenda: degradê mais longo e mais escuro
        fe = pw // 2 if quadrado else min(pw // 4, 160)
        t0 = 0.8 if quadrado else 0.55
        t = np.zeros(W, np.float32)
        t[:px] = t0 + (0.9 - t0) * np.linspace(1.0, 0.0, px) ** 1.2
        u = np.linspace(0.0, 1.0, fe)
        t[px:px + fe] = t0 * (1 - u * u * (3 - 2 * u))  # some suave (smoothstep) para dentro da foto
        t = t[None, :, None]
        out = out * (1 - t) + np.array([10, 10, 12], np.float32) * t
    im = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))
    return ImageOps.mirror(im) if lado == "esquerda" else im


def cartao_coluna(pid, titulo, rotulo, data, H=630, destino=None, autor="Doido Neves", secao="O Doido Sensato", foto="img/autor/doido-neves-quadrado.jpg", lado="direita"):
    """Cartão da coluna: foto expandida de ponta a ponta, sem molduras, e a tipografia ao lado.
    H=630 -> cartão do link (1200x630); H=900 -> arte para o X (1600x900)."""
    from PIL import Image, ImageDraw, ImageFont
    OURO, BRANCO, FINA = (230, 201, 149), (255, 255, 255), (200, 208, 220)
    s = H / 630
    W = 1200 if H == 630 else 1600
    F = lambda nome, tam: ImageFont.truetype(f"fontes/{nome}", int(tam * s))
    im = _fundo_coluna(W, H, foto, lado)
    sombra = Image.new("L", (W, H), 0)
    sd = ImageDraw.Draw(sombra)
    for yy in range(H):
        t = max(0.0, (yy - H * 0.80) / (H * 0.20))
        sd.line([(0, yy), (W, yy)], fill=int(150 * t))
    im = Image.composite(Image.new("RGB", (W, H), (8, 16, 24)), im, sombra)
    d = ImageDraw.Draw(im)
    m = int(56 * s)
    x0, x1 = m, int(W * 0.60)
    if lado == "esquerda":  # foto à esquerda: o texto vai para a direita
        x0, x1 = W - x1, W - m
    d.text((x0, int(48 * s)), "A Nevasca", font=F("PlayfairDisplay-ExtraBold.ttf", 46), fill=BRANCO)
    d.rectangle([x0, int(112 * s), x1, int(113 * s)], fill=FINA)
    fk = F("LibreFranklin-Bold.ttf", 19)
    d.text((x0, int(132 * s)), secao.upper(), font=fk, fill=OURO)
    d.text((x0, int(160 * s)), "A COLUNA DE " + autor.upper(), font=fk, fill=OURO)
    y0, y1 = int(200 * s), int(500 * s)
    for tam in range(84, 33, -2):
        ft = F("PlayfairDisplay-ExtraBold.ttf", tam)
        linhas = _quebra(d, titulo, ft, x1 - x0)
        alt = int(tam * s * 1.12)
        if len(linhas) <= 5 and len(linhas) * alt <= y1 - y0 and max(d.textlength(l, font=ft) for l in linhas) <= x1 - x0:
            break
    y = y0 + (y1 - y0 - len(linhas) * alt) // 2
    for ln in linhas:
        d.text((x0, y), ln, font=ft, fill=BRANCO)
        y += alt
    try:
        a_, mth, dd = data.split("-")
        quando = f"{int(dd):02d}/{int(mth):02d}/{a_}"
    except Exception:
        quando = ""
    d.text((x0, H - int(78 * s)), "POR " + autor.upper() + " · " + quando, font=F("LibreFranklin-Medium.ttf", 18), fill=FINA)
    d.text((x0, H - int(50 * s)), "ANEVASCA.COM.BR", font=F("LibreFranklin-Bold.ttf", 18), fill=OURO)
    os.makedirs("cartoes", exist_ok=True)
    im.save(destino, "JPEG", quality=92, optimize=True)
    return destino


def cartao_coluna_quadrado(pid, titulo, rotulo, data, destino, L=1080, autor="Doido Neves", secao="O Doido Sensato", foto="img/autor/doido-neves-quadrado.jpg", lado="direita"):
    """Arte 1:1 da coluna (WhatsApp/Instagram): foto expandida de ponta a ponta, sem molduras,
    com a tipografia no espaço vazio à esquerda."""
    from PIL import Image, ImageDraw, ImageFont
    OURO, BRANCO, FINA = (230, 201, 149), (255, 255, 255), (200, 208, 220)
    s = L / 1080
    F = lambda nome, tam: ImageFont.truetype(f"fontes/{nome}", int(tam * s))
    if lado == "esquerda":  # foto ocupa a parte esquerda, recortada; o texto fica à direita
        im = _fundo_coluna(L, L, foto, lado, pw=int(L * 0.54))
    else:
        from PIL import ImageOps
        im = ImageOps.fit(Image.open(foto).convert("RGB"), (L, L), Image.LANCZOS)
    # escurece de leve a base (onde fica a mesa) para o texto ler bem
    sombra = Image.new("L", (L, L), 0)
    sd = ImageDraw.Draw(sombra)
    for yy in range(L):
        t = max(0.0, (yy - L * 0.80) / (L * 0.20))
        sd.line([(0, yy), (L, yy)], fill=int(150 * t))
    im = Image.composite(Image.new("RGB", (L, L), (8, 16, 24)), im, sombra)
    d = ImageDraw.Draw(im)
    m = int(60 * s)
    x0, x1 = m, int(450 * s)
    if lado == "esquerda":
        x0, x1 = int(L * 0.555), L - m
    d.text((x0, int(64 * s)), "A Nevasca", font=F("PlayfairDisplay-ExtraBold.ttf", 56), fill=BRANCO)
    d.rectangle([x0, int(140 * s), x1, int(141 * s)], fill=FINA)
    fk = F("LibreFranklin-Bold.ttf", 21)
    d.text((x0, int(164 * s)), secao.upper(), font=fk, fill=OURO)
    d.text((x0, int(196 * s)), "A COLUNA DE " + autor.upper(), font=fk, fill=OURO)
    y0, y1 = int(250 * s), int(700 * s)
    for tam in range(92, 39, -2):
        ft = F("PlayfairDisplay-ExtraBold.ttf", tam)
        linhas = _quebra(d, titulo, ft, x1 - x0)
        alt = int(tam * s * 1.12)
        if len(linhas) <= 6 and len(linhas) * alt <= y1 - y0 and max(d.textlength(l, font=ft) for l in linhas) <= x1 - x0:
            break
    y = y0 + (y1 - y0 - len(linhas) * alt) // 2
    for ln in linhas:
        d.text((x0, y), ln, font=ft, fill=BRANCO)
        y += alt
    try:
        a_, mth, dd = data.split("-")
        quando = f"{int(dd):02d}/{int(mth):02d}/{a_}"
    except Exception:
        quando = ""
    d.text((x0, L - int(104 * s)), "POR " + autor.upper() + " · " + quando, font=F("LibreFranklin-Medium.ttf", 21), fill=FINA)
    d.text((x0, L - int(70 * s)), "ANEVASCA.COM.BR", font=F("LibreFranklin-Bold.ttf", 21), fill=OURO)
    im.save(destino, "JPEG", quality=92, optimize=True)
    return destino


def cartao(pid, titulo, rotulo, data, autor="Doido Neves", secao="O Doido Sensato", foto=None, lado="direita"):
    """Desenha cartoes/<pid>.jpg. Devolve o caminho, ou None se o Pillow não estiver instalado."""
    # O nome leva um código do título: se o título for corrigido, nasce um cartão novo.
    coluna = pid.startswith("coluna-")
    extra = ("" if autor == "Doido Neves" else f"|{autor}|{secao}") + ("" if lado == "direita" else f"|{lado}")
    # "|nitida": cartões de coluna refeitos com a foto sem desfoque (dez/2026)
    cod = hashlib.sha1(f"{titulo}|{rotulo}|{data}{'|expandida|nitida' if coluna else ''}{extra}".encode("utf-8")).hexdigest()[:8]
    foto = foto or "img/autor/doido-neves-quadrado.jpg"
    kw = dict(autor=autor, secao=secao, foto=foto, lado=lado)
    destino = f"cartoes/{pid}-{cod}.jpg"
    USADOS.add(destino)
    if coluna:
        # arte para postar no X (1600x900), no mesmo estilo
        arte = f"cartoes/x-{pid}-{cod}.jpg"
        USADOS.add(arte)
        try:
            if not os.path.exists(arte):
                cartao_coluna(pid, titulo, rotulo, data, 900, arte, **kw)
            if not os.path.exists(destino):
                cartao_coluna(pid, titulo, rotulo, data, 630, destino, **kw)
            quad = f"cartoes/q-{pid}-{cod}-v3.jpg"
            USADOS.add(quad)
            if not os.path.exists(quad):
                cartao_coluna_quadrado(pid, titulo, rotulo, data, quad, **kw)
        except ImportError:
            return None
        return destino
    if os.path.exists(destino):
        return destino
    try:
        from PIL import Image, ImageDraw, ImageFont
    except ImportError:
        return None
    F = lambda nome, tam: ImageFont.truetype(f"fontes/{nome}", tam)
    W, H, X = 1200, 630, 72
    im = Image.new("RGB", (W, H), CREME)
    d = ImageDraw.Draw(im)
    d.rectangle([40, 40, W - 40, 43], fill=PRETO)
    d.text((X, 66), "A Nevasca", font=F("PlayfairDisplay-ExtraBold.ttf", 46), fill=PRETO)
    rot = " ".join(rotulo.strip(" ·").upper().split())
    fr = F("LibreFranklin-Bold.ttf", 22)
    lw = d.textlength(rot, font=fr)
    d.rectangle([W - X - lw - 32, 74, W - X, 116], fill=VINHO)
    d.text((W - X - lw - 16, 82), rot, font=fr, fill=CREME)
    d.rectangle([X, 140, W - X, 141], fill=PRETO)
    # Título: maior fonte possível que caiba em até 4 linhas
    area_y0, area_y1 = 168, 496
    for tam in range(70, 33, -2):
        ft = F("PlayfairDisplay-ExtraBold.ttf", tam)
        linhas = _quebra(d, titulo, ft, W - 2 * X)
        alt = int(tam * 1.18)
        if len(linhas) <= 4 and len(linhas) * alt <= area_y1 - area_y0:
            break
    y = area_y0 + (area_y1 - area_y0 - len(linhas) * alt) // 2
    for ln in linhas:
        d.text((X, y), ln, font=ft, fill=PRETO)
        y += alt
    d.rectangle([40, H - 92, W - 40, H - 91], fill=PRETO)
    d.rectangle([40, H - 87, W - 40, H - 86], fill=PRETO)
    try:
        a, mth, dd = data.split("-")
        quando = f"{int(dd)} de {MESES[int(mth) - 1]} de {a}"
    except Exception:
        quando = ""
    fu = F("LibreFranklin-Medium.ttf", 24)
    d.text((X, H - 68), quando, font=fu, fill=CINZA)
    site = "ANEVASCA.COM.BR"
    fs = F("LibreFranklin-Bold.ttf", 24)
    d.text((W - X - d.textlength(site, font=fs), H - 68), site, font=fs, fill=VINHO)
    os.makedirs("cartoes", exist_ok=True)
    im.save(destino, "JPEG", quality=88, optimize=True)
    return destino


MAIN = re.compile(r'(<main id="conteudo">).*?(</main>)', re.S)
CARD_HEAD = re.compile(r'<title>.*?</title>\s*<meta name="description"[^>]*>.*?<meta name="twitter:card"[^>]*>', re.S)
LOADING = '<div class="carregando">Carregando a edição de hoje…</div>'


def substituir_conteudo(template, conteudo):
    return MAIN.sub(lambda m: m[1] + conteudo + m[2], template, count=1)


def figura(foto):
    if not foto or not foto.get("arquivo"):
        return ""
    arquivo = "/" + foto["arquivo"].lstrip("/")
    legenda = e(foto.get("legenda"))
    credito = e(foto.get("credito"))
    return (f'<figure class="foto"><img src="{e(arquivo)}" alt="{legenda}">'
            f'<figcaption>{legenda}{(" <span>" + credito + "</span>") if credito else ""}</figcaption></figure>')


def video(v):
    """Player do YouTube (youtube-nocookie) para matéria com campo opcional "video"."""
    import re
    if v and re.match(r"https://www\.facebook\.com/", v.get("facebookUrl") or ""):
        from urllib.parse import quote
        estilo = ' style="aspect-ratio:9/16;max-width:360px;margin:0 auto;padding:0;height:auto"' if v.get("vertical") else ""
        legenda = e(v.get("legenda"))
        credito = e(v.get("credito"))
        return (f'<figure class="video"><div class="video-quadro"{estilo}><iframe '
                f'src="https://www.facebook.com/plugins/video.php?href={quote(v["facebookUrl"], safe="")}&amp;show_text=false" '
                f'title="{legenda}" loading="lazy" style="border:0;width:100%;height:100%" '
                'allow="encrypted-media; picture-in-picture; web-share" allowfullscreen></iframe></div>'
                f'<figcaption>{legenda}{(" <span>" + credito + "</span>") if credito else ""}</figcaption></figure>')
    if not v or not re.fullmatch(r"[A-Za-z0-9_-]{11}", v.get("youtubeId") or ""):
        return ""
    legenda = e(v.get("legenda"))
    credito = e(v.get("credito"))
    return ('<figure class="video"><div class="video-quadro"><iframe '
            f'src="https://www.youtube-nocookie.com/embed/{v["youtubeId"]}" title="{legenda}" loading="lazy" '
            'allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share" '
            'referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>'
            f'<figcaption>{legenda}{(" <span>" + credito + "</span>") if credito else ""}</figcaption></figure>')


def bloco(paragrafo):
    """Parágrafo, subtítulo ('## ' ou '### ') ou lista ('- ' por linha; **x** vira negrito)."""
    s = str(paragrafo or "")
    if s.startswith("### "):
        return f'<h4 class="subsecao">{e(s[4:])}</h4>'
    if s.startswith("## "):
        return f'<h3 class="subsecao">{e(s[3:])}</h3>'
    if s.startswith("- "):
        itens = []
        for linha in s.split("\n"):
            linha = linha[2:] if linha.startswith("- ") else linha
            if linha.startswith("**") and linha.endswith("**") and len(linha) > 4:
                itens.append(f"<li><strong>{e(linha[2:-2])}</strong></li>")
            else:
                itens.append(f"<li>{e(linha)}</li>")
        return '<ul class="lista-venc">' + "".join(itens) + "</ul>"
    return f"<p>{par(s)}</p>"


def corpo(artigo):
    blocos = []
    for pos, paragrafo in enumerate(artigo.get("texto") or [artigo.get("resumo")], 1):
        if paragrafo:
            blocos.append(bloco(paragrafo))
        for extra in artigo.get("ilustracoes", []):
            if extra["apos"] != pos:
                continue
            blocos.extend(figura(foto) for foto in extra.get("fotos", []))
            if extra.get("intertitulo"):
                blocos.append(f'<h3>{e(extra["intertitulo"])}</h3>')
    pqi = (artigo.get("porQueImporta") or "").strip()
    if pqi:
        blocos.append(f'<aside class="pqi"><h2>Não entendeu a matéria? A Nevasca explica</h2><p>{e(pqi)}</p></aside>')
    fontes = [f'<a href="{e(fonte["url"])}">{e(fonte["nome"])}</a>'
              for fonte in artigo.get("fontes", []) if fonte.get("url")]
    if fontes:
        links = ", ".join(fontes)
        blocos.append(f'<p class="fontes">Fontes: {links}</p>')
    return "".join(blocos)


# ---------- Colunistas: uma página por autor (/colunista/<slug>/), no modelo da Revista Oeste ----------
# Perfis em colunistas.json (nome, coluna, periodicidade, bio, foto). Coluna sem "autor" é do Doido Neves.
# Autor que aparece em colunas.json sem perfil ganha página do mesmo jeito, com o básico da coluna.
AUTOR_PADRAO, COLUNA_PADRAO = "Doido Neves", "O Doido Sensato"
POR_PAGINA = 12  # 4 fileiras de 3
MESES_CURTOS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]


def slug(texto):
    import unicodedata
    t = unicodedata.normalize("NFKD", str(texto or "")).encode("ascii", "ignore").decode().lower()
    t = re.sub(r"^(pr|pra|dr|dra|prof|profa|rev)\.?\s+", "", t)  # "Pr. Jeferson" -> /colunista/jeferson-.../
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-") or "colunista"


def autor_de(c):
    return c.get("autor") or AUTOR_PADRAO


def ler_colunas():
    if not os.path.exists("colunas.json"):
        return []
    return sorted(json.load(open("colunas.json", encoding="utf-8")), key=lambda c: c.get("data", ""), reverse=True)


def ler_colunistas(colunas=None):
    """Perfis de colunistas.json + um perfil básico para quem só aparece em colunas.json."""
    perfis = json.load(open("colunistas.json", encoding="utf-8")) if os.path.exists("colunistas.json") else []
    nomes = {p["nome"] for p in perfis}
    for c in reversed(colunas if colunas is not None else ler_colunas()):
        if autor_de(c) not in nomes:
            nomes.add(autor_de(c))
            perfis.append({"nome": autor_de(c), "coluna": c.get("secao") or "", "bio": [],
                           "foto": c.get("foto") or "", "rosto": c.get("foto") or ""})
    for p in perfis:
        p["slug"] = slug(p["nome"])  # o endereço sai sempre do nome (o app da capa faz a mesma conta)
    return perfis


def perfil_de(nome, perfis):
    return next((p for p in perfis if p["nome"] == nome), {"nome": nome, "slug": slug(nome), "coluna": "", "bio": []})


def url_colunista(p, n=1):
    return f"/colunista/{p['slug']}/" + (f"pagina/{n}/" if n > 1 else "")


def data_curta(d):
    try:
        a, m, dd = d.split("-")
        return f"{int(dd)} {MESES_CURTOS[int(m) - 1]} {a}"
    except Exception:
        return ""


def outras_colunas(pid, autor=AUTOR_PADRAO):
    """Lista estática (links reais /m/coluna-...) das outras colunas do mesmo colunista,
    da mais nova para a mais antiga, com link para a página do colunista."""
    lista = ler_colunas()
    if not lista:
        return ""
    p = perfil_de(autor, ler_colunistas(lista))
    itens = []
    for c in lista:
        if "coluna-" + c["id"] == pid or autor_de(c) != autor:
            continue
        d = c.get("data", "").split("-")
        data_br = f"{d[2]}/{d[1]}/{d[0]}" if len(d) == 3 else ""
        itens.append(f'<li><span>{e(data_br)}</span>'
                     f'<a href="/m/coluna-{e(c["id"])}.html">{e(c["titulo"])}</a></li>')
    saida = ('<section class="secao mais-edicao">'
             + (f'<h3>Leia também: outras colunas de {e(p.get("coluna") or p["nome"])}</h3>'
                f'<ul class="lista-ed">{"".join(itens)}</ul>' if itens else "")
             + f'<a class="mais-secao" href="{url_colunista(p)}">Todas as colunas de {e(p["nome"])} →</a></section>')
    if os.path.exists("especiais.json"):
        esp = sorted(json.load(open("especiais.json", encoding="utf-8")),
                     key=lambda x: x.get("data", ""), reverse=True)
        li = []
        for x in esp:
            d = x.get("data", "").split("-")
            data_br = f"{d[2]}/{d[1]}/{d[0]}" if len(d) == 3 else ""
            li.append(f'<li><span>{e(data_br)}</span><a href="{e(x["url"])}">{e(x["titulo"])}</a></li>')
        if li:
            saida += ('<section class="secao mais-edicao"><h3>Matérias especiais d\'A Nevasca</h3>'
                      f'<ul class="lista-ed">{"".join(li)}</ul></section>')
    return saida


def relacionadas(artigo, pid):
    """Links para matérias da mesma edição (campo opcional "relacionadas": ["manchete", "mundo-1"])."""
    ids = artigo.get("relacionadas") or []
    if not ids or not pid.startswith("ed-"):
        return ""
    data = pid[3:13]
    ed = json.load(open(f"edicoes/{data}.json", encoding="utf-8"))
    links = []
    for c in ids:
        base, _, n = c.rpartition("-")
        x = ed[{"destaque": "destaques"}.get(base, base)][int(n) - 1] if base else ed[c]
        links.append(f'<a href="/m/ed-{data}-{c}.html">{e(x["titulo"])}</a>')
    return f'<div class="fontes">Leia também nesta edição: {"; ".join(links)}</div>'


def montar(template, meta, data_artigo):
    """Põe os metadados no molde, o OneSignal/AdSense, o <base> e a rota do app no <body>."""
    html_pagina = CARD_HEAD.sub(lambda _: meta, template, count=1)
    onesignal = ('\n<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2999691612248366" crossorigin="anonymous"></script>\n'
                 '<script src="https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js" defer></script>\n'
                 '<script>\n'
                 '  window.OneSignalDeferred = window.OneSignalDeferred || [];\n'
                 '  OneSignalDeferred.push(async function(OneSignal) {\n'
                 '    await OneSignal.init({\n'
                 '      appId: "c974da5a-5696-4663-8c14-ebee37f06c22",\n'
                 '      notifyButton: { enable: false },\n'
                 '      allowLocalhostAsSecureOrigin: false,\n'
                 '    });\n'
                 '  });\n'
                 '</script>')
    html_pagina = html_pagina.replace("</head>", onesignal + "\n</head>", 1)
    html_pagina = html_pagina.replace("<head>", '<head>\n<base href="/">', 1)
    html_pagina = html_pagina.replace("<body>", f'<body data-artigo="{e(data_artigo)}">', 1)
    return html_pagina


def pagina(template, pid, titulo, desc, img, artigo, rotulo, data):
    url = f"{BASE}/m/{pid}.html"
    imagem = f"{BASE}/{(img or 'og.png').lstrip('/')}"
    deck = artigo.get("linhaFina")
    noticia = not (rotulo.startswith(("Editorial", "O Doido Sensato")) or pid.startswith("coluna-"))
    autoria = artigo.get("autor")
    if not autoria and pid.startswith("coluna-"):
        autoria = "Doido Neves"
    schema = {"@context": "https://schema.org", "@type": "NewsArticle" if noticia else "Article",
              "headline": titulo, "description": resumo(desc), "image": imagem,
              "datePublished": data, "mainEntityOfPage": url,
              "publisher": {"@type": "Organization", "name": "A Nevasca", "url": BASE}}
    if autoria:
        schema["author"] = {"@type": "Person", "name": autoria}
        if pid.startswith("coluna-"):
            schema["author"]["image"] = f"{BASE}/{artigo.get('foto') or 'img/autor/doido-neves.jpg'}"
    jsonld = json.dumps(schema, ensure_ascii=False).replace("<", "\\u003c")
    meta = f"""<title>{e(titulo)} — A Nevasca</title>
<meta name="description" content="{e(resumo(desc))}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="A Nevasca">
<meta property="og:title" content="{e(titulo)}">
<meta property="og:description" content="{e(resumo(desc))}">
<meta property="og:image" content="{e(imagem)}">
<meta property="og:url" content="{url}">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="{url}">
<script type="application/ld+json">{jsonld}</script>"""
    html_pagina = montar(template, meta, pid)
    linha_fina = f'<p class="fina">{e(deck)}</p>' if deck else ""
    texto_assinatura = f'<p class="assinatura">{e(autoria or ("Apuração própria | Redação A Nevasca" if isinstance(artigo, dict) and artigo.get("exclusivo") else "Da redação"))} · {e(data)}</p>'
    migalha = '<p class="migalha"><a href="/">Capa</a></p>'
    if pid.startswith("coluna-"):
        p = perfil_de(autoria, ler_colunistas())
        texto_assinatura = (f'<p class="assinatura">Por <a href="{url_colunista(p)}"><strong>{e(autoria)}</strong></a>'
                            f' · {e(data)}</p>')
        migalha = (f'<p class="migalha"><a href="/">Capa</a> › <a href="/colunistas/">Colunistas</a> › '
                   f'<a href="{url_colunista(p)}">{e(autoria)}</a></p>')
        assinatura = (f'<div class="autor"><img src="/{e(artigo.get("foto") or "img/autor/doido-neves-rosto.jpg")}" alt="{e(autoria or "Doido Neves")}" '
                      f'width="56" height="56">{texto_assinatura}</div>')
    else:
        assinatura = texto_assinatura
    conteudo = (f'<article class="artigo-pag">{migalha}'
                f'<p class="kicker">{selo_exc(artigo)}{e(rotulo)}</p><h1>{e(titulo)}</h1>{linha_fina}'
                f'{assinatura}'
                f'{figura(artigo.get("imagem"))}<div class="corpo">{corpo(artigo)}</div>{video(artigo.get("video"))}{relacionadas(artigo, pid)}</article>')
    if pid.startswith("coluna-"):
        conteudo += outras_colunas(pid, autoria)
    return substituir_conteudo(html_pagina, conteudo)



# Faixa do topo: azul-noite d'A Nevasca com o "N" do logo (Playfair Display Black) repetido bem discreto.
# O desenho do N é o contorno da letra tirado de fontes/PlayfairDisplay-Black.ttf.
_PADRAO_N = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'%3E%3Cdefs%3E%3Cpath id='n' d='M708 -708V-688Q678 -682 662 -667Q647 -652 642 -620Q637 -589 637 -532V0Q622 -2 604 -2Q587 -2 567 0L124 -484V-196Q124 -129 130 -94Q135 -58 156 -42Q178 -27 225 -20V0Q205 -2 173 -2Q141 -3 113 -3Q91 -3 68 -2Q45 -2 30 0V-20Q61 -27 76 -42Q91 -56 96 -88Q101 -120 101 -176V-602Q101 -639 96 -656Q91 -674 76 -680Q60 -687 30 -688V-708Q45 -707 68 -706Q91 -705 113 -705Q138 -705 162 -706Q186 -707 205 -708L614 -276V-512Q614 -579 608 -614Q603 -650 582 -666Q561 -682 513 -688V-708Q533 -707 565 -706Q597 -705 625 -705Q648 -705 670 -706Q693 -707 708 -708Z'/%3E%3C/defs%3E%3Cg fill='%23ffffff' fill-opacity='.09'%3E%3Cuse href='%23n' transform='translate%2818 62%29 scale%28.058%29'/%3E%3Cuse href='%23n' transform='translate%2898 142%29 scale%28.058%29'/%3E%3C/g%3E%3C/svg%3E"

CSS_COLUNISTA = ('<style>'
    'body{overflow-x:clip}'
    '.col-faixa{margin:0 calc(50% - 50vw);height:210px;background:#0f1828 url("' + _PADRAO_N + '") repeat;'
    'background-size:160px;border-bottom:1px solid #0f1828}'
    '.col-perfil{text-align:center;margin:-110px auto 40px;max-width:760px;position:relative}'
    '.col-perfil img{width:200px;height:200px;object-fit:cover;display:block;margin:0 auto 26px;background:#e6e1d4}'
    '.col-perfil .col-kicker{font:700 12px var(--sans);text-transform:uppercase;letter-spacing:.14em;color:var(--acento);margin:0 0 6px}'
    '.col-perfil h1{font:800 clamp(34px,6vw,62px)/1.02 var(--sans);text-transform:uppercase;letter-spacing:-.01em;margin:0 0 16px}'
    '.col-perfil .col-bio{font:400 17px/1.6 var(--sans);color:var(--cinza);margin:0 0 4px}'
    '.col-perfil .col-meta{font:600 13px var(--sans);color:var(--cinza);margin:12px 0 0}'
    '.col-pubs{border-top:3px solid var(--linha-forte);padding-top:22px}'
    '.col-pubs>h2{font:800 34px var(--sans);text-align:center;margin:0 0 40px}'
    '.pub-grade{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}'
    '.pub{padding:0 26px 30px;margin-bottom:30px;border-bottom:1px solid var(--linha)}'
    '.pub:not(:nth-child(3n+1)){border-left:1px solid var(--linha)}'
    '.pub-img img{width:100%;aspect-ratio:16/9;object-fit:cover;display:block;border-radius:8px;background:var(--fundo-box)}'
    '.pub-autor{font:600 12.5px var(--sans);text-transform:uppercase;letter-spacing:.04em;color:#8a6a1f;margin:22px 0 8px}'
    '.pub h3{font:800 26px/1.18 var(--sans);margin:0 0 14px}'
    '.pub-data{font:400 15.5px var(--sans);color:var(--cinza);margin:0}'
    '.col-paginas{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;font:700 14px var(--sans);margin:10px 0 40px}'
    '.col-paginas a,.col-paginas b{padding:6px 12px;border:1px solid var(--linha)}'
    '.col-paginas b{background:var(--azul);color:var(--papel);border-color:var(--azul)}'
    # Modo noturno azul: faixa um tom abaixo do fundo; preto e branco: faixa cinza-grafite para não sumir no preto.
    'html[data-tema=azul] .col-faixa{background-color:#0d1626;border-bottom-color:#364a66}'
    'html[data-tema=preto] .col-faixa{background-color:#161616;border-bottom-color:#2b2b2b}'
    'html[data-tema] .pub-autor{color:var(--acento)}'
    'html[data-tema] .col-perfil img{outline:1px solid var(--linha)}'
    '@media(max-width:900px){.pub-grade{grid-template-columns:repeat(2,minmax(0,1fr))}'
    '.pub:not(:nth-child(3n+1)){border-left:0}.pub:nth-child(2n){border-left:1px solid var(--linha)}}'
    '@media(max-width:600px){.col-faixa{height:150px}.col-perfil{margin-top:-80px}.col-perfil img{width:150px;height:150px}'
    '.pub-grade{grid-template-columns:1fr}.pub{padding:0 0 26px}.pub:nth-child(2n){border-left:0}}'
    '</style>')


def pagina_colunista(template, p, colunas, imgs, n, total):
    """Página do colunista no modelo da Revista Oeste: cabeçalho com foto, nome e bio;
    depois as publicações dele, da mais nova para a mais antiga, 10 por página."""
    url = BASE + url_colunista(p, n)
    foto = p.get("foto") or p.get("rosto") or "og.png"
    bio = " ".join(p.get("bio") or [])
    desc = resumo(bio or f"Colunas de {p['nome']} n'A Nevasca.")
    titulo = f"{p['nome']} — Colunista" + (f" (página {n})" if n > 1 else "")
    schema = {"@context": "https://schema.org", "@type": "ProfilePage", "url": url,
              "mainEntity": {"@type": "Person", "name": p["nome"], "image": f"{BASE}/{foto}",
                             "description": bio, "url": BASE + url_colunista(p)}}
    jsonld = json.dumps(schema, ensure_ascii=False).replace("<", "\\u003c")
    meta = f"""<title>{e(titulo)} — A Nevasca</title>
<meta name="description" content="{e(desc)}">
<meta property="og:type" content="profile">
<meta property="og:site_name" content="A Nevasca">
<meta property="og:title" content="{e(p['nome'])} — Colunista d'A Nevasca">
<meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="{BASE}/{e(foto)}">
<meta property="og:url" content="{url}">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="{url}">
<script type="application/ld+json">{jsonld}</script>"""
    html_pagina = montar(template, meta, "colunista-" + p["slug"])
    coluna = p.get("coluna") or ""
    bio_html = "".join(f'<p class="col-bio">{e(b)}</p>' for b in p.get("bio") or [])
    kicker = f'<p class="col-kicker">{e(coluna)}</p>' if coluna else ""
    periodo = f'<p class="col-meta">{e(p["periodicidade"])}</p>' if p.get("periodicidade") else ""
    posicao = e(p.get("fotoPosicao") or "50% 20%")
    topo = (f'<div class="col-faixa"></div><header class="col-perfil">'
            f'<img src="/{e(foto)}" alt="{e(p["nome"])}" style="object-position:{posicao}">'
            f'{kicker}<h1>{e(p["nome"])}</h1>{bio_html}{periodo}</header>')
    pubs = []
    for c in colunas[(n - 1) * POR_PAGINA: n * POR_PAGINA]:
        link = f'/m/coluna-{e(c["id"])}.html'
        img = imgs.get(c["id"]) or foto
        pubs.append(f'<article class="pub"><a class="pub-img" href="{link}"><img src="/{e(img)}" alt="" loading="lazy"></a>'
                    f'<p class="pub-autor"><a href="{url_colunista(p)}">{e(p["nome"])}</a></p>'
                    f'<h3><a href="{link}">{e(c["titulo"])}</a></h3>'
                    f'<p class="pub-data">{e(data_curta(c.get("data", "")))}</p></article>')
    grade = f'<div class="pub-grade">{"".join(pubs)}</div>' if pubs else \
        '<p class="pub-data" style="text-align:center;padding:10px 0 40px">Em breve, as colunas aparecem aqui.</p>'
    paginas = ""
    if total > 1:
        partes = []
        if n > 1:
            partes.append(f'<a href="{url_colunista(p, n - 1)}">← Anterior</a>')
        for i in range(1, total + 1):
            partes.append(f"<b>{i}</b>" if i == n else f'<a href="{url_colunista(p, i)}">{i}</a>')
        if n < total:
            partes.append(f'<a href="{url_colunista(p, n + 1)}">Próximo →</a>')
        paginas = f'<nav class="col-paginas" aria-label="Páginas">{"".join(partes)}</nav>'
    conteudo = (f'{CSS_COLUNISTA}<div class="colunista-pag">'
                f'<p class="migalha"><a href="/">Capa</a> › <a href="/colunistas/">Colunistas</a> › {e(p["nome"])}</p>'
                f'{topo}<section class="col-pubs"><h2>Publicações</h2>{grade}</section>{paginas}</div>')
    return substituir_conteudo(html_pagina, conteudo)



SILHUETA = ('<article class="colp-card vaga"><div class="colp-foto silhueta"><svg viewBox="0 0 120 120" aria-hidden="true">'
            '<circle cx="60" cy="42" r="26" fill="#8c8576"/><path d="M14 118c0-28 20-46 46-46s46 18 46 46z" fill="#8c8576"/>'
            '</svg></div><h2 class="colp-nome">Em breve</h2><p class="colp-bio">Espaço reservado para o próximo colunista.</p></article>')
CSS_LISTA_COLUNISTAS = ('<style>.colp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:24px;margin:24px 0 40px}'
    '.colp-card{background:var(--azul);color:#f5f1e6;padding:18px}.colp-card.vaga{background:#f1eee4;color:#121212;border:1px solid #d9d6cc}'
    '.colp-foto{display:block;aspect-ratio:4/3;overflow:hidden;border:2px solid #d9d6cc;margin-bottom:14px;background:#e6e1d4}'
    '.colp-foto img{width:100%;height:100%;object-fit:cover;display:block}.colp-foto.silhueta{display:flex;align-items:center;justify-content:center}'
    '.colp-foto.silhueta svg{width:45%;height:auto}.colp-kicker{font:700 11px var(--sans);text-transform:uppercase;letter-spacing:.14em;color:#e6c995;margin:0 0 6px}'
    '.colp-nome{font-family:var(--titulo);font-size:24px;font-weight:900;margin:0 0 6px;line-height:1.15}.colp-nome a{color:#fff;text-decoration:none}'
    '.colp-meta{font:600 12px var(--sans);color:#b8c2d6;margin:0 0 10px}.colp-bio{font-size:15px;color:#e8e3d4;margin:0 0 8px}'
    '.colp-card.vaga .colp-bio{color:#5a5a5a}.colp-tag{display:inline-block;font:700 11px var(--sans);text-transform:uppercase;letter-spacing:.1em;'
    'background:#e6c995;color:#1b2a44;padding:3px 8px;margin-top:4px}'
    # Modo noturno: no tema azul a variável --azul vira azul-claro, então o quadro usa --caixa.
    'html[data-tema] .colp-card{background:var(--caixa)}'
    'html[data-tema] .colp-card.vaga{background:var(--fundo-box);color:var(--tinta);border-color:var(--linha)}'
    'html[data-tema] .colp-card.vaga .colp-bio{color:var(--cinza)}</style>')


def pagina_lista_colunistas(template, perfis):
    """/colunistas/: um quadro por colunista (foto, coluna, periodicidade, bio) e dois quadros "Em breve"."""
    url = f"{BASE}/colunistas/"
    meta = f"""<title>Colunistas — A Nevasca</title>
<meta name="description" content="Opiniões assinadas, com periodicidade própria de cada coluna.">
<meta property="og:type" content="website">
<meta property="og:site_name" content="A Nevasca">
<meta property="og:title" content="Colunistas d'A Nevasca">
<meta property="og:description" content="Opiniões assinadas, com periodicidade própria de cada coluna.">
<meta property="og:image" content="{BASE}/og.png">
<meta property="og:url" content="{url}">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="{url}">"""
    cards = []
    for p in perfis:
        u = url_colunista(p)
        kicker = f'<p class="colp-kicker">{e(p["coluna"])}</p>' if p.get("coluna") else ""
        periodo = f'<p class="colp-meta">{e(p["periodicidade"])}</p>' if p.get("periodicidade") else ""
        bio = "".join(f'<p class="colp-bio">{e(b)}</p>' for b in p.get("bio") or [])
        cards.append(f'<article class="colp-card"><a class="colp-foto" href="{u}"><img src="/{e(p.get("foto") or "og.png")}" '
                     f'alt="{e(p["nome"])}" style="object-position:{e(p.get("fotoPosicao") or "50% 20%")}"></a>{kicker}'
                     f'<h2 class="colp-nome"><a href="{u}">{e(p["nome"])}</a></h2>{periodo}{bio}'
                     f'<p style="margin:10px 0 0"><a class="colp-tag" href="{u}">Ver as colunas →</a></p></article>')
    conteudo = (f'{CSS_LISTA_COLUNISTAS}<p class="migalha"><a href="/">Capa</a> › Colunistas</p>'
                '<header class="cab-secao"><h1>Colunistas</h1><p>Opiniões assinadas, com periodicidade própria de cada coluna.</p></header>'
                f'<section class="colp-grid">{"".join(cards)}{SILHUETA}{SILHUETA}</section>')
    return substituir_conteudo(montar(template, meta, "colunistas-pag"), conteudo)


def gerar_colunistas(template, colunas, imgs, urls):
    """Escreve /colunistas/ e /colunista/<slug>/index.html (e /pagina/N/) de cada colunista. Apaga as antigas antes,
    para não sobrar página de colunista que saiu ou mudou de endereço."""
    import shutil
    shutil.rmtree("colunista", ignore_errors=True)
    # Colunista sem nenhuma coluna publicada ainda não aparece no site (nem página, nem quadro em /colunistas/).
    perfis = [p for p in ler_colunistas(colunas) if any(autor_de(c) == p["nome"] for c in colunas)]
    os.makedirs("colunistas", exist_ok=True)
    Path("colunistas/index.html").write_text(pagina_lista_colunistas(template, perfis), encoding="utf-8")
    urls.append((f"{BASE}/colunistas/", colunas[0]["data"] if colunas else datetime.date.today().isoformat()))
    for p in perfis:
        dele = [c for c in colunas if autor_de(c) == p["nome"]]
        total = max(1, -(-len(dele) // POR_PAGINA))
        for n in range(1, total + 1):
            pasta = Path("colunista") / p["slug"] / (f"pagina/{n}" if n > 1 else "")
            pasta.mkdir(parents=True, exist_ok=True)
            (pasta / "index.html").write_text(pagina_colunista(template, p, dele, imgs, n, total), encoding="utf-8")
            urls.append((BASE + url_colunista(p, n), dele[0]["data"] if dele else datetime.date.today().isoformat()))


def ultimas_estatico(data):
    """HTML da prévia de "Últimas notícias" de hoje, com links reais (/m/...),
    para quem não executa JavaScript (a versão com JS troca os links por #hash
    depois, sem prejuízo). Vazio se não há ultimas/<data>.json ou está vazio."""
    caminho = Path(f"ultimas/{data}.json")
    if not caminho.exists():
        return ""
    lista = json.loads(caminho.read_text(encoding="utf-8"))
    if not lista:
        return ""
    pre = f"ed-{data}-ultima-"
    selo_urgente = '<span class="selo-urg">Urgente</span>'

    def li(i, u):
        selo = selo_urgente if u.get("urgente") else ""
        resumo_u = e(u.get("resumo") or u.get("linhaFina") or "")
        return (f'<li><span class="hora">{e(u.get("hora"))}</span><div>'
                f'<h4>{selo}<a href="/m/{pre}{i}.html">{e(u["titulo"])}</a></h4>'
                f'<p>{resumo_u}</p></div></li>')

    ver_mais = (f'<a class="mais-secao" href="/m/{pre}1.html">Ver as {len(lista)} atualizações do dia →</a>'
                if len(lista) > 3 else "")
    primeiros = "".join(li(i, u) for i, u in enumerate(lista[:3], 1))
    return (f'<section class="secao"><h3>Últimas notícias</h3>'
            f'<ul class="ultimas-lista">{primeiros}</ul>{ver_mais}</section>')


def arquivo_estatico():
    """HTML da lista de 'Edições anteriores' no rodapé, com links reais
    (/m/ed-AAAA-MM-DD-manchete.html) em vez dos #hash que só funcionam com
    JavaScript. A versão com JS troca pelos #hash sem prejuízo."""
    caminho = Path("arquivo.json")
    if not caminho.exists():
        return ""
    lista = json.loads(caminho.read_text(encoding="utf-8"))
    linhas = "".join(
        f'<a href="/m/ed-{e(x["data"])}-manchete.html">{e(x["rotulo"])}</a>'
        for x in lista[:7]
    )
    return linhas


ORG_SCHEMA = json.dumps({
    "@context": "https://schema.org",
    "@type": "NewsMediaOrganization",
    "name": "A Nevasca",
    "url": BASE,
    "logo": f"{BASE}/og.png",
    "sameAs": ["https://x.com/anevasca_br"],
}, ensure_ascii=False).replace("<", "\\u003c")

WEBSITE_SCHEMA = json.dumps({
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "A Nevasca",
    "url": BASE,
}, ensure_ascii=False).replace("<", "\\u003c")


def capa_estatica(ed):
    items = list(artigos(ed))
    esquerda = []
    grupos = {"Política": [], "Mundo": [], "Cultura & Games": [], **{n: [] for _, n in NOVAS_SECOES}}
    editorial = ""
    centro = ""
    for pid, titulo, desc, _, rotulo, artigo in items:
        link = f'<a href="/m/{e(pid)}.html">{e(titulo)}</a>'
        if pid.endswith("-manchete"):
            texto = "".join(f'<p>{e(p)}</p>' for p in artigo["texto"][:3])
            centro = (f'<article class="manchete"><p class="kicker">{selo_exc(artigo)}{e(artigo.get("secao"))}</p>'
                      f'<h1>{link}</h1><p class="fina">{e(desc)}</p>{figura(artigo.get("imagem"))}'
                      f'<div class="texto">{texto}</div></article>')
        elif pid.endswith("-editorial"):
            editorial = (f'<aside class="editorial"><div class="selo"><span>Editorial</span>'
                         f'<em>Opinião do jornal</em></div><h2>{link}</h2><p>{e(desc)}</p></aside>')
        elif "-destaque-" in pid:
            esquerda.append(f'<article class="destaque"><p class="kicker azul">{selo_exc(artigo)}{e(artigo.get("secao"))}</p>'
                            f'<h2>{link}</h2><p>{e(desc)}</p></article>')
        else:
            grupo = next((n for k, n in NOVAS_SECOES if f"-{k}-" in pid), None) or (
                "Política" if "-politica-" in pid else "Mundo" if "-mundo-" in pid else "Cultura & Games")
            grupos[grupo].append(f'<article><p class="kicker azul">{selo_exc(artigo)}{e(artigo.get("secao"))}</p>'
                                 f'<h4>{link}</h4><p>{e(desc)}</p></article>')
    _ANUNCIO = ('<div class="wrap"><div class="anuncio">'
                '<ins class="adsbygoogle" style="display:block"'
                ' data-ad-client="ca-pub-2999691612248366"'
                ' data-ad-slot="" data-ad-format="auto"'
                ' data-full-width-responsive="true"></ins></div></div>')
    grades_list = [f'<section class="secao"><h3>{e(nome)}</h3><div class="grade4">{"".join(cards)}</div></section>'
                   for nome, cards in grupos.items() if cards]
    # insere spots discretos: após Política (pos 0) e após Mundo (pos 1)
    for pos in reversed([1, 2]):
        if len(grades_list) >= pos:
            grades_list.insert(pos, _ANUNCIO)
    grades = "".join(grades_list)
    ultimas = ultimas_estatico(ed["data"])
    msg = ""
    m = ed.get("mensagem")
    if m and m.get("titulo"):
        url = f'/m/ed-{ed["data"]}-especial.html'
        msg = ('<article class="chamada-especial mensagem-editor" style="background:rgba(119,48,45,.06);padding:1rem 1.2rem;border-block:2px solid #77302d;margin:1.25rem 0">'
               + (f'<a href="{url}"><img class="thumb" src="/{e(m["imagem"]["arquivo"])}" alt="{e(m["imagem"].get("legenda") or m["titulo"])}" loading="lazy" style="width:100%;display:block;margin-bottom:.8rem"></a>' if (m.get("imagem") or {}).get("arquivo") else "")
               + f'<p class="kicker">{e(m.get("kicker") or "Especial")}</p><h2><a href="{url}">{e(m["titulo"])}</a></h2>'
               + (f'<p class="fina"><em>{e(m["linhaFina"])}</em></p>' if m.get("linhaFina") else "")
               + "".join(f'<p>{e(p)}</p>' for p in m.get("texto", [])[:(1 if (m.get("imagem") or {}).get("arquivo") else 2)])
               + f'<p class="leia"><a href="{url}">Leia a mensagem completa →</a></p></article>')
    return (f'<section class="capa"><div class="col">{"".join(esquerda)}</div>'
            f'<div class="col centro">{centro}{msg}</div><div class="col">{editorial}</div></section>'
            f'{ultimas}{grades}{_ANUNCIO}')


APP_JS = re.compile(r'<script src="/app\.js(?:\?v=[0-9a-f]+)?"></script>')
LISTA_ARQUIVO = re.compile(r'(<div id="lista-arquivo">).*?(</div>)', re.S)
# index.html é lido como molde E é o próprio arquivo que build.py escreve de
# volta (a home). Por isso o que só vale pra home (o JSON-LD abaixo) precisa
# ser removido antes de reler o arquivo, senão duplica a cada rodada.
SCHEMA_HOME = re.compile(
    r'<script type="application/ld\+json">\{"@context": "https://schema\.org", '
    r'"@type": "(?:NewsMediaOrganization|WebSite)".*?</script>\n?', re.S)


def main():
    os.makedirs("m", exist_ok=True)
    hoje_iso = datetime.date.today().isoformat()
    urls = [
        (BASE + "/", hoje_iso),
        (BASE + "/privacidade.html", "2026-12-04"),
        (BASE + "/termos.html", "2026-12-04"),
        (BASE + "/sobre.html", "2026-12-12"),
        (BASE + "/contato.html", "2026-12-12"),
    ]
    n = 0
    index = Path("index.html")
    atual = json.loads(Path("edicao.json").read_text(encoding="utf-8"))
    bruto = SCHEMA_HOME.sub("", index.read_text(encoding="utf-8"))
    # O código do site fica em app.js (um arquivo só, guardado pelo navegador),
    # e não repetido dentro de cada página. O ?v= muda quando o app.js muda,
    # para o navegador baixar a versão nova.
    versao_app = hashlib.md5(Path("app.js").read_bytes()).hexdigest()[:10]
    bruto = APP_JS.sub(f'<script src="/app.js?v={versao_app}"></script>', bruto, count=1)
    # Lista de edições anteriores no rodapé: links reais (não #hash), para quem
    # não executa JavaScript. Vale para a home e para toda página de matéria
    # (o rodapé é o mesmo em todas, via "template" mais abaixo).
    link_arquivo = arquivo_estatico()
    if link_arquivo:
        bruto = LISTA_ARQUIVO.sub(lambda m: m[1] + link_arquivo + m[2], bruto, count=1)
    template = substituir_conteudo(bruto, LOADING)
    if '<link rel="canonical"' not in template:
        template = template.replace("</head>", f'<link rel="canonical" href="{BASE}/">\n</head>', 1)
    # JSON-LD da organização e do site: só na home, não em cada matéria
    # (cada matéria já tem o próprio NewsArticle, gerado por pagina()).
    # "template" (sem o schema) segue puro pro resto da função, que o reusa
    # como molde de toda página de matéria.
    schema_home = (f'<script type="application/ld+json">{ORG_SCHEMA}</script>\n'
                   f'<script type="application/ld+json">{WEBSITE_SCHEMA}</script>\n</head>')
    template_home = template.replace("</head>", schema_home, 1)
    index.write_text(substituir_conteudo(template_home, capa_estatica(atual)), encoding="utf-8")
    template = template.replace(f'<link rel="canonical" href="{BASE}/">\n', "", 1)
    for f in sorted(glob.glob("edicoes/*.json")):
        ed = json.load(open(f, encoding="utf-8"))
        for item in artigos(ed):
            pid, t, d, img, rot, artigo = item
            img = img or cartao(pid, t.replace("Editorial: ", "", 1), rot, ed["data"])
            open(f"m/{pid}.html", "w", encoding="utf-8").write(pagina(template, pid, t, d, img, artigo, rot, ed["data"]))
            urls.append((f"{BASE}/m/{pid}.html", ed["data"])); n += 1
    # Mensagem especial do editor (campo opcional "mensagem" da edição): página própria
    for f in sorted(glob.glob("edicoes/*.json")):
        ed = json.load(open(f, encoding="utf-8"))
        m = ed.get("mensagem")
        if not (m and m.get("titulo")):
            continue
        pid = f"ed-{ed['data']}-especial"
        ass = m.get("assinatura") or []
        art = {"linhaFina": m.get("linhaFina"), "autor": ass[0] if ass else None, "imagem": m.get("imagem"),
               "texto": list(m.get("texto", [])) + ([" — ".join(ass)] if ass else []) + ([m["fecho"]] if m.get("fecho") else [])}
        rot = m.get("kicker") or "Especial"
        img = (m.get("imagem") or {}).get("arquivo") or cartao(pid, m["titulo"], rot, ed["data"])
        open(f"m/{pid}.html", "w", encoding="utf-8").write(pagina(template, pid, m["titulo"], m.get("linhaFina") or m["titulo"], img, art, rot, ed["data"]))
        urls.append((f"{BASE}/m/{pid}.html", ed["data"])); n += 1
    # Matérias publicadas ao longo do dia: ultimas/AAAA-MM-DD.json (lista em ordem de publicação)
    for f in sorted(glob.glob("ultimas/*.json")):
        data = os.path.basename(f)[:-5]
        for i, u in enumerate(json.load(open(f, encoding="utf-8")), 1):
            pid = f"ed-{data}-ultima-{i}"
            d = u.get("resumo") or u.get("linhaFina") or (u.get("texto") or [""])[0]
            img = (u.get("imagem") or {}).get("arquivo") or cartao(pid, u["titulo"], "Últimas notícias · " + u.get("secao", ""), data)
            open(f"m/{pid}.html", "w", encoding="utf-8").write(pagina(template, pid, u["titulo"], d, img, u, "Últimas notícias · " + u.get("secao", ""), data))
            urls.append((f"{BASE}/m/{pid}.html", data)); n += 1
    imgs_colunas = {}
    if os.path.exists("colunas.json"):
        for c in json.load(open("colunas.json", encoding="utf-8")):
            pid = "coluna-" + c["id"]
            autor_c = c.get("autor") or "Doido Neves"
            secao_c = c.get("secao") or "O Doido Sensato"
            t = f"{c['titulo']} — {autor_c}"
            d = c.get("linhaFina") or (c.get("texto") or [""])[0]
            foto_c = c.get("foto") if autor_c != "Doido Neves" else None
            lado_c = perfil_de(autor_c, ler_colunistas()).get("fotoLado") or "direita"
            img = cartao(pid, c["titulo"], f"{secao_c} · {autor_c}", c.get("data", ""), autor_c, secao_c, foto_c, lado_c)
            imgs_colunas[c["id"]] = img
            open(f"m/{pid}.html", "w", encoding="utf-8").write(pagina(template, pid, t, d, img, c, f"{secao_c} · Opinião", c.get("data", "")))
            urls.append((f"{BASE}/m/{pid}.html", c.get("data", hoje_iso))); n += 1
    gerar_colunistas(template, ler_colunas(), imgs_colunas, urls)
    # Apaga cartões que nenhuma página usa mais (títulos corrigidos)
    for f in glob.glob("cartoes/*.jpg"):
        if Path(f).as_posix() not in USADOS:
            os.remove(f)
    sm = ['<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    sm += [f"  <url><loc>{e(u)}</loc><lastmod>{d}</lastmod></url>" for u, d in urls]
    sm.append("</urlset>")
    open("sitemap.xml", "w", encoding="utf-8").write("\n".join(sm) + "\n")
    open("robots.txt", "w").write(f"User-agent: *\nAllow: /\nSitemap: {BASE}/sitemap.xml\n")
    print(f"{n} páginas de compartilhamento geradas")


if __name__ == "__main__":
    main()
