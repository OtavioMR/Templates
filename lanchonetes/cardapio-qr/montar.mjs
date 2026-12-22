// Gera index.html do Cardapio Digital de Mesa (QR Code) a partir de dados.json.
// Uso: node montar.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const aqui = new URL('./', import.meta.url);
const d = JSON.parse(readFileSync(new URL('dados.json', aqui), 'utf8'));

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;'
}[c]));

const real = n => new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: Number.isInteger(n) ? 0 : 2
}).format(n);

const catalogo = [];
d.categorias.forEach(cat => {
  cat.itens.forEach(item => {
    catalogo.push({ id: item.id, nome: item.nome, preco: item.preco, categoria: cat.nome });
  });
});

const abasHtml = [
  `<button type="button" role="tab" aria-selected="true" data-cat="todos">Todos</button>`,
  ...d.categorias.map(c => `<button type="button" role="tab" aria-selected="false" data-cat="${esc(c.id)}">${esc(c.nome)}</button>`)
].join('\n        ');

const destaquesHtml = d.destaquesMesa.map(item => `
        <article class="destaque-mesa">
          <div class="moldura-destaque">
            <img src="img/${esc(item.foto)}" width="${item.largura}" height="${item.altura}" loading="lazy" alt="${esc(item.alt)}">
          </div>
          <div class="destaque-corpo">
            <h3>${esc(item.nome)}</h3>
            <p class="texto-aux">${esc(item.detalhe)}</p>
            <div class="destaque-rodape">
              <span class="preco">${esc(real(item.preco))}</span>
              <div class="controle-qtd" data-controle="${esc(item.id)}">
                <button type="button" class="btn-anotar" data-acao="mais" data-id="${esc(item.id)}" aria-label="Anotar ${esc(item.nome)}">+ Anotar</button>
              </div>
            </div>
          </div>
        </article>`).join('\n');

const categoriasHtml = d.categorias.map(cat => `
      <section class="bloco-categoria" id="cat-${esc(cat.id)}" data-bloco="${esc(cat.id)}" aria-labelledby="h-${esc(cat.id)}">
        <h2 id="h-${esc(cat.id)}">${esc(cat.nome)}</h2>
        <ul class="lista-itens">
${cat.itens.map(item => `          <li class="item-menu${item.foto ? ' com-foto' : ''}" data-item-id="${esc(item.id)}" data-veg="${item.vegetariano ? '1' : '0'}" data-busca="${esc(`${item.nome} ${item.detalhe} ${cat.nome} ${item.nota || ''}`.toLowerCase())}">
            ${item.foto ? `<div class="thumb-item"><img src="img/${esc(item.foto)}" width="240" height="240" loading="lazy" alt="${esc(item.nome)}"></div>` : ''}
            <div class="info-item">
              <div class="linha-titulo">
                <h3>${esc(item.nome)}</h3>
                <span class="preco">${esc(real(item.preco))}</span>
              </div>
              <p class="texto-aux">${esc(item.detalhe)}</p>
              <div class="linha-rodape">
                <span class="nota-item texto-aux">${esc(item.nota || '')}</span>
                <div class="controle-qtd" data-controle="${esc(item.id)}">
                  <button type="button" class="btn-anotar" data-acao="mais" data-id="${esc(item.id)}" aria-label="Anotar ${esc(item.nome)}">+ Anotar</button>
                </div>
              </div>
            </div>
          </li>`).join('\n')}
        </ul>
      </section>`).join('\n');

const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(d.nome)} | ${esc(d.subtitulo)}</title>
<meta name="description" content="Cardápio digital de mesa da ${esc(d.nome)}. Consulte pratos, preços, bebidas e monte sua lista de apoio na mesa.">
<meta name="theme-color" content="#0C3B47">
${d.demonstracao ? '<meta name="robots" content="noindex">' : ''}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%230C3B47'/%3E%3Ccircle cx='16' cy='16' r='8' fill='%23E55A0A'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Outfit:wght@700;800&display=swap">
<link rel="stylesheet" href="estilo.css">
</head>
<body>
<a class="pular" href="#conteudo">Ir para o cardápio</a>

<header class="topo-mesa">
  <div class="topo-interno">
    <div class="identidade">
      <h1 translate="no">${esc(d.nome)}</h1>
      <p class="texto-aux">${esc(d.subtitulo)} • ${esc(d.avisoCozinha)}</p>
    </div>
    <div class="topo-acoes">
      <button type="button" class="btn-info" id="abrir-info">Info da casa</button>
    </div>
  </div>
</header>

<div class="barra-filtros">
  <div class="filtros-interno">
    <div class="linha-busca">
      <label class="sr-only" for="busca-mesa">Buscar no cardápio</label>
      <input type="search" id="busca-mesa" placeholder="Buscar lanche, suco, batata..." autocomplete="off">
      <label class="filtro-veg">
        <input type="checkbox" id="so-veg">
        <span>Sem carne</span>
      </label>
    </div>
    <div class="abas-mesa" role="tablist" aria-label="Categorias do cardápio">
      ${abasHtml}
    </div>
  </div>
  <div class="progresso-leitura" aria-hidden="true"><span id="progresso-barra"></span></div>
