// Gera a pasta publicar/ com a vitrine pronta.  Uso: node montar.mjs
// Os textos, preços e cores ficam em conteudo/. Não edite publicar/ direto: ela é refeita a cada montagem.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..');
const saida = join(aqui, 'publicar');
const parar = (texto) => { console.error(`\nNão montei a vitrine. ${texto}\n`); process.exit(1); };
const ler = (caminho) => {
  try { return JSON.parse(readFileSync(join(aqui, caminho), 'utf8')); } catch (e) { return parar(`Confira o arquivo ${caminho}: ${e.message}`); }
};
const lerPasta = (caminho) => readdirSync(join(aqui, caminho)).filter((f) => f.endsWith('.json')).map((f) => ({ id: f.slice(0, -5), ...ler(`${caminho}/${f}`) })).sort((a, b) => a.ordem - b.ordem);

const site = ler('conteudo/site.json');
const ramos = lerPasta('conteudo/ramos');
const modelos = lerPasta('conteudo/modelos').filter((m) => m.visivel);
const abertos = ramos.filter((x) => x.situacao === 'aberto');
const medidas = existsSync(join(aqui, 'capas/medidas.json')) ? ler('capas/medidas.json') : {};
const doRamo = (ramo) => modelos.filter((m) => m.ramo === ramo.id);

const paginas = [], copias = new Map(); // endereço em publicar/ e o que vai nele

// ---------- O que falta para publicar ----------
const zap = site.whatsapp.replace(/\D/g, '');
const preco = (m, tipo) => m?.[tipo] ?? site.precos[tipo];
const faltas = [
  !zap && 'o número do WhatsApp (conteudo/site.json)',
  modelos.some((m) => preco(m, 'entrada') == null) && 'o valor da entrada (conteudo/site.json)',
  modelos.some((m) => preco(m, 'mensalidade') == null) && 'o valor da mensalidade (conteudo/site.json)',
  !site.endereco && 'o endereço do site, com https (conteudo/site.json)',
].filter(Boolean);
if (zap && !/^55\d{10,11}$/.test(zap)) parar('O WhatsApp precisa ter 55, o DDD e o número, como em 5511912345678.');
if (!site.rascunho && faltas.length) parar(`Para publicar, falta: ${faltas.join('; ')}.`);
for (const m of modelos) {
  const vazios = ['ramo', 'nome', 'pasta', 'cor', 'resumo', 'frase', 'faz'].filter((k) => !m[k]);
  if (vazios.length) parar(`Falta preencher em conteudo/modelos/${m.id}.json: ${vazios.join(', ')}.`);
  if (!existsSync(join(raiz, m.pasta, 'index.html'))) parar(`Não achei a pasta "${m.pasta}" do modelo ${m.nome}.`);
  if (!medidas[m.id]) parar(`O modelo ${m.nome} ainda não tem fotos. Rode: node capas.mjs ${m.id}`);
}
for (const x of abertos) {
  const vazios = ['titulo', 'apresentacao', 'descricaoGoogle', 'mensagem', 'mensagemModelo', 'emTodos', 'passos', 'preco', 'perguntas', 'fechamento'].filter((k) => !x[k]);
  if (!doRamo(x).length) parar(`O ramo ${x.nome} está aberto, mas não tem nenhum modelo visível.`);
  if (vazios.length) parar(`O ramo ${x.nome} está aberto, mas falta preencher em conteudo/ramos/${x.id}.json: ${vazios.join(', ')}.`);
}

