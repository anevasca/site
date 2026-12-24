#!/usr/bin/env python3
"""
Valida o conteúdo de A Nevasca antes de publicar.

Roda sem argumentos, a partir da raiz do repositório. Sai com código 1 e
trava a publicação só quando há um problema estrutural (campo faltando,
JSON inválido, imagem inexistente, ou uma matéria já publicada alterada).
Checagem de fontes insuficientes vira AVISO, não erro: o manual permite
fonte única quando vem de Oeste, Gazeta, grande veículo, fonte oficial, ou
quando é pauta própria do editor — isso é julgamento, não algo que um
script deva decidir sozinho.

Regras que travam a publicação:
  1. edicao.json existe, lê como JSON e tem os campos obrigatórios.
  2. Cada matéria (manchete, editorial, destaques, politica, mundo, cultura)
     tem os campos: secao, titulo, linhaFina, resumo, texto.
  3. Nenhum título ou texto vazio.
  4. Imagens citadas (campo imagem.arquivo) existem de fato no repositório.
  5. ultimas/AAAA-MM-DD.json: cada item tem os campos certos.
  6. Imutabilidade: nenhum item já publicado em ultimas/*.json foi alterado
     ou removido, comparado com o commit anterior (HEAD). Só pode ter sido
     acrescentado no fim.
  7. edicoes/AAAA-MM-DD.json: se já estava publicada, não pode ter mudado
     sem nota de "Correção" na matéria. "Publicada" quer dizer que já estava
     na main antes desta publicação (veja _ref_anterior). Mudanças feitas
     durante a revisão de uma prévia, numa branch que ainda não foi para a
     main, não são correções e não pedem nota pública.
  8. Sem título duplicado dentro da mesma edição.

Regras que só avisam (não travam):
  9. Matéria com menos de 2 fontes (campo `fontes`, lista de objetos
     {"nome": ..., "url": ...}).
"""

import datetime
import json
import os
import re
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
ERROS = []
AVISOS = []


def erro(msg):
    ERROS.append(msg)


def aviso(msg):
    AVISOS.append(msg)


def carregar_json(caminho):
    if not caminho.exists():
        return None, f"{caminho.relative_to(RAIZ)}: arquivo não existe"
    try:
        return json.loads(caminho.read_text(encoding="utf-8")), None
    except json.JSONDecodeError as e:
        return None, f"{caminho.relative_to(RAIZ)}: JSON inválido ({e})"


def _ref_existe(ref):
    return subprocess.run(["git", "rev-parse", "--verify", "--quiet", f"{ref}^{{commit}}"],
                          cwd=RAIZ, capture_output=True).returncode == 0


def _ref_anterior(caminho_relativo):
    """
    Decide contra qual referência de git comparar, isto é, qual é o estado
    "publicado" do site.

    1. VALIDAR_BASE (variável de ambiente): o Actions passa o commit da main
       anterior ao push. É o que estava no ar antes desta publicação.
    2. Numa branch que não é a main (prévia, coluna, gravação), o publicado é
       o que está em origin/main. Assim, as mudanças feitas durante a revisão
       de uma prévia, que ainda não foi ao ar, não exigem nota de Correção.
    3. Sem nada disso: se o arquivo ainda tem mudança não commitada, compara
       com o HEAD; se já está idêntico ao HEAD, compara com HEAD~1.
    """
    base = os.environ.get("VALIDAR_BASE", "").strip()
    if base and set(base) != {"0"} and _ref_existe(base):
        return base
    ramo = subprocess.run(["git", "rev-parse", "--abbrev-ref", "HEAD"], cwd=RAIZ,
                          capture_output=True, text=True).stdout.strip()
    if ramo and ramo not in ("main", "HEAD") and _ref_existe("origin/main"):
        return "origin/main"
    resultado = subprocess.run(
        ["git", "diff", "--quiet", "HEAD", "--", caminho_relativo], cwd=RAIZ
    )
    return "HEAD" if resultado.returncode != 0 else "HEAD~1"


def git_mostrar(caminho_relativo):
    """Conteúdo do arquivo no estado publicado anterior, ou None se não existia."""
    ref = _ref_anterior(caminho_relativo)
    try:
        saida = subprocess.run(
            ["git", "show", f"{ref}:{caminho_relativo}"],
            cwd=RAIZ, capture_output=True, text=True, check=True,
        )
        return json.loads(saida.stdout)
    except subprocess.CalledProcessError:
        return None
    except json.JSONDecodeError:
        return None


CAMPOS_MATERIA = ["secao", "titulo", "linhaFina", "resumo", "texto"]


