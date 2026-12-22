const $ = s => document.querySelector(s);
const config = JSON.parse($('#config').textContent);
const dias = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
const nomes = { dom: 'domingo', seg: 'segunda', ter: 'terça', qua: 'quarta', qui: 'quinta', sex: 'sexta', sab: 'sábado' };
const hora = h => h.replace(/^0/, '').replace(':00', 'h').replace(':', 'h');
const minutos = h => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));
const relogio = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

// Data e hora de Brasília, mesmo que o celular esteja em outro fuso.
function agora() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date()).map(x => [x.type, x.value]));
  return { data: `${p.year}-${p.month}-${p.day}`, t: `${p.hour}:${p.minute}` };
}
const diaDe = data => dias[new Date(`${data}T12:00:00Z`).getUTCDay()];

function situacao() {
  const { data, t } = agora();
  const i = dias.indexOf(diaDe(data));
  const hoje = config.horario[dias[i]];
  if (hoje && t >= hoje[0] && t < hoje[1]) return { dia: dias[i], texto: `Aberto agora, até ${hora(hoje[1])}` };
  if (hoje && t < hoje[0]) return { dia: dias[i], texto: `Abre hoje às ${hora(hoje[0])}` };
  for (let n = 1; n <= 7; n++) {
    const k = dias[(i + n) % 7];
    if (config.horario[k]) return { dia: dias[i], texto: `Fechado agora. Abre ${n === 1 ? 'amanhã' : nomes[k]} às ${hora(config.horario[k][0])}` };
  }
  return { dia: dias[i], texto: 'Fechado agora' };
}
function mostrar() {
  const s = situacao();
  $('#situacao').textContent = s.texto;
  document.querySelectorAll('[data-dia]').forEach(tr => {
    if (tr.dataset.dia === s.dia) tr.setAttribute('aria-current', 'date'); else tr.removeAttribute('aria-current');
  });
}
mostrar();
setInterval(mostrar, 60000);

// Barra fixa: uma etiqueta dourada anda até a seção atual e pinga; botão do canto volta ao topo
const topo = $('#topo'), subir = $('.subir');
const itens = [...document.querySelectorAll('.topo nav a, .topo > .botao')].map(a => ({ a, secao: $(a.getAttribute('href')), copia: document.createElement('span') }));
const fotos = [...document.querySelectorAll('main img')];
let atual = null, destino = null, desistir; // destino: para onde um clique está rolando a página

// A etiqueta é uma camada dourada com o texto já escuro, recortada no item atual.
// Assim a cor da letra nunca fica fora de sincronia com o dourado.
const destaque = document.createElement('div'), gota = document.createElement('i');
destaque.className = 'destaque';
gota.className = 'gota';
destaque.setAttribute('aria-hidden', 'true');
gota.setAttribute('aria-hidden', 'true');
itens.forEach(i => { i.copia.innerHTML = i.a.innerHTML; destaque.append(i.copia); });
topo.append(destaque, gota);

function caixa(el) {
  const t = topo.getBoundingClientRect(), r = el.getBoundingClientRect();
  return { x: r.left - t.left, y: r.top - t.top, l: r.width, a: r.height, larg: t.width, alt: t.height };
}
function copiar() {
  itens.forEach(({ a, copia }) => {
    const c = caixa(a), s = getComputedStyle(a), icone = copia.querySelector('svg');
    Object.assign(copia.style, { left: `${c.x}px`, top: `${c.y}px`, width: `${c.l}px`, height: `${c.a}px`,
      fontFamily: s.fontFamily, fontSize: s.fontSize, fontWeight: s.fontWeight, letterSpacing: s.letterSpacing, textTransform: s.textTransform });
    if (icone) icone.style.display = getComputedStyle(a.querySelector('svg')).display;
  });
}
function recortar(animar) {
  destaque.classList.toggle('visivel', !!atual);
  if (!atual) return;
  const c = caixa(atual.a);
  if (!animar) destaque.style.transition = 'none';
  destaque.style.clipPath = `inset(${c.y}px ${c.larg - c.x - c.l}px ${c.alt - c.y - c.a}px ${c.x}px round 2px)`;
  gota.style.left = `${c.x + c.l / 2}px`;
  gota.style.top = `${c.y + c.a}px`;
  if (!animar) { void destaque.offsetWidth; destaque.style.transition = ''; }
}
function marcar(item) {
  if (item === atual) return;
  const jaVisivel = !!atual;
  atual = item;
  itens.forEach(i => { if (i === atual) i.a.setAttribute('aria-current', 'true'); else i.a.removeAttribute('aria-current'); });
  recortar(jaVisivel);
  gota.classList.remove('pingando');
  if (atual) { void gota.offsetWidth; gota.classList.add('pingando'); } // reinicia a animação
}
function secaoAtual() {
  if (scrollY >= document.documentElement.scrollHeight - innerHeight - 2) return itens.find(i => i.secao.id === 'agendar');
  const linha = topo.offsetHeight + innerHeight * 0.3;
  return itens.filter(i => i.secao.getBoundingClientRect().top <= linha).sort((x, y) => x.secao.offsetTop - y.secao.offsetTop).pop() ?? null;
}
// O botão de subir some quando passaria por cima de uma foto.
function botaoSubir() {
  const b = subir.getBoundingClientRect();
  const sobreFoto = fotos.some(f => { const r = f.getBoundingClientRect(); return r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top; });
  subir.classList.toggle('escondido', scrollY < 300 || sobreFoto);
}
function soltar() { destino = null; clearTimeout(desistir); marcar(secaoAtual()); }
function acompanhar() {
  const onde = destino ? destino.getBoundingClientRect().top + scrollY - topo.offsetHeight : 0;
  const alvo = Math.max(0, Math.min(onde, document.documentElement.scrollHeight - innerHeight));
  clearTimeout(desistir);
  if (Math.abs(scrollY - alvo) <= 2) soltar(); else desistir = setTimeout(soltar, 3000); // reserva, caso a rolagem pare no meio
}
function aoRolar() {
  if (destino) acompanhar(); else marcar(secaoAtual());
  botaoSubir();
}
function ajustar() {
  document.documentElement.style.scrollPaddingTop = `${topo.offsetHeight}px`; // as âncoras param abaixo da barra
  copiar();
  recortar(false);
  aoRolar();
}

