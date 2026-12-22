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
      servesCuisine: 'Lanches, sanduíches prensados, porções e sucos naturais',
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

const abasHtml = [
  `<button type="button" role="tab" aria-selected="true" aria-controls="lista-cardapio" data-categoria="todos">Todos</button>`,
  ...d.cardapio.map(cat =>
    `<button type="button" role="tab" aria-selected="false" aria-controls="lista-cardapio" data-categoria="${esc(cat.categoria)}">${esc(cat.rotulo)}</button>`
  )
].join('\n        ');

const gruposHtml = d.cardapio.map(cat => `
      <div class="grupo-cardapio" data-grupo="${esc(cat.categoria)}">
        <h3>${esc(cat.rotulo)}</h3>
        <ul class="itens-cardapio">
${cat.itens.map(item => `          <li data-busca="${esc(`${item.nome} ${item.detalhe} ${cat.rotulo}`.toLowerCase())}">
            <div class="item-linha">
              <span class="item-nome">${esc(item.nome)}</span>
              <span class="item-preco">${esc(real(item.preco))}</span>
            </div>
            <p class="texto-aux item-detalhe">${esc(item.detalhe)}</p>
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
<meta name="theme-color" content="#0C3B47">
<meta property="og:title" content="${esc(d.nome)}">
<meta property="og:description" content="${esc(d.descricaoGoogle)}">
<meta property="og:image" content="img/x-duplo.jpg">
${seo}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%230C3B47'/%3E%3Ccircle cx='16' cy='16' r='8' fill='%23E55A0A'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Outfit:wght@700;800&display=swap">
<link rel="stylesheet" href="estilo.css">
</head>
<body>
<a class="pular" href="#conteudo">Pular para o conteúdo</a>

<header class="topo" id="topo">
  <a class="marca" href="#inicio" translate="no">${esc(d.nome)}</a>
  <button type="button" class="abre-menu" aria-expanded="false" aria-controls="menu-principal">Menu</button>
  <nav id="menu-principal" aria-label="Principal">
    <a href="#cardapio">Cardápio</a>
    <a href="#combos">Combos</a>
    <a href="#sucos">Sucos</a>
    <a href="#onde">Onde fica</a>
  </nav>
  ${link('whatsapp', 'Chamar no WhatsApp', 'botao botao-petroleo botao-topo')}
  <div class="progresso-leitura" aria-hidden="true"><span id="progresso-barra"></span></div>
</header>

<main id="conteudo" tabindex="-1">

  <section class="abertura claro" id="inicio" aria-labelledby="t-abertura">
    <div class="abertura-bloco">
      <div class="abertura-texto">
        <h1 id="t-abertura">${esc(d.titulo)}</h1>
        <p>${esc(d.apresentacao)}</p>
        <div class="abertura-acoes">
          <a class="botao botao-laranja" href="#cardapio">Ver cardápio agora</a>
          <p class="situacao texto-aux" id="situacao" hidden></p>
        </div>
      </div>
      <div class="tira-fotos">
${d.tiraAbertura.map((f, i) => `        <figure class="moldura moldura-tira-${i + 1}">
          <img src="img/${esc(f.foto)}" width="${f.largura}" height="${f.altura}" ${i === 0 ? 'fetchpriority="high"' : ''} alt="${esc(f.alt)}">
        </figure>`).join('\n')}
      </div>
    </div>
  </section>

  <section class="cardapio nevoa" id="cardapio" aria-labelledby="t-cardapio">
    <div class="container">
      <div class="cardapio-topo">
        <div>
          <h2 id="t-cardapio">Cardápio direto</h2>
          <p class="texto-aux">Pagamento em ${esc(d.pagamento)}</p>
        </div>
        <div class="busca-wrap">
          <label class="sr-only" for="campo-busca">Buscar no cardápio</label>
          <input type="search" id="campo-busca" placeholder="Buscar lanche, suco ou ingrediente..." autocomplete="off">
        </div>
      </div>

      <div class="abas" role="tablist" aria-label="Categorias do cardápio">
        ${abasHtml}
      </div>

      <div class="folha-cardapio" id="lista-cardapio" role="region" aria-live="polite">
${gruposHtml}
        <div class="vazio-busca" id="vazio-busca" hidden>
          <p>Nenhum item encontrado para essa busca.</p>
          <button type="button" class="link-claro" id="limpar-busca">Limpar busca</button>
        </div>
      </div>

      <div class="faixa-qr">
        <div>
          <h3>Está na mesa da lanchonete?</h3>
          <p class="texto-aux">Abra a versão leve do cardápio digital feito para QR Code de mesa, com filtro rápido e calculadora de conta do grupo.</p>
        </div>
        <a class="botao botao-petroleo" href="${esc(d.linkCardapioQr)}">Abrir cardápio de mesa</a>
      </div>

      <div class="cardapio-aviso">
        <p class="texto-aux">${esc(d.avisoAtendimento)}</p>
        ${link('whatsapp', 'Tirar dúvida no WhatsApp', 'link-claro')}
      </div>
    </div>
  </section>

  <section class="combos petroleo" id="combos" aria-labelledby="t-combos">
    <div class="container">
      <div class="cabecalho-duplo">
        <h2 id="t-combos">Combos que saem todo dia</h2>
        <p>Opções montadas para o almoço ou para dividir à noite, sempre servidas quentes direto da chapa.</p>
      </div>
      <div class="grade-combos">
${d.combosDestaque.map(c => `        <article class="combo-item">
          <div class="moldura moldura-combo">
            <img src="img/${esc(c.foto)}" width="${c.largura}" height="${c.altura}" loading="lazy" alt="${esc(c.alt)}">
          </div>
          <div class="combo-info">
            <div class="item-linha">
              <h3>${esc(c.nome)}</h3>
              <span class="item-preco preco-claro">${esc(real(c.preco))}</span>
            </div>
            <p class="texto-aux">${esc(c.detalhe)}</p>
          </div>
        </article>`).join('\n')}
      </div>
    </div>
  </section>

  <section class="balcao claro" id="balcao" aria-labelledby="t-balcao">
    <div class="container grade-balcao">
      <figure class="moldura moldura-balcao">
        <img src="img/combo-almoco.jpg" width="1400" height="1189" loading="lazy" alt="${esc(d.descricaoFotos.balcao)}">
      </figure>
      <div class="balcao-texto">
        <h2 id="t-balcao">${esc(d.balcao.titulo)}</h2>
        ${d.balcao.textos.map(t => `<p>${esc(t)}</p>`).join('\n        ')}
      </div>
    </div>
  </section>

  <section class="sucos nevoa" id="sucos" aria-labelledby="t-sucos">
    <div class="container grade-sucos">
      <div class="sucos-texto">
        <h2 id="t-sucos">${esc(d.sucos.titulo)}</h2>
        <p>${esc(d.sucos.texto)}</p>
        <ul class="lista-sucos">
${d.sucos.combinacoes.map(s => `          <li>
            <span>${esc(s.nome)}</span>
            <span class="item-preco">${esc(real(s.preco))}</span>
          </li>`).join('\n')}
        </ul>
      </div>
      <figure class="moldura moldura-suco">
        <img src="img/suco-laranja.jpg" width="1200" height="1800" loading="lazy" alt="${esc(d.descricaoFotos.suco)}">
      </figure>
    </div>
  </section>

  <section class="porcoes claro" id="porcoes" aria-labelledby="t-porcoes">
    <div class="container">
      <div class="cabecalho-duplo">
        <h2 id="t-porcoes">Porções para a mesa</h2>
        <p>Fritas na hora em óleo limpo para acompanhar o lanche ou dividir entre amigos.</p>
      </div>
      <div class="grade-porcoes">
${d.porcoesDestaque.map(p => `        <figure class="porcao-item">
          <div class="moldura moldura-porcao">
            <img src="img/${esc(p.foto)}" width="${p.largura}" height="${p.altura}" loading="lazy" alt="${esc(p.alt)}">
          </div>
          <figcaption>
            <div class="item-linha">
              <h3>${esc(p.nome)}</h3>
              <span class="item-preco">${esc(real(p.preco))}</span>
            </div>
            <p class="texto-aux">${esc(p.detalhe)}</p>
          </figcaption>
        </figure>`).join('\n')}
      </div>
    </div>
  </section>

  <section class="duvidas nevoa" id="duvidas" aria-labelledby="t-duvidas">
    <div class="container grade-duvidas">
      <div>
        <h2 id="t-duvidas">Antes de vir</h2>
        <p class="texto-aux">Respostas diretas sobre atendimento presencial, cardápio na mesa e formas de pagamento.</p>
      </div>
      <div class="duvidas-lista">
${d.perguntas.map(q => `        <details>
          <summary>${esc(q.p)}</summary>
          <p>${esc(q.r)}</p>
        </details>`).join('\n')}
      </div>
    </div>
  </section>

  <section class="onde petroleo" id="onde" aria-labelledby="t-onde">
    <div class="container grade-onde-topo">
      <div class="onde-endereco">
        <h2 id="t-onde">${esc(end.rua)}</h2>
        <p>${esc(end.bairro)}, ${esc(end.cidade)}. ${esc(end.referencia)}</p>
        <div class="acoes-onde">
          ${link('mapa', 'Abrir no mapa', 'botao botao-laranja')}
          <button type="button" class="link-escuro" id="copiar" data-texto="${esc(enderecoTexto)}">Copiar endereço</button>
        </div>
        <p class="copiado texto-aux" role="status" id="copiado"></p>

        <div class="onde-blocos">
          <div>
            <h3>Horário de funcionamento</h3>
            <table>
              <tbody>
${Object.keys(nomesDias).map(k => `                <tr data-dia="${k}"><th scope="row">${nomesDias[k]}</th><td>${d.horario[k] ? `${hora(d.horario[k][0])} às ${hora(d.horario[k][1])}` : 'Fechado'}</td></tr>`).join('\n')}
              </tbody>
            </table>
          </div>
          <div>
            <h3>Contato</h3>
            <div class="links-contato">
              ${link('whatsapp', 'WhatsApp', 'link-escuro')}
              ${link('telefone', 'Telefone', 'link-escuro')}
              ${d.instagram ? `<a class="link-escuro" href="https://www.instagram.com/${esc(d.instagram.replace('@', ''))}" target="_blank" rel="noopener">Instagram</a>` : ''}
            </div>
          </div>
        </div>
      </div>

      <figure class="moldura moldura-salao">
        <img src="img/salao-dia.jpg" width="1400" height="1867" alt="${esc(d.descricaoFotos.salao)}">
      </figure>
    </div>
  </section>

</main>

<footer class="rodape petroleo">
  <div class="container">
    <div class="rodape-linha">
      <a class="marca marca-clara" href="#inicio" translate="no">${esc(d.nome)}</a>
      <p class="texto-aux">${esc(end.rua)}, ${esc(end.bairro)} (${esc(end.cidade)}/${esc(end.uf)})</p>
    </div>
    ${d.demonstracao ? '<p class="nota texto-aux">Site demonstrativo. A lanchonete, o endereço e os preços são fictícios, e as fotos são ilustrativas para demonstração.</p>' : ''}
  </div>
</footer>

<div class="barra-movel" id="barra" hidden>
  <a class="botao botao-laranja" href="#cardapio">Cardápio</a>
  ${link('whatsapp', 'WhatsApp', 'botao botao-petroleo')}
</div>

<button type="button" class="voltar-topo" id="voltar-topo" aria-label="Voltar ao topo" title="Voltar ao topo">
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>
</button>

${d.demonstracao ? `<dialog id="aviso" aria-labelledby="aviso-t">
  <h2 id="aviso-t">Site de demonstração</h2>
  <p id="aviso-p"></p>
  <form method="dialog"><button class="botao botao-petroleo">Voltar ao site</button></form>
</dialog>` : ''}

<script type="application/json" id="horario">${JSON.stringify(d.horario)}</script>
<script src="site.js" defer></script>
</body>
</html>
`;

writeFileSync(new URL('index.html', aqui), html, 'utf8');
console.log('index.html gerado com sucesso para:', d.nome);