</div>

<main id="conteudo" tabindex="-1">

  <section class="faixa-destaques" id="destaques-mesa" aria-labelledby="h-destaques">
    <div class="cabecalho-faixa">
      <h2 id="h-destaques">Mais pedidos na mesa</h2>
      <p class="texto-aux">Toque em "+ Anotar" para montar a lista da sua mesa e somar a conta.</p>
    </div>
    <div class="trilho-destaques">
${destaquesHtml}
    </div>
  </section>

  <div class="corpo-cardapio" id="corpo-cardapio">
${categoriasHtml}
    <div class="vazio" id="sem-resultados" hidden>
      <p>Nenhum item encontrado com esse filtro.</p>
      <button type="button" class="btn-limpar" id="limpar-filtros">Mostrar todo o cardápio</button>
    </div>
  </div>

</main>

<footer class="rodape-mesa">
  <p class="texto-aux">${esc(d.avisoLista)}</p>
  <div class="rodape-links">
    ${d.sitePrincipal ? `<a href="${esc(d.sitePrincipal)}">Voltar para o site completo</a>` : ''}
    <a href="placa-mesa.html">Modelo de placa QR Code para imprimir</a>
  </div>
  ${d.demonstracao ? '<p class="nota texto-aux">Cardápio demonstrativo com estabelecimento, preços e fotos ilustrativas.</p>' : ''}
</footer>

<div class="barra-lista" id="barra-lista" hidden>
  <div class="barra-lista-interno">
    <div class="resumo-curto">
      <strong id="resumo-qtd">0 itens</strong>
      <span id="resumo-total">R$ 0</span>
    </div>
    <button type="button" class="btn-ver-lista" id="abrir-lista">Ver lista da mesa</button>
  </div>
</div>

<button type="button" class="voltar-topo" id="voltar-topo" aria-label="Voltar ao topo" title="Voltar ao topo">
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>
</button>

<dialog id="modal-lista" aria-labelledby="t-lista">
  <div class="modal-topo">
    <h2 id="t-lista">Lista da mesa</h2>
    <button type="button" class="btn-fechar" data-fechar="modal-lista">Fechar</button>
  </div>
  <p class="texto-aux aviso-modal">${esc(d.avisoLista)}</p>
  <ul class="lista-escolhidos" id="lista-escolhidos"></ul>

  <div class="divisor-conta">
    <div class="linha-total">
      <span>Total estimado</span>
      <strong id="modal-total">R$ 0</strong>
    </div>
    <div class="dividir-grupo" role="group" aria-label="Dividir total por pessoas">
      <span class="texto-aux">Dividir por:</span>
      <div class="opcoes-dividir">
        <button type="button" data-pessoas="1" aria-pressed="true">1</button>
        <button type="button" data-pessoas="2" aria-pressed="false">2</button>
        <button type="button" data-pessoas="3" aria-pressed="false">3</button>
        <button type="button" data-pessoas="4" aria-pressed="false">4</button>
      </div>
    </div>
    <p class="valor-pessoa" id="valor-pessoa" hidden></p>
  </div>

  <div class="modal-acoes">
    <button type="button" class="btn-secundario" id="copiar-lista">Copiar lista</button>
    <button type="button" class="btn-perigo" id="limpar-lista">Limpar tudo</button>
  </div>
  <p class="status-copia texto-aux" id="status-copia" role="status"></p>
</dialog>

<dialog id="modal-info" aria-labelledby="t-info">
  <div class="modal-topo">
    <h2 id="t-info">${esc(d.nome)}</h2>
    <button type="button" class="btn-fechar" data-fechar="modal-info">Fechar</button>
  </div>
  <dl class="info-lista">
    <dt>Horário da cozinha</dt>
    <dd>${esc(d.avisoCozinha)}</dd>
    <dt>Formas de pagamento</dt>
    <dd>${esc(d.pagamento)}</dd>
    ${d.wifi && d.wifi.rede ? `<dt>Wi-Fi da casa</dt><dd>Rede: <strong>${esc(d.wifi.rede)}</strong> (senha: ${esc(d.wifi.senha)})</dd>` : ''}
    <dt>Restrições alimentares</dt>
    <dd>${esc(d.alergenicos)}</dd>
  </dl>
</dialog>

<script type="application/json" id="catalogo">${JSON.stringify(catalogo)}</script>
<script src="cardapio.js" defer></script>
</body>
</html>
`;

writeFileSync(new URL('index.html', aqui), html, 'utf8');
console.log('Cardápio QR gerado com sucesso para:', d.nome);
