# Templates — Sites prontos para negócios de bairro

Coleção de templates de sites estáticos pensados para pequenos negócios locais (atualmente **barbearias** e **lanchonetes**), acompanhados por uma **vitrine em formato de galeria** (`vitrine/`) para apresentar os modelos aos clientes.

Cada modelo é leve, responsivo, editável por um único arquivo `dados.json` e gerado com Node.js (`node montar.mjs`), sem depender de frameworks pesados ou bancos de dados.

---

## Estrutura do projeto

```text
Templates/
├── barbearia/
│   ├── template 1/        # Aroeira — vitrine direta, sem agendamento
│   ├── template 2/        # Jacarandá — clássico, com pedido de horário via WhatsApp
│   ├── template 3/        # Régua — urbano (preto e laranja), com avaliações
│   └── template 4/        # Ponto Final — minimalista, com calculadora de serviços
├── lanchonetes/
│   ├── template 1/        # Chapa Brasa — vitrine com cardápio por abas e horário ao vivo
│   ├── template 2/        # Esquina 42 — cardápio direto com busca e link para QR Code
│   └── cardapio-qr/       # Cardápio Digital de Mesa (QR Code) + placa A6 imprimível
├── vitrine/
│   ├── conteudo/          # Configurações da marca, ramos e textos de cada modelo (JSON)
│   ├── capas/             # Capturas e vídeos de prévia dos modelos
│   ├── letras/            # Fontes locais da vitrine
│   ├── publicar/          # Site final gerado automaticamente (não editar manualmente)
│   ├── montar.mjs         # Script que monta a vitrine e copia os modelos para publicar/
│   ├── capas.mjs          # Script que gera capturas e filmes de prévia dos modelos
│   ├── estilo.css         # Estilos da vitrine
│   └── site.js            # Comportamento da vitrine (tema claro/escuro, prévias, etc.)
└── .claude/launch.json    # Configurações de servidor local para visualização
```

---

## O que é cada parte

### 1. Vitrine (`vitrine/`)

É o site em formato de catálogo enviado ao cliente para que ele escolha um modelo. Possui quatro tipos de página:

- **Início (`/`)**: visão geral de todos os ramos.
- **Ramo (`/barbearia/`)**: lista os modelos do segmento com preço, explicação de como funciona e dúvidas frequentes.
- **Modelo (`/barbearia/<nome>/`)**: prévia do site de um lado, preço e botões de ação do outro, com navegação entre os demais modelos.
- **Ver funcionando (`/barbearia/<nome>/ver/`)**: o modelo aberto em tela cheia para rolar e testar.

A vitrine também oferece alternância de tema (automático, claro ou escuro) e opção para desligar as prévias em movimento. Os modelos continuam vivendo em suas próprias pastas — a vitrine apenas copia e publica os arquivos dentro de `vitrine/publicar/`.

### 2. Modelos de Barbearia (`barbearia/`)

Todos os modelos de barbearia já estão integrados à vitrine:

| Pasta | Nome na vitrine | Estilo e proposta |
| --- | --- | --- |
| `barbearia/template 1` | **Aroeira** | Simples e direto, em azulejo verde. Foco em preços, cortes, horário e endereço (sem agendamento). |
| `barbearia/template 2` | **Jacarandá** | Clássico (branco, preto, vinho e dourado). Possui formulário de **pedido de horário**: o cliente escolhe serviço, barbeiro, dia e hora e abre a mensagem pronta no WhatsApp (não consulta agenda nem processa pagamento). |
| `barbearia/template 3` | **Régua** | Urbano (preto, laranja e fotos em preto e branco). Destaque para **avaliações de clientes**, cortes e preços (sem agendamento). |
| `barbearia/template 4` | **Ponto Final** | Minimalista (branco, preto e verde-água) com menu em linha de ônibus que acompanha a rolagem. Traz **calculadora de serviços** com mensagem pronta pro WhatsApp e seção **"Quem tá hoje?"** baseada no horário de Brasília. |

### 3. Modelos de Lanchonete (`lanchonetes/`)

O ramo de lanchonetes já está estruturado e listado como "em breve" na vitrine:

| Pasta | Nome | Estilo e proposta |
| --- | --- | --- |
| `lanchonetes/template 1` | **Chapa Brasa** | Site vitrine com fotografia de destaque, cardápio com abas por categoria, horário ao vivo (fuso de Brasília) e link para mapa e WhatsApp (sem pedido online). |
| `lanchonetes/template 2` | **Esquina 42** | Template claro e diurno com cardápio logo após a abertura, busca instantânea por texto, filtro por categoria e link direto para o cardápio QR de mesa. |
| `lanchonetes/cardapio-qr` | **Cardápio Digital de Mesa** | Pasta independente para quem já está sentado e escaneia o QR Code da mesa. Inclui busca, filtro "Sem carne", calculadora/divisão da conta da mesa, info da casa (horário, Wi-Fi, pagamento) e `placa-mesa.html` (tamanho A6 pronto para imprimir). |

