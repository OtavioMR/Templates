# Template 1: Lanchonete Chapa Brasa (Site Vitrine sem pedido online)

Template informativo focado em fotografia de destaque, cardápio organizado por abas de categoria, horário ao vivo (fuso de Brasília) e ação rápida para localização e WhatsApp.

## Como usar para cada cliente

1. Copie esta pasta para o projeto do cliente.
2. Edite `dados.json`: nome da lanchonete, título, endereço, horários, destaques, cardápio completo, história, dúvidas frequentes e contatos.
3. Substitua as fotos em `img/` por fotos reais da lanchonete, mantendo os nomes dos arquivos (ou atualizando os nomes em `dados.json`).
4. Rode no terminal dentro desta pasta:
   ```bash
   node montar.mjs
   ```
   Isso regenera o `index.html` automaticamente.

## Modo demonstração vs. publicação para cliente

- **Para demonstrar:** mantenha `"demonstracao": true`. Os botões sem número cadastrado abrem um aviso explicativo sem disparar ligações ou mensagens para terceiros. Se quiser testar o botão de WhatsApp com o seu próprio número durante uma apresentação, preencha `"whatsapp": "5511999999999"`.
- **Para publicar um cliente:** mude para `"demonstracao": false`. Isso remove o aviso de demonstração, ativa a indexação no Google, injeta os dados estruturados `FastFoodRestaurant` (Schema.org) e oculta botões que não tiverem contato preenchido.

## O que este template faz (e o que NÃO promete)

- **Faz:** apresenta os lanches em destaque, o cardápio completo com filtro por categoria, formas de pagamento, horário ao vivo (aberto ou fechado agora), mapa, botão de copiar endereço e link direto para WhatsApp.
- **Não faz:** não recebe pedido online, não fecha carrinho, não processa pagamento e não reserva mesa. Todo o texto foi escrito para deixar isso transparente ao visitante.

## Sobre as fotos de demonstração

Como a cota do Nano Banana estava temporariamente esgotada no momento da criação, as 9 imagens em `img/` são fotografias reais licenciadas do Unsplash (ver `CREDITOS-FOTOS.txt`) escolhidas com iluminação e direção de arte coerentes. Caso queira gerar fotos exclusivas no Nano Banana depois que a cota renovar, os prompts prontos estão em `fotos-pedido.txt`. No site real do cliente, use sempre fotos reais da lanchonete.
