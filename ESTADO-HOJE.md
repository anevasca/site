# Estado de hoje — A Nevasca

Este arquivo existe para você trocar de IA no meio do dia sem perder contexto. Antes de
pedir a qualquer IA para continuar o trabalho, cole junto o `CONTRATO.md` e este arquivo.
Atualize-o sempre que uma etapa do dia for concluída (edição da manhã, uma notícia em
"Últimas notícias", um ajuste no site). Não precisa ser longo — só o suficiente para a
próxima IA não começar do zero.

## Hoje

- **Data:** 2026-12-07
- **Edição nº 20 (`edicao.json`, `edicoes/2026-12-07.json`):** no ar desde as 4h43 (horário de Brasília), por disparo manual (workflow_dispatch, run 47773866753, deploy com sucesso). Manchete: OAB e o sigilo de 100 anos. Tem player do YouTube (campo `video`) nas matérias de Marketing e de Games. Uma menção na matéria de Moda foi tirada do texto a pedido dele, antes de a edição ir ao ar.
- **Podcast:** episódio gravado pelo Junior (13min51) subiu junto, como veio, no release `audio` (`pod-2026-12-07.mp3`).
- **Publicação agendada:** o cron do `publicar.yml` está em `0 5 * * *` UTC (2h de Brasília) e não rodou até as 4h41; por isso a publicação de hoje foi manual. As tentativas das 0h20 e 1h11 falharam no deploy do GitHub Pages ("Deployment failed, try again later"), mesmo com o site do tamanho de sempre. Se o Junior quiser a publicação automática às 4h30, trocar o cron para `30 7 * * *` e acompanhar.
- **Pendências do dia:** conferir no celular se os dois players do YouTube abrem o vídeo certo.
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
