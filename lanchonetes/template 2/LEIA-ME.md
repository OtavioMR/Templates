# Template 2: Lanchonete Esquina 42 (Cardápio Direto + Link para QR Code de Mesa)

Template claro, diurno e de alto giro, pensado para lanchonetes com cardápio variado (X-lanches, prensados, combos, porções e sucos naturais). Traz o cardápio logo após a abertura com busca instantânea por texto e filtro por categoria, além de acesso direto ao **Cardápio Digital de Mesa** na pasta `../cardapio-qr/`.

## Como usar para cada cliente

1. Copie esta pasta para o projeto do cliente.
2. Edite `dados.json`: nome, endereço, horários, categorias do cardápio, combos, sucos, dúvidas e link `linkCardapioQr`.
3. Substitua as imagens em `img/` por fotos reais da lanchonete.
4. Rode no terminal dentro desta pasta:
   ```bash
   node montar.mjs
   ```

## Modo demonstração vs. cliente real

- `"demonstracao": true` — exibe o aviso de demonstração e impede cliques acidentais em contatos vazios.
- `"demonstracao": false` — remove o aviso, libera indexação no Google e injeta Schema.org `FastFoodRestaurant`.

Este template é **Site Vitrine** (informativo): não promete entrega, carrinho nem agendamento online.
