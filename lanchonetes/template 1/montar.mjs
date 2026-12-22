// Gera index.html a partir de dados.json. Uso: node montar.mjs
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

const hora = h => {
  if (h === '23:59') return '0h';
  return h.replace(/^0/, '').replace(':00', 'h').replace(':', 'h');
};

const nomesDias = {
  seg: 'Segunda',
  ter: 'Terça',
  qua: 'Quarta',
  qui: 'Quinta',
  sex: 'Sexta',
  sab: 'Sábado',
  dom: 'Domingo'
};

const end = d.endereco;
const enderecoTexto = `${end.rua}, ${end.bairro}, ${end.cidade} - ${end.uf}`;

// Sem número ou link de mapa cadastrado, o botão abre aviso explicativo em modo demonstração.
const link = (tipo, texto, classe) => {
  const url = {
    whatsapp: d.whatsapp && `https://wa.me/${d.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(d.mensagemWhatsapp)}`,
    mapa: d.mapa || (!d.demonstracao && `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d.nome + ', ' + enderecoTexto)}`),
    telefone: d.telefone && `tel:+55${d.telefone.replace(/\D/g, '')}`
  }[tipo];

  if (url) {
    const ext = tipo === 'telefone' ? '' : ' target="_blank" rel="noopener"';
    return `<a class="${classe}" href="${esc(url)}"${ext}>${texto}</a>`;
  }
  return d.demonstracao
    ? `<button type="button" class="${classe}" data-aviso="${tipo}">${texto}</button>`
    : '';
};

const seo = d.demonstracao
  ? '<meta name="robots" content="noindex">'
  : `<script type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'FastFoodRestaurant',
      name: d.nome,
      servesCuisine: 'Hambúrgueres e lanches artesanais',
      telephone: d.telefone || undefined,
      address: {
        '@type': 'PostalAddress',
        streetAddress: end.rua,
        addressLocality: end.cidade,
        addressRegion: end.uf,
        addressCountry: 'BR'
      },
      openingHoursSpecification: Object.entries(d.horario)
        .filter(([, h]) => h)
        .map(([k, h]) => ({
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: {
            seg: 'Monday',
            ter: 'Tuesday',
            qua: 'Wednesday',
            qui: 'Thursday',
            sex: 'Friday',
            sab: 'Saturday',
            dom: 'Sunday'
          }[k],
          opens: h[0],
          closes: h[1]
        }))
    }).replace(/</g, '\\u003c')}</script>`;

const [principal, ...secundarios] = d.destaques;

const abasHtml = [
  `<button type="button" role="tab" id="tab-todos" aria-selected="true" aria-controls="lista-cardapio" data-categoria="todos">Todos</button>`,
  ...d.cardapio.map(cat =>
    `<button type="button" role="tab" id="tab-${esc(cat.categoria)}" aria-selected="false" aria-controls="lista-cardapio" data-categoria="${esc(cat.categoria)}">${esc(cat.rotulo)}</button>`
  )
].join('\n        ');

const gruposCardapioHtml = d.cardapio.map(cat => `
      <div class="grupo-cardapio" data-grupo="${esc(cat.categoria)}">
        <h3>${esc(cat.rotulo)}</h3>
        <ul class="itens-cardapio">
${cat.itens.map(item => `          <li>
            <div class="item-linha">
              <span class="item-nome">${esc(item.nome)}</span>
              <span class="item-preco">${esc(real(item.preco))}</span>
            </div>
            <p class="item-detalhe">${esc(item.detalhe)}</p>
          </li>`).join('\n')}
        </ul>
      </div>`).join('\n');

const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(d.nome)} | ${esc(end.bairro)}, ${esc(end.cidade)}</title>
<meta name="description" content="${esc(d.descricaoGoogle)}">
<meta name="theme-color" content="#141210">
<meta property="og:title" content="${esc(d.nome)}">
<meta property="og:description" content="${esc(d.descricaoGoogle)}">
<meta property="og:image" content="img/hero.jpg">
${seo}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%23141210'/%3E%3Crect x='5' y='8' width='22' height='5' rx='2.5' fill='%23F5B700'/%3E%3Crect x='5' y='15' width='22' height='4' rx='1' fill='%23C82812'/%3E%3Crect x='5' y='21' width='22' height='4' rx='2' fill='%23FFFFFF'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="estilo.css">
</head>
<body>
<a class="pular" href="#conteudo">Pular para o conteúdo</a>

