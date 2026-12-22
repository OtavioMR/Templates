// Gera index.html a partir de dados.json.  Uso: node montar.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const aqui = new URL('./', import.meta.url);
const d = JSON.parse(readFileSync(new URL('dados.json', aqui), 'utf8'));
const demo = d.demonstracao;
const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const real = n => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n);
const decimal = n => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n);
const hora = h => h.replace(/^0/, '').replace(':00', 'h').replace(':', 'h');
const nomesDias = { seg: 'Segunda', ter: 'Terça', qua: 'Quarta', qui: 'Quinta', sex: 'Sexta', sab: 'Sábado', dom: 'Domingo' };
const end = d.endereco;
const enderecoTexto = `${end.rua}, ${end.bairro}, ${end.cidade} - ${end.uf}`;

// Avaliação marcada como "exemplo" só aparece em demonstração: nunca vai para o site de um cliente.
const vale = x => !!x && (demo || !x.exemplo);
const avaliacoes = (d.avaliacoes?.lista ?? []).filter(vale);
const nota = vale(d.avaliacoes?.nota) ? d.avaliacoes.nota : null;
const temAvaliacoes = avaliacoes.length > 0 || !!nota;

// Sem número ou mapa cadastrado, o botão mostra um aviso (na demonstração) ou não aparece.
const link = (tipo, texto, classe) => {
  const url = {
    whatsapp: d.whatsapp && `https://wa.me/${d.whatsapp.replace(/\D/g, '')}`,
    mapa: d.mapa || (!demo && `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d.nome + ', ' + enderecoTexto)}`),
    telefone: d.telefone && `tel:+55${d.telefone.replace(/\D/g, '')}`,
    instagram: d.instagram && `https://www.instagram.com/${d.instagram.replace('@', '')}`,
    avaliacoes: d.avaliacoes?.link,
  }[tipo];
  if (url) return `<a class="${classe}" href="${e(url)}"${tipo === 'telefone' ? '' : ' target="_blank" rel="noopener"'}>${texto}</a>`;
  return demo ? `<button type="button" class="${classe}" data-aviso="${tipo}">${texto}</button>` : '';
};

const foto = (chave, { classe = '', attrs = 'loading="lazy"', alt } = {}) => {
  const f = d.fotos[chave];
  if (!f) throw new Error(`A foto "${chave}" não está em "fotos" no dados.json.`);
  return `<img src="img/${e(f.arquivo)}" width="${f.largura}" height="${f.altura}" alt="${e(alt ?? f.alt)}" style="object-position:${e(f.posicao ?? '50% 50%')}"${classe ? ` class="${classe}"` : ''} ${attrs}>`;
};

const estrela = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m10 1.4 2.55 5.4 5.9.75-4.33 4.08 1.11 5.84L10 14.62l-5.23 2.85 1.11-5.84L1.55 7.55l5.9-.75z"/></svg>';
const estrelas = n => `<span class="estrelas" role="img" aria-label="${n} de 5 estrelas">${[1, 2, 3, 4, 5].map(i => i <= n ? estrela : estrela.replace('<svg ', '<svg class="vazia" ')).join('')}</span>`;

const menu = [['cortes', 'Cortes'], ['precos', 'Preços'], temAvaliacoes && ['avaliacoes', 'Avaliações'], ['casa', 'A casa']].filter(Boolean);
const links = menu.map(([id, texto]) => `<a href="#${id}">${texto}</a>`).join('\n    ');
const contatos = [link('telefone', 'Ligar', 'texto'), link('whatsapp', 'WhatsApp', 'texto'), link('instagram', 'Instagram', 'texto')].filter(Boolean);

const seo = demo ? '<meta name="robots" content="noindex">' : `<script type="application/ld+json">${JSON.stringify({
  '@context': 'https://schema.org', '@type': 'HairSalon', name: d.nome, telephone: d.telefone || undefined,
  address: { '@type': 'PostalAddress', streetAddress: end.rua, addressLocality: end.cidade, addressRegion: end.uf, addressCountry: 'BR' },
  openingHoursSpecification: Object.entries(d.horario).filter(([, h]) => h).map(([k, h]) => ({ '@type': 'OpeningHoursSpecification',
    dayOfWeek: { seg: 'Monday', ter: 'Tuesday', qua: 'Wednesday', qui: 'Thursday', sex: 'Friday', sab: 'Saturday', dom: 'Sunday' }[k], opens: h[0], closes: h[1] })),
}).replace(/</g, '\\u003c')}</script>`;

const exemplos = demo && (avaliacoes.some(a => a.exemplo) || nota?.exemplo);
const secaoAvaliacoes = temAvaliacoes ? `
<section class="avaliacoes" id="avaliacoes" aria-labelledby="t-avaliacoes">
  <div class="topo-secao">
    <h2 id="t-avaliacoes">${e(d.avaliacoes.titulo)}</h2>
    ${nota ? `<div class="nota">
      <p class="media">${decimal(nota.media)}</p>
      <div>${estrelas(Math.round(nota.media))}<p>${nota.total} avaliações no ${e(nota.fonte)}</p>${link('avaliacoes', 'Ler todas', 'texto')}</div>
    </div>` : ''}
  </div>
  <ul>
${avaliacoes.map(a => `    <li>
      ${estrelas(a.estrelas)}
      <blockquote><p>“${e(a.texto)}”</p></blockquote>
      <p class="autor"><b>${e(a.nome)}</b> <span>${e(a.servico)}</span></p>
    </li>`).join('\n')}
  </ul>
  ${exemplos ? '<p class="exemplo">Avaliações fictícias, para demonstração.</p>' : ''}
</section>` : '';

const config = { horario: d.horario };

const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${e(d.nome)} | ${e(d.local)}</title>
<meta name="description" content="${e(d.descricaoGoogle)}">
<meta name="theme-color" content="#0a0a0a">
<meta property="og:title" content="${e(d.nome)}">
<meta property="og:description" content="${e(d.descricaoGoogle)}">
<meta property="og:image" content="img/${e(d.fotos.fachada.arquivo)}">
${seo}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%23ff5a0a'/%3E%3Cpath fill='%23000' d='M5 11h22v10H5zM9 11v5h2v-5zm5 0v3h2v-3zm5 0v5h2v-5z' fill-rule='evenodd'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=swap">
<link rel="stylesheet" href="estilo.css">
</head>
<body>
<a class="pular" href="#conteudo">Pular para o conteúdo</a>

<header class="topo">
  <a class="marca" href="#inicio" translate="no">${e(d.nomeCurto)}<span>barbearia</span></a>
  <nav aria-label="Principal">
    ${links}
  </nav>
  <a class="botao" href="#visite">Como chegar</a>
</header>

<main id="conteudo">
<section class="abertura" id="inicio" aria-labelledby="t-inicio">
  <div class="chamada">
    <p class="situacao" data-situacao>Terça a sábado</p>
    <h1 id="t-inicio"><span>${e(d.abertura.linha1)}</span> <em>${e(d.abertura.linha2)}</em></h1>
    <p class="apoio">${e(d.abertura.texto)}</p>
    <div class="botoes">
      <a class="botao" href="#precos">Ver preços</a>
      <a class="botao contorno" href="#cortes">Ver os cortes</a>
    </div>
  </div>
  ${foto(d.abertura.foto, { attrs: 'fetchpriority="high"' })}
</section>

<ul class="faixa" aria-label="O que fazemos">
${d.faixa.map(f => `  <li>${e(f)}</li>`).join('\n')}
</ul>

<section class="cortes" id="cortes" aria-labelledby="t-cortes">
  <h2 id="t-cortes">${e(d.cortes.titulo)}</h2>
  <ul>
${d.cortes.lista.map(c => `    <li>
      ${foto(c.foto)}
      <h3>${e(c.nome)}</h3>
      <p>${e(c.texto)}</p>
    </li>`).join('\n')}
  </ul>
</section>

<section class="precos" id="precos" aria-labelledby="t-precos">
  <div>
    <h2 id="t-precos">${e(d.precos.titulo)}</h2>
    <p>${e(d.precos.texto)}</p>
    <p class="pagamento">${e(d.pagamento)}</p>
  </div>
  <ul>
${d.precos.lista.map(s => `    <li>
      <h3>${e(s.nome)}</h3>
      <p class="valor">${e(real(s.preco))}</p>
      <p class="detalhe">${e(s.detalhe)}</p>
    </li>`).join('\n')}
  </ul>
</section>

${secaoAvaliacoes}

<section class="casa" id="casa" aria-labelledby="t-casa">
  ${foto(d.casa.foto)}
  <div>
    <h2 id="t-casa">${e(d.casa.titulo)}</h2>
    ${d.casa.textos.map(t => `<p>${e(t)}</p>`).join('\n    ')}
  </div>
</section>

<section class="equipe" aria-labelledby="t-equipe">
  <h2 id="t-equipe">${e(d.equipe.titulo)}</h2>
  <ul>
${d.equipe.lista.map(p => `    <li>
      ${foto(p.foto)}
      <h3>${e(p.nome)}</h3>
      <p>${e(p.sobre)}</p>
    </li>`).join('\n')}
  </ul>
</section>

<section class="visite" id="visite" aria-labelledby="t-visite">
  ${foto('fachada')}
  <div class="visite-dados">
    <div>
      <h2 id="t-visite">${e(d.visite.titulo)}</h2>
      <address>${e(end.rua.replace(/, (\d+)$/, ',\u00a0$1'))}<br>${e(end.bairro)}, ${e(end.cidade)} - ${e(end.uf)}</address>
      <p>${e(end.referencia)}</p>
      <div class="botoes">
        ${link('mapa', 'Abrir no mapa', 'botao')}
        <button type="button" class="botao contorno" id="copiar" data-texto="${e(enderecoTexto)}">Copiar endereço</button>
      </div>
      <p class="copiado" role="status" id="copiado"></p>
      ${contatos.length ? `<div class="contatos">${contatos.join('\n        ')}</div>` : ''}
    </div>
    <table>
      <caption data-situacao>Horários</caption>
      <tbody>
${Object.keys(nomesDias).map(k => `        <tr data-dia="${k}"><th scope="row">${nomesDias[k]}</th><td>${d.horario[k] ? `${hora(d.horario[k][0])} às ${hora(d.horario[k][1])}` : 'Fechado'}</td></tr>`).join('\n')}
      </tbody>
    </table>
  </div>
</section>
</main>

<footer>
  <p class="frase">${e(d.rodape)}</p>
  <div class="rodape-linha">
    <a class="marca" href="#inicio" translate="no">${e(d.nomeCurto)}<span>barbearia</span></a>
    <nav aria-label="Rodapé">
      ${links}
      <a href="#visite">Como chegar</a>
      <a href="#inicio">Voltar ao topo</a>
    </nav>
  </div>
  ${demo ? '<p class="nota-demo">Projeto demonstrativo. A barbearia, as pessoas, o endereço, os preços e as avaliações são fictícios, e as fotos foram geradas por IA.</p>' : ''}
</footer>

${demo ? `<dialog id="aviso" aria-labelledby="aviso-t">
  <h2 id="aviso-t">Site de demonstração</h2>
  <p id="aviso-p"></p>
  <form method="dialog"><button class="botao">Voltar ao site</button></form>
</dialog>` : ''}
<a class="subir escondido" href="#inicio" aria-label="Voltar ao topo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V5M5 12l7-7 7 7"/></svg></a>
<script type="application/json" id="config">${JSON.stringify(config).replace(/</g, '\\u003c')}</script>
<script src="site.js" defer></script>
</body>
</html>
`;
writeFileSync(new URL('index.html', aqui), html);
console.log('index.html pronto:', d.nome);
