# Template 2: barbearia clássica com pedido de horário

Branco, preto, vinho e dourado. Diferente do template 1, tem pedido de horário: o cliente escolhe serviço, barbeiro, dia e hora, e a mensagem abre pronta no WhatsApp.

1. Copie esta pasta para cada cliente.
2. Edite `dados.json`: nome, endereço, horários, serviços, equipe e textos.
3. Troque as fotos em `img/`, mantendo os nomes dos arquivos.
4. Rode `node montar.mjs` para gerar o `index.html`.

## O que o pedido de horário faz (e não faz)

- Só oferece horários dentro do expediente, de 30 em 30 minutos.
- **Não** sabe quais horários já estão ocupados e **não** recebe pagamento. A barbearia confirma pela conversa.
- Para reservar de verdade, com agenda, é preciso ligar o site a um sistema de agendamento.

## Antes de publicar um cliente

- Use `"demonstracao": false`.
- Preencha `whatsapp` (com 55 e DDD) e `telefone`.
- Troque todas as fotos por fotos reais, com autorização de quem aparece.

As fontes vêm do Google Fonts, então precisam de internet para carregar.

## Fotos ainda provisórias

Só `hero.jpg` (salão) e `rafael.jpg` são definitivas. `oficio`, `navalha`, `bancada`, `bento`, `lia` e `fachada` são recortes das fotos do template 1, com o azulejo verde neutralizado. `fotos-pedido.txt` é o pedido para gerar essas seis no Nano Banana; depois é preciso convertê-las para JPG em `img/`.