<header class="topo" id="topo">
  <a class="marca" href="#inicio" translate="no">${esc(d.nome)}</a>
  <button type="button" class="abre-menu" aria-expanded="false" aria-controls="menu-principal">Menu</button>
  <nav id="menu-principal" aria-label="Principal">
    <a href="#destaques">Mais pedidos</a>
    <a href="#cardapio">Cardápio</a>
    <a href="#chapa">A chapa</a>
    <a href="#onde">Onde fica</a>
  </nav>
  ${link('whatsapp', 'Chamar no WhatsApp', 'botao botao-topo')}
  <div class="progresso-leitura" aria-hidden="true"><span id="progresso-barra"></span></div>
</header>

<main id="conteudo" tabindex="-1">

  <section class="abertura" id="inicio" aria-labelledby="t-abertura">
    <div class="abertura-cabecalho">
      <h1 id="t-abertura">${esc(d.titulo)}</h1>
      <div class="abertura-rodape">
        <p>${esc(d.apresentacao)}</p>
        <div class="abertura-acao">
          <a class="botao botao-destaque" href="#cardapio">Ver cardápio</a>
          <p class="situacao" id="situacao" hidden></p>
        </div>
      </div>
    </div>
    <figure class="abertura-foto">
      <img src="img/hero.jpg" width="1200" height="800" fetchpriority="high" alt="${esc(d.descricaoFotos.hero)}">
    </figure>
  </section>

  <section class="destaques claro" id="destaques" aria-labelledby="t-destaques">
    <div class="secao-cabecalho">
      <h2 id="t-destaques">Os campeões da chapa</h2>
      <p>Três lanches que saem sem parar no balcão, preparados do zero a cada pedido.</p>
    </div>
    <div class="grade-destaques">
      <article class="destaque-principal">
        <div class="moldura moldura-larga">
          <img src="img/${esc(principal.foto)}" width="${principal.largura}" height="${principal.altura}" loading="lazy" alt="${esc(principal.alt)}">
        </div>
        <div class="destaque-info">
          <div class="item-linha">
            <h3>${esc(principal.nome)}</h3>
            <span class="item-preco">${esc(real(principal.preco))}</span>
          </div>
          <p class="texto-aux">${esc(principal.descricao)}</p>
        </div>
      </article>
      <div class="destaques-coluna">
${secundarios.map(item => `        <article class="destaque-secundario">
          <div class="moldura moldura-media">
            <img src="img/${esc(item.foto)}" width="${item.largura}" height="${item.altura}" loading="lazy" alt="${esc(item.alt)}">
          </div>
          <div class="destaque-info">
            <div class="item-linha">
              <h3>${esc(item.nome)}</h3>
              <span class="item-preco">${esc(real(item.preco))}</span>
            </div>
            <p class="texto-aux">${esc(item.descricao)}</p>
          </div>
        </article>`).join('\n')}
      </div>
    </div>
  </section>

  <section class="cardapio pedra" id="cardapio" aria-labelledby="t-cardapio">
    <div class="cardapio-cabecalho">
      <div>
        <h2 id="t-cardapio">Cardápio completo</h2>
        <p>Pagamento em ${esc(d.pagamento)}</p>
      </div>
      <div class="abas" role="tablist" aria-label="Categorias do cardápio">
        ${abasHtml}
      </div>
    </div>

    <div class="folha-cardapio" id="lista-cardapio" role="region" aria-live="polite">
${gruposCardapioHtml}
    </div>

    <div class="cardapio-aviso">
      <p>${esc(d.avisoAtendimento)}</p>
      ${link('whatsapp', 'Chamar no WhatsApp', 'botao botao-escuro')}
    </div>
  </section>

  <section class="chapa brasa" id="chapa" aria-labelledby="t-chapa">
    <div class="chapa-texto">
      <h2 id="t-chapa">${esc(d.oficio.titulo)}</h2>
      ${d.oficio.textos.map(t => `<p>${esc(t)}</p>`).join('\n      ')}
    </div>
    <figure class="moldura moldura-chapa">
      <img src="img/chapa.jpg" width="1200" height="800" loading="lazy" alt="${esc(d.descricaoFotos.chapa)}">
    </figure>
  </section>

  <section class="acompanhamentos escuro" id="acompanhamentos" aria-labelledby="t-acompanhamentos">
    <div class="secao-cabecalho">
      <h2 id="t-acompanhamentos">${esc(d.acompanhamentos.titulo)}</h2>
      <p>${esc(d.acompanhamentos.texto)}</p>
    </div>
    <div class="grade-acompanhamentos">