> Nenhum dos templates faz pagamento online, reserva automática em agenda ou envio automático de pedidos para cozinha. Os formulários e listas apenas ajudam o cliente a montar uma mensagem ou anotação de apoio.

---

## Como funciona (fluxo de trabalho)

### Visualizar localmente

Na raiz do repositório, suba um servidor HTTP estático com Python:

```powershell
# Vitrine completa (abra http://localhost:4180/barbearia/)
python -m http.server 4180 --bind 127.0.0.1 --directory vitrine/publicar

# Ou visualizar um template específico diretamente
python -m http.server 4173 --bind 127.0.0.1 --directory "barbearia/template 3"
python -m http.server 4174 --bind 127.0.0.1 --directory "barbearia/template 4"
```

### Personalizar um template para um cliente

1. Copie a pasta do modelo escolhido (ex.: `barbearia/template 3`).
2. Edite o arquivo `dados.json` com nome, textos, preços, serviços, equipe, endereço, horários e contatos.
3. Substitua as imagens na pasta `img/` mantendo os nomes dos arquivos (ou atualize as referências em `dados.json`).
4. Gere novamente o `index.html` (não edite o HTML gerado diretamente):
   ```powershell
   node montar.mjs
   ```
5. **Modo demonstração vs. publicação:**
   - Enquanto `"demonstracao": true`, o site exibe aviso de projeto fictício e protege contra cliques em contatos vazios.
   - Antes de publicar para um cliente real, altere para `"demonstracao": false`, preencha `whatsapp` (com DDI `55` e DDD) e `telefone`, e troque todas as fotos por fotos reais autorizadas.

### Atualizar a vitrine

Todas as alterações de conteúdo da vitrine ficam em `vitrine/conteudo/`:

| O que alterar | Arquivo |
| --- | --- |
| Marca, WhatsApp, Instagram, endereço e preços gerais | `vitrine/conteudo/site.json` |
| Textos, dúvidas e itens incluídos do ramo | `vitrine/conteudo/ramos/barbearia.json` |
| Nome, ordem, cor, textos, visibilidade e preço próprio de um modelo | `vitrine/conteudo/modelos/<slug>.json` |

Depois de salvar, rode na raiz do projeto:

```powershell
node vitrine/montar.mjs
```

A pasta `vitrine/publicar/` será reconstruída automaticamente.

### Regerar capturas e vídeos de prévia

Se mudar o visual de algum modelo, o nome da marca, a cor ou a ordem dos modelos (requer **Chrome ou Edge** e, para os vídeos, **ffmpeg**):

```powershell
# Todos os modelos (fotos + vídeos)
node vitrine/capas.mjs

# Apenas um modelo
node vitrine/capas.mjs regua

# Apenas as fotos (sem vídeos)
node vitrine/capas.mjs --sem-filme
```

### Adicionar um novo modelo ou abrir outro ramo

- **Novo modelo:** copie um JSON em `vitrine/conteudo/modelos/`, defina `nome`, `pasta`, `ordem`, `cor`, `resumo`, `detalhe` e `filme`, e rode `node vitrine/capas.mjs`.
- **Novo ramo (ex.: lanchonete):** preencha `vitrine/conteudo/ramos/lanchonete.json` seguindo o formato de `barbearia.json`, crie os arquivos de modelo com `"ramo": "lanchonete"` e mude o status do ramo de `"em breve"` para `"aberto"`.

---

## Pré-requisitos

- **Node.js** — para rodar `montar.mjs` e `capas.mjs`.
- **Python 3** (ou qualquer servidor estático) — para pré-visualizar os sites localmente.
- **Chrome/Edge + ffmpeg** (opcional) — apenas para regerar as capas e prévias em vídeo da vitrine.

---

## Antes de publicar a vitrine em produção

- Preencher `whatsapp`, `precos` e `endereco` (com `https://`) em `vitrine/conteudo/site.json`.
- Definir o nome final da marca (atualmente `"Letreiro"` é provisório).
- Revisar textos e promessas comerciais da página.
- Mudar `"rascunho": false` em `vitrine/conteudo/site.json` (enquanto `true`, o site pede ao Google para não indexar as páginas).
- Rodar `node vitrine/capas.mjs` e `node vitrine/montar.mjs`.
- Publicar apenas o conteúdo de `vitrine/publicar/`.

---

## Licença / Créditos

Cada template inclui seus próprios arquivos de documentação (`LEIA-ME.md`) e, quando aplicável, licenças de fonte (`OFL.txt`) e créditos das imagens de demonstração (`CREDITOS-FOTOS.txt`).
