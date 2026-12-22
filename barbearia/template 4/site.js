const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const config = JSON.parse($('#config').textContent);
const parado = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- Aberto ou fechado e quem tá hoje, sempre pelo horário de Brasília ----------
const dias = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
const nomes = { dom: 'domingo', seg: 'segunda', ter: 'terça', qua: 'quarta', qui: 'quinta', sex: 'sexta', sab: 'sábado' };
const hora = h => h.replace(/^0/, '').replace(':00', 'h').replace(':', 'h');

function agora() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date()).map(x => [x.type, x.value]));
  return { dia: dias[new Date(`${p.year}-${p.month}-${p.day}T12:00:00Z`).getUTCDay()], t: `${p.hour}:${p.minute}` };
}
// Próximo dia, depois de hoje, em que a casa abre e que está na lista
function proximo(dia, lista = dias) {
  for (let n = 1; n <= 7; n++) {
    const k = dias[(dias.indexOf(dia) + n) % 7];
    if (config.horario[k] && lista.includes(k)) return { k, quando: n === 1 ? 'amanhã' : nomes[k] };
  }
  return null;
}
function situacao({ dia, t }) {
  const hoje = config.horario[dia], depois = proximo(dia);
  if (hoje && t >= hoje[0] && t < hoje[1]) return { sim: true, texto: `Aberto agora, até ${hora(hoje[1])}` };
  if (hoje && t < hoje[0]) return { sim: false, texto: `Abre hoje às ${hora(hoje[0])}` };
  return { sim: false, texto: depois ? `Fechado agora. Abre ${depois.quando} às ${hora(config.horario[depois.k][0])}` : 'Fechado agora' };
}
function turno({ dia, t }, lista) {
  const hoje = lista.includes(dia) && config.horario[dia], depois = proximo(dia, lista);
  if (hoje && t < hoje[0]) return { sim: true, texto: `Tá hoje, a partir das ${hora(hoje[0])}` };
  if (hoje && t < hoje[1]) return { sim: true, texto: `Tá hoje, até ${hora(hoje[1])}` };
  return { sim: false, texto: depois ? `Volta ${depois.quando}` : 'De folga' };
}
function escrever(el, { sim, texto }) {
  el.classList.toggle('sim', sim);
  if (el.firstElementChild.textContent !== texto) el.firstElementChild.textContent = texto;
}
function mostrarHorario() {
  const a = agora(), s = situacao(a);
  $$('[data-situacao]').forEach(el => escrever(el, s));
  $$('.equipe li').forEach(li => escrever(li.querySelector('[data-turno]'), turno(a, li.dataset.dias.split(' '))));
  $$('[data-dia]').forEach(el => { if (el.dataset.dia === a.dia) el.setAttribute('aria-current', 'date'); else el.removeAttribute('aria-current'); });
}
mostrarHorario();
setInterval(mostrarHorario, 60000);

// ---------- O ônibus do topo anda pela linha conforme a página rola ----------
const topo = $('#topo'), linha = $('.linha'), onibus = $('.onibus'), subir = $('.subir');
const paradas = $$('.linha a').map(a => ({ a, secao: $(a.getAttribute('href')) }));
let pontos = [], chegadas = [], meio = 0, barra = 0; // x de cada parada na linha e a rolagem em que o ônibus chega nela
let x = null, alvo = 0, sentido = 1, quadro = 0, antes = 0, flutua = true;

function medir() {
  const l = linha.getBoundingClientRect(), fim = document.documentElement.scrollHeight - innerHeight;
  barra = Math.floor(topo.getBoundingClientRect().height + parseFloat(getComputedStyle(topo).top)) - 2; // altura que fica presa na tela, com folga para a seção de cima não vazar
  meio = onibus.clientWidth / 2;
  flutua = getComputedStyle(subir).position === 'fixed';
  pontos = [meio + 2, ...paradas.map(({ a }) => { const r = a.getBoundingClientRect(); return r.left - l.left + r.width / 2; })];
  chegadas = [0, ...paradas.map(({ secao }) => Math.min(secao.getBoundingClientRect().top + scrollY - barra - innerHeight * .3, fim - 1))];
}
// Fica parado no ponto enquanto a pessoa começa a ler a seção e chega no próximo junto com a próxima seção
function posicao() {
  let i = 0;
  while (i < paradas.length && scrollY >= chegadas[i + 1]) i++;
  if (i === paradas.length || parado.matches) return { i, x: pontos[i] };
  const h = innerHeight, chega = chegadas[i + 1];
  const sai = Math.min(Math.max(chegadas[i] + h * (i ? .36 : .05), chega - h * .75), chega - h * .2);
  const f = Math.max(0, (scrollY - sai) / (chega - sai));
  return { i, x: pontos[i] + (pontos[i + 1] - pontos[i]) * f * f * (3 - 2 * f) };
}
function estacionar() { onibus.style.transform = `translateX(${(x - meio).toFixed(2)}px) scaleX(${sentido})`; }
function andar(t) {
  const falta = alvo - x, passo = 1 - Math.exp(-Math.min(t - antes, 60) / 90);
  antes = t;
  if (Math.abs(falta) > 1.5) sentido = Math.sign(falta);
  x = Math.abs(falta) < .3 ? alvo : x + falta * passo;
  if (x === pontos[0]) sentido = 1; // no começo da linha, vira de frente pra sair de novo
  estacionar();
  quadro = x === alvo ? 0 : requestAnimationFrame(andar);
}

