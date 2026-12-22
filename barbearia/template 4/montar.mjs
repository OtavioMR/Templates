// Gera index.html a partir de dados.json.  Uso: node montar.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const aqui = new URL('./', import.meta.url);
const d = JSON.parse(readFileSync(new URL('dados.json', aqui), 'utf8'));
const demo = d.demonstracao;
const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const real = n => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n);
const hora = h => h.replace(/^0/, '').replace(':00', 'h').replace(':', 'h');
const semana = { seg: 'Segunda', ter: 'Terça', qua: 'Quarta', qui: 'Quinta', sex: 'Sexta', sab: 'Sábado', dom: 'Domingo' };
const diasEn = { seg: 'Monday', ter: 'Tuesday', qua: 'Wednesday', qui: 'Thursday', sex: 'Friday', sab: 'Saturday', dom: 'Sunday' };
const ordem = Object.keys(semana);
const end = d.endereco;
const enderecoTexto = `${end.rua}, ${end.bairro}, ${end.cidade} - ${end.uf}`;
const zapUrl = d.whatsapp && `https://wa.me/${d.whatsapp.replace(/\D/g, '')}`;

const servicos = Object.fromEntries(d.precos.lista.map(s => [s.id, s]));
const valor = s => `${s.aPartir ? '<small>a partir de</small> ' : ''}${e(real(s.preco))}`;

// "Terça a sábado" quando os dias são seguidos; "Terça, quarta e sexta" quando não são.
const porExtenso = lista => {
  const i = ordem.map((k, n) => lista.includes(k) ? n : -1).filter(n => n >= 0);
  const nomes = i.map((n, pos) => pos ? semana[ordem[n]].toLowerCase() : semana[ordem[n]]);
  const seguidos = i.length > 2 && i.at(-1) - i[0] === i.length - 1;
  return seguidos ? `${nomes[0]} a ${nomes.at(-1)}` : new Intl.ListFormat('pt-BR').format(nomes);
};

// Sem número ou mapa cadastrado, o botão mostra um aviso (na demonstração) ou não aparece (no site do cliente).
const link = (tipo, texto, classe) => {
  const url = {
    whatsapp: zapUrl && `${zapUrl}?text=${encodeURIComponent(d.zap.semPedido)}`,
    mapa: d.mapa || (!demo && `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d.nome + ', ' + enderecoTexto)}`),
    telefone: d.telefone && `tel:+55${d.telefone.replace(/\D/g, '')}`,
    instagram: d.instagram && `https://www.instagram.com/${d.instagram.replace('@', '')}`,
  }[tipo];
  const zap = tipo === 'whatsapp' ? ' data-zap' : '';
  if (url) return `<a class="${classe}" href="${e(url)}"${zap}${tipo === 'telefone' ? '' : ' target="_blank" rel="noopener"'}>${texto}</a>`;
  return demo ? `<button type="button" class="${classe}"${zap || ` data-aviso="${tipo}"`}>${texto}</button>` : '';
};

const foto = (chave, { attrs = 'loading="lazy"', sizes, classe } = {}) => {
  const f = d.fotos[chave];
  if (!f) throw new Error(`A foto "${chave}" não está em "fotos" no dados.json.`);
  const varias = f.menor ? ` srcset="img/${e(f.menor.arquivo)} ${f.menor.largura}w, img/${e(f.arquivo)} ${f.largura}w" sizes="${sizes ?? '100vw'}"` : '';
  return `<img${classe ? ` class="${classe}"` : ''} src="img/${e(f.arquivo)}"${varias} width="${f.largura}" height="${f.altura}" alt="${e(f.alt)}"${f.posicao ? ` style="object-position:${e(f.posicao)}"` : ''} ${attrs}>`;
};

// Paradas da linha de ônibus do topo: cada seção é um ponto, a última é o ponto final.
const paradas = [['cortes', 'Cortes'], ['precos', 'Preços'], ['equipe', 'Equipe'], ['visite', 'Como chegar']];
const contatos = [link('telefone', 'Ligar', 'texto'), link('whatsapp', 'WhatsApp', 'texto'), link('instagram', 'Instagram', 'texto')].filter(Boolean);
const abertos = porExtenso(ordem.filter(k => d.horario[k]));

