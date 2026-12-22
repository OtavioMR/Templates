const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const movimentoReduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// 1. Cabecalho com borda ao rolar, barra de progresso e menu movel
const topo = $('#topo');
const btnMenu = $('.abre-menu');
const progressoBarra = $('#progresso-barra');
const btnVoltarTopo = $('#voltar-topo');
const linksNav = $$('#menu-principal a[href^="#"]');
const secoesNav = linksNav
  .map(a => ({ link: a, alvo: $(a.getAttribute('href')) }))
  .filter(item => item.alvo);

let frameScroll = 0;
function atualizarEstadoRolagem() {
  frameScroll = 0;
  const y = window.scrollY;
  if (topo) topo.classList.toggle('rolada', y > 12);

  if (progressoBarra) {
    const maximo = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const fracao = Math.min(1, Math.max(0, y / maximo));
    progressoBarra.style.transform = `scaleX(${fracao})`;
  }

  if (btnVoltarTopo) {
    btnVoltarTopo.classList.toggle('ativo', y > 360);
  }

  if (secoesNav.length) {
    const referencia = y + window.innerHeight * 0.32;
    let ativo = null;
    for (const item of secoesNav) {
      if (item.alvo.offsetTop <= referencia) ativo = item;
    }
    secoesNav.forEach(item => {
      if (item === ativo) item.link.setAttribute('aria-current', 'location');
      else item.link.removeAttribute('aria-current');
    });
  }
}

function agendarAtualizacaoRolagem() {
  if (!frameScroll) frameScroll = window.requestAnimationFrame(atualizarEstadoRolagem);
}

atualizarEstadoRolagem();
window.addEventListener('scroll', agendarAtualizacaoRolagem, { passive: true });
window.addEventListener('resize', agendarAtualizacaoRolagem, { passive: true });

if (btnVoltarTopo) {
  btnVoltarTopo.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: movimentoReduzido ? 'auto' : 'smooth' });
  });
}

