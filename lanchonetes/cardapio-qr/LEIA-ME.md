# Cardápio Digital de Mesa (QR Code)

Pasta independente pensada especificamente para o cliente que **já está sentado na lanchonete ou restaurante** e escaneia o QR Code da mesa pelo celular.

## O que este cardápio entrega

- **Abertura imediata sem banner de propaganda:** vai direto para a busca, filtro "Sem carne", categorias roláveis com um dedo e pratos mais pedidos da mesa.
- **Lista de apoio + Calculadora de conta da mesa:** o cliente (ou grupo de amigos) toca em **"+ Anotar"**, acompanha o valor total em tempo real, pode dividir a conta por 2, 3 ou 4 pessoas e mostrar a lista pronta ao garçom ou no balcão.
- **Transparência total:** deixa claro na interface que a lista é apenas de apoio e **não envia pedido automático nem cobra pelo celular**.
- **Info da casa em 1 toque:** modal discreto com horário da cozinha, formas de pagamento, Wi-Fi da casa e aviso de alergênicos.
- **Placa de mesa pronta para imprimir (`placa-mesa.html`):** modelo tamanho A6 onde você informa o nome da casa, número da mesa, carrega a imagem do QR Code do link publicado (gerada no próprio Chrome ou qualquer gerador de QR) e imprime direto.

## Como personalizar para cada cliente

1. Copie esta pasta (ou hospede em `/cardapio/` junto do site do cliente).
2. Edite `dados.json` com nome, categorias, preços, Wi-Fi e horário da cozinha.
3. Troque as fotos em `img/` por fotos reais dos pratos.
4. Rode no terminal:
   ```bash
   node montar.mjs
   ```
5. Publique o cardápio, gere o QR Code da URL final e use `placa-mesa.html` para imprimir as placas das mesas.