// ---------- Peças ----------
const e = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const trocar = (texto, valores) => texto.replace(/\{(\w+)\}/g, (tudo, k) => valores[k] ?? tudo);
const reais = (n) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n);
// Sem valor cadastrado, o rascunho mostra zeros no lugar do preço.
const zeros = { entrada: '000', mensalidade: '00' };
const valor = (n, tipo) => n == null ? `<span class="falta" title="Valor ainda não cadastrado">R$&nbsp;${zeros[tipo]}</span>` : e(reais(n));
const precoDe = (m, tipo) => valor(preco(m, tipo), tipo);
// Se os modelos tiverem valores diferentes, a tabela mostra o menor com "a partir de".
const iguais = (lista, tipo) => lista.every((m) => preco(m, tipo) === preco(lista[0], tipo));
const precoGeral = (lista, tipo) => {
  const valores = lista.map((m) => preco(m, tipo));
  return `${iguais(lista, tipo) ? '' : '<small>a partir de</small> '}${valor(valores.includes(null) ? null : Math.min(...valores), tipo)}`;
};

// Letra preta em cor clara, branca em cor escura.
const tinta = (cor) => {
  if (!/^#[0-9a-f]{6}$/i.test(cor)) parar(`A cor "${cor}" precisa ter o formato #1a2b3c.`);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16) / 255).map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2 ? '#000' : '#fff';
};
const tom = (cor) => `--cor:${cor};--tinta:${tinta(cor)}`;

const iconeZap = '<svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>';
// Quatro quadradinhos com as cores dos modelos: é o sinal de "todos os modelos".
const mosaico = (lista) => `<svg class="mosaico" viewBox="0 0 16 16" aria-hidden="true">${[0, 1, 2, 3].map((i) => `<rect x="${(i % 2) * 9}" y="${i > 1 ? 9 : 0}" width="7" height="7" rx="1.5" fill="${lista[i % lista.length].cor}"/>`).join('')}</svg>`;
const traco = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const temas = {
  auto: ['Automático', '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/></svg>'],
  claro: ['Claro', traco('M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 1.8v2.6M12 19.6v2.6M4.8 4.8l1.8 1.8M17.4 17.4l1.8 1.8M1.8 12h2.6M19.6 12h2.6M4.8 19.2l1.8-1.8M17.4 6.6l1.8-1.8')],
  escuro: ['Escuro', traco('M20 14.2A8.4 8.4 0 0 1 9.8 4a8.4 8.4 0 1 0 10.2 10.2z')],
};

// Sem número cadastrado, o rascunho mostra a mensagem que seria enviada.
const botaoZap = (texto, mensagem, classe = 'botao verde') => {
  const m = trocar(mensagem, { marca: site.marca });
  return zap
    ? `<a class="${classe}" href="https://wa.me/${zap}?text=${encodeURIComponent(m)}" target="_blank" rel="noopener">${iconeZap}<span>${texto}</span></a>`
    : `<button type="button" class="${classe}" data-mensagem="${e(m)}">${iconeZap}<span>${texto}</span></button>`;
};

const foto = (id, nome) => medidas[id]?.[nome] ?? parar(`Falta a foto "${nome}" de "${id}" na pasta capas. Rode: node capas.mjs ${id}`);
const varias = (r, id, nome) => `${r}capas/${id}-${nome}-menor.webp ${foto(id, `${nome}-menor`).largura}w, ${r}capas/${id}-${nome}.webp ${foto(id, nome).largura}w`;
const imagem = (r, id, nome, { alt, sizes, espera = true, primeira }) => {
  const { largura, altura } = foto(id, nome);
  return `<img src="${r}capas/${id}-${nome}.webp"${sizes ? ` srcset="${varias(r, id, nome)}" sizes="${sizes}"` : ''} width="${largura}" height="${altura}" alt="${e(alt)}"${espera ? ' loading="lazy"' : ''}${primeira ? ' fetchpriority="high"' : ''}>`;
};

// O site do modelo numa moldura da cor dele. No celular aparece a versão de celular do site.
// Quando o modelo tem filme, site.js mostra o site sendo usado, um modelo de cada vez.
const temFilme = (id) => ['celular', 'computador'].every((onde) => existsSync(join(aqui, `capas/${id}-filme-${onde}.mp4`)));
const filme = (r, id) => temFilme(id) ? ` data-filme-celular="${r}capas/${id}-filme-celular.mp4" data-filme-computador="${r}capas/${id}-filme-computador.mp4"` : '';
const prato = (r, id, { alt, sizes, espera, primeira, move }) => `<span class="prato"><span class="tela"${move ? filme(r, id) : ''}><picture>
      <source media="(max-width: 39.99rem)" srcset="${varias(r, id, 'celular')}" sizes="90vw" width="${foto(id, 'celular').largura}" height="${foto(id, 'celular').altura}">
      ${imagem(r, id, 'computador', { alt, sizes, espera, primeira })}
    </picture></span></span>`;

// Quantos cartões por linha no computador: com poucos modelos, dois, para o desenho aparecer grande.
const colunas = (n) => n === 3 ? 3 : n <= 4 ? 2 : n % 3 !== 1 ? 3 : n % 2 ? 4 : 2;
const grade = (r, ramo, lista, { espera = true, tira, titulo = 'h3' } = {}) => {
  const c = tira ? Math.max(3, colunas(lista.length)) : colunas(lista.length);
  return `<ul class="grade${tira ? ' tira' : ''}" data-colunas="${c}">
${lista.map((m, i) => `  <li><a class="cartao" href="${r}${ramo.id}/${m.id}/" data-modelo="${m.id}" style="${tom(m.cor)}">
    ${prato(r, m.id, { alt: `Site do modelo ${m.nome}`, sizes: `(min-width: 64rem) ${{ 2: 42, 3: 28, 4: 20 }[c]}vw, (min-width: 48rem) 42vw, 88vw`, espera, primeira: !espera && i === 0, move: true })}
    <div class="legenda">
      <${titulo} class="nome">${e(m.nome)}</${titulo}>
      <b class="valor">${precoDe(m, 'entrada')}</b>
      <span class="resumo">${e(m.resumo)}</span>
      <span class="mes">+ ${precoDe(m, 'mensalidade')} por mês</span>
    </div>
  </a></li>`).join('\n')}
</ul>`;
};

// O script do tema fica depois da folha de estilo: antes dela, o Chrome às vezes desiste da passagem animada entre as páginas.
const absoluto = (caminho) => site.endereco ? new URL(caminho, site.endereco.replace(/\/?$/, '/')).href : '';
const pagina = ({ r, titulo, descricao, caminho, corpo, classe = '', indexar = true, compartilhar, cabeca = '' }) => `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${e(titulo)}</title>
<meta name="description" content="${e(descricao)}">
${site.rascunho || !indexar ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${e(absoluto(caminho))}">`}
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#000000" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="${e(site.marca)}">
<meta property="og:title" content="${e(titulo)}">
<meta property="og:description" content="${e(descricao)}">
${absoluto('') && compartilhar ? `<meta property="og:url" content="${e(absoluto(caminho))}">
<meta property="og:image" content="${e(absoluto(`capas/${compartilhar}`))}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">` : ''}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7'/%3E%3Cpath fill='%23fff' d='M11 7h4.4v13.6H22V25H11z'/%3E%3C/svg%3E">
<link rel="preload" href="${r}letras/familjen-grotesk.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${r}estilo.css">
<script>try { const t = localStorage.getItem('tema'); if (t === 'claro' || t === 'escuro') document.documentElement.dataset.tema = t; } catch {}</script>
${cabeca}</head>
<body id="inicio"${classe ? ` class="${classe}"` : ''}>
${corpo}
${!zap ? `<dialog id="aviso" aria-labelledby="aviso-t">
  <h2 id="aviso-t">Falta o seu número</h2>
  <p>Preencha "whatsapp" em conteudo/site.json. Este botão vai abrir a conversa com a mensagem:</p>
  <p class="mensagem" id="aviso-msg"></p>
  <form method="dialog"><button class="botao">Fechar</button></form>
</dialog>` : ''}
<script src="${r}site.js" defer></script>
</body>
</html>
`;
// Quem volta de um modelo vê a prévia encolher para o cartão dele. Precisa rodar antes de a página aparecer.
const voltaAnimada = `<script>
addEventListener('pagereveal', async (e) => {
  const de = e.viewTransition && window.navigation?.activation?.from?.url;
  const cartao = de && document.querySelector('[data-modelo="' + CSS.escape(new URL(de).pathname.split('/').at(-2)) + '"]');
  const nomear = (moldura, site) => { cartao.querySelector('.prato').style.viewTransitionName = moldura; cartao.querySelector('.tela').style.viewTransitionName = site; };
  document.querySelectorAll('.prato, .tela').forEach((x) => { x.style.viewTransitionName = ''; });
  if (cartao) { nomear('moldura', 'site'); await e.viewTransition.finished.catch(() => {}); nomear('', ''); }
});
</script>
`;

const secoes = [['modelos', 'Modelos'], ['como-funciona', 'Como funciona'], ['preco', 'Preço'], ['duvidas', 'Dúvidas']];
// links: [endereço, texto, atual]. Na página de um modelo, no lugar dos links entram todos os modelos do ramo.
const topo = (r, { links = [], modelosDoRamo, atual, mensagem }) => `<a class="pular" href="#conteudo">Pular para o conteúdo</a>
<header class="topo${links.length || modelosDoRamo ? '' : ' curto'}">
  <a class="marca" href="${r || './'}" translate="no">${e(site.marca)}</a>
