const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const movimentoReduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const progressoBarra = $('#progresso-barra');
const btnVoltarTopo = $('#voltar-topo');
let frameScroll = 0;

function atualizarRolagem() {
  frameScroll = 0;
  const y = window.scrollY;
  if (progressoBarra) {
    const maximo = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const fracao = Math.min(1, Math.max(0, y / maximo));
    progressoBarra.style.transform = `scaleX(${fracao})`;
  }
  if (btnVoltarTopo) {
    btnVoltarTopo.classList.toggle('ativo', y > 300);
  }
}

function agendarRolagem() {
  if (!frameScroll) frameScroll = window.requestAnimationFrame(atualizarRolagem);
}

atualizarRolagem();
window.addEventListener('scroll', agendarRolagem, { passive: true });
window.addEventListener('resize', agendarRolagem, { passive: true });

if (btnVoltarTopo) {
  btnVoltarTopo.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: movimentoReduzido ? 'auto' : 'smooth' });
  });
}

const real = n => new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: Number.isInteger(n) ? 0 : 2
}).format(n);

const normalizar = str =>
  String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const catalogoLista = JSON.parse($('#catalogo').textContent);
const catalogo = Object.fromEntries(catalogoLista.map(item => [item.id, item]));

// Estado da lista de apoio da mesa (nao envia pedido online)
const quantidades = new Map();
let pessoasDividir = 1;
let categoriaAtiva = 'todos';

// 1. Filtros: busca, sem carne e abas
const campoBusca = $('#busca-mesa');
const checkVeg = $('#so-veg');
const abas = $$('.abas-mesa [role="tab"]');
const blocos = $$('[data-bloco]');
const faixaDestaques = $('#destaques-mesa');
const semResultados = $('#sem-resultados');

function aplicarFiltros() {
  const termo = normalizar(campoBusca.value.trim());
  const soVeg = checkVeg.checked;
  let totalVisiveis = 0;

  // Oculta os destaques quando o cliente esta filtrando especificamente
  if (faixaDestaques) {
    faixaDestaques.hidden = Boolean(termo || soVeg || categoriaAtiva !== 'todos');
  }

  blocos.forEach(bloco => {
    const bateCat = categoriaAtiva === 'todos' || bloco.dataset.bloco === categoriaAtiva;
    let visiveisNoBloco = 0;

    bloco.querySelectorAll('.item-menu').forEach(li => {
      const bateVeg = !soVeg || li.dataset.veg === '1';
      const bateTermo = !termo || normalizar(li.dataset.busca).includes(termo);
      const mostrar = bateCat && bateVeg && bateTermo;
      li.hidden = !mostrar;
      if (mostrar) visiveisNoBloco++;
    });

    const esconder = visiveisNoBloco === 0;
    bloco.hidden = esconder;
    bloco.classList.remove('entrando');
    if (!esconder && !movimentoReduzido) {
      void bloco.offsetWidth;
      bloco.classList.add('entrando');
    }
    totalVisiveis += visiveisNoBloco;
  });

  if (semResultados) {
    semResultados.hidden = totalVisiveis > 0;
  }
  agendarRolagem();
}

function selecionarAba(cat) {
  categoriaAtiva = cat;
  abas.forEach(aba => {
    const ativa = aba.dataset.cat === cat;
    aba.setAttribute('aria-selected', String(ativa));
    aba.tabIndex = ativa ? 0 : -1;
  });
  aplicarFiltros();
}

abas.forEach((aba, i) => {
  aba.addEventListener('click', () => selecionarAba(aba.dataset.cat));
  aba.addEventListener('keydown', ev => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(ev.key)) return;
    ev.preventDefault();
    let prox = i;
    if (ev.key === 'ArrowRight') prox = (i + 1) % abas.length;
    if (ev.key === 'ArrowLeft') prox = (i - 1 + abas.length) % abas.length;
    if (ev.key === 'Home') prox = 0;
    if (ev.key === 'End') prox = abas.length - 1;
    selecionarAba(abas[prox].dataset.cat);
    abas[prox].focus();
  });
});

campoBusca.addEventListener('input', aplicarFiltros);
checkVeg.addEventListener('change', aplicarFiltros);

$('#limpar-filtros').addEventListener('click', () => {
  campoBusca.value = '';
  checkVeg.checked = false;
  selecionarAba('todos');
});

// 2. Controle da lista da mesa (+ Anotar / - qtd +)
function alterarQtd(id, delta) {
  if (!catalogo[id]) return;
  const atual = quantidades.get(id) || 0;
  const proximo = Math.max(0, atual + delta);
  if (proximo === 0) quantidades.delete(id);
  else quantidades.set(id, proximo);
  sincronizarControles(id);
  atualizarResumo();
}