// Nada passa por cima das fotos nem da conta: no computador, o botão de subir some quando encostaria nelas
const livres = $$('main img, .casas, #soma');
function botaoSubir() {
  const b = subir.getBoundingClientRect();
  const encosta = flutua && livres.some(el => { const r = el.getBoundingClientRect(); return r.left < b.right + 8 && r.right > b.left - 8 && r.top < b.bottom + 40 && r.bottom > b.top - 40; });
  subir.classList.toggle('escondido', scrollY < innerHeight * .6 || encosta);
}
function aoRolar() {
  const p = posicao();
  paradas.forEach(({ a }, n) => { if (n + 1 === p.i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  alvo = p.x;
  if (x === null || parado.matches) { x = alvo; estacionar(); }
  else if (!quadro && x !== alvo) { antes = performance.now(); quadro = requestAnimationFrame(andar); }
  botaoSubir();
}
function ajustar() {
  medir();
  document.documentElement.style.scrollPaddingTop = `${barra}px`; // as âncoras param abaixo da barra
  aoRolar();
}
ajustar();
addEventListener('scroll', aoRolar, { passive: true });
addEventListener('resize', ajustar);
new ResizeObserver(ajustar).observe(document.body);

// ---------- A conta: marcou, pintou, somou ----------
const caixas = $$('#conta input');
const real = n => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n);
const juntar = new Intl.ListFormat('pt-BR');
let mensagem = config.zap.semPedido;

function somar() {
  const pedidos = caixas.filter(c => c.checked).map(c => config.servicos[c.value]);
  const servicos = juntar.format(pedidos.map(p => p.nome));
  const soma = real(pedidos.reduce((s, p) => s + p.preco, 0)), aPartir = pedidos.some(p => p.aPartir);
  const rotulo = document.createElement('small');
  rotulo.textContent = 'a partir de ';
  $('#total').replaceChildren(...(!pedidos.length ? [config.vazio] : aPartir ? [rotulo, soma] : [`Deu ${soma}`]));
  $('#itens').textContent = servicos;
  $('#soma').classList.toggle('vazia', !pedidos.length);
  mensagem = pedidos.length ? config.zap.comPedido.replace('{servicos}', () => servicos).replace('{conta}', () => `${aPartir ? 'Fica a partir de' : 'Deu'} ${soma}`) : config.zap.semPedido;
  $$('a[data-zap]').forEach(a => { a.href = `${config.zap.url}?text=${encodeURIComponent(mensagem)}`; });
}
caixas.forEach(c => c.addEventListener('change', somar));
$('#conta').addEventListener('submit', ev => ev.preventDefault());
somar();

// "Quero esse" leva até a conta e marca o serviço quando a lista já está na tela
$$('[data-quero]').forEach(a => a.addEventListener('click', () => {
  const caixa = caixas.find(c => c.value === a.dataset.quero);
  let feito = false;
  const marcar = () => { if (!feito) { feito = true; caixa.checked = true; somar(); } };
  if ('onscrollend' in window) addEventListener('scrollend', marcar, { once: true });
  setTimeout(marcar, 1100); // reserva, para quando a página nem chega a rolar
}));

// ---------- Avisos da demonstração ----------
const avisos = {
  whatsapp: 'No site do cliente, esta mensagem abre pronta no WhatsApp da barbearia:',
  mapa: 'No site do cliente, este botão abre a rota até a barbearia no Google Maps.',
  telefone: 'No site do cliente, este botão liga para a barbearia.',
  instagram: 'No site do cliente, este link abre o Instagram da barbearia.',
};
function aviso(tipo) {
  $('#aviso-p').textContent = avisos[tipo];
  $('#aviso-msg').hidden = tipo !== 'whatsapp';
  $('#aviso-msg').textContent = mensagem;
  $('#aviso').showModal();
}
$$('button[data-zap]').forEach(b => b.addEventListener('click', () => aviso('whatsapp')));
$$('[data-aviso]').forEach(b => b.addEventListener('click', () => aviso(b.dataset.aviso)));

$('#copiar').addEventListener('click', async ev => {
  const texto = ev.currentTarget.dataset.texto;
  try { await navigator.clipboard.writeText(texto); $('#copiado').textContent = 'Endereço copiado.'; }
  catch { $('#copiado').textContent = `Não deu para copiar. O endereço é: ${texto}`; }
});
