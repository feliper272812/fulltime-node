```mermaid
flowchart TB
    subgraph Servidores["Servidores de Rede"]
        direction LR
        DNS["<b>DNS Server</b><br/>Resolução: Nome ➔ IP"]
        WEB["<b>Web Server</b><br/>Aplicação / HTTP"]
    end

    subgraph Core["Camada de Distribuição e Roteamento"]
        SW2["<b>Switch SW2 / DSW1</b>"]
        DSW1_TOP["<b>Switch DSW1</b><br/>(Agregação)"]
        R1(("<b>Roteador R1</b><br/>Gateway"))
        DSW1_BOT["<b>Switch DSW1</b><br/>(Distribuição)"]
    end

    subgraph Acesso["Camada de Acesso e Cliente"]
        SW1["<b>Switch SW1</b><br/>(Acesso)"]
        PC1["<b>PC1</b><br/>Navegador do Usuário"]
    end

    DNS <-->|"Consulta / Resposta DNS"| DSW1_TOP
    WEB <-->|"Tráfego HTTP / HTTPS"| DSW1_TOP
    SW2 <--> DSW1_TOP
    DSW1_TOP <--> R1
    R1 <--> DSW1_BOT
    DSW1_BOT <--> SW1
    DSW1_TOP <--> SW1
    SW1 <-->|"Cabo de Rede"| PC1

    style DNS fill:#1e293b,stroke:#0f172a,color:#ffffff,stroke-width:2px
    style WEB fill:#1e293b,stroke:#0f172a,color:#ffffff,stroke-width:2px
    style R1 fill:#0284c7,stroke:#0369a1,color:#ffffff,stroke-width:3px
    style SW2 fill:#334155,stroke:#0f172a,color:#ffffff
    style DSW1_TOP fill:#e2e8f0,stroke:#64748b,color:#0f172a
    style DSW1_BOT fill:#334155,stroke:#0f172a,color:#ffffff
    style SW1 fill:#1e293b,stroke:#0f172a,color:#ffffff
    style PC1 fill:#f8fafc,stroke:#334155,color:#0f172a,stroke-width:2px
```