// Transicao suave entre secoes apenas nos blocos de texto (sem alterar opacidade de fotos)
if (!movimentoReduzido && 'IntersectionObserver' in window) {
  const blocosTexto = $$('.cardapio-topo, .cabecalho-duplo, .balcao-texto, .sucos-texto, .grade-duvidas > div:first-child, .onde-endereco');
  const obsTexto = new IntersectionObserver(entradas => {
    entradas.forEach(item => {
      if (item.isIntersecting) {
        item.target.classList.remove('aguardando');
        item.target.classList.add('visivel');
        obsTexto.unobserve(item.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });

  blocosTexto.forEach(el => {
    el.classList.add('transicao-texto', 'aguardando');
    obsTexto.observe(el);
  });
}

if (btnMenu && topo) {
  btnMenu.addEventListener('click', () => {
    const aberto = topo.classList.toggle('aberto');
    btnMenu.setAttribute('aria-expanded', String(aberto));
  });
  $$('#menu-principal a').forEach(link => {
    link.addEventListener('click', () => {
      topo.classList.remove('aberto');
      btnMenu.setAttribute('aria-expanded', 'false');
    });
  });
}

// 2. Situacao ao vivo no fuso de Brasilia
const horarioEl = $('#horario');
const horario = horarioEl ? JSON.parse(horarioEl.textContent) : {};
const dias = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
const nomesDias = {
  dom: 'domingo',
  seg: 'segunda',
  ter: 'terça',
  qua: 'quarta',
  qui: 'quinta',
  sex: 'sexta',
  sab: 'sábado'
};

const formatarHora = h => {
  if (h === '23:59') return '0h';
  return h.replace(/^0/, '').replace(':00', 'h').replace(':', 'h');
};

function calcularSituacao(agora = new Date()) {
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Sao_Paulo',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    })
      .formatToParts(agora)
      .map(p => [p.type, p.value])
  );

  const idx = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(partes.weekday);
  const horaAtual = `${partes.hour}:${partes.minute}`;
  const diaChave = dias[idx];
  const hoje = horario[diaChave];

  if (hoje && horaAtual >= hoje[0] && horaAtual < hoje[1]) {
    return { dia: diaChave, aberto: true, texto: `Aberto agora, até ${formatarHora(hoje[1])}` };
  }
  if (hoje && horaAtual < hoje[0]) {
    return { dia: diaChave, aberto: false, texto: `Abre hoje às ${formatarHora(hoje[0])}` };
  }

  for (let n = 1; n <= 7; n++) {
    const prox = dias[(idx + n) % 7];
    if (horario[prox]) {
      const quando = n === 1 ? 'amanhã' : nomesDias[prox];
      return { dia: diaChave, aberto: false, texto: `Fechado agora. Abre ${quando} às ${formatarHora(horario[prox][0])}` };
    }
  }
  return { dia: diaChave, aberto: false, texto: 'Fechado agora' };
}

function atualizarSituacao() {
  const s = calcularSituacao();
  const el = $('#situacao');
  if (el) {
    el.textContent = s.texto;
    el.classList.toggle('aberto', s.aberto);
    el.hidden = false;
  }
  $$('[data-dia]').forEach(tr => {
    if (tr.dataset.dia === s.dia) tr.setAttribute('aria-current', 'date');
    else tr.removeAttribute('aria-current');
  });
}

atualizarSituacao();
setInterval(atualizarSituacao, 60000);

// 3. Filtro do cardapio por abas + busca em tempo real
const abas = $$('.abas [role="tab"]');
const grupos = $$('[data-grupo]');
const campoBusca = $('#campo-busca');
const vazioBusca = $('#vazio-busca');
const btnLimpar = $('#limpar-busca');
let categoriaAtiva = 'todos';

const normalizar = str =>
  String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

function aplicarFiltros() {
  const termo = normalizar(campoBusca ? campoBusca.value.trim() : '');
  let totalVisiveis = 0;

  grupos.forEach(grupo => {
    const bateCategoria = categoriaAtiva === 'todos' || grupo.dataset.grupo === categoriaAtiva;
    let itensVisiveisNoGrupo = 0;

    grupo.querySelectorAll('li[data-busca]').forEach(li => {
      const bateTermo = !termo || normalizar(li.dataset.busca).includes(termo);
      const mostrar = bateCategoria && bateTermo;
      li.hidden = !mostrar;
      if (mostrar) itensVisiveisNoGrupo++;
    });

    const esconder = itensVisiveisNoGrupo === 0;
    grupo.hidden = esconder;
    grupo.classList.remove('entrando');
    if (!esconder && !movimentoReduzido) {
      void grupo.offsetWidth;
      grupo.classList.add('entrando');
    }
    totalVisiveis += itensVisiveisNoGrupo;
  });

  if (vazioBusca) {
    vazioBusca.hidden = totalVisiveis > 0;
  }
}

function selecionarCategoria(cat) {
  categoriaAtiva = cat;
  abas.forEach(aba => {
    const ativa = aba.dataset.categoria === cat;
    aba.setAttribute('aria-selected', String(ativa));
    aba.tabIndex = ativa ? 0 : -1;
  });
  aplicarFiltros();
}

if (abas.length) {
  selecionarCategoria('todos');
  abas.forEach((aba, i) => {
    aba.addEventListener('click', () => selecionarCategoria(aba.dataset.categoria));
    aba.addEventListener('keydown', ev => {
      if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(ev.key)) return;
      ev.preventDefault();
      let proximo = i;
      if (ev.key === 'ArrowRight') proximo = (i + 1) % abas.length;
      if (ev.key === 'ArrowLeft') proximo = (i - 1 + abas.length) % abas.length;
      if (ev.key === 'Home') proximo = 0;
      if (ev.key === 'End') proximo = abas.length - 1;
      selecionarCategoria(abas[proximo].dataset.categoria);
      abas[proximo].focus();
    });
  });
}

if (campoBusca) {
  campoBusca.addEventListener('input', aplicarFiltros);
}

if (btnLimpar && campoBusca) {
  btnLimpar.addEventListener('click', () => {
    campoBusca.value = '';
    selecionarCategoria('todos');
    campoBusca.focus();
  });
}

// 4. Copiar endereco
const btnCopiar = $('#copiar');
const statusCopiado = $('#copiado');
if (btnCopiar && statusCopiado) {
  btnCopiar.addEventListener('click', async () => {
    const texto = btnCopiar.dataset.texto;
    try {
      await navigator.clipboard.writeText(texto);
      statusCopiado.textContent = 'Endereço copiado.';
    } catch {
      statusCopiado.textContent = `Endereço: ${texto}`;
    }
  });
}

// 5. Avisos em modo demonstracao
const avisoDialog = $('#aviso');
const avisoTexto = $('#aviso-p');
const mensagensAviso = {
  whatsapp: 'No site do cliente, este botão abre direto uma conversa no WhatsApp da lanchonete.',
  mapa: 'No site do cliente, este botão abre a rota até a lanchonete no Google Maps.',
  telefone: 'No site do cliente, este botão faz a ligação direta para a lanchonete.'
};

if (avisoDialog && avisoTexto) {
  $$('[data-aviso]').forEach(btn => {
    btn.addEventListener('click', () => {
      avisoTexto.textContent = mensagensAviso[btn.dataset.aviso] || 'Recurso ativo na versão publicada do cliente.';
      avisoDialog.showModal();
    });
  });
}

// 6. Barra fixa no celular
const barra = $('#barra');
if (barra && 'IntersectionObserver' in window) {
  const visiveis = new Set();
  const obs = new IntersectionObserver(entradas => {
    entradas.forEach(item => {
      if (item.isIntersecting) visiveis.add(item.target);
      else visiveis.delete(item.target);
    });
    const esconderBarra = visiveis.size > 0;
    barra.hidden = esconderBarra;
    document.body.classList.toggle('com-barra', !esconderBarra);
  });

  ['.abertura', '#onde', 'footer'].forEach(sel => {
    const alvo = $(sel);
    if (alvo) obs.observe(alvo);
  });
}