const absoluto = caminho => d.site ? new URL(caminho, d.site.replace(/\/?$/, '/')).href : caminho;
const seo = demo ? '<meta name="robots" content="noindex">' : `${d.site ? `<link rel="canonical" href="${e(absoluto(''))}">\n` : ''}<script type="application/ld+json">${JSON.stringify({
  '@context': 'https://schema.org', '@type': 'HairSalon', name: d.nome, url: d.site || undefined, telephone: d.telefone ? `+55${d.telefone.replace(/\D/g, '')}` : undefined, image: d.site ? absoluto('img/compartilhar.jpg') : undefined,
  address: { '@type': 'PostalAddress', streetAddress: end.rua, addressLocality: end.cidade, addressRegion: end.uf, addressCountry: 'BR' },
  openingHoursSpecification: ordem.filter(k => d.horario[k]).map(k => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: diasEn[k], opens: d.horario[k][0], closes: d.horario[k][1] })),
}).replace(/</g, '\\u003c')}</script>`;

const config = {
  horario: d.horario,
  servicos: Object.fromEntries(d.precos.lista.map(s => [s.id, { nome: s.nome, preco: s.preco, aPartir: !!s.aPartir }])),
  zap: { url: zapUrl || '', semPedido: d.zap.semPedido, comPedido: d.zap.comPedido },
  vazio: d.precos.vazio,
};

const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${e(d.nome)} | ${e(d.local)}</title>
<meta name="description" content="${e(d.descricaoGoogle)}">
<meta name="theme-color" content="#ffffff">
<meta property="og:type" content="website">
<meta property="og:title" content="${e(d.nome)}">
<meta property="og:description" content="${e(d.descricaoGoogle)}">
<meta property="og:image" content="${e(absoluto('img/compartilhar.jpg'))}">
${seo}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='12.5' fill='%234fd0b8' stroke='%23000' stroke-width='6'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Special+Gothic+Expanded+One&family=Special+Gothic:wght@400..700&display=swap">
<link rel="stylesheet" href="estilo.css">
</head>
<body>
<a class="pular" href="#conteudo">Pular para o conteúdo</a>

<header class="topo" id="topo">
  <a class="marca" href="#inicio" translate="no">${e(d.nomeCurto)}<i aria-hidden="true"></i></a>
  <nav class="linha" aria-label="Principal">
    ${paradas.map(([id, texto]) => `<a href="#${id}"><span>${texto}</span></a>`).join('\n    ')}
    <svg class="onibus" viewBox="0 0 80 40" aria-hidden="true"><path class="lata" d="M2 8a6 6 0 0 1 6-6h62a6 6 0 0 1 5.8 4.4L78 15v15a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3z"/><path class="vidro" d="M9 9h11v9H9zM24 9h11v9H24zM39 9h11v9H39zM54 9h15.5l2.5 9H54z"/><circle cx="20" cy="33" r="6.5"/><circle cx="59" cy="33" r="6.5"/></svg>
  </nav>
  <a class="subir escondido" href="#inicio" aria-label="Voltar ao topo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V5M5 12l7-7 7 7"/></svg></a>
  ${link('whatsapp', e(d.zap.botao), 'botao pintado')}
</header>

<main id="conteudo">
<section class="abertura" id="inicio" aria-labelledby="t-inicio">
  <h1 id="t-inicio"><span>${e(d.abertura.linha1)}</span> <span>${e(d.abertura.linha2)}</span></h1>
  <div class="detalhes">
    <p class="apoio">${e(d.abertura.texto)}</p>
    <div class="botoes">
      <a class="botao" href="#cortes">Ver os cortes</a>
      <a class="botao vazado" href="#visite">Como chegar</a>
    </div>
    <p class="situacao" data-situacao><span>Aberto de ${e(abertos.toLowerCase())}</span></p>
  </div>
  ${foto(d.abertura.foto, { attrs: 'fetchpriority="high"', sizes: '(min-width: 51.25rem) 34rem, (min-width: 34rem) 30rem, 88vw' })}
</section>

<section class="cortes" id="cortes" aria-labelledby="t-cortes">
  <h2 id="t-cortes">${e(d.cortes.titulo)}</h2>
  <ul>
${d.cortes.lista.map(c => {
    const s = servicos[c.servico];
    if (!s) throw new Error(`O serviço "${c.servico}" não está em "precos" no dados.json.`);
    return `    <li>
      ${foto(c.foto)}
      <h3>${e(s.nome)}</h3>
      <p class="valor">${valor(s)}</p>
      <a class="texto" href="#precos" data-quero="${e(s.id)}" aria-label="${e(d.cortes.botao)}: ${e(s.nome)}"><span>${e(d.cortes.botao)}</span></a>
    </li>`;
  }).join('\n')}
  </ul>
</section>

<section class="precos" id="precos" aria-labelledby="t-precos">
  <form id="conta">
    <div class="chamada">
      <h2 id="t-precos">${e(d.precos.titulo)}</h2>
      <p>${e(d.precos.texto)}</p>
      <p class="pagamento">${e(d.precos.pagamento)}</p>
    </div>
    <fieldset>
      <legend class="so-leitor">Serviços</legend>
