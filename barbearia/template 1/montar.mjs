// Gera index.html a partir de dados.json.  Uso: node montar.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const aqui = new URL('./', import.meta.url);
const d = JSON.parse(readFileSync(new URL('dados.json', aqui), 'utf8'));
const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const real = n => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n);
const hora = h => h.replace(/^0/, '').replace(':00', 'h').replace(':', 'h');
const nomes = { seg: 'Segunda', ter: 'Terça', qua: 'Quarta', qui: 'Quinta', sex: 'Sexta', sab: 'Sábado', dom: 'Domingo' };
const end = d.endereco;
const enderecoTexto = `${end.rua}, ${end.bairro}, ${end.cidade} - ${end.uf}`;

// Sem número ou mapa cadastrado, o botão mostra um aviso em vez de levar a um contato errado.
const link = (tipo, texto, classe) => {
  const url = {
    whatsapp: d.whatsapp && `https://wa.me/${d.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(d.mensagemWhatsapp)}`,
    mapa: d.mapa || (!d.demonstracao && `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d.nome + ', ' + enderecoTexto)}`),
    telefone: d.telefone && `tel:+55${d.telefone.replace(/\D/g, '')}`,
  }[tipo];
  if (url) return `<a class="${classe}" href="${e(url)}"${tipo === 'telefone' ? '' : ' target="_blank" rel="noopener"'}>${texto}</a>`;
  return d.demonstracao ? `<button type="button" class="${classe}" data-aviso="${tipo}">${texto}</button>` : '';
};
const foto = (n, g, w, h, alt, sizes, extra = 'loading="lazy"') =>
  `<img src="img/${n}-${g}.webp" srcset="img/${n}-640.webp 640w, img/${n}-${g}.webp ${g}w" sizes="${sizes}" width="${w}" height="${h}" alt="${e(alt)}" ${extra}>`;

const seo = d.demonstracao ? '<meta name="robots" content="noindex">' : `<script type="application/ld+json">${JSON.stringify({
  '@context': 'https://schema.org', '@type': 'HairSalon', name: d.nome, telephone: d.telefone || undefined,
  address: { '@type': 'PostalAddress', streetAddress: end.rua, addressLocality: end.cidade, addressRegion: end.uf, addressCountry: 'BR' },
  openingHoursSpecification: Object.entries(d.horario).filter(([, h]) => h).map(([k, h]) => ({ '@type': 'OpeningHoursSpecification',
    dayOfWeek: { seg: 'Monday', ter: 'Tuesday', qua: 'Wednesday', qui: 'Thursday', sex: 'Friday', sab: 'Saturday', dom: 'Sunday' }[k], opens: h[0], closes: h[1] })),
}).replace(/</g, '\\u003c')}</script>`;

const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${e(d.nome)} | ${e(end.bairro)}, ${e(end.cidade)}</title>
<meta name="description" content="${e(d.descricaoGoogle)}">
<meta name="theme-color" content="#17361f">
<meta property="og:title" content="${e(d.nome)}">
<meta property="og:description" content="${e(d.descricaoGoogle)}">
<meta property="og:image" content="img/compartilhar.jpg">
${seo}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cpath fill='%2317361f' d='M0 0h32v32H0z'/%3E%3Cpath fill='%23a9bbaa' d='M0 15h32v2H0zM9 0h2v15H9zM21 17h2v15h-2z'/%3E%3C/svg%3E">
<link rel="stylesheet" href="font.css">
<link rel="stylesheet" href="estilo.css">
</head>
<body>
<a class="pular" href="#conteudo">Pular para o conteúdo</a>

<div class="pagina" id="inicio">
  <header class="topo">
    <a class="marca" href="#inicio" translate="no">${e(d.nome)}</a>
    <nav aria-label="Principal">
      <a href="#precos">Preços</a>
      <a class="so-largo" href="#cortes">Cortes</a>
      <a class="so-largo" href="#equipe">Equipe</a>
      <a href="#onde">Onde fica</a>
    </nav>
  </header>
<main id="conteudo" tabindex="-1">
<div class="abertura">
  <div class="chamada">
    <h1>${e(d.titulo)}</h1>
    <p>${e(d.apresentacao)}</p>
    <div class="botoes">
      <a class="botao claro" href="#precos">Ver preços</a>
      <a class="botao vazado" href="#onde">Como chegar</a>
    </div>
  </div>
  <picture class="cena">
    <source media="(max-width: 820px)" srcset="img/hero-celular.webp" width="780" height="756">
    <img src="img/hero-1344.webp" width="1344" height="756" fetchpriority="high" alt="${e(d.descricaoFotos.abertura)}">
  </picture>
</div>

<section class="chegar" aria-labelledby="t-chegar">
  <div class="chegar-texto">
    <h2 id="t-chegar">${e(d.chegar.titulo)}</h2>
    ${d.chegar.textos.map(t => `<p>${e(t)}</p>`).join('\n    ')}
    <p class="situacao" id="situacao" hidden></p>
    ${link('whatsapp', 'Chamar no WhatsApp', 'botao')}
  </div>
  ${foto('bancada', 1248, 1248, 832, d.descricaoFotos.bancada, '(max-width: 820px) 100vw, 55vw')}
</section>

<section class="precos" id="precos" aria-labelledby="t-precos">
  <div class="precos-topo">
    <h2 id="t-precos">Serviços e preços</h2>
    <p>Pagamento em ${e(d.pagamento)}</p>
  </div>
  <ul class="parede">
${d.servicos.map(s => `    <li><h3>${e(s.nome)}</h3><p class="valor">${e(real(s.preco))}</p><p class="detalhe">${e(s.detalhe)}</p></li>`).join('\n')}
  </ul>
</section>

<section class="cortes" id="cortes" aria-labelledby="t-cortes">
  <div class="cortes-topo">
    <h2 id="t-cortes">Como pedir o seu corte</h2>
    <p>Não sabe o nome? Mostre a foto na cadeira ou repita a frase.</p>
  </div>
  <div class="fotos">
${d.cortes.map(c => `    <figure>${foto(c.foto, 864, 864, 1152, c.alt, '(max-width: 820px) 78vw, 40vw')}<figcaption><h3>${e(c.nome)}</h3><p>${e(c.pedido)}</p></figcaption></figure>`).join('\n')}
  </div>
</section>

<section class="barba" aria-labelledby="t-barba">
  ${foto('barba', 864, 864, 1152, d.descricaoFotos.barba, '(max-width: 820px) 100vw, 50vw')}
  <div>
    <h2 id="t-barba">${e(d.barba.titulo)}</h2>
    ${d.barba.textos.map(t => `<p>${e(t)}</p>`).join('\n    ')}
  </div>
</section>

<section class="equipe" id="equipe" aria-labelledby="t-equipe">
  <h2 id="t-equipe">Quem corta</h2>
  ${foto('equipe', 1248, 1248, 832, d.descricaoFotos.equipe, '(max-width: 820px) 100vw, 90vw')}
  <ul>
${d.equipe.map(p => `    <li><h3>${e(p.nome)}</h3><p>${e(p.sobre)}</p></li>`).join('\n')}
  </ul>
</section>

<section class="duvidas" aria-labelledby="t-duvidas">
  <h2 id="t-duvidas">Antes de vir</h2>
  <div>
${d.perguntas.map(q => `    <details><summary>${e(q.p)}</summary><p>${e(q.r)}</p></details>`).join('\n')}
  </div>
</section>

<section class="onde" id="onde" aria-labelledby="t-onde">
  ${foto('fachada', 1344, 1344, 756, d.descricaoFotos.fachada, '100vw')}
  <div class="onde-dados">
    <div class="lugar">
      <h2 id="t-onde">${e(end.rua)}</h2>
      <p>${e(end.bairro)}, ${e(end.cidade)}. ${e(end.referencia)}</p>
      <div class="botoes">
        ${link('mapa', 'Abrir no mapa', 'botao claro')}
        <button type="button" class="botao vazado" id="copiar" data-texto="${e(enderecoTexto)}">Copiar endereço</button>
      </div>
      <p class="copiado" role="status" id="copiado"></p>
    </div>
    <div class="horas">
      <h3>Horário</h3>
      <table>
        <tbody>
${Object.keys(nomes).map(k => `          <tr data-dia="${k}"><th scope="row">${nomes[k]}</th><td>${d.horario[k] ? `${hora(d.horario[k][0])} às ${hora(d.horario[k][1])}` : 'Fechado'}</td></tr>`).join('\n')}
        </tbody>
      </table>
    </div>
    <div class="contato">
      <h3>Contato</h3>
      ${link('whatsapp', 'WhatsApp', 'texto')}
      ${link('telefone', 'Telefone', 'texto')}
      ${d.instagram ? `<a class="texto" href="https://www.instagram.com/${e(d.instagram.replace('@', ''))}" target="_blank" rel="noopener">Instagram</a>` : ''}
    </div>
  </div>
</section>

</main>
<footer>
  <p translate="no">${e(d.nome)}</p>
  ${d.demonstracao ? '<p>Projeto demonstrativo. A barbearia, as pessoas, o endereço e os preços são fictícios, e as fotos foram geradas por IA.</p>' : ''}
</footer>
</div>

<div class="barra" id="barra" hidden>
  <a class="botao claro" href="#onde">Como chegar</a>
  ${link('whatsapp', 'WhatsApp', 'botao vazado')}
</div>

${d.demonstracao ? `<dialog id="aviso" aria-labelledby="aviso-t">
  <h2 id="aviso-t">Site de demonstração</h2>
  <p id="aviso-p"></p>
  <form method="dialog"><button class="botao">Voltar ao site</button></form>
</dialog>` : ''}
<script type="application/json" id="horario">${JSON.stringify(d.horario)}</script>
<script src="site.js" defer></script>
</body>
</html>
`;
writeFileSync(new URL('index.html', aqui), html);
console.log('index.html pronto:', d.nome);
