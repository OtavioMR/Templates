const $ = s => document.querySelector(s);
const horario = JSON.parse($('#horario').textContent);
const dias = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
const nomes = { dom: 'domingo', seg: 'segunda', ter: 'terça', qua: 'quarta', qui: 'quinta', sex: 'sexta', sab: 'sábado' };
const hora = h => h.replace(/^0/, '').replace(':00', 'h').replace(':', 'h');

// Situação pelo horário de Brasília, mesmo que o celular esteja em outro fuso.
function situacao(agora = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(agora).map(x => [x.type, x.value]));
  const i = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
  const t = `${p.hour}:${p.minute}`;
  const hoje = horario[dias[i]];
  if (hoje && t >= hoje[0] && t < hoje[1]) return { dia: dias[i], aberto: true, texto: `Aberto agora, até ${hora(hoje[1])}` };
  if (hoje && t < hoje[0]) return { dia: dias[i], aberto: false, texto: `Fechado agora. Abre hoje às ${hora(hoje[0])}` };
  for (let n = 1; n <= 7; n++) {
    const k = dias[(i + n) % 7];
    if (horario[k]) return { dia: dias[i], aberto: false, texto: `Fechado agora. Abre ${n === 1 ? 'amanhã' : nomes[k]} às ${hora(horario[k][0])}` };
  }
  return { dia: dias[i], aberto: false, texto: 'Fechado agora' };
}
function mostrar() {
  const s = situacao(), el = $('#situacao');
  el.textContent = s.texto;
  el.classList.toggle('aberto', s.aberto);
  el.hidden = false;
  document.querySelectorAll('[data-dia]').forEach(tr => {
    if (tr.dataset.dia === s.dia) tr.setAttribute('aria-current', 'date'); else tr.removeAttribute('aria-current');
  });
}
mostrar();
setInterval(mostrar, 60000);

$('#copiar').addEventListener('click', async ev => {
  const texto = ev.currentTarget.dataset.texto;
  try { await navigator.clipboard.writeText(texto); $('#copiado').textContent = 'Endereço copiado.'; }
  catch { $('#copiado').textContent = `Não deu para copiar. O endereço é: ${texto}`; }
});

const avisos = {
  whatsapp: 'No site do cliente, este botão abre uma conversa no WhatsApp da barbearia.',
  mapa: 'No site do cliente, este botão abre a rota até a barbearia no Google Maps.',
  telefone: 'No site do cliente, este botão liga para a barbearia.',
};
document.querySelectorAll('[data-aviso]').forEach(b => b.addEventListener('click', () => {
  $('#aviso-p').textContent = avisos[b.dataset.aviso];
  $('#aviso').showModal();
}));

// No celular, a barra aparece depois da abertura e some quando o endereço já está na tela.
const barra = $('#barra'), visiveis = new Set();
const obs = new IntersectionObserver(es => {
  es.forEach(x => x.isIntersecting ? visiveis.add(x.target) : visiveis.delete(x.target));
  barra.hidden = visiveis.size > 0;
});
[$('.abertura'), $('#onde'), $('footer')].forEach(x => obs.observe(x));
