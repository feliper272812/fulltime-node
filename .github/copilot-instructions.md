# Instruções do Projeto fulltime-node (Agent Experience - AX)

- Stack: Node.js (CommonJS), Express, EJS, HTML5, CSS3, ES6 e MySQL (`fulltime_db`).
- Servidor local rodando atrás do NGINX em http://127.0.0.1:8080.
- Mapa de módulos e rotas disponível em `public/llms.txt` (`/llms.txt`).

## Consulta ao Schema do Banco MySQL (AX API)
Sempre que precisar verificar tabelas, colunas ou tipos do banco `fulltime_db` antes de escrever queries SQL ou rotas, consulte o endpoint AX local (não exponha o `.env`):

```powershell
$token = (Select-String -Path ".env" -Pattern "^AX_AGENT_TOKEN=(.+)").Matches.Groups[1].Value.Trim()
Invoke-RestMethod -Uri "http://127.0.0.1:8080/api/ax/schema" -Headers @{ "X-Agent-Token" = $token } | ConvertTo-Json -Depth 4
```



## Controle de Pendencias
- Sempre consulte e atualize `C:/Projetos/PENDENCIAS.txt` ao iniciar, concluir ou identificar novas pendencias.