def validar_materia(item, contexto, checar_fontes=True):
    nome = f"{contexto} ({item.get('titulo', '<sem título>')!r})"
    for campo in CAMPOS_MATERIA:
        if campo not in item:
            erro(f"{nome}: falta o campo '{campo}'")
    if not item.get("titulo", "").strip():
        erro(f"{contexto}: título vazio")
    if not item.get("texto"):
        erro(f"{nome}: texto vazio")
    if checar_fontes:
        n = len(item.get("fontes") or [])
        if n < 2:
            aviso(f"{nome}: tem {n} fonte(s). Confirme se é caso de fonte única "
                  f"permitida (Oeste, Gazeta, grande veículo, fonte oficial, ou pauta própria).")
    pqi = item.get("porQueImporta")
    if pqi is not None:
        if not isinstance(pqi, str) or not pqi.strip():
            erro(f"{nome}: 'porQueImporta' precisa ser texto não vazio (ou remova o campo)")
        else:
            if re.search(r"<[^>]+>|\*\*|\[[^\]]+\]\(", pqi):
                erro(f"{nome}: 'porQueImporta' deve ser texto puro, sem HTML nem markdown")
            palavras = len(pqi.split())
            if palavras < 40 or palavras > 110:
                aviso(f"{nome}: 'porQueImporta' tem {palavras} palavras (o ideal é de 60 a 90, 5 a 6 linhas)")
            if pqi.strip().lower().startswith(("não entendeu a matéria", "a nevasca explica", "explicando a notícia", "o que isso significa", "por que importa", "entenda o que muda")):
                aviso(f"{nome}: 'porQueImporta' não precisa repetir o rótulo (Não entendeu a matéria? A Nevasca explica); o site já o coloca")
    img = item.get("imagem")
    if isinstance(img, dict):
        arq = img.get("arquivo")
        if arq and not (RAIZ / arq.lstrip("/")).exists():
            erro(f"{nome}: imagem '{arq}' não existe no repositório")


def validar_edicao_json():
    caminho = RAIZ / "edicao.json"
    ed, err = carregar_json(caminho)
    if err:
        erro(err)
        return None
    obrigatorios = ["data", "dataExtenso", "numero", "manchete", "editorial",
                    "destaques", "politica", "mundo", "cultura", "indicadores",
                    "paraEntender"]
    for campo in obrigatorios:
        if campo not in ed:
            erro(f"edicao.json: falta o campo '{campo}'")

    if "atualizadoEm" in ed:
        aviso("edicao.json: o campo 'atualizadoEm' foi aposentado (o site não mostra mais data/hora de atualização). Remova-o e não escreva 'Atualizado em' em nenhum texto.")
    if "manchete" in ed:
        validar_materia(ed["manchete"], "edicao.json · manchete")
    if "editorial" in ed:
        validar_materia(ed["editorial"], "edicao.json · editorial", checar_fontes=False)

    titulos = []
    # Colunas novas (a partir da edição de 05/12/2026): pelo menos 1 matéria em cada uma, todo dia.
    # Teologia & Filosofia sai só às sextas (a partir de 11/12/2026).
    novas = ["tecnologia", "negocios", "marketing", "moda", "filosofia"]
    data_ed = str(ed.get("data", ""))
    if data_ed >= "2026-12-05":
        # Moda é opcional desde 17/12/2026 (decisão do Junior): sem matéria boa, a aba some do site.
        for k in ["tecnologia", "negocios", "marketing"]:
            if not ed.get(k):
                erro(f"edicao.json: a coluna '{k}' precisa de pelo menos 1 matéria")
        try:
            sexta = datetime.date.fromisoformat(data_ed).weekday() == 4
        except ValueError:
            sexta = False
        if data_ed >= "2026-12-11" and sexta and not ed.get("filosofia"):
            erro("edicao.json: toda sexta precisa de pelo menos 1 matéria em 'filosofia' (Teologia & Filosofia)")
        if not sexta and ed.get("filosofia"):
            erro("edicao.json: 'filosofia' (Teologia & Filosofia) só sai às sextas")
    for secao in ["destaques", "politica", "mundo", "cultura"] + novas:
        for item in ed.get(secao, []) or []:
            validar_materia(item, f"edicao.json · {secao}")
            titulos.append(item.get("titulo", "").strip().lower())
    if "manchete" in ed:
        titulos.append(ed["manchete"].get("titulo", "").strip().lower())

    vistos = set()
    for t in titulos:
        if t and t in vistos:
            erro(f"edicao.json: título duplicado na mesma edição: {t!r}")
        vistos.add(t)

    return ed


