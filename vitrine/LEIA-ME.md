# Vitrine dos modelos

O site que você manda para o cliente, em formato de galeria. Tem quatro tipos de página:

- **Ramo** (`/barbearia/`): os modelos com preço, como funciona e dúvidas. É o link para mandar no WhatsApp.
- **Modelo** (`/barbearia/regua/`): o site do modelo de um lado, o preço e os botões do outro. No topo, sempre à vista, ficam o botão "Todos os modelos" e os outros modelos. No celular, os outros modelos ficam em um botão com o nome do atual, que abre a lista com foto e preço. Também dá para mandar direto.
- **Ver funcionando** (`/barbearia/regua/ver/`): o modelo em tela cheia, para rolar e testar.
- **Início** (`/`): os modelos de todos os ramos.

O botão ao lado do WhatsApp muda o tema: automático (segue o aparelho), claro ou escuro. Os modelos por dentro não mudam. No mesmo lugar dá para desligar as prévias em movimento.

Os modelos continuam nas pastas deles, em `barbearia/template 1` a `4`. A vitrine só copia.

## Ver no computador

Na pasta `Templates`, rode o comando e abra <http://localhost:4180/barbearia/>:

```powershell
python -m http.server 4180 --bind 127.0.0.1 --directory vitrine/publicar
```

## Mudar alguma coisa

Mude o arquivo, salve e rode `node vitrine/montar.mjs`. Se algo estiver errado, ele explica o que é e mantém a versão anterior.

| O que mudar | Onde fica |
| --- | --- |
| WhatsApp, nome da marca, Instagram, preços | `conteudo/site.json` |
| Textos da página de barbearia, conversa de exemplo, perguntas, o que está incluído | `conteudo/ramos/barbearia.json` |
| Nome, cor e textos de um modelo | `conteudo/modelos/regua.json` (um arquivo para cada) |
| Esconder um modelo | `"visivel": false` no arquivo dele |
| Cobrar diferente em um modelo | `entrada` e `mensalidade` no arquivo dele. Com `null`, vale o preço geral |

Como preencher:

- **WhatsApp:** 55, o DDD e o número, como em `"5511912345678"`.
- **Preços:** só o número, sem aspas. Centavos com ponto: `"entrada": 490`, `"mensalidade": 59.9`. Enquanto estiver `null`, a página mostra zeros.
- `{marca}` e `{modelo}` nas mensagens viram o nome da marca e do modelo.

Não edite a pasta `publicar`: ela é refeita a cada montagem.

## Mudou o visual de um modelo?

As fotos e os filmes da vitrine são feitos com o próprio modelo. Faça de novo (precisa do Chrome ou do Edge e, para os filmes, do ffmpeg):

```powershell
node vitrine/capas.mjs
```

Leva cerca de um minuto. Para refazer só um modelo, ponha o nome dele no fim, como em `node vitrine/capas.mjs regua`. Para refazer só as fotos, use `--sem-filme`.

O comando também refaz as imagens que aparecem quando você manda o link no WhatsApp. Rode sempre que trocar o nome da marca, o título da página, ou o nome, a cor e a ordem dos modelos.

As imagens `exemplo-barbearia` ("Mesmo modelo, outra barbearia") e `conversa` (as fotos da conversa de exemplo) são de uma cópia personalizada do Régua, feita à parte. Esse comando não refaz essas.

### O filme de cada modelo

É a prévia em movimento. O campo `filme`, no arquivo do modelo, diz o que mostrar, na ordem:

- `"ate"`: rola até uma parte do site, como `"#precos"`. Se no celular for outra parte, use também `"ateCelular"`.
- `"toca"`: clica em alguma coisa.
- `"escolhe"` com `"valor"`: preenche um campo.
- `"espera"`: quantos segundos fica parado.

Sem `filme`, ele passa pelas três primeiras partes do site. Prefira filmes de até 10 segundos, para não pesar no celular do cliente.

## Colocar um modelo novo

1. Copie um arquivo de `conteudo/modelos` com outro nome, sem espaço nem acento. Esse nome vira o endereço da página dele.
2. Troque `nome`, `pasta`, `ordem`, `cor` e os textos.
   - `cor` é o fundo atrás do site, na galeria e na página dele. Use uma cor do próprio modelo.
   - `resumo` é a linha embaixo do nome. Com até 18 letras, cabe em uma linha só.
3. Em `detalhe`, `seletor` é a parte do modelo que vira a segunda foto no celular, como `#precos`, e `legenda` é o nome dela.
4. Troque ou apague o `filme`.
5. Rode `node vitrine/capas.mjs`.

## Abrir outro ramo

A lanchonete já está na página inicial como "em breve". Para abrir: preencha `conteudo/ramos/lanchonete.json` com os mesmos campos da barbearia, crie os modelos com `"ramo": "lanchonete"` e troque `"em breve"` por `"aberto"`. Com dois ramos abertos, aparece um menu para passar de um para o outro.

## Antes de publicar

- [ ] WhatsApp, preços e `endereco` (o site com `https://`) preenchidos em `conteudo/site.json`.
- [ ] Nome da marca decidido. "Letreiro" é provisório: falta ver se o domínio e o Instagram estão livres.
- [ ] As promessas da página conferidas, principalmente "Só vai para o ar depois do seu ok" e o que entra na mensalidade.
- [ ] `"rascunho": false` em `conteudo/site.json`. Enquanto for `true`, o site pede para o Google não mostrar as páginas.
- [ ] `node vitrine/capas.mjs`, para a imagem do link sair com o nome certo.
- [ ] Publicar só o que está dentro de `publicar`.
