---
name: gerenciar-pendencias-fulltime
description: Le, atualiza e mantem sincronizado o arquivo central C:/Projetos/PENDENCIAS.txt ao iniciar ou concluir tarefas nos projetos FullTime.
---
# Trigger de Pendencias (C:/Projetos/PENDENCIAS.txt)

1. **Ao iniciar sessao ou quando solicitado:** Leia `C:/Projetos/PENDENCIAS.txt` via MCP filesystem para listar as prioridades atuais.
2. **Ao concluir uma tarefa:** Remova ou marque como concluido o item correspondente em `C:/Projetos/PENDENCIAS.txt` e atualize a data no cabecalho.
3. **Ao surgir nova ideia/pendencia:** Adicione imediatamente na secao adequada sem duplicar itens.