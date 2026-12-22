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
const alt = d.descricaoFotos;

// Sem número ou mapa cadastrado, o botão mostra um aviso em vez de levar a um contato errado.
const link = (tipo, texto, classe) => {
  const url = {
    whatsapp: d.whatsapp && `https://wa.me/${d.whatsapp.replace(/\D/g, '')}`,
    mapa: d.mapa || (!d.demonstracao && `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d.nome + ', ' + enderecoTexto)}`),
    telefone: d.telefone && `tel:+55${d.telefone.replace(/\D/g, '')}`,
  }[tipo];
  if (url) return `<a class="${classe}" href="${e(url)}"${tipo === 'telefone' ? '' : ' target="_blank" rel="noopener"'}>${texto}</a>`;
  return d.demonstracao ? `<button type="button" class="${classe}" data-aviso="${tipo}">${texto}</button>` : '';
};
const foto = (nome, w, h, descricao, extra = 'loading="lazy"') =>
  `<img src="img/${nome}.jpg" width="${w}" height="${h}" alt="${e(descricao)}" ${extra}>`;
// Título em duas vozes: a primeira linha forte, a segunda manuscrita.
const titulo = (id, t, tag = 'h2') => `<${tag} id="${id}" class="titulo"><span>${e(t.titulo)}</span> <em>${e(t.destaque)}</em></${tag}>`;

const tesoura = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="6" cy="6.5" r="3"/><circle cx="6" cy="17.5" r="3"/><path d="M8.6 8.1 20 17M8.6 15.9 20 7"/></svg>';
const seta = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M9 7h8v8"/></svg>';
const marca = `<a class="marca" href="#inicio" translate="no"><span class="selo">${tesoura}</span><span><b>${e(d.nomeCurto)}</b><small>Barbearia</small></span></a>`;

const seo = d.demonstracao ? '<meta name="robots" content="noindex">' : `<script type="application/ld+json">${JSON.stringify({
  '@context': 'https://schema.org', '@type': 'HairSalon', name: d.nome, telephone: d.telefone || undefined,
  address: { '@type': 'PostalAddress', streetAddress: end.rua, addressLocality: end.cidade, addressRegion: end.uf, addressCountry: 'BR' },
  openingHoursSpecification: Object.entries(d.horario).filter(([, h]) => h).map(([k, h]) => ({ '@type': 'OpeningHoursSpecification',
    dayOfWeek: { seg: 'Monday', ter: 'Tuesday', qua: 'Wednesday', qui: 'Thursday', sex: 'Friday', sab: 'Saturday', dom: 'Sunday' }[k], opens: h[0], closes: h[1] })),
}).replace(/</g, '\\u003c')}</script>`;

const config = {
  demonstracao: d.demonstracao, nome: d.nome, whatsapp: d.whatsapp.replace(/\D/g, ''), horario: d.horario,
  servicos: d.servicos.lista.map(s => ({ nome: s.nome, minutos: s.minutos, preco: real(s.preco) })),
};

const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${e(d.nome)} | ${e(d.local)}</title>
<meta name="description" content="${e(d.descricaoGoogle)}">
<meta name="theme-color" content="#471a1f">
<meta property="og:title" content="${e(d.nome)}">
<meta property="og:description" content="${e(d.descricaoGoogle)}">
<meta property="og:image" content="img/hero.jpg">
${seo}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%2364121f' d='M0 0h24v24H0z'/%3E%3Cg fill='none' stroke='%23ffffff' stroke-width='1.8'%3E%3Ccircle cx='7' cy='8' r='2.5'/%3E%3Ccircle cx='7' cy='16' r='2.5'/%3E%3Cpath d='M9 9.3 19 16M9 14.7 19 8'/%3E%3C/g%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Cormorant+Garamond:ital,wght@1,500&family=Source+Sans+3:wght@400;600;700&display=swap">
<link rel="stylesheet" href="estilo.css">
</head>
<body>
<a class="pular" href="#conteudo">Pular para o conteúdo</a>

<header class="topo" id="topo">
  ${marca}
  <nav id="menu" aria-label="Principal">
    <a href="#servicos">Serviços</a>
    <a href="#barbeiros">Barbeiros</a>
    <a href="#casa">A casa</a>
    <a href="#onde">Onde fica</a>
  </nav>
  <a class="botao" href="#agendar">Agendar ${seta}</a>
</header>

<main id="conteudo" tabindex="-1">
<div class="hero" id="inicio">
  ${foto('hero', 1376, 768, alt.hero, 'fetchpriority="high"')}
  <div class="hero-texto">
    <p class="linha">${e(d.abertura.linha)}</p>
    ${titulo('t-hero', d.abertura, 'h1')}
    <p class="apoio">${e(d.abertura.texto)}</p>
    <div class="botoes">
      <a class="botao" href="#agendar">Agendar horário ${seta}</a>
      <a class="botao vazado" href="#servicos">Ver serviços</a>
    </div>
  </div>
</div>

<div class="faixa">
  <p><b id="situacao">Horário de funcionamento</b> <a href="#onde">Ver a semana</a></p>
  <p>${e(end.rua)}, ${e(end.bairro)}</p>
  <p>${e(d.pagamento)}</p>
</div>

<section class="servicos claro" id="servicos" aria-labelledby="t-servicos">
  <div class="servicos-topo">
    ${titulo('t-servicos', d.servicos)}
    <p>${e(d.servicos.texto)}</p>
    ${foto('bancada', 1264, 848, alt.bancada)}
  </div>
  <ul class="cardapio">
