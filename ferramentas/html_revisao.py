#!/usr/bin/env python3
"""Gera um HTML único da edição, para revisão por outra IA.
Uso: python3 ferramentas/html_revisao.py <pasta de saída>. Inclui o editorial só quando o texto do editor já está na edição."""
import json,html,base64,io,sys
from pathlib import Path
from PIL import Image
R=Path(__file__).resolve().parent.parent;ed=json.load(open(R/'edicao.json'));e=html.escape
def src(a):
    i=Image.open(R/a).convert('RGB');i.thumbnail((900,900));b=io.BytesIO();i.save(b,'JPEG',quality=72);return 'data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
def links(fs): return ''.join(f'<li>{e(x["nome"])}'+(f': <a href="{e(x["url"])}">{e(x["url"])}</a>' if x.get('url') else '')+'</li>' for x in fs or [])
def mat(id,nome,x):
    n=sum(len(p.split()) for p in x['texto']); o=[f'<article id="{id}"><p class="k">{e(nome)} · {e(x["secao"])} · {id} · {n} palavras</p><h2>{e(x["titulo"])}</h2><p class="f"><b>Linha fina:</b> {e(x["linhaFina"])}</p><p class="r"><b>Resumo:</b> {e(x.get("resumo",""))}</p>']
    im=x.get('imagem')
    if im: o.append(f'<figure><img src="{src(im["arquivo"])}" alt="{e(im["legenda"])}"><figcaption>{e(im["legenda"])} Crédito: {e(im["credito"])}</figcaption></figure>')
    else: o.append('<p class="r">Sem foto.</p>')
    o+=[f'<h3>{e(p[3:])}</h3>' if p.startswith('## ') else f'<p>{e(p)}</p>' for p in x['texto']]
    for il in x.get('ilustracoes') or []:
        for f in il['fotos']: o.append(f'<figure><img src="{src(f["arquivo"])}" alt="{e(f["legenda"])}"><figcaption>Foto no texto, depois do parágrafo {il["apos"]}. {e(f["legenda"])} Crédito: {e(f["credito"])}</figcaption></figure>')
    v=x.get('video')
    if v:
        u = v.get("facebookUrl") or (f'https://www.youtube.com/watch?v={v["youtubeId"]}' if v.get("youtubeId") else "")
        o.append(f'<p class="r"><b>Vídeo:</b> {e(v.get("legenda",""))} <a href="{e(u)}">{e(u)}</a> Crédito: {e(v.get("credito",""))}</p>')
    g=x.get('grafico')
    if g: o.append(f'<table><caption>Gráfico: {e(g["titulo"])}. {e(g.get("subtitulo",""))} Fonte: {e(g["fonte"]["nome"])}</caption>'+''.join(f'<tr><td>{e(d["rotulo"])}</td><td>{e(g.get("prefixo",""))}{str(d["valor"]).replace(".",",")}{e(g.get("sufixo",""))}</td></tr>' for d in g['dados'])+'</table>')
    if x.get('porQueImporta'): o.append(f'<p class="r"><b>Não entendeu a matéria? A Nevasca explica:</b> {e(x["porQueImporta"])}</p>')
    o.append(f'<h3>Fontes</h3><ul>{links(x.get("fontes"))}</ul></article>'); return ''.join(o)
L=[('manchete','Manchete',ed['manchete'])]
for k,nm,pre in [('destaques','Economia','destaque'),('politica','Política','politica'),('mundo','Mundo','mundo'),('cultura','Cultura & Games','cultura'),('tecnologia','Tecnologia','tecnologia'),('negocios','Negócios','negocios'),('marketing','Marketing & Publicidade','marketing'),('moda','Moda','moda'),('filosofia','Teologia & Filosofia','filosofia')]:
    for n,x in enumerate(ed.get(k) or [],1): L.append((f'{pre}-{n}',nm,x))