${d.acompanhamentos.itens.map((item, idx) => `      <figure class="acompanhamento-item ${idx === 0 ? 'acompanhamento-largo' : 'acompanhamento-alto'}">
        <div class="moldura ${idx === 0 ? 'moldura-larga' : 'moldura-alta'}">
          <img src="img/${esc(item.foto)}" width="${item.largura}" height="${item.altura}" loading="lazy" alt="${esc(item.alt)}">
        </div>
        <figcaption>
          <div class="item-linha">
            <h3>${esc(item.nome)}</h3>
            <span class="item-preco preco-claro">${esc(real(item.preco))}</span>
          </div>
          <p class="texto-aux">${esc(item.detalhe)}</p>
        </figcaption>
      </figure>`).join('\n')}
    </div>
  </section>

  <section class="casa claro" id="casa" aria-labelledby="t-casa">
    <figure class="casa-foto">
      <div class="moldura moldura-retrato">
        <img src="img/equipe.jpg" width="1200" height="1800" loading="lazy" alt="${esc(d.descricaoFotos.equipe)}">
      </div>
      <figcaption class="texto-aux">${esc(d.historia.legenda)}</figcaption>
    </figure>
    <div class="casa-texto">
      <h2 id="t-casa">${esc(d.historia.titulo)}</h2>
      ${d.historia.textos.map(t => `<p>${esc(t)}</p>`).join('\n      ')}
    </div>
  </section>

  <section class="duvidas pedra" id="duvidas" aria-labelledby="t-duvidas">
    <div class="duvidas-topo">
      <h2 id="t-duvidas">Antes de vir</h2>
      <p>Informações diretas sobre atendimento presencial, reservas e pagamentos.</p>
    </div>
    <div class="duvidas-lista">
${d.perguntas.map(q => `      <details>
        <summary>${esc(q.p)}</summary>
        <p>${esc(q.r)}</p>
      </details>`).join('\n')}
    </div>
  </section>

  <section class="onde escuro" id="onde" aria-labelledby="t-onde">
    <figure class="salao-foto">
      <img src="img/salao.jpg" width="1400" height="933" loading="lazy" alt="${esc(d.descricaoFotos.salao)}">
    </figure>
    <div class="onde-grade">
      <div class="onde-endereco">
        <h2 id="t-onde">${esc(end.rua)}</h2>
        <p>${esc(end.bairro)}, ${esc(end.cidade)}. ${esc(end.referencia)}</p>
        <div class="acoes-onde">
          ${link('mapa', 'Abrir no mapa', 'botao botao-destaque')}
          <button type="button" class="link-util" id="copiar" data-texto="${esc(enderecoTexto)}">Copiar endereço</button>
        </div>
        <p class="copiado texto-aux" role="status" id="copiado"></p>
      </div>
      <div class="onde-horario">
        <h3>Horário de funcionamento</h3>
        <table>
          <tbody>
${Object.keys(nomesDias).map(k => `            <tr data-dia="${k}"><th scope="row">${nomesDias[k]}</th><td>${d.horario[k] ? `${hora(d.horario[k][0])} às ${hora(d.horario[k][1])}` : 'Fechado'}</td></tr>`).join('\n')}
          </tbody>
        </table>
      </div>
      <div class="onde-contato">
        <h3>Contato</h3>
        <div class="links-contato">
          ${link('whatsapp', 'WhatsApp', 'link-util')}
          ${link('telefone', 'Telefone', 'link-util')}
          ${d.instagram ? `<a class="link-util" href="https://www.instagram.com/${esc(d.instagram.replace('@', ''))}" target="_blank" rel="noopener">Instagram</a>` : ''}
        </div>
      </div>
    </div>
  </section>

</main>

<footer class="rodape escuro">
  <div class="rodape-linha">
    <a class="marca" href="#inicio" translate="no">${esc(d.nome)}</a>
    <p class="texto-aux">${esc(end.rua)}, ${esc(end.bairro)} (${esc(end.cidade)}/${esc(end.uf)})</p>
  </div>
  ${d.demonstracao ? '<p class="nota texto-aux">Site demonstrativo. A lanchonete, os nomes, o endereço e os preços são fictícios, e as fotos são ilustrativas para demonstração.</p>' : ''}
</footer>

<div class="barra-movel" id="barra" hidden>
  <a class="botao botao-destaque" href="#onde">Como chegar</a>
  ${link('whatsapp', 'WhatsApp', 'botao botao-vazado')}
</div>

<button type="button" class="voltar-topo" id="voltar-topo" aria-label="Voltar ao topo" title="Voltar ao topo">
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>
</button>

${d.demonstracao ? `<dialog id="aviso" aria-labelledby="aviso-t">
  <h2 id="aviso-t">Site de demonstração</h2>
  <p id="aviso-p"></p>
  <form method="dialog"><button class="botao botao-escuro">Voltar ao site</button></form>
</dialog>` : ''}

<script type="application/json" id="horario">${JSON.stringify(d.horario)}</script>
<script src="site.js" defer></script>
</body>
</html>
`;

writeFileSync(new URL('index.html', aqui), html, 'utf8');
console.log('index.html gerado com sucesso para:', d.nome);
