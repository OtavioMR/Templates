const $ = (s, onde = document) => onde.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const raiz = document.documentElement;
const semMovimento = matchMedia('(prefers-reduced-motion: reduce)');
const lembrar = (nome, valor) => { try { localStorage.setItem(nome, valor); } catch { /* navegação anônima */ } };
const lembrado = (nome) => { try { return localStorage.getItem(nome); } catch { return null; } };

// Barra do topo: marca a seção que está na tela
const topo = $('.topo');
if (topo) {
  const marcas = $$('.secoes a').map((a) => ({ a, secao: $(a.getAttribute('href')) }));
  const situar = () => {
    const linha = topo.offsetHeight + innerHeight * 0.3;
    const atual = marcas.filter((m) => m.secao.getBoundingClientRect().top <= linha).at(-1);
    marcas.forEach((m) => { if (m === atual) m.a.setAttribute('aria-current', 'true'); else m.a.removeAttribute('aria-current'); });
  };
  addEventListener('scroll', situar, { passive: true });
  addEventListener('resize', situar);
  situar();
  // Na página de um modelo, a fila de modelos já começa mostrando o atual
  const abas = $('.abas'), aba = $('.abas [aria-current]');
  if (aba) abas.scrollLeft = aba.offsetLeft - abas.offsetLeft - (abas.clientWidth - aba.offsetWidth) / 2;
}

// No celular, a lista de modelos fecha ao tocar fora ou apertar Esc
const troca = $('.troca');
if (troca) {
  document.addEventListener('pointerdown', (e) => { if (!troca.contains(e.target)) troca.open = false; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && troca.open) { troca.open = false; $('summary', troca).focus(); } });
  addEventListener('pageshow', () => { troca.open = false; });
}

// Voltar ao topo: aparece depois da primeira tela, e só enquanto não há foto nem barra de compra na tela
const aoTopo = $('.ao-topo');
if (aoTopo) {
  const cheias = new Set(), decidir = () => aoTopo.classList.toggle('visivel', !cheias.size && scrollY > innerHeight * 0.6);
  const olho = new IntersectionObserver((vistas) => { vistas.forEach((v) => cheias[v.isIntersecting ? 'add' : 'delete'](v.target)); decidir(); });
  $$('.prato, .palco, .comprar, .anexos').forEach((x) => olho.observe(x));
  addEventListener('scroll', decidir, { passive: true });
}