${links.length ? `  <nav class="secoes" aria-label="Principal">
${links.map(([href, texto]) => `    <a href="${href}">${texto}</a>`).join('\n')}
  </nav>
` : ''}${modelosDoRamo ? `  <nav class="modelos" aria-label="Modelos">
    <a class="todos" href="../">${mosaico(modelosDoRamo)}<span>Todos<span class="resto"> os modelos</span></span></a>
    <details class="troca" style="${tom(atual.cor)}">
      <summary><i></i><b>${e(atual.nome)}</b><small>Trocar</small></summary>
      <ul>
${modelosDoRamo.map((m) => `        <li><a href="../${m.id}/" style="${tom(m.cor)}"${m === atual ? ' aria-current="page"' : ''}><span class="mini">${imagem(r, m.id, 'celular-menor', { alt: '' })}</span><b>${e(m.nome)}</b><span>${precoDe(m, 'entrada')} + ${precoDe(m, 'mensalidade')} por mês</span></a></li>`).join('\n')}
      </ul>
    </details>
    <div class="abas">
${modelosDoRamo.map((m) => `      <a href="../${m.id}/" style="${tom(m.cor)}"${m === atual ? ' aria-current="page"' : ''}>${e(m.nome)}</a>`).join('\n')}
    </div>
  </nav>
` : ''}  <button type="button" class="abre-tema" aria-expanded="false" aria-controls="aparencia" aria-label="Tema claro, escuro ou automático" title="Tema" hidden>${Object.entries(temas).map(([id, [, icone]]) => icone.replace('<svg', `<svg data-icone="${id}"`)).join('')}</button>
  ${botaoZap('WhatsApp', mensagem)}
  <div class="painel" id="aparencia" hidden>
    <fieldset>
      <legend>Tema</legend>