${d.servicos.lista.map((s, i) => `    <li>
      <h3>${e(s.nome)}</h3>
      <p class="valor">${e(real(s.preco))}</p>
      <p class="detalhe">${e(s.detalhe)}</p>
      <p class="tempo">${s.minutos} min</p>
      <a class="escolher" href="#agendar" data-servico="${i}" aria-label="Agendar ${e(s.nome)}">Agendar ${seta}</a>
    </li>`).join('\n')}
  </ul>
</section>

<section class="oficio" aria-labelledby="t-oficio">
  ${foto('oficio', 928, 1152, alt.oficio)}
  <div class="quadro">
    ${titulo('t-oficio', d.oficio)}
    ${d.oficio.textos.map(t => `<p>${e(t)}</p>`).join('\n    ')}
    <p class="assinatura">${e(d.oficio.assinatura)}</p>
  </div>
</section>

<section class="barbeiros claro" id="barbeiros" aria-labelledby="t-barbeiros">
  ${titulo('t-barbeiros', d.equipe)}
  <ul>
${d.equipe.lista.map(p => `    <li>
      ${foto(p.foto, 928, 1152, alt.barbeiro + p.nome)}
      <h3>${e(p.nome)}</h3>
      <p class="funcao">${e(p.funcao)}</p>
      <p>${e(p.sobre)}</p>
      <a class="escolher" href="#agendar" data-barbeiro="${e(p.nome)}">Agendar com ${e(p.nome)} ${seta}</a>
    </li>`).join('\n')}
  </ul>
</section>

<section class="casa" id="casa" aria-labelledby="t-casa">
  <div>
    ${titulo('t-casa', d.casa)}
    <p>${e(d.casa.texto)}</p>
  </div>
  ${foto('navalha', 928, 1152, alt.navalha)}
</section>

<section class="duvidas claro" aria-labelledby="t-duvidas">
  <h2 id="t-duvidas" class="titulo"><span>Antes de</span> <em>vir.</em></h2>
  <div>
${d.perguntas.map(q => `    <details><summary>${e(q.p)}</summary><p>${e(q.r)}</p></details>`).join('\n')}
  </div>
</section>

<section class="onde" id="onde" aria-labelledby="t-onde">
  ${foto('fachada', 1376, 768, alt.fachada)}
  <div class="onde-dados">
    <div>
      <h2 id="t-onde" class="titulo"><span>Chegue</span> <em>mais.</em></h2>
      <p class="rua">${e(end.rua)}</p>
      <p>${e(end.bairro)}, ${e(end.cidade)}. ${e(end.referencia)}</p>
      <div class="botoes">
        ${link('mapa', `Abrir no mapa ${seta}`, 'botao')}
        <button type="button" class="botao vazado" id="copiar" data-texto="${e(enderecoTexto)}">Copiar endereço</button>
      </div>
      <p class="copiado" role="status" id="copiado"></p>
    </div>
    <div>
      <h3>Horário</h3>
      <table>
        <tbody>
${Object.keys(nomes).map(k => `          <tr data-dia="${k}"><th scope="row">${nomes[k]}</th><td>${d.horario[k] ? `${hora(d.horario[k][0])} às ${hora(d.horario[k][1])}` : 'Fechado'}</td></tr>`).join('\n')}
        </tbody>
      </table>
    </div>
  </div>
</section>

<section class="agendar" id="agendar" aria-labelledby="t-agendar">
  <div class="agendar-texto">
    ${titulo('t-agendar', { titulo: 'Peça o seu', destaque: 'horário.' })}
    <p>Escolha o serviço, o dia e a hora. O pedido vai pelo WhatsApp e a barbearia confirma.</p>
  </div>
  <form id="pedido" class="claro" novalidate>
    <label class="cheio">Serviço
      <select name="servico" required>
${d.servicos.lista.map((s, i) => `        <option value="${i}">${e(s.nome)} - ${e(real(s.preco))}</option>`).join('\n')}
      </select>
    </label>
    <label class="cheio">Barbeiro
      <select name="barbeiro">
        <option value="">Quem estiver livre</option>
${d.equipe.lista.map(p => `        <option>${e(p.nome)}</option>`).join('\n')}
      </select>
    </label>
    <label>Dia
      <input type="date" name="dia" required>
    </label>
    <label>Hora
      <select name="hora" required disabled><option value="">Escolha o dia</option></select>
    </label>
    <label class="cheio">Seu nome
      <input type="text" name="nome" autocomplete="given-name" required maxlength="60">
    </label>
    <p class="erro cheio" id="erro" role="alert"></p>
    <button class="botao cheio">Enviar pelo WhatsApp ${seta}</button>
  </form>
</section>
</main>

<footer>
  <p class="titulo"><span>${e(d.rodape.frase)}</span> <em>${e(d.rodape.destaque)}</em></p>
  <div class="rodape-linha">
    ${marca}
    <div class="contato">
      ${link('whatsapp', 'WhatsApp', 'texto')}
      ${link('telefone', 'Telefone', 'texto')}
      ${d.instagram ? `<a class="texto" href="https://www.instagram.com/${e(d.instagram.replace('@', ''))}" target="_blank" rel="noopener">Instagram</a>` : ''}
    </div>
  </div>
  ${d.demonstracao ? '<p class="nota">Projeto demonstrativo. A barbearia, as pessoas, o endereço e os preços são fictícios, e as fotos foram geradas por IA.</p>' : ''}
</footer>

${d.demonstracao ? `<dialog id="aviso" aria-labelledby="aviso-t">
  <h2 id="aviso-t">Site de demonstração</h2>
  <p id="aviso-p"></p>
  <pre id="aviso-msg" hidden></pre>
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