${d.precos.lista.map(s => `      <label><input type="checkbox" name="servico" value="${e(s.id)}" autocomplete="off"><span class="nome">${e(s.nome)}</span><span class="detalhe">${e(s.detalhe)}</span><span class="valor">${valor(s)}</span></label>`).join('\n')}
    </fieldset>
    <div class="soma vazia" id="soma">
      <div role="status"><p class="total" id="total">${e(d.precos.vazio)}</p><p class="itens" id="itens"></p></div>
      ${link('whatsapp', e(d.zap.botao), 'botao pintado') || link('telefone', 'Ligar', 'botao pintado')}
    </div>
  </form>
</section>

<section class="equipe" id="equipe" aria-labelledby="t-equipe">
  <h2 id="t-equipe">${e(d.equipe.titulo)}</h2>
  <ul>
${d.equipe.lista.map(p => `    <li data-dias="${p.dias.join(' ')}">
      ${foto(p.foto)}
      <div>
        <h3>${e(p.nome)}</h3>
        <p>${e(p.sobre)}</p>
        <p class="situacao" data-turno><span>${e(porExtenso(p.dias))}</span></p>
        <p class="so-leitor">Trabalha: ${e(porExtenso(p.dias).toLowerCase())}.</p>
        <div class="semana" aria-hidden="true">${ordem.map(k => `<i data-dia="${k}"${p.dias.includes(k) ? ' class="vai"' : ''}>${semana[k][0]}</i>`).join('')}</div>
      </div>
    </li>`).join('\n')}
  </ul>
</section>

<section class="historia" aria-labelledby="t-historia">
  <h2 id="t-historia">${e(d.historia.titulo)}</h2>
${['antes', 'hoje'].map(k => `  <figure class="${k}">
    ${foto(d.historia[k].foto)}
    <figcaption><b>${e(d.historia[k].legenda)}</b> ${e(d.historia[k].texto)}</figcaption>
  </figure>`).join('\n')}
</section>

<section class="visite" id="visite" aria-labelledby="t-visite">
  <div>
    <h2 id="t-visite">${e(d.visite.titulo)}</h2>
    <p class="resposta">${e(d.visite.resposta)}</p>
    <p>${e(d.visite.texto)}</p>
    <address>${e(end.rua.replace(/, (\d+)$/, ',\u00a0$1'))}<br>${e(end.bairro)}, ${e(end.cidade)} - ${e(end.uf)}</address>
    <div class="botoes">
      ${link('mapa', 'Abrir no mapa', 'botao')}
      <button type="button" class="botao vazado" id="copiar" data-texto="${e(enderecoTexto)}">Copiar endereço</button>
    </div>
    <p class="copiado" role="status" id="copiado"></p>
  </div>
  <div>
    <table>
      <caption><span class="situacao" data-situacao><span>Horários</span></span></caption>
      <tbody>
${ordem.map(k => `        <tr data-dia="${k}"><th scope="row">${semana[k]}</th><td>${d.horario[k] ? `${hora(d.horario[k][0])} às ${hora(d.horario[k][1])}` : 'Fechado'}</td></tr>`).join('\n')}
      </tbody>
    </table>
    ${contatos.length ? `<div class="contatos">${contatos.join('\n      ')}</div>` : ''}
  </div>
</section>
</main>

${foto('casas', { classe: 'casas', sizes: '(min-width: 51.25rem) 100vw, 48rem' })}
<footer>
  <p class="frase">${e(d.rodape)}</p>
  <nav aria-label="Rodapé">
    ${paradas.map(([id, texto]) => `<a class="texto" href="#${id}"><span>${texto}</span></a>`).join('\n    ')}
    <a class="texto" href="#inicio"><span>Voltar pro começo</span></a>
  </nav>
  ${demo ? '<p class="nota-demo">Projeto demonstrativo. A barbearia, as pessoas, o endereço e os preços são fictícios. As fotos são de bancos gratuitos (Unsplash e Pexels) e quem aparece nelas não tem ligação com este site.</p>' : ''}
</footer>

${demo ? `<dialog id="aviso" aria-labelledby="aviso-t">
  <h2 id="aviso-t">Site de demonstração</h2>
  <p id="aviso-p"></p>
  <p class="mensagem" id="aviso-msg" hidden></p>
  <form method="dialog"><button class="botao">Voltar ao site</button></form>
</dialog>` : ''}
<script type="application/json" id="config">${JSON.stringify(config).replace(/</g, '\\u003c')}</script>
<script src="site.js" defer></script>
</body>
</html>
`;
writeFileSync(new URL('index.html', aqui), html);
console.log('index.html pronto:', d.nome);