${Object.entries(temas).map(([id, [nome, icone]]) => `      <label><input type="radio" name="tema" value="${id}"${id === 'auto' ? ' checked' : ''}>${icone}<span>${nome}${id === 'auto' ? ' <small>segue o aparelho</small>' : ''}</span></label>`).join('\n')}
    </fieldset>
    <label class="liga"><input type="checkbox" name="previas" checked><span>Prévias em movimento</span></label>
  </div>
</header>`;

const rodape = (links) => `<footer class="rodape">
  <p class="marca" translate="no">${e(site.marca)}</p>
  <nav aria-label="Rodapé">
    ${[...links, site.instagram && `<a href="https://www.instagram.com/${e(site.instagram.replace('@', ''))}" target="_blank" rel="noopener">Instagram</a>`, '<a href="#inicio">Voltar ao topo</a>'].filter(Boolean).join('\n    ')}
  </nav>
  <p>As empresas dos modelos são inventadas. Nomes, pessoas, preços e avaliações servem de exemplo, e as fotos são de bancos gratuitos ou geradas por IA.</p>
</footer>
<a class="ao-topo" href="#inicio" aria-label="Voltar ao topo">Topo</a>`;
const convite = ({ titulo, texto }, mensagem, cor) => `<section class="convite${cor ? ' cor' : ''}"${cor ? ` style="${tom(cor)}"` : ''} aria-labelledby="t-fim">
  <h2 id="t-fim">${e(titulo)}</h2>
  <p>${e(texto)}</p>
  ${botaoZap('Chamar no WhatsApp', mensagem, cor ? 'botao' : 'botao verde')}