// Tema claro, escuro ou automático, que segue o aparelho. A escolha fica guardada.
const abreTema = $('.abre-tema'), painel = $('.painel');
const escuroNoAparelho = matchMedia('(prefers-color-scheme: dark)');
const pintar = (tema) => {
  if (tema === 'auto') delete raiz.dataset.tema; else raiz.dataset.tema = tema;
  const escuro = tema === 'escuro' || (tema === 'auto' && escuroNoAparelho.matches);
  $$('meta[name="theme-color"]').forEach((m) => { m.content = escuro ? '#000000' : '#ffffff'; });
  const opcao = $(`[name="tema"][value="${tema}"]`);
  if (opcao) opcao.checked = true;
};
const temaAtual = () => ['claro', 'escuro'].find((t) => t === lembrado('tema')) || 'auto';
pintar(temaAtual());
escuroNoAparelho.addEventListener('change', () => pintar(temaAtual()));
addEventListener('storage', (e) => { if (e.key === 'tema') pintar(temaAtual()); });
if (abreTema) {
  const abrir = (sim) => { painel.hidden = !sim; abreTema.setAttribute('aria-expanded', sim); if (sim) $('[name="tema"]:checked').focus({ preventScroll: true }); };
  abreTema.hidden = false;
  abreTema.addEventListener('click', () => abrir(painel.hidden));
  document.addEventListener('pointerdown', (e) => { if (!painel.hidden && !painel.contains(e.target) && !abreTema.contains(e.target)) abrir(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !painel.hidden) { abrir(false); abreTema.focus(); } });
  $$('[name="tema"]').forEach((opcao) => opcao.addEventListener('change', () => {
    lembrar('tema', opcao.value);
    if (!document.startViewTransition || semMovimento.matches) return pintar(opcao.value);
    // A página no tema novo se abre num círculo, a partir do botão
    const b = abreTema.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2;
    const alcance = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    raiz.classList.add('trocando-tema');
    const troca = document.startViewTransition(() => pintar(opcao.value));
    troca.ready.then(() => raiz.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${alcance}px at ${x}px ${y}px)`] }, { duration: 480, easing: 'cubic-bezier(.4, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
    troca.finished.finally(() => raiz.classList.remove('trocando-tema'));
  }));
}

// Rascunho sem WhatsApp cadastrado: mostra a mensagem que o botão vai abrir
$$('[data-mensagem]').forEach((b) => b.addEventListener('click', () => {
  $('#aviso-msg').textContent = b.dataset.mensagem;
  $('#aviso').showModal();
}));

// Prévias em movimento: um modelo de cada vez mostra o site sendo usado, enquanto está na tela. O mouse não interfere.
const telas = $$('.tela[data-filme], .tela[data-filme-celular]');
const chave = $('[name="previas"]');
let ligadas = (lembrado('previas') || (semMovimento.matches || navigator.connection?.saveData ? 'nao' : 'sim')) === 'sim';
if (chave) chave.checked = ligadas;
if (telas.length) {
  const visivel = new Map(), estreita = matchMedia('(max-width: 39.99rem)');
  let tocando = null, ultima = null, espera;
  const parar = () => {
    clearTimeout(espera);
    if (!tocando) return;
    const tela = tocando, filme = $('video', tela);
    ultima = tela; tocando = null;
    tela.classList.remove('tocando');
    setTimeout(() => { if (tocando !== tela) { filme.pause(); filme.currentTime = 0; } }, 420); // depois de sumir
  };
  const proxima = () => {
    const naTela = telas.filter((t) => visivel.get(t) >= 0.6);
    return naTela[(naTela.indexOf(ultima) + 1) % naTela.length];
  };
  const marcar = (ms) => { clearTimeout(espera); espera = setTimeout(tocar, ms); };
  const tocar = async () => {
    const tela = proxima();
    if (!ligadas || tocando || !tela || document.hidden) return;
    let filme = $('video', tela);
    if (!filme) {
      filme = Object.assign(document.createElement('video'), { muted: true, playsInline: true, disablePictureInPicture: true, disableRemotePlayback: true });
      filme.setAttribute('aria-hidden', 'true');
      filme.addEventListener('ended', () => { if (tocando === tela) { parar(); marcar(proxima() === tela ? 2400 : 700); } });
      tela.append(filme);
    }
    const { filme: fixo, filmeCelular, filmeComputador } = tela.dataset, arquivo = fixo || (estreita.matches ? filmeCelular : filmeComputador);
    if (filme.getAttribute('src') !== arquivo) filme.src = arquivo;
    tocando = tela;
    try { await filme.play(); if (tocando === tela) tela.classList.add('tocando'); } catch { if (tocando === tela) { tocando = null; ultima = tela; } } // o aparelho não deixou, como no modo de pouca bateria: fica a foto
  };
  const olho = new IntersectionObserver((vistas) => {
    vistas.forEach((v) => visivel.set(v.target, v.intersectionRatio));
    if (tocando && visivel.get(tocando) < 0.35) parar();
    if (!tocando) marcar(500);
  }, { threshold: [0, 0.35, 0.6], rootMargin: `-${topo?.offsetHeight || 0}px 0px 0px` });
  telas.forEach((t) => olho.observe(t));
  document.addEventListener('visibilitychange', () => { if (document.hidden) parar(); else marcar(500); });
  chave?.addEventListener('change', () => { ligadas = chave.checked; lembrar('previas', ligadas ? 'sim' : 'nao'); if (ligadas) marcar(200); else parar(); });
}

// Ao abrir um modelo, o cartão cresce e vira a prévia da página dele
const nomearTodos = (nome) => $$('.palco, .janela, .fotos .tela, .prato, .prato .tela').forEach((x) => { x.style.viewTransitionName = nome; });
$$('.cartao').forEach((cartao) => cartao.addEventListener('click', () => {
  nomearTodos('none');
  $('.prato', cartao).style.viewTransitionName = 'moldura';
  $('.tela', cartao).style.viewTransitionName = 'site';
}));
// Quem volta pelo navegador encontra a página como deixou: acerta o tema e solta o cartão que tinha sido clicado
addEventListener('pageshow', (e) => { if (e.persisted) { nomearTodos(''); pintar(temaAtual()); } });

// Prévia no computador: o site inteiro reduzido para caber na janela
const janela = $('.janela');
if (janela) {
  const ajustar = () => janela.style.setProperty('--escala', janela.clientWidth / getComputedStyle(janela).getPropertyValue('--base'));
  new ResizeObserver(ajustar).observe(janela);
  ajustar();
}

// Ver o mesmo site no tamanho do computador ou do celular
const aparelhos = $$('[data-aparelho]');
if (aparelhos.length) {
  const moldura = janela || $('.palco'), quadro = $('iframe', moldura);
  // Celular de verdade não mostra a barra de rolagem
  const barraDeRolagem = () => { const pagina = quadro.contentDocument?.documentElement; if (pagina) pagina.style.scrollbarWidth = moldura.classList.contains('celular') ? 'none' : ''; };
  quadro.addEventListener('load', barraDeRolagem);
  aparelhos.forEach((b) => b.addEventListener('click', () => {
    aparelhos.forEach((x) => x.setAttribute('aria-pressed', x === b));
    moldura.classList.toggle('celular', b.dataset.aparelho === 'celular');
    barraDeRolagem();
  }));
}
