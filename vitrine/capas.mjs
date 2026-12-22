// Fotografa e filma cada modelo no Chrome do computador, guarda tudo em capas/ e monta a vitrine de novo.
// Uso: node capas.mjs               (todos os modelos)
//      node capas.mjs regua         (só um, pelo nome do arquivo em conteudo/modelos)
//      node capas.mjs --sem-filme   (só as fotos, mais rápido)
// Precisa do Node 22 ou mais novo e do Chrome (ou Edge). Para os filmes, precisa também do ffmpeg.
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..'); // pasta Templates, onde ficam os modelos
const capas = join(aqui, 'capas');
const pedido = process.argv.slice(2).filter((p) => !p.startsWith('--'));
const ler = (...partes) => JSON.parse(readFileSync(join(aqui, ...partes), 'utf8'));

const modelos = readdirSync(join(aqui, 'conteudo/modelos')).filter((f) => f.endsWith('.json')).map((f) => ({ id: f.slice(0, -5), ...ler('conteudo/modelos', f) }));
const desconhecidos = pedido.filter((p) => !modelos.some((m) => m.id === p));
if (desconhecidos.length) sair(`Não achei: ${desconhecidos.join(', ')}. Os modelos são: ${modelos.map((m) => m.id).join(', ')}.`);
const lista = pedido.length ? modelos.filter((m) => pedido.includes(m.id)) : modelos;

const navegador = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((c) => c && existsSync(c));
if (!navegador) sair('Não achei o Chrome nem o Edge. Informe o caminho na variável CHROME.');
const ffmpeg = process.env.FFMPEG || 'ffmpeg';
const temFfmpeg = !spawnSync(ffmpeg, ['-version'], { stdio: 'ignore' }).error;
const comFilme = temFfmpeg && !process.argv.includes('--sem-filme');
if (!temFfmpeg) console.log('Não achei o ffmpeg, então não refiz os filmes. Quem não tem filme fica com a prévia parada.');