</section>`;

// ---------- Página de um ramo: os modelos com preço ----------
function paginaRamo(ramo) {
  const r = '../', meus = doRamo(ramo), base = modelos.find((m) => m.id === ramo.muda?.modelo);
  const dizer = (texto) => trocar(texto, { marca: site.marca, modelo: base?.nome ?? meus[0].nome });
  const corpo = `${topo(r, { links: secoes.map(([id, texto]) => [`#${id}`, texto]), mensagem: ramo.mensagem })}

<main id="conteudo">
<section class="abertura" id="modelos" aria-labelledby="t-modelos">
  <div class="chamada">
    <h1 id="t-modelos">${e(ramo.titulo)}</h1>
    <p>${e(ramo.apresentacao)}</p>
${abertos.length > 1 ? menuRamos(r, ramo) : ''}  </div>
  ${grade(r, ramo, meus, { espera: false, titulo: 'h2' })}
</section>

${base && medidas[ramo.muda.fotos] ? `<section class="muda" aria-labelledby="t-muda">
  <div>
    <h2 id="t-muda">${e(ramo.muda.titulo)}</h2>
    <p>${e(ramo.muda.texto)}</p>
  </div>
  <div class="par">
${[[base.id, ramo.muda.antes, base.cor], [ramo.muda.fotos, ramo.muda.depois, ramo.muda.cor]].map(([id, legenda, cor]) => `    <figure style="${tom(cor)}">
    ${prato(r, id, { alt: `${legenda}: a mesma página com nome, cor e foto próprios`, sizes: '(min-width: 64rem) 27vw, (min-width: 40rem) 42vw, 88vw' })}
    <figcaption>${e(legenda)}</figcaption></figure>`).join('\n')}
  </div>
</section>
` : ''}
<section class="passos" id="como-funciona" aria-labelledby="t-passos">
  <h2 id="t-passos">${e(ramo.passos.titulo)}</h2>
  <p>${e(ramo.passos.texto)}</p>
  <ol>
${ramo.passos.lista.map((p) => `    <li>
      <h3>${e(p.titulo)}</h3>
      <p>${e(p.texto)}</p>
      <div class="conversa">
${(p.conversa || []).map((x) => `        <p class="${x.de === 'cliente' ? 'cliente' : 'nos'}"><span class="so-leitor">${x.de === 'cliente' ? 'Cliente' : e(site.marca)}: </span>${x.fotos ? `<span class="anexos">${x.fotos.map((f) => `<img src="${r}capas/${f}.webp" width="240" height="240" alt="" loading="lazy">`).join('')}</span>` : ''}${e(dizer(x.texto))}</p>`).join('\n')}
      </div>
    </li>`).join('\n')}
  </ol>
</section>

<section class="custo" id="preco" aria-labelledby="t-preco">
  <div>
    <h2 id="t-preco">${e(ramo.preco.titulo)}</h2>