function sincronizarControles(id) {
  const qtd = quantidades.get(id) || 0;
  const item = catalogo[id];
  $$(`[data-controle="${id}"]`).forEach(box => {
    if (qtd === 0) {
      box.innerHTML = `<button type="button" class="btn-anotar" data-acao="mais" data-id="${id}" aria-label="Anotar ${item.nome}">+ Anotar</button>`;
    } else {
      box.innerHTML = `<div class="stepper">
        <button type="button" data-acao="menos" data-id="${id}" aria-label="Remover um ${item.nome}">-</button>
        <span aria-live="polite">${qtd}</span>
        <button type="button" data-acao="mais" data-id="${id}" aria-label="Adicionar mais um ${item.nome}">+</button>
      </div>`;
    }
  });
}

document.addEventListener('click', ev => {
  const btn = ev.target.closest('[data-acao]');
  if (!btn) return;
  const id = btn.dataset.id;
  if (btn.dataset.acao === 'mais') alterarQtd(id, 1);
  if (btn.dataset.acao === 'menos') alterarQtd(id, -1);
});

const barraLista = $('#barra-lista');
const resumoQtd = $('#resumo-qtd');
const resumoTotal = $('#resumo-total');
const modalLista = $('#modal-lista');
const listaEscolhidos = $('#lista-escolhidos');
const modalTotal = $('#modal-total');
const valorPessoa = $('#valor-pessoa');
const statusCopia = $('#status-copia');

function calcularTotais() {
  let qtdTotal = 0;
  let soma = 0;
  quantidades.forEach((qtd, id) => {
    qtdTotal += qtd;
    soma += catalogo[id].preco * qtd;
  });
  return { qtdTotal, soma };
}

function atualizarResumo() {
  const { qtdTotal, soma } = calcularTotais();
  const temItens = qtdTotal > 0;
  barraLista.hidden = !temItens;
  document.body.classList.toggle('com-lista', temItens);
  resumoQtd.textContent = qtdTotal === 1 ? '1 item anotado' : `${qtdTotal} itens anotados`;
  resumoTotal.textContent = real(soma);

  if (modalLista.open) {
    renderizarModalLista();
  }
}

function renderizarModalLista() {
  const { qtdTotal, soma } = calcularTotais();
  if (qtdTotal === 0) {
    modalLista.close();
    return;
  }

  listaEscolhidos.innerHTML = '';
  quantidades.forEach((qtd, id) => {
    const item = catalogo[id];
    const li = document.createElement('li');
    li.innerHTML = `
      <div class="escolhido-info">
        <strong>${item.nome}</strong>
        <span class="texto-aux">${qtd}x ${real(item.preco)} = ${real(item.preco * qtd)}</span>
      </div>
      <div class="stepper">
        <button type="button" data-acao="menos" data-id="${id}" aria-label="Remover um ${item.nome}">-</button>
        <span>${qtd}</span>
        <button type="button" data-acao="mais" data-id="${id}" aria-label="Adicionar um ${item.nome}">+</button>
      </div>`;
    listaEscolhidos.appendChild(li);
  });

  modalTotal.textContent = real(soma);
  if (pessoasDividir > 1) {
    valorPessoa.textContent = `Dividido por ${pessoasDividir}: ${real(soma / pessoasDividir)} por pessoa`;
    valorPessoa.hidden = false;
  } else {
    valorPessoa.hidden = true;
  }
}

$('#abrir-lista').addEventListener('click', () => {
  statusCopia.textContent = '';
  renderizarModalLista();
  modalLista.showModal();
});

$$('.opcoes-dividir button').forEach(btn => {
  btn.addEventListener('click', () => {
    pessoasDividir = Number(btn.dataset.pessoas);
    $$('.opcoes-dividir button').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    renderizarModalLista();
  });
});

$('#limpar-lista').addEventListener('click', () => {
  const ids = [...quantidades.keys()];
  quantidades.clear();
  ids.forEach(sincronizarControles);
  atualizarResumo();
  modalLista.close();
});

$('#copiar-lista').addEventListener('click', async () => {
  const { soma } = calcularTotais();
  const linhas = ['Lista da mesa:'];
  quantidades.forEach((qtd, id) => {
    const item = catalogo[id];
    linhas.push(`${qtd}x ${item.nome} (${real(item.preco * qtd)})`);
  });
  linhas.push(`Total estimado: ${real(soma)}`);
  if (pessoasDividir > 1) {
    linhas.push(`Por pessoa (${pessoasDividir}): ${real(soma / pessoasDividir)}`);
  }
  const texto = linhas.join('\n');
  try {
    await navigator.clipboard.writeText(texto);
    statusCopia.textContent = 'Lista copiada para a área de transferência.';
  } catch {
    statusCopia.textContent = 'Não foi possível copiar automaticamente neste navegador.';
  }
});

// 3. Modal de informacoes da casa + botoes de fechar
const modalInfo = $('#modal-info');
$('#abrir-info').addEventListener('click', () => modalInfo.showModal());

$$('[data-fechar]').forEach(btn => {
  btn.addEventListener('click', () => {
    const alvo = document.getElementById(btn.dataset.fechar);
    if (alvo) alvo.close();
  });
});
