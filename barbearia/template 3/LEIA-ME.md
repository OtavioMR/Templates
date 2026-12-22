# Régua Barbearia (template 3)

Site de uma página, estilo urbano: fundo preto, laranja, letras altas sem serifa e fotos em preto e branco. Sem agendamento: a pessoa vê os cortes, os preços, as avaliações e como chegar. A barra do topo acompanha a rolagem e marca a seção atual. O botão de voltar ao topo aparece no canto de baixo depois que a página rola.

## Como trocar os dados

1. Edite o `dados.json` (nome, textos, preços, equipe, avaliações, endereço, horário).
2. Rode `node montar.mjs` para gerar o `index.html`. Não edite o `index.html` direto.
3. Publique a pasta: `index.html`, `estilo.css`, `site.js` e `img/`.

Para mudar a cor da casa, troque `--laranja` no começo do `estilo.css` (e o `%23ff5a0a` do ícone no `montar.mjs`).

## Antes de publicar para um cliente

- Preencha `whatsapp` (só números, com DDI 55), `telefone`, `instagram`, `mapa` e `avaliacoes.link`.
- Troque as avaliações por avaliações reais e apague `"exemplo": true` de cada uma e da nota. Com `demonstracao: false`, o que for exemplo não é publicado.
- Troque as fotos por fotos da barbearia: as atuais foram geradas por IA. Na pasta `img/`, mantenha o nome do arquivo ou atualize `fotos` no `dados.json` (com largura e altura).
- Mude `"demonstracao": true` para `false` e monte de novo.

## Fotos

Nenhum texto, logo ou selo fica em cima das fotos. O campo `posicao` de cada foto diz que parte aparece quando ela é cortada (por exemplo, `"50% 30%"`).