${ramo.preco.igual && meus.length > 1 && ['entrada', 'mensalidade'].every((k) => iguais(meus, k)) ? `    <p>${e(ramo.preco.igual)}</p>\n` : ''}  </div>
  <dl>
${['entrada', 'mensalidade'].map((k) => `    <div>
      <dt>${e(ramo.preco[k].titulo)}</dt>
      <dd class="valor">${precoGeral(meus, k)}</dd>
      <dd class="quando">${e(ramo.preco[k].quando)}</dd>
      <dd class="inclui">${ramo.preco[k].inclui.map((i) => `<span>${e(i)}</span>`).join('')}</dd>
    </div>`).join('\n')}
  </dl>
</section>

<section class="duvidas" id="duvidas" aria-labelledby="t-duvidas">
  <h2 id="t-duvidas">${e(ramo.perguntas.titulo)}</h2>
  <div>
${ramo.perguntas.lista.map((q) => `    <details><summary>${e(q.p)}</summary><p>${e(q.r)}</p></details>`).join('\n')}
  </div>
</section>

<section class="escolha" aria-labelledby="t-fim">
  <h2 id="t-fim">${e(ramo.fechamento.titulo)}</h2>
  <p>${e(ramo.fechamento.texto)}</p>
  <ul>
${meus.map((m) => `    <li style="${tom(m.cor)}">${botaoZap(`Quero o ${e(m.nome)}`, trocar(ramo.mensagemModelo, { modelo: m.nome }), 'escolher')}</li>`).join('\n')}
  </ul>
</section>
</main>

${rodape(secoes.map(([id, texto]) => `<a href="#${id}">${texto}</a>`))}`;

  gravar(`${ramo.id}/index.html`, pagina({ r, titulo: `${ramo.titulo} | ${site.marca}`, descricao: ramo.descricaoGoogle, caminho: `${ramo.id}/`, compartilhar: `compartilhar-${ramo.id}.jpg`, corpo, cabeca: voltaAnimada }));
  meus.forEach((m) => { paginaModelo(ramo, m, meus); paginaDemonstracao(ramo, m); });
}

// ---------- Página de um modelo: o site de um lado, o preço e os botões do outro ----------
function paginaModelo(ramo, m, meus) {
  const r = '../../', mensagem = trocar(ramo.mensagemModelo, { modelo: m.nome }), outros = meus.filter((x) => x !== m);
  const fotos = [['celular', 'No celular', 'celular'], m.detalhe && ['detalhe', m.detalhe.legenda], ['computador', 'No computador', 'computador']].filter(Boolean);
  const linha = (titulo, itens) => `      <div><dt>${e(titulo)}</dt><dd>${itens.map((x) => `<span>${e(x)}</span>`).join('')}</dd></div>`;
  const corpo = `${topo(r, { modelosDoRamo: meus, atual: m, mensagem })}

<main id="conteudo">
<div class="produto" style="${tom(m.cor)}">
  <section class="palco" aria-label="Prévia do site">
    <div class="ferramentas">
      <p>É o site de verdade: pode rolar e clicar.</p>
      <div class="aparelho" role="group" aria-label="Ver no tamanho de">
        <button type="button" data-aparelho="computador" aria-pressed="true">Computador</button>
        <button type="button" data-aparelho="celular" aria-pressed="false">Celular</button>
      </div>
    </div>
    <div class="caixa"><div class="janela" style="background-image:url(${r}capas/${m.id}-computador.webp)"><iframe src="site/index.html" title="Site do modelo ${e(m.nome)}, para rolar e testar" loading="lazy"></iframe></div></div>
    <ul class="fotos" tabindex="0" aria-label="Fotos do modelo">
