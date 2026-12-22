# Barbearia Ponto Final (template 4)

Site de uma página, minimalista e com cara de quebrada: branco, preto e uma tinta só (verde-água). A barbearia fica no ponto final do ônibus, e isso virou o menu: um ônibus anda pela linha do topo conforme a página rola e para na seção atual. Sem agendamento: é por ordem de chegada.

- **Qual vai ser?** Seis cortes com foto e preço. "Quero esse" leva até a conta com o corte já marcado.
- **Quanto fica?** A pessoa marca os serviços, a linha é pintada e a soma sai na hora. "Chamar no zap" abre uma mensagem pronta com os serviços e o valor.
- **Quem tá hoje?** Mostra quem está trabalhando no dia, pelos dias de cada barbeiro e pelo horário da casa (sempre no horário de Brasília).
- **Onde desce?** Endereço, mapa, horário e contatos.

A mensagem do zap é só uma conversa: não reserva lugar e não recebe pagamento.

## Como trocar os dados

1. Edite o `dados.json` (nome, textos, serviços, preços, equipe e dias de cada um, endereço, horário).
2. Rode `node montar.mjs` para gerar o `index.html`. Não edite o `index.html` direto.
3. Publique a pasta: `index.html`, `estilo.css`, `site.js` e `img/`.

Para mudar a cor da casa, troque `--tinta` no começo do `estilo.css` (e o `%234fd0b8` do ícone no `montar.mjs`). Use uma cor clara: o texto em cima dela é preto.

Nos preços, `"aPartir": true` mostra "a partir de" e a soma também passa a dizer isso. Na mensagem do zap (`zap.comPedido`), mantenha `{servicos}` e `{conta}`: o site preenche os dois.

## Antes de publicar para um cliente

- Preencha `whatsapp` (só números, com 55 e DDD), `telefone` (com DDD), `instagram`, `mapa` e `site` (o endereço do site, com https). O que ficar vazio não aparece; sem `mapa`, o botão abre uma busca do endereço no Google Maps.
- Troque **todas** as fotos por fotos da barbearia, com autorização de quem aparece. As atuais são de bancos gratuitos e servem só para demonstração (ver `CREDITOS-FOTOS.txt`).
- Mude `"demonstracao": true` para `false` e monte de novo.

## Fotos

Nenhum texto, logo ou selo fica em cima das fotos. Na pasta `img/`, mantenha o nome do arquivo ou atualize `fotos` no `dados.json` (com largura e altura). O campo opcional `posicao` diz que parte aparece quando a foto é cortada (por exemplo, `"50% 30%"`).

- `abertura.webp`: pessoa recortada, **sem fundo** (o `remove.bg` faz isso). O corpo encosta na borda direita e embaixo. `abertura-800.webp` é a mesma foto com 800 px de largura.
- `casas.webp`: a vista do bairro com o céu recortado, também sem fundo. Tem a versão menor, `casas-1200.webp`.
- `compartilhar.jpg`: a imagem que aparece quando o link é mandado no WhatsApp (1200 x 630).
- Os cortes têm alturas diferentes de propósito, como casas numa rua. A altura vem da ordem na lista, não da foto.

As letras (Special Gothic) vêm do Google Fonts e precisam de internet para carregar.
