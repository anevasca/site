# Estado de hoje — A Nevasca

Este arquivo existe para você trocar de IA no meio do dia sem perder contexto. Antes de
pedir a qualquer IA para continuar o trabalho, cole junto o `CONTRATO.md` e este arquivo.
Atualize-o sempre que uma etapa do dia for concluída (edição da manhã, uma notícia em
"Últimas notícias", um ajuste no site). Não precisa ser longo — só o suficiente para a
próxima IA não começar do zero.

## Hoje

- **Data:** 2026-12-08 (terça-feira)
- **Edição nº 21 (`edicao.json`, `edicoes/2026-12-08.json`):** aprovada pelo Junior na noite de 07/12 e mesclada na main (PR #23, commit c25fa9e). Ainda NÃO está no ar: a mesclagem leva "edicao-pendente-" na mensagem, então não publica sozinha. Manchete: pacote fiscal de R$ 100,4 bilhões para 2027. Seções: Economia (destaques: Zelensky e Focus/Copom), Mundo (Israel e Bolívia), Negócios (Tesla/SpaceX e Petrobras/Neomille), Tecnologia (Letterboxd), Marketing (Sans AI), Moda (Azzas), Cultura & Games (indicados a Jogo do Ano do The Game Awards). Política está vazia nesta edição.
- **Pendências de imagem:** as matérias de Mundo (2), Economia (Focus) e Negócios (Petrobras) ainda estão sem imagem. O crédito da foto do Letterboxd está provisório ("Reprodução"); falta o crédito real.
- **Podcast:** roteiro de 08/12 gerado (`podcast/roteiro-2026-12-08.json`, PDFs por apresentador). Regra nova do Junior: no podcast não se citam veículos; o crédito vai para quem deu a informação (pessoa ou instituição), e saem frases como "as fontes não dizem". A atribuição aos veículos continua só nas matérias do site.
- **Publicação:** meta de 4h30, no ar até as 5h. O cron do `publicar.yml` está em `0 5 * * *` UTC (2h de Brasília) e não rodou em 07/12; sugestão: `30 7 * * *`, ou disparo manual (workflow_dispatch).
- **Última IA que trabalhou no jornal:** Claude, no chat da Redação.

## Como usar isto (para a próxima IA, de qualquer ferramenta)

1. Leia o `CONTRATO.md` primeiro: ele tem o formato dos arquivos e as regras do jornal.
2. Leia a seção "Hoje" acima para saber o que já saiu e o que falta.
3. Gere só o JSON pedido. Não tente publicar, não rode git, não peça PowerShell: isso é
   problema de outra etapa, que o Junior resolve separadamente.
4. Quando terminar, se puder, atualize a seção "Hoje" deste arquivo com o que voce fez.

## Pendências gerais (não mudam todo dia)

Ver a lista completa em `Manual-da-Redacao-A-Nevasca.md` e `Arquitetura-A-Nevasca.md`, no
projeto "A Nevasca" do Claude. Resumo:

- Canal do WhatsApp: aguardando o Junior mandar o link.
- Dia fixo da coluna "O Doido Sensato": não definido.
- Nota de transparência sobre uso de IA: não definida.
- Validador de edição (`ferramentas/validar_edicao.py`): a criar.