${fotos.map(([nome, legenda, move], i) => `      <li class="${nome}"><p>${e(legenda)}</p><span class="tela"${move && temFilme(m.id) ? ` data-filme="${r}capas/${m.id}-filme-${move}.mp4"` : ''}>${imagem(r, m.id, nome, { alt: `Site do modelo ${m.nome}: ${legenda.toLowerCase()}`, sizes: nome === 'computador' ? '88vw' : '78vw', espera: i > 0, primeira: i === 0 })}</span></li>`).join('\n')}
    </ul>
  </section>
  <div class="ficha">
    <h1>${e(m.nome)}</h1>
    <p class="frase">${e(m.frase)} ${e(m.ideal)}</p>
    <div class="comprar">
      <p class="preco"><span><b>${precoDe(m, 'entrada')}</b> <small>de entrada</small></span> <span>+ ${precoDe(m, 'mensalidade')} por mês</span></p>
      ${botaoZap('Quero este', mensagem)}
    </div>
    <a class="botao vazado" href="ver/">Ver funcionando</a>
    <dl class="detalhes">
${[linha('Destaques', m.faz), linha('Todos têm', ramo.emTodos), linha(ramo.preco.entrada.titulo, ramo.preco.entrada.inclui), linha(ramo.preco.mensalidade.titulo, ramo.preco.mensalidade.inclui)].join('\n')}
    </dl>
  </div>
</div>

${outros.length ? `<section class="outros" aria-labelledby="t-outros">
  <h2 id="t-outros">Outros modelos</h2>
  ${grade(r, ramo, outros, { tira: true })}
</section>
` : ''}
${convite({ titulo: trocar(ramo.fechamento.noModelo.titulo, { modelo: m.nome }), texto: ramo.fechamento.noModelo.texto }, mensagem, m.cor)}
</main>

${rodape(secoes.map(([id, texto]) => `<a href="../#${id}">${texto}</a>`))}`;
  gravar(`${ramo.id}/${m.id}/index.html`, pagina({ r, titulo: `${m.nome}, site para ${ramo.nome.toLowerCase()} | ${site.marca}`, descricao: `${m.frase} ${m.ideal || ''}`.trim(), caminho: `${ramo.id}/${m.id}/`, compartilhar: `compartilhar-${m.id}.jpg`, corpo }));
  // Vai só o que o navegador usa: os arquivos de montagem e as fotos originais ficam de fora.
  copiar(join(raiz, m.pasta), `${ramo.id}/${m.id}/site`, (nome) => !/^(dados\.json|LEIA-ME\.md|.*\.mjs|fotos-.*|\..*)$/.test(nome));
}

// ---------- O modelo funcionando em tela cheia, com uma barra fina em cima ----------
function paginaDemonstracao(ramo, m) {
  const r = '../../../';
  const corpo = `<header class="barra">
  <a class="botao vazado" href="../">Fechar</a>
  <p class="qual"><b>${e(m.nome)}</b> <span>${precoDe(m, 'entrada')} de entrada + ${precoDe(m, 'mensalidade')} por mês</span></p>
  <div class="aparelho" role="group" aria-label="Ver no tamanho de">
    <button type="button" data-aparelho="computador" aria-pressed="true">Computador</button>
    <button type="button" data-aparelho="celular" aria-pressed="false">Celular</button>
  </div>
  ${botaoZap('Quero este', trocar(ramo.mensagemModelo, { modelo: m.nome }))}
</header>
<main class="palco" style="${tom(m.cor)}">
  <h1 class="so-leitor">Modelo ${e(m.nome)} funcionando</h1>
  <iframe src="../site/index.html" title="Site do modelo ${e(m.nome)}"></iframe>