def validar_ultimas():
    pasta = RAIZ / "ultimas"
    if not pasta.exists():
        return
    for caminho in sorted(pasta.glob("*.json")):
        rel = caminho.relative_to(RAIZ).as_posix()
        atual, err = carregar_json(caminho)
        if err:
            erro(err)
            continue
        if not isinstance(atual, list):
            erro(f"{rel}: deveria ser uma lista de itens")
            continue

        for i, item in enumerate(atual):
            contexto = f"{rel}[{i}]"
            for campo in ["hora", "secao", "titulo", "linhaFina", "resumo", "texto"]:
                if campo not in item:
                    erro(f"{contexto}: falta o campo '{campo}'")
            if not item.get("titulo", "").strip():
                erro(f"{contexto}: título vazio")
            n = len(item.get("fontes") or [])
            if n < 2:
                aviso(f"{contexto} ({item.get('titulo','?')!r}): tem {n} fonte(s). "
                      f"Confirme se é caso de fonte única permitida.")

        anterior = git_mostrar(rel)
        if anterior is not None:
            if not isinstance(anterior, list):
                continue
            if len(atual) < len(anterior):
                erro(f"{rel}: tinha {len(anterior)} item(ns) publicado(s) e agora tem {len(atual)} — "
                     f"item removido. Matéria publicada não se apaga.")
                continue
            for i, item_antigo in enumerate(anterior):
                if i >= len(atual) or atual[i] != item_antigo:
                    titulo = item_antigo.get("titulo", "?")
                    erro(f"{rel}[{i}] ({titulo!r}): item já publicado foi alterado. "
                         f"Matéria publicada não se muda — crie uma matéria nova.")


def validar_edicoes_antigas():
    pasta = RAIZ / "edicoes"
    if not pasta.exists():
        return
    for caminho in sorted(pasta.glob("*.json")):
        rel = caminho.relative_to(RAIZ).as_posix()
        atual, err = carregar_json(caminho)
        if err:
            erro(err)
            continue
        anterior = git_mostrar(rel)
        if anterior is not None and anterior != atual:
            for problema in _alteracoes_sem_correcao(anterior, atual):
                erro(f"{rel}: {problema}. Edição publicada não se muda, "
                     "exceto matéria corrigida com nota que começa com 'Correção' no texto.")


def _tem_nota_correcao(item):
    texto = item.get("texto") if isinstance(item, dict) else None
    return isinstance(texto, list) and any(
        isinstance(p, str) and p.strip().startswith("Correção") for p in texto)


def _alteracoes_sem_correcao(anterior, atual):
    """Lista o que mudou numa edição já publicada sem trazer a nota de Correção."""
    problemas = []
    for chave in sorted(set(anterior) | set(atual)):
        a, b = anterior.get(chave), atual.get(chave)
        if a == b:
            continue
        # Acrescentar o dia da semana à data por extenso não muda matéria
        # (autorizado pelo Junior em 22/12/2026): "21 de dezembro de 2026" ->
        # "Segunda-feira, 21 de dezembro de 2026".
        if (chave == "dataExtenso" and isinstance(a, str) and isinstance(b, str)
                and b.endswith(", " + a)):
            continue
        if (isinstance(a, list) and isinstance(b, list) and len(a) == len(b)
                and all(isinstance(x, dict) for x in a + b)):
            for i, (x, y) in enumerate(zip(a, b)):
                if x != y and not _tem_nota_correcao(y):
                    problemas.append(f"'{chave}[{i}]' foi alterada sem nota de Correção")
        elif isinstance(a, dict) and isinstance(b, dict):
            if not _tem_nota_correcao(b):
                problemas.append(f"'{chave}' foi alterada sem nota de Correção")
        else:
            problemas.append(f"'{chave}' foi alterado")
    return problemas


def main():
    validar_edicao_json()
    validar_ultimas()
    validar_edicoes_antigas()

    if AVISOS:
        print(f"⚠️  {len(AVISOS)} aviso(s) (não travam a publicação):\n")
        for a in AVISOS:
            print(f"  - {a}")
        print()

    if ERROS:
        print(f"❌ {len(ERROS)} problema(s) encontrado(s):\n")
        for e in ERROS:
            print(f"  - {e}")
        print("\nA publicação foi interrompida. Corrija e tente de novo.")
        sys.exit(1)

    print("✅ Sem erros. Pode publicar.")
    sys.exit(0)


if __name__ == "__main__":
    main()
