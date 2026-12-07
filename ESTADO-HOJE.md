# Estado de hoje — A Nevasca

Este arquivo existe para você trocar de IA no meio do dia sem perder contexto. Antes de
pedir a qualquer IA para continuar o trabalho, cole junto o `CONTRATO.md` e este arquivo.
Atualize-o sempre que uma etapa do dia for concluída (edição da manhã, uma notícia em
"Últimas notícias", um ajuste no site). Não precisa ser longo — só o suficiente para a
próxima IA não começar do zero.

## Hoje

- **Data:** 2026-12-07
- **Edição nº 20 (`edicao.json`, `edicoes/2026-12-07.json`):** aprovada pelo Junior e mesclada na `main`; vai ao ar na publicação das 4h30. Manchete: OAB e o sigilo de 100 anos. Tem player do YouTube (campo `video`) nas matérias de Marketing e de Games. A menção à marca vegana (Casa de Criadores) foi tirada do texto a pedido dele, antes de a edição ir ao ar.
- **Podcast:** roteiro em `podcast/roteiro-2026-12-07.json`, aprovado; aguardando a gravação do Junior.
- **Pendências do dia:** conferir o resultado do "Publicar o site" depois das 4h30 (a tentativa de 00h20 falhou no deploy do GitHub Pages) e se os dois players do YouTube abrem o vídeo certo.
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