function sair(texto) { console.error(texto); process.exit(1); }
const dorme = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Servidor local, só para o Chrome abrir os modelos ----------
const tipos = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const cartazes = new Map(); // páginas feitas só para virar imagem do link
const servidor = createServer((req, res) => {
  const caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (cartazes.has(caminho)) { res.writeHead(200, { 'Content-Type': tipos['.html'] }); return res.end(cartazes.get(caminho)); }
  const arquivo = normalize(join(raiz, caminho));
  if (!arquivo.startsWith(normalize(raiz) + sep) || !existsSync(arquivo)) { res.writeHead(404); return res.end(); }
  try { const corpo = readFileSync(arquivo); res.writeHead(200, { 'Content-Type': tipos[extname(arquivo)] || 'application/octet-stream' }); res.end(corpo); } catch { res.writeHead(404); res.end(); }
});
await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${servidor.address().port}`;

// ---------- Conversa com o Chrome ----------
const perfil = join(tmpdir(), 'vitrine-chrome');
mkdirSync(perfil, { recursive: true });
const chrome = spawn(navegador, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--hide-scrollbars', '--no-first-run', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const endereco = await new Promise((ok, erro) => {
  let texto = '';
  chrome.stderr.on('data', (d) => { texto += d; const m = texto.match(/ws:\/\/\S+/); if (m) ok(m[0]); });
  setTimeout(() => erro(new Error('O Chrome não abriu. Se este comando já estiver rodando em outra janela, espere ele acabar.')), 15000);
}).catch((e) => sair(e.message));
const fio = new WebSocket(endereco);
await new Promise((ok) => { fio.onopen = ok; });
let numero = 0;
const esperando = new Map();
fio.onmessage = (e) => {
  const m = JSON.parse(e.data), f = m.id && esperando.get(m.id);
  if (!f) return;
  esperando.delete(m.id);
  if (m.error) f.erro(new Error(m.error.message)); else f.ok(m.result);
};
const cmd = (method, params = {}, sessionId) => new Promise((ok, erro) => { const id = ++numero; esperando.set(id, { ok, erro }); fio.send(JSON.stringify({ id, method, params, sessionId })); });

// Numa quinta-feira às 15h, para a foto sair com "Aberto agora" a qualquer hora do dia.
const relogio = `(()=>{const D=Date,dif=Date.UTC(2026,0,15,18)-D.now();window.Date=class extends D{constructor(...a){if(a.length)super(...a);else super(D.now()+dif)}static now(){return D.now()+dif}}})()`;
// No filme o tempo só anda quando a próxima imagem vai ser tirada. Assim o movimento sai liso, mesmo num computador lento.
const relogioDeFilme = `(()=>{const D=Date,real=requestAnimationFrame.bind(window),inicio=D.UTC(2026,0,15,18);let agora=0,n=0;const fila=new Map();
  window.Date=class extends D{constructor(...a){if(a.length)super(...a);else super(inicio+agora)}static now(){return inicio+agora}};performance.now=()=>agora;
  window.requestAnimationFrame=(f)=>{fila.set(++n,f);return n};window.cancelAnimationFrame=(i)=>fila.delete(i);
  window.__passar=(ms)=>{agora+=ms;const f=[...fila.values()];fila.clear();f.forEach(g=>g(agora));
    for(const a of document.getAnimations()){if(!a.__meu){a.__meu=1;a.pause()}const fim=a.effect.getComputedTiming().endTime,t=(a.currentTime||0)+ms;if(t>=fim)a.finish();else a.currentTime=t}
    return new Promise(ok=>real(()=>ok([fila.size+document.getAnimations().length,scrollY])))}})()`;

async function abrir(caminho, { largura, altura, celular = false, densidade = 1, filme = false }) {
  const { targetId } = await cmd('Target.createTarget', { url: 'about:blank', newWindow: true });
  const { sessionId } = await cmd('Target.attachToTarget', { targetId, flatten: true });
  const c = (m, p) => cmd(m, p, sessionId);
  const js = async (expression) => {
    const r = await c('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  await c('Page.enable');
  await c('Page.addScriptToEvaluateOnNewDocument', { source: filme ? relogioDeFilme : relogio });
  await c('Emulation.setDeviceMetricsOverride', { width: largura, height: altura, deviceScaleFactor: densidade, mobile: celular });
  if (!filme) await c('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await c('Page.navigate', { url: base + (cartazes.has(caminho) ? caminho : `/${caminho.split('/').map(encodeURIComponent).join('/')}/index.html`) });
  for (let i = 0; i < 150; i++) { await dorme(80); if (await js('document.readyState==="complete"&&location.href!=="about:blank"').catch(() => false)) break; }
  await js(`(async()=>{await document.fonts.ready;document.querySelectorAll('img').forEach(i=>i.loading='eager');await Promise.all([...document.images].map(i=>i.decode().catch(()=>1)))})()`);
  if (filme) await js('(async()=>{for(let i=0;i<40;i++)await __passar(33)})()'); else await dorme(400);
  const foto = async (arquivo, clip, qualidade = 82) => {
    const { data } = await c('Page.captureScreenshot', { format: arquivo.endsWith('.jpg') ? 'jpeg' : 'webp', quality: qualidade, clip });
    writeFileSync(join(capas, arquivo), Buffer.from(data, 'base64'));
    return { largura: Math.round(clip.width * clip.scale * densidade), altura: Math.round(clip.height * clip.scale * densidade) };
  };
  return { c, js, foto, fechar: () => cmd('Target.closeTarget', { targetId }) };
}

// ---------- Fotos ----------
async function fotografar(modelo, celular) {
  const medidas = {}, p = await abrir(modelo.pasta, celular ? { largura: 390, altura: 844, celular, densidade: 2 } : { largura: 1440, altura: 900 });
  const [width, height] = celular ? [390, 700] : [1440, 900];
  const par = async (nome, y) => {
    medidas[nome] = await p.foto(`${modelo.id}-${nome}.webp`, { x: 0, y, width, height, scale: 1 }, celular ? 76 : 82);
    medidas[`${nome}-menor`] = await p.foto(`${modelo.id}-${nome}-menor.webp`, { x: 0, y, width, height, scale: celular ? 0.625 : 0.5 });
  };
  await par(celular ? 'celular' : 'computador', 0);
  if (celular && modelo.detalhe?.seletor) {
    await p.js(`(async()=>{const s=document.querySelector(${JSON.stringify(modelo.detalhe.seletor)});if(!s)throw new Error('Não achei '+${JSON.stringify(modelo.detalhe.seletor)}+' no modelo');
      for(const m of ${JSON.stringify(modelo.detalhe.marcar || [])})document.querySelector(m)?.click();
      const ir=()=>scrollTo({top:s.getBoundingClientRect().top+scrollY-(parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0),behavior:'instant'});ir();await new Promise(r=>setTimeout(r,600));ir()})()`);
    await dorme(400);
    await par('detalhe', await p.js('scrollY'));
  }
  await p.fechar();
  return medidas;
}

// ---------- Filmes: o modelo sendo usado, seguindo o "filme" do arquivo dele ----------
// Passos: "ate" rola até uma parte ("ateCelular", se no celular for outra), "toca" clica, "escolhe" preenche com "valor" e "espera" são os segundos parado.
const QUADROS = 60;
const suave = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
async function filmar(modelo, celular) {
  const p = await abrir(modelo.pasta, celular ? { largura: 390, altura: 844, celular, densidade: 1.6, filme: true } : { largura: 1440, altura: 900, filme: true });
  const clip = celular ? { x: 0, width: 390, height: 487.5, scale: 1 } : { x: 0, width: 1440, height: 900, scale: 0.75 };
  const saida = join(capas, `${modelo.id}-filme-${celular ? 'celular' : 'computador'}.mp4`);
  const ff = spawn(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', `${QUADROS}`, '-c:v', 'mjpeg', '-i', '-', '-vf', 'crop=trunc(iw/2)*2:trunc(ih/2)*2:0:0,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '29', '-movflags', '+faststart', '-an', saida], { stdio: ['pipe', 'inherit', 'inherit'] });
  const fim = new Promise((ok, erro) => { ff.on('exit', (n) => (n ? erro(new Error('o ffmpeg não gravou o filme')) : ok())); });
  let ultimo;
  const gravar = (b) => (ff.stdin.write(b) ? null : new Promise((ok) => { ff.stdin.once('drain', ok); }));
  const quadro = async () => {
    const [vivos, y] = await p.js(`__passar(${1000 / QUADROS})`);
    const { data } = await p.c('Page.captureScreenshot', { format: 'jpeg', quality: 92, clip: { ...clip, y }, optimizeForSpeed: true });
    ultimo = Buffer.from(data, 'base64');
    await gravar(ultimo);
    return vivos;
  };
  // Enquanto nada se mexe, repete a última imagem em vez de fotografar de novo.
  const ficar = async (segundos) => {
    const total = Math.round(segundos * QUADROS);
    let i = 0;
    for (let vivos = 1; i < total && (vivos || i < 2); i++) vivos = await quadro();
    for (; i < total; i++) await gravar(ultimo);
  };
  const achar = (seletor) => `const e=document.querySelector(${JSON.stringify(seletor)});if(!e)throw new Error(${JSON.stringify(`${modelo.nome}: não achei ${seletor} para o filme`)});`;
  const rolar = async (seletor) => {
    const [de, para] = await p.js(`(()=>{${achar(seletor)}const m=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;return[scrollY,Math.max(0,Math.min(e.getBoundingClientRect().top+scrollY-m,document.documentElement.scrollHeight-innerHeight))]})()`);
    if (Math.abs(para - de) > 3000) { // muito longe: uma imagem se dissolve na outra, em vez de o site passar correndo
      await p.js(`(async()=>{const i=document.createElement('img');i.id='__antes';i.src='data:image/jpeg;base64,${ultimo.toString('base64')}';i.style.cssText='position:fixed;left:0;top:0;width:${clip.width}px;height:auto;max-width:none;z-index:2147483646;margin:0';await i.decode();document.body.append(i);scrollTo({top:${para},behavior:'instant'});for(let k=0;k<30;k++)await __passar(33)})()`);
      const total = Math.round(0.5 * QUADROS);
      for (let i = 1; i <= total; i++) { await p.js(`document.getElementById('__antes').style.opacity=${1 - suave(i / total)}`); await quadro(); }
      await p.js(`document.getElementById('__antes').remove()`);
      return;
    }
    const total = Math.round(Math.min(1.8, 0.8 + Math.abs(para - de) / 2400) * QUADROS);
    for (let i = 1; i <= total; i++) { await p.js(`scrollTo({top:${de + (para - de) * suave(i / total)},behavior:'instant'})`); await quadro(); }
  };
  // Um ponteiro mostra onde o cliente toca.
  let mao;
  const apontar = async (seletor, acao) => {
    const alvo = await p.js(`(()=>{${achar(seletor)}const b=e.getBoundingClientRect();return{x:b.x+Math.min(b.width/2,${celular ? 70 : 120}),y:b.y+b.height/2}})()`);
    const nova = !mao;
    if (nova) {
      mao = { x: alvo.x + (celular ? 60 : 260), y: alvo.y + (celular ? 90 : 220) };
      await p.js(`(()=>{const m=document.createElement('div');m.id='__mao';m.innerHTML=${JSON.stringify(celular
        ? '<div style="width:46px;height:46px;margin:-23px;border-radius:50%;background:rgb(0 0 0/.38);border:3px solid #fff;box-shadow:0 0 0 1px rgb(0 0 0/.35)"></div>'
        : '<svg width="44" height="44" viewBox="0 0 24 24" style="display:block;margin:-4px 0 0 -9px;filter:drop-shadow(0 2px 4px rgb(0 0 0/.4))"><path d="M5 2.5v17l4.6-4.3 2.9 6.6 2.9-1.3-2.9-6.4h6.2z" fill="#000" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>')};m.style.cssText='position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;opacity:0';document.documentElement.append(m)})()`);
    }
    const por = (x, y, escala, opacidade = 1) => p.js(`(()=>{const m=document.getElementById('__mao').style;m.transform='translate(${x}px,${y}px) scale(${escala})';m.opacity=${opacidade}})()`);
    const de = mao, total = Math.round(0.42 * QUADROS);
    for (let i = 1; i <= total; i++) { const k = suave(i / total); await por(de.x + (alvo.x - de.x) * k, de.y + (alvo.y - de.y) * k, 1, nova ? Math.min(1, (2 * i) / total) : 1); await quadro(); }
    for (const escala of [0.94, 0.86, 0.82, 0.82]) { await por(alvo.x, alvo.y, escala); await quadro(); }
    await p.js(`(()=>{${achar(seletor)}${acao}})()`);
    for (const escala of [0.88, 0.94, 0.98, 1]) { await por(alvo.x, alvo.y, escala); await quadro(); }
    mao = alvo;
  };
  // Modelo sem "filme" no arquivo dele: passa pelas três primeiras partes da página.
  const roteiro = modelo.filme?.length ? modelo.filme : (await p.js(`[...document.querySelectorAll('main section[id]')].filter(s=>s.getBoundingClientRect().top>300).slice(0,3).map(s=>'#'+s.id)`)).map((ate) => ({ ate, espera: 1.2 }));
  await ficar(0.4);
  for (const passo of roteiro) {
    if (passo.ate) await rolar(celular && passo.ateCelular ? passo.ateCelular : passo.ate);
    if (passo.toca) { await apontar(passo.toca, 'e.click()'); await ficar(0.3); }
    if (passo.escolhe) { await apontar(passo.escolhe, `e.value=${JSON.stringify(passo.valor)};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))`); await ficar(0.2); }
    if (passo.espera) await ficar(passo.espera);
  }
  ff.stdin.end();
  await fim;
  await p.fechar();
  return `${Math.round(statSync(saida).size / 1024)} KB`;
}

// ---------- Vários ao mesmo tempo, sem lotar o computador ----------
mkdirSync(capas, { recursive: true });
const arquivoMedidas = join(capas, 'medidas.json');
const medidas = existsSync(arquivoMedidas) ? JSON.parse(readFileSync(arquivoMedidas, 'utf8')) : {};
const novas = Object.fromEntries(lista.map((m) => [m.id, {}]));
let falhas = 0;
const emParalelo = (fila, quantos) => Promise.all(Array.from({ length: quantos }, async () => {
  while (fila.length) { const f = fila.shift(); try { await f(); } catch (e) { falhas++; console.error(e.message.split('\n')[0]); } }
}));
const cada = lista.flatMap((m) => [{ m, celular: true, onde: 'celular' }, { m, celular: false, onde: 'computador' }]);
await emParalelo([
  ...(comFilme ? cada.map(({ m, celular, onde }) => async () => console.log(`${m.nome}, filme do ${onde}: ${await filmar(m, celular)}`)) : []),
  ...cada.map(({ m, celular, onde }) => async () => { Object.assign(novas[m.id], await fotografar(m, celular)); console.log(`${m.nome}, fotos do ${onde}: prontas`); }),
], Math.max(2, Math.min(5, Math.floor(cpus().length / 2))));
if (!falhas) for (const m of lista) medidas[m.id] = novas[m.id];
writeFileSync(arquivoMedidas, `${JSON.stringify(Object.fromEntries(Object.entries(medidas).sort()), null, 2)}\n`);

// ---------- As imagens que aparecem quando o link é mandado no WhatsApp (1200 x 630) ----------
if (!falhas) {
  const e = (s) => String(s).replace(/[&<>"]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
  const marca = e(ler('conteudo/site.json').marca), capa = (id, nome) => `/vitrine/capas/${id}-${nome}.webp`;
  const cartaz = (estilo, corpo) => `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><style>@font-face{font-family:F;font-weight:400 700;src:url(/vitrine/letras/familjen-grotesk.woff2)}*{box-sizing:border-box;margin:0;padding:0}body{width:1200px;height:630px;overflow:hidden;font:700 34px/1 F;letter-spacing:-.04em}h1{font-size:76px;line-height:1.02}img{display:block;width:100%}${estilo}</style>${corpo}`;
  for (const id of readdirSync(join(aqui, 'conteudo/ramos')).map((f) => f.slice(0, -5))) {
    const ramo = ler('conteudo/ramos', `${id}.json`), meus = modelos.filter((m) => m.ramo === id && m.visivel).sort((a, b) => a.ordem - b.ordem);
    if (ramo.situacao !== 'aberto' || !ramo.titulo || !meus.length) continue;
    cartazes.set(`/__link/${id}`, cartaz('body{padding:52px 56px 0;background:#000;color:#fff}h1{margin:20px 0 38px}ul{display:grid;grid-template-columns:repeat(4,1fr);gap:20px;list-style:none}li{overflow:hidden;height:480px;padding:18px 18px 0;border-radius:14px}img{border-radius:8px 8px 0 0}',
      `<p>${marca}</p><h1>${e(ramo.titulo)}</h1><ul>${meus.slice(0, 4).map((m) => `<li style="background:${m.cor}"><img src="${capa(m.id, 'celular')}"></li>`).join('')}</ul>`));
    for (const m of meus) cartazes.set(`/__link/${m.id}`, cartaz(`body{display:grid;grid-template-columns:760px 1fr;align-items:center;gap:44px;padding:0 36px 0 48px;background:${m.cor};color:#000}img{border-radius:12px;box-shadow:0 0 0 1px rgb(0 0 0/.14),0 18px 50px rgb(0 0 0/.28)}h1{font-size:68px}h1+p{margin:14px 0 44px;font-weight:500;line-height:1.2;letter-spacing:-.02em}`,
      `<img src="${capa(m.id, 'computador')}"><section><h1>${e(m.nome)}</h1><p>Site pronto para ${e(ramo.nome.toLowerCase())}</p><p>${marca}</p></section>`));
  }
  await emParalelo([...cartazes.keys()].map((caminho) => async () => {
    const p = await abrir(caminho, { largura: 1200, altura: 630 });
    await p.foto(`compartilhar-${caminho.split('/').pop()}.jpg`, { x: 0, y: 0, width: 1200, height: 630, scale: 1 }, 86);
    await p.fechar();
  }), 3);
}

await cmd('Browser.close').catch(() => {});
await new Promise((r) => { chrome.on('exit', r); setTimeout(r, 3000); });
servidor.close();
if (!falhas && spawnSync(process.execPath, [join(aqui, 'montar.mjs')], { stdio: 'inherit' }).status) falhas++;
process.exit(falhas ? 1 : 0);