pe=ed['paraEntender']
ed_=ed.get('editorial') or {}
tem_ed=bool(ed_.get('texto')) and not ed_.get('titulo','').startswith('[')
bloco_ed=(f'<article id="editorial"><p class="k">Editorial · opinião do jornal</p><h2>{e(ed_["titulo"])}</h2>'+''.join(f'<p>{e(p)}</p>' for p in ed_['texto'])+'</article>') if tem_ed else ''
nota_ed='O editorial é do editor: aponte só erro de português.' if tem_ed else 'O editorial não faz parte desta versão: é escrito pelo editor.'
# Colunas assinadas publicadas na data da edição (colunas.json): entram para revisão de português
try: cols=[c for c in json.load(open(R/'colunas.json')) if c.get('data')==ed['data']]
except Exception: cols=[]
bloco_col=''.join(f'<article id="coluna-{e(c["id"])}"><p class="k">Coluna · {e(c.get("secao") or "O Doido Sensato")} · {e(c.get("autor") or "Doido Neves")} · {sum(len(p.split()) for p in c["texto"] if not p.startswith("## "))} palavras</p><h2>{e(c["titulo"])}</h2>'+(f'<p class="f">{e(c["linhaFina"])}</p>' if c.get("linhaFina") else '')+''.join(f'<h3>{e(p[3:])}</h3>' if p.startswith('## ') else f'<p>{e(p)}</p>' for p in c['texto'])+'</article>' for c in cols)
nota_col=(' A coluna assinada ('+', '.join(e(c["titulo"]) for c in cols)+') é texto do colunista: aponte só erro de português, sem reescrever nem mudar o estilo.') if cols else ''
h=f'''<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>A Nevasca, revisão da edição de {e(ed["dataExtenso"])}</title><style>body{{max-width:760px;margin:0 auto;padding:24px 16px;font:17px/1.6 Georgia,serif;color:#121212;background:#fbfaf6}}h1,h2{{line-height:1.15}}article{{border-top:3px solid #7a1f1f;margin-top:40px;padding-top:12px}}.k{{font:700 13px sans-serif;color:#7a1f1f}}.f{{font-style:italic}}.r{{background:#f1eee4;padding:10px 12px}}img{{width:100%}}figure{{margin:16px 0}}figcaption{{font-size:13px;color:#555}}table{{border-collapse:collapse;width:100%;margin:16px 0}}caption{{text-align:left;font-size:14px}}td{{border-bottom:1px solid #d9d6cc;padding:6px}}a{{overflow-wrap:anywhere;color:#1b2a41}}li{{margin:6px 0}}</style></head><body>
<h1>A Nevasca · edição nº {ed["numero"]}</h1><p>{e(ed["dataExtenso"])}. Prévia para revisão, ainda não publicada.</p>
<section class="r"><h2>Para quem revisa</h2><p>Aponte só problemas reais, com o código da matéria (ex.: politica-3), o trecho exato e a correção sugerida. Procure: erro de português, número ou conta que não fecha, proposta tratada como decisão, causa sem fonte, opinião dentro da notícia, título que promete mais que o texto, contradição entre matérias, repetição, jornalês e cara de IA. Não invente fato novo e não reescreva a edição inteira.</p><p>{nota_ed}{nota_col}</p></section>
<h2>Índice</h2><ul>{"".join(f'<li><a href="#{i}">{e(x["titulo"])}</a></li>' for i,_,x in L)}{"".join(f'<li><a href="#coluna-{e(c["id"])}">Coluna: {e(c["titulo"])}</a></li>' for c in cols)}</ul>
<h2>Indicadores</h2><ul>{"".join(f'<li><b>{e(x["rotulo"])}:</b> {e(x["valor"])}. {e(x["nota"])}</li>' for x in ed["indicadores"])}</ul>
{"".join(mat(*x) for x in L)}
{bloco_ed}
{bloco_col}
<article id="breves"><h2>Breves</h2><ul>{"".join(f'<li>{e(b["texto"])} (<a href="{e(b["fonte"]["url"])}">{e(b["fonte"]["nome"])}</a>)</li>' for b in ed["breves"])}</ul></article>
<article id="para-entender"><h2>{e(pe["titulo"])}</h2><ul>{"".join(f"<li>{e(i)}</li>" for i in pe["itens"])}</ul><h3>Fontes</h3><ul>{links(pe.get("fontes"))}</ul></article></body></html>'''
o=Path(sys.argv[1])/f'A Nevasca revisao {ed["data"][8:]}-{ed["data"][5:7]}-{ed["data"][:4]}.html';o.write_text(h);print(o,len(h)//1024,'KB',len(L),'matérias')