// Ao clicar num link, a etiqueta vai direto ao destino, sem passar piscando pelas seções do meio.
document.addEventListener('click', ev => {
  const href = ev.target.closest('a[href^="#"]')?.getAttribute('href');
  const item = itens.find(i => i.a.getAttribute('href') === href) ?? null;
  if (!item && href !== '#inicio') return;
  destino = $(href);
  marcar(item);
  acompanhar();
});
['wheel', 'touchstart', 'keydown'].forEach(t => addEventListener(t, () => { if (destino) soltar(); }, { passive: true }));
new ResizeObserver(ajustar).observe(topo);
addEventListener('scroll', aoRolar, { passive: true });
addEventListener('resize', ajustar);
document.fonts.ready.then(ajustar);

// Pedido de horário
const form = $('#pedido'), { servico, barbeiro, dia, hora: horaSel, nome } = form.elements;
dia.min = agora().data;

// Só oferece horários dentro do expediente, que ainda não passaram e em que o serviço cabe até fechar.
function horarios() {
  const escolhida = horaSel.value, data = dia.value;
  const vazio = texto => { horaSel.replaceChildren(new Option(texto, '')); horaSel.disabled = true; };
  $('#erro').textContent = '';
  if (!data) return vazio('Escolha o dia');
  if (data < dia.min) return vazio('Essa data já passou');
  const faixa = config.horario[diaDe(data)];
  if (!faixa) return vazio('Fechado nesse dia');
  const { data: hoje, t } = agora();
  const lista = [];
  for (let m = minutos(faixa[0]); m + config.servicos[servico.value].minutos <= minutos(faixa[1]); m += 30) {
    if (data > hoje || m > minutos(t)) lista.push(relogio(m));
  }
  if (!lista.length) return vazio('Sem horário nesse dia');
  horaSel.replaceChildren(new Option('Escolha a hora', ''), ...lista.map(h => new Option(h, h)));
  horaSel.disabled = false;
  if (lista.includes(escolhida)) horaSel.value = escolhida;
}
dia.addEventListener('input', horarios);
servico.addEventListener('change', horarios);

document.querySelectorAll('[data-servico]').forEach(a => a.addEventListener('click', () => { servico.value = a.dataset.servico; horarios(); }));
document.querySelectorAll('[data-barbeiro]').forEach(a => a.addEventListener('click', () => { barbeiro.value = a.dataset.barbeiro; }));

function aviso(texto, mensagem) {
  $('#aviso-p').textContent = texto;
  $('#aviso-msg').textContent = mensagem || '';
  $('#aviso-msg').hidden = !mensagem;
  $('#aviso').showModal();
}

form.addEventListener('submit', ev => {
  ev.preventDefault();
  const falta = !dia.value ? [dia, 'Escolha o dia.']
    : !horaSel.value ? [horaSel.disabled ? dia : horaSel, horaSel.disabled ? 'Escolha outro dia.' : 'Escolha a hora.']
    : !nome.value.trim() ? [nome, 'Escreva o seu nome.'] : null;
  if (falta) { $('#erro').textContent = falta[1]; falta[0].focus(); return; }
  const s = config.servicos[servico.value];
  const data = dia.value.split('-').reverse().join('/');
  const msg = `Oi! Sou ${nome.value.trim()} e quero pedir um horário.\nServiço: ${s.nome} (${s.preco})\nDia: ${data} às ${horaSel.value}\nBarbeiro: ${barbeiro.value || 'quem estiver livre'}`;
  if (config.whatsapp) window.open(`https://wa.me/${config.whatsapp}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  else if (config.demonstracao) aviso('No site do cliente, esta mensagem abre pronta no WhatsApp da barbearia:', msg);
  else $('#erro').textContent = 'O WhatsApp da barbearia ainda não foi cadastrado. Ligue para marcar.';
});

const avisos = {
  whatsapp: 'No site do cliente, este botão abre uma conversa no WhatsApp da barbearia.',
  mapa: 'No site do cliente, este botão abre a rota até a barbearia no Google Maps.',
  telefone: 'No site do cliente, este botão liga para a barbearia.',
};
document.querySelectorAll('[data-aviso]').forEach(b => b.addEventListener('click', () => aviso(avisos[b.dataset.aviso])));

$('#copiar').addEventListener('click', async ev => {
  const texto = ev.currentTarget.dataset.texto;
  try { await navigator.clipboard.writeText(texto); $('#copiado').textContent = 'Endereço copiado.'; }
  catch { $('#copiado').textContent = `Não deu para copiar. O endereço é: ${texto}`; }
});
