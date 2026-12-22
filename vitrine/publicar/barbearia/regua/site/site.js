const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const config = JSON.parse($('#config').textContent);

// Aberto ou fechado, sempre pelo horário de Brasília
const dias = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
const nomes = { dom: 'domingo', seg: 'segunda', ter: 'terça', qua: 'quarta', qui: 'quinta', sex: 'sexta', sab: 'sábado' };
const hora = h => h.replace(/^0/, '').replace(':00', 'h').replace(':', 'h');

function agora() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date()).map(x => [x.type, x.value]));
  return { dia: dias[new Date(`${p.year}-${p.month}-${p.day}T12:00:00Z`).getUTCDay()], t: `${p.hour}:${p.minute}` };
}

function situacao() {
  const { dia, t } = agora();
  const hoje = config.horario[dia];
  if (hoje && t >= hoje[0] && t < hoje[1]) return { dia, texto: `Aberto agora, até ${hora(hoje[1])}` };
  if (hoje && t < hoje[0]) return { dia, texto: `Abre hoje às ${hora(hoje[0])}` };
  for (let n = 1; n <= 7; n++) {
    const k = dias[(dias.indexOf(dia) + n) % 7];
    if (config.horario[k]) return { dia, texto: `Fechado agora. Abre ${n === 1 ? 'amanhã' : nomes[k]} às ${hora(config.horario[k][0])}` };
  }
  return { dia, texto: 'Fechado agora' };
}

function mostrarHorario() {
  const s = situacao();
  $$('[data-situacao]').forEach(el => { el.textContent = s.texto; });
  $$('tr[data-dia]').forEach(tr => {
    if (tr.dataset.dia === s.dia) tr.setAttribute('aria-current', 'date'); else tr.removeAttribute('aria-current');
  });
}
mostrarHorario();
setInterval(mostrarHorario, 60000);

// Barra fixa marca a seção atual; botão do canto volta ao topo
const topo = $('.topo');
const marcas = $$('.topo nav a, .topo .botao').map(a => ({ a, secao: $(a.getAttribute('href')) }));

function situarNaPagina() {
  const fim = document.documentElement.scrollHeight - innerHeight;
  const linha = topo.offsetHeight + innerHeight * 0.3;
  let atual = null;
  marcas.filter(m => m.secao.getBoundingClientRect().top <= linha)
    .sort((x, y) => x.secao.offsetTop - y.secao.offsetTop)
    .forEach(m => { atual = m; });
  if (fim > 0 && scrollY >= fim - 2) atual = marcas.find(m => m.secao.id === 'visite');
  marcas.forEach(m => { if (m === atual) m.a.setAttribute('aria-current', 'true'); else m.a.removeAttribute('aria-current'); });
  $('.subir').classList.toggle('escondido', scrollY < 300);
}

// As âncoras param logo abaixo da barra
new ResizeObserver(() => {
  document.documentElement.style.scrollPaddingTop = `${topo.offsetHeight}px`;
  situarNaPagina();
}).observe(topo);
addEventListener('scroll', situarNaPagina, { passive: true });
addEventListener('resize', situarNaPagina);
situarNaPagina();

// Avisos da demonstração
const avisos = {
  whatsapp: 'No site do cliente, este botão abre uma conversa no WhatsApp da barbearia.',
  mapa: 'No site do cliente, este botão abre a rota até a barbearia no Google Maps.',
  telefone: 'No site do cliente, este botão liga para a barbearia.',
  instagram: 'No site do cliente, este link abre o Instagram da barbearia.',
  avaliacoes: 'No site do cliente, este botão abre as avaliações da barbearia no Google.',
};
$$('[data-aviso]').forEach(b => b.addEventListener('click', () => {
  $('#aviso-p').textContent = avisos[b.dataset.aviso];
  $('#aviso').showModal();
}));

$('#copiar').addEventListener('click', async ev => {
  const texto = ev.currentTarget.dataset.texto;
  try { await navigator.clipboard.writeText(texto); $('#copiado').textContent = 'Endereço copiado.'; }
  catch { $('#copiado').textContent = `Não deu para copiar. O endereço é: ${texto}`; }
});