</main>`;
  gravar(`${ramo.id}/${m.id}/ver/index.html`, pagina({ r, titulo: `${m.nome} funcionando | ${site.marca}`, descricao: m.frase, caminho: `${ramo.id}/${m.id}/ver/`, classe: 'demonstracao', indexar: false, compartilhar: `compartilhar-${m.id}.jpg`, corpo }));
}

// ---------- Início: os modelos de todos os ramos ----------
const menuRamos = (r, atual) => `    <nav class="ramos" aria-label="Ramos">
${ramos.map((x) => abertos.includes(x)
    ? `      <a href="${r}${x.id}/"${x === atual ? ' aria-current="page"' : ''}>${e(x.nome)}</a>`
    : `      <span>${e(x.nome)} <small>em breve</small></span>`).join('\n')}
    </nav>
`;
function paginaInicio() {
  const corpo = `${topo('', { mensagem: site.inicio.mensagem })}

<main id="conteudo">
<section class="abertura" aria-labelledby="t-inicio">
  <div class="chamada">
    <h1 id="t-inicio">${e(site.inicio.titulo)}</h1>
    <p>${e(site.inicio.apresentacao)}</p>
${menuRamos('')}  </div>
</section>
${abertos.map((ramo, i) => `<section class="ramo" aria-labelledby="t-${ramo.id}">
  <div class="cabeca"><h2 id="t-${ramo.id}">${e(ramo.nome)}</h2> <a href="${ramo.id}/">Como funciona e quanto custa</a></div>
  ${grade('', ramo, doRamo(ramo), { espera: i > 0 })}
</section>`).join('\n')}
${convite(site.inicio.fechamento, site.inicio.mensagem)}
</main>

${rodape(abertos.map((x) => `<a href="${x.id}/">Sites para ${e(x.nome.toLowerCase())}</a>`))}`;
  gravar('index.html', pagina({ r: '', titulo: `${site.marca} | ${site.inicio.titulo}`, descricao: site.inicio.descricaoGoogle, caminho: '', compartilhar: `compartilhar-${abertos[0]?.id}.jpg`, corpo, cabeca: voltaAnimada }));
}

// ---------- Montagem ----------
// Primeiro tudo fica pronto na memória. Se algum dado estiver errado, a versão anterior continua inteira.
function gravar(caminho, conteudo) { paginas.push([join(saida, caminho), conteudo]); }
function copiar(de, para, vai = () => true) {
  if (statSync(de).isDirectory()) readdirSync(de).filter(vai).forEach((nome) => copiar(join(de, nome), `${para}/${nome}`, vai));
  else copias.set(join(saida, para), de);
}
copiar(join(aqui, 'letras'), 'letras');
for (const f of ['estilo.css', 'site.js']) copiar(join(aqui, f), f);
paginaInicio();
abertos.forEach(paginaRamo);
// Das capas, vão só as que alguma página usa.
for (const [, html] of paginas) for (const [, nome] of html.matchAll(/capas\/([\w.-]+)/g)) {
  if (!existsSync(join(aqui, 'capas', nome))) parar(`Falta o arquivo capas/${nome}. Rode: node capas.mjs`);
  copiar(join(aqui, 'capas', nome), `capas/${nome}`);
}

for (const [arquivo, de] of copias) { mkdirSync(dirname(arquivo), { recursive: true }); copyFileSync(de, arquivo); }
for (const [arquivo, conteudo] of paginas) { mkdirSync(dirname(arquivo), { recursive: true }); writeFileSync(arquivo, conteudo); }
// Sai de publicar/ só o que sobrou de uma montagem antiga, como a página de um modelo escondido.
const atuais = new Set([...copias.keys(), ...paginas.map(([arquivo]) => arquivo)]);
const limpar = (pasta) => readdirSync(pasta).forEach((nome) => {
  const x = join(pasta, nome);
  if (statSync(x).isDirectory()) { limpar(x); if (!readdirSync(x).length) rmdirSync(x); } else if (!atuais.has(x)) unlinkSync(x);
});
limpar(saida);

console.log(`Vitrine pronta em vitrine/publicar: ${modelos.length} modelos.`);
if (site.rascunho) console.log(`Está como rascunho${faltas.length ? `. Para publicar, falta: ${faltas.join('; ')}` : ''}.`);
