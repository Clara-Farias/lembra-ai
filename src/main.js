import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Preferences } from '@capacitor/preferences';
import { App } from '@capacitor/app';
import { Share } from '@capacitor/share';
import { lerLista, lerItensLinha, escreverLista, secoes, chaveSec } from './lista-texto.js';

const NATIVE = Capacitor.isNativePlatform() || (typeof window !== 'undefined' && window.__lembraTeste === true);
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const valid = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const ymd = s => { const [y, m, d] = s.split('-').map(Number); return [y, m - 1, d]; };
const parse = s => new Date(...ymd(s));
const today = () => iso(new Date());
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const diff = (a, b) => Math.round((Date.UTC(...ymd(b)) - Date.UTC(...ymd(a))) / 864e5);
const fmt = s => parse(s).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const lista = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];
const clone = o => JSON.parse(JSON.stringify(o));
const newId = p => (p || 'i') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const hm = s => { const [h, m] = s.split(':').map(Number); return m ? `${h}h${pad(m)}` : `${h}h`; };
const okH = s => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const okCor = s => typeof s === 'string' && /^#[0-9a-fA-F]{6}$/.test(s);
const tint = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const nItens = n => n === 1 ? '1 item' : `${n} itens`;
const nSecoes = n => n === 1 ? '1 seção' : `${n} seções`;

/* ---------- ícones ---------- */
const IC = {
  carrinho: '<path d="M3 4h2l2.2 10.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>',
  casa: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-6h4v6"/>',
  farmacia: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>',
  pet: '<circle cx="7" cy="10" r="1.6"/><circle cx="10.5" cy="6.5" r="1.6"/><circle cx="14.5" cy="6.5" r="1.6"/><circle cx="18" cy="10" r="1.6"/><path d="M12 12c-3 0-5 3-5 5 0 1.6 1.4 2.5 3 2 1-.3 1.4-.5 2-.5s1 .2 2 .5c1.6.5 3-.4 3-2 0-2-2-5-5-5z"/>',
  conta: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  carro: '<path d="M5 16V12l2-5h10l2 5v4"/><path d="M3 16h18v3H3z"/><circle cx="7.5" cy="16" r="1.2"/><circle cx="16.5" cy="16" r="1.2"/>',
  estrela: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
  coracao: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  etiqueta: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.4"/>',
  todas: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  hoje: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/><path d="M9 15l2 2 4-4"/>',
  lista: '<path d="M10 6h10M10 12h10M10 18h10"/><path d="M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17"/>',
  ajustes: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  lapis: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  alerta: '<path d="M12 7v6M12 17h.01"/>',
  seta: '<path d="M9 6l6 6-6 6"/>',
  voltar: '<path d="M15 6l-6 6 6 6"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  enviar: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/>'
};
const svg = (id, s = 22, w = 2) => `<svg class="svg" width="${s}" height="${s}" viewBox="0 0 24 24" stroke-width="${w}" aria-hidden="true">${IC[id] || IC.etiqueta}</svg>`;
const ICONES_CAT = ['carrinho', 'casa', 'farmacia', 'pet', 'conta', 'carro', 'estrela', 'coracao', 'etiqueta'];
const NOMES_ICONE = { carrinho: 'Carrinho', casa: 'Casa', farmacia: 'Farmácia', pet: 'Pet', conta: 'Conta', carro: 'Carro', estrela: 'Estrela', coracao: 'Coração', etiqueta: 'Etiqueta' };
const CORES = [['Verde', '#1f7a3a'], ['Azul', '#1d5bd8'], ['Rosa', '#b0225f'], ['Caramelo', '#8f5300'], ['Roxo', '#6a3fb5'], ['Verde-azulado', '#0f766e'], ['Laranja', '#c2410c'], ['Cinza', '#475569']];

/* ---------- tipos, categorias e configurações ---------- */
const TIPOS = { comprar: { v: 'Comprar', done: 'Comprei' }, pedir: { v: 'Pedir', done: 'Pedi' }, pagar: { v: 'Pagar', done: 'Paguei' }, fazer: { v: 'Fazer', done: 'Feito' } };
const tipoDe = it => TIPOS[it.tipo] ? it.tipo : 'comprar';
const DEF_CATS = [
  { id: 'mercado', nome: 'Mercado', cor: '#1f7a3a', ico: 'carrinho' },
  { id: 'casa', nome: 'Casa', cor: '#1d5bd8', ico: 'casa' },
  { id: 'farmacia', nome: 'Farmácia', cor: '#b0225f', ico: 'farmacia' },
  { id: 'pet', nome: 'Pet', cor: '#8f5300', ico: 'pet' },
  { id: 'contas', nome: 'Contas', cor: '#6a3fb5', ico: 'conta' },
  { id: 'outros', nome: 'Outros', cor: '#475569', ico: 'etiqueta' }
];
const PRESETS = [['Água (galão)', 'pedir', 7, 'casa'], ['Gás de cozinha', 'pedir', 45, 'casa'], ['Papel higiênico', 'comprar', 15, 'mercado'], ['Café', 'comprar', 15, 'mercado'], ['Remédio contínuo', 'comprar', 30, 'farmacia'], ['Ração do pet', 'comprar', 20, 'pet'], ['Conta de luz', 'pagar', 30, 'contas'], ['Trocar roupa de cama', 'fazer', 7, 'casa']];
const SEED = [['agua', 'Água (galão)', 'pedir', 7, 'casa'], ['gas', 'Gás de cozinha', 'pedir', 45, 'casa'], ['papel', 'Papel higiênico', 'comprar', 15, 'mercado'], ['cafe', 'Café', 'comprar', 15, 'mercado']];
const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'], DIASL = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], LETRAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const DEFCFG = { horarios: [{ h: '08:00', on: true }, { h: '12:30', on: false }, { h: '19:00', on: false }, { h: '21:00', on: false }], dias: [0, 1, 2, 3, 4, 5, 6], amanha: true, agrupar: true };
function normCfg(c) {
  c = c && typeof c === 'object' ? c : {};
  const hs = Array.isArray(c.horarios) ? c.horarios : [];
  return {
    horarios: DEFCFG.horarios.map((d, k) => ({ h: okH(hs[k]?.h) ? hs[k].h : d.h, on: hs[k] ? !!hs[k].on : d.on })),
    dias: Array.isArray(c.dias) ? [...new Set(c.dias.filter(x => Number.isInteger(x) && x >= 0 && x <= 6))].sort((a, b) => a - b) : DEFCFG.dias.slice(),
    amanha: c.amanha !== false, agrupar: c.agrupar !== false
  };
}
function normCats(a) {
  const out = (Array.isArray(a) ? a : DEF_CATS).filter(c => c && typeof c.id === 'string' && typeof c.nome === 'string')
    .map(c => ({ id: c.id, nome: c.nome.slice(0, 24), cor: okCor(c.cor) ? c.cor : '#475569', ico: IC[c.ico] ? c.ico : 'etiqueta' }));
  if (!out.some(c => c.id === 'outros')) out.push({ ...DEF_CATS[5] });
  return out;
}
const horasOn = c => [...new Set(c.horarios.filter(s => s.on).map(s => s.h))].sort();
function quando(c) {
  const t = horasOn(c); if (!t.length || !c.dias.length) return '';
  const k = c.dias.join(',');
  const d = c.dias.length === 7 ? ', todos os dias' : k === '1,2,3,4,5' ? ', de segunda a sexta' : k === '1,2,3,4,5,6' ? ', de segunda a sábado' : k === '0,6' ? ', nos fins de semana'
    : c.dias.length === 6 ? `, exceto ${DIASL[[0, 1, 2, 3, 4, 5, 6].find(x => !c.dias.includes(x))]}` : ` (${lista(c.dias.map(x => DIASL[x]))})`;
  return `às ${lista(t.map(hm))}${d}`;
}
function adivinharCat(it) {
  const n = String(it.nome || '').toLowerCase();
  if (it.tipo === 'pagar' || /conta|boleto|aluguel|fatura|internet/.test(n)) return 'contas';
  if (/rem[eé]dio|farm[aá]cia|vitamina|fralda/.test(n)) return 'farmacia';
  if (/ra[cç][aã]o|areia|pet|cachorro|gato|vacina do/.test(n)) return 'pet';
  if (/[aá]gua|g[aá]s|filtro|roupa de cama|l[aâ]mpada|faxina/.test(n)) return 'casa';
  if (it.tipo === 'comprar') return 'mercado';
  return 'outros';
}

/* ---------- estado e armazenamento ---------- */
let items = new Map(), cats = normCats(null), cfg = normCfg(null), ready = false;
let tab = 'hoje', filtro = 'todas', periodo = 'semana', marcados = new Set(), msgLista = '', msgAjustes = '';
let perm = { notif: '?', exato: '?' }, proximo = null, versao = '';
let listas = [], vista = null, addSec = null, ocultarOk = false; // checklists de compras (aba Listas)
async function getJSON(key, def) { try { const { value } = await Preferences.get({ key }); return value == null ? def : JSON.parse(value); } catch (e) { return def; } }
async function setJSON(key, v) { try { await Preferences.set({ key, value: JSON.stringify(v) }); } catch (e) { toast('Não consegui salvar no aparelho.'); } }
const salvarItens = () => setJSON('itens', Object.fromEntries(items));
const salvarCats = () => setJSON('cats', cats);
const salvarCfg = () => setJSON('cfg', cfg);
const salvarListas = () => setJSON('listas', listas);
function normListas(a) {
  const catOk = id => cats.some(c => c.id === id) ? id : 'outros';
  return (Array.isArray(a) ? a : []).filter(l => l && typeof l.nome === 'string' && Array.isArray(l.itens)).map(l => ({
    id: typeof l.id === 'string' ? l.id : newId('l'), nome: l.nome.slice(0, 40) || 'Lista', cat: catOk(l.cat),
    criado: +l.criado || Date.now(), mexido: +l.mexido || +l.criado || Date.now(),
    itens: l.itens.filter(i => i && typeof i.nome === 'string' && i.nome).map(i => ({
      id: typeof i.id === 'string' ? i.id : newId('x'), nome: i.nome.slice(0, 80), qtd: typeof i.qtd === 'string' ? i.qtd.slice(0, 20) : '',
      sec: typeof i.sec === 'string' ? i.sec.slice(0, 40) : '', ok: !!i.ok
    }))
  }));
}
const listaAtual = () => listas.find(l => l.id === vista) || null;
async function carregar() {
  cats = normCats(await getJSON('cats', null));
  listas = normListas(await getJSON('listas', null));
  const raw = await getJSON('itens', null);
  let mudou = false;
  if (raw && typeof raw === 'object') {
    items = new Map(Object.entries(raw).filter(([, v]) => v && typeof v === 'object' && typeof v.nome === 'string'));
    for (const [id, it] of items) if (!cats.some(c => c.id === it.cat)) { items.set(id, { ...it, cat: adivinharCat(it) }); mudou = true; }
  } else {
    const t = Date.now();
    for (const [id, nome, tipo, cada, cat] of SEED) items.set(id, { nome, tipo, cada, cat, ultima: null, historico: [], nota: '', adiado: null, criado: t });
    mudou = true;
  }
  if (mudou) await salvarItens();
  await salvarCats();
  cfg = normCfg(await getJSON('cfg', null));
}
const catDe = id => cats.find(c => c.id === id) || cats.find(c => c.id === 'outros');
const cvars = c => `--c:${c.cor};--cb:${tint(c.cor, .14)}`;
function put(id, data) { items.set(id, data); depois(); }
function remove(id) { items.delete(id); depois(); }
function depois() { render(); salvarItens(); agendarLogo(); }

/* ---------- vencimentos ---------- */
function infoEm(it, ref) {
  const cada = Math.max(1, Math.round(+it.cada) || 7);
  if (!valid(it.ultima)) return { st: 'novo', left: Infinity, cada };
  let due = addDays(it.ultima, cada);
  if (valid(it.adiado) && it.adiado > due) due = it.adiado;
  const left = diff(ref, due);
  return { st: left < 0 ? 'late' : left === 0 ? 'today' : left <= 7 ? 'soon' : 'ok', left, due, cada };
}
const info = it => infoEm(it, today());
function label(i) {
  if (i.st === 'novo') return 'Sem data';
  if (i.st === 'late') return `Atrasado ${plural(-i.left, 'dia')}`;
  if (i.st === 'today') return 'É hoje';
  if (i.left === 1) return 'Amanhã';
  return `Em ${i.left} dias`;
}
function ritmo(it, cada) {
  const h = (Array.isArray(it.historico) ? it.historico : []).filter(valid).sort();
  if (h.length < 3) return null;
  const g = []; for (let k = 1; k < h.length; k++) { const x = diff(h[k - 1], h[k]); if (x > 0) g.push(x); }
  const last = g.slice(-5); if (last.length < 2) return null;
  const avg = Math.round(last.reduce((a, b) => a + b, 0) / last.length);
  if (avg < 1 || Math.abs(avg - cada) < 2 || Math.abs(avg - cada) / cada < .2) return null;
  return avg;
}
const todosInfo = () => [...items].map(([id, it]) => ({ id, it, i: info(it), c: catDe(it.cat) }));
const porUrgencia = (a, b) => a.i.left - b.i.left || String(a.it.nome).localeCompare(String(b.it.nome), 'pt-BR');

/* ---------- aviso rápido ---------- */
let tt = null, undoFn = null;
const ajustarToast = () => { $('#toast').style.bottom = document.querySelector('#app .actionbar') ? 'calc(170px + env(safe-area-inset-bottom, 0px))' : ''; };
function toast(msg, undo) {
  $('#toastMsg').textContent = msg; undoFn = undo || null; ajustarToast(); $('#toastUndo').hidden = !undo; $('#toast').hidden = false;
  clearTimeout(tt); tt = setTimeout(() => { $('#toast').hidden = true; undoFn = null; }, undo ? 7000 : Math.max(3500, msg.length * 70));
}
$('#toastUndo').addEventListener('click', () => { const f = undoFn; undoFn = null; $('#toast').hidden = true; if (f) f(); });

/* ---------- telas ---------- */
const TABS = [['hoje', 'Hoje'], ['cats', 'Categorias'], ['lista', 'Listas'], ['ajustes', 'Ajustes']];
const TAB_IC = { hoje: 'hoje', cats: 'todas', lista: 'lista', ajustes: 'ajustes' };
function irPara(t) { tab = t; render(); window.scrollTo(0, 0); }
function render() {
  $('#tabs').innerHTML = TABS.map(([id, nome]) => `<button data-tab="${id}" ${tab === id ? 'aria-current="page"' : ''}>${svg(TAB_IC[id], 24)}${nome}</button>`).join('');
  $('#fab').hidden = !(ready && (tab === 'hoje' || tab === 'cats'));
  const v = { hoje: telaHoje, cats: telaCats, lista: telaListas, ajustes: telaAjustes }[tab];
  $('#app').innerHTML = ready ? v() : '<header class="band big"><h1 class="title">Abrindo…</h1></header>';
  ajustarToast();
}
$('#tabs').addEventListener('click', e => {
  const b = e.target.closest('[data-tab]'); if (!b) return;
  if (b.dataset.tab === 'lista' && tab === 'lista') { vista = null; addSec = null; } // tocar de novo em Listas volta para o começo
  irPara(b.dataset.tab);
});
$('#fab').addEventListener('click', () => abrirItem(null, tab === 'cats' ? null : (filtro !== 'todas' ? { cat: filtro } : null)));

function telaHoje() {
  const todos = todosInfo();
  const late = todos.filter(x => x.i.st === 'late').length, hoje = todos.filter(x => x.i.st === 'today').length, sem = todos.filter(x => x.i.st === 'soon').length;
  const n = late + hoje;
  const titulo = !items.size ? 'O que você vive esquecendo?' : n ? (n === 1 ? '1 coisa pra hoje' : `${n} coisas pra hoje`) : todos.every(x => x.i.st === 'novo') ? 'Falta a data da última vez' : 'Tudo em dia hoje';
  const pills = (late ? `<span class="pl">${late === 1 ? '1 atrasado' : late + ' atrasados'}</span>` : '') + (hoje ? `<span class="pt">${hoje === 1 ? '1 vence hoje' : hoje + ' vencem hoje'}</span>` : '') + `<span>${sem} nesta semana</span>`;
  if (filtro !== 'todas' && !cats.some(c => c.id === filtro)) filtro = 'todas';
  const chips = [{ id: 'todas', nome: 'Todas', cor: '#1446a0', ico: 'todas' }, ...cats].map(c => {
    const qtd = c.id === 'todas' ? items.size : todos.filter(x => x.c.id === c.id).length;
    if (c.id !== 'todas' && !qtd && c.id === 'outros') return '';
    return `<button class="chip${filtro === c.id ? ' on' : ''}" style="${cvars(c)}" data-act="filtro" data-v="${esc(c.id)}" aria-pressed="${filtro === c.id}"><span class="ci">${svg(c.ico, 16, 2.2)}</span>${esc(c.nome)}<span class="n">${qtd}</span></button>`;
  }).join('');
  const vis = todos.filter(x => filtro === 'todas' || x.c.id === filtro);
  const G = [['Pra resolver agora', x => x.i.st === 'late' || x.i.st === 'today'], ['Nos próximos 7 dias', x => x.i.st === 'soon'], ['Mais pra frente', x => x.i.st === 'ok'], ['Sem data ainda', x => x.i.st === 'novo']];
  let corpo = G.map(([t, f], k) => {
    const arr = vis.filter(f).sort(porUrgencia); if (!arr.length) return '';
    const hint = k === 3 ? '<p class="hint">Diga quando foi a última vez e eu calculo o próximo aviso.</p>' : '';
    return `<section class="sec"><h2>${t} <small>${arr.length}</small></h2>${hint}<div class="stack">${arr.map(card).join('')}</div></section>`;
  }).join('');
  if (!items.size) corpo = `<div class="empty"><h2>Comece pelo que mais escapa</h2><p>Toque num atalho para criar o lembrete, ou no botão + para qualquer outra coisa.</p><div class="chips2">${PRESETS.map((p, k) => `<button class="mini" data-act="preset" data-p="${k}">${esc(p[0])}</button>`).join('')}</div></div>`;
  else if (!vis.length) corpo = `<div class="empty"><h2>Nada aqui ainda</h2><p>Nenhum lembrete em ${esc(catDe(filtro).nome)}. Toque no + para criar.</p></div>`;
  const lsCat = filtro === 'todas' ? [] : listas.filter(l => l.cat === filtro).sort((a, b) => b.mexido - a.mexido);
  if (lsCat.length) corpo = `<section class="sec"><h2>Listas de compras <small>${lsCat.length}</small></h2><div class="stack">${lsCat.map(cardLista).join('')}</div></section>` + corpo;
  const data = cap(new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }));
  return `<header class="band big"><div class="brandrow"><div class="brand"><svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true"><path fill="#fff" d="M16 5.5a1.6 1.6 0 0 1 1.6 1.6v.6a7 7 0 0 1 5.4 6.8v5l2.2 2.4H6.8L9 19.5v-5a7 7 0 0 1 5.4-6.8v-.6A1.6 1.6 0 0 1 16 5.5zM13.2 23.6h5.6a2.8 2.8 0 0 1-5.6 0z"/><circle cx="24.5" cy="8" r="4" fill="#ffb020"/></svg>Lembra Aí</div><button class="iconbtn" data-act="share" aria-label="Enviar lista de compras">${svg('enviar', 22)}</button></div>
  <p class="date">${esc(data)}</p><h1 class="title">${esc(titulo)}</h1>${items.size ? `<div class="pills">${pills}</div>` : ''}</header>
  <nav class="chips" aria-label="Filtrar por categoria">${chips}</nav><main class="wrap">${corpo}</main>`;
}
function card({ id, it, i, c }) {
  const T = TIPOS[tipoDe(it)];
  const meta = `${c.nome} · ${T.v.toLowerCase()} a cada ${plural(i.cada, 'dia')}`;
  const r = i.st === 'novo' ? null : ritmo(it, i.cada);
  const btnCls = i.st === 'late' ? ' late' : i.st === 'today' ? ' today' : '';
  let h = `<article class="card" style="${cvars(c)}" data-id="${esc(id)}"><button class="cbody" data-act="edit"><span class="cico">${svg(c.ico)}</span><span><span class="cname">${esc(it.nome)}</span><span class="cmeta">${esc(meta)}${it.nota ? ' · ' + esc(it.nota) : ''}</span><span class="pill p-${i.st}">${label(i)}</span></span></button>`;
  if (i.st === 'novo') h += `<span></span><div class="ask"><p>Quando foi a última vez?</p><button class="mini" data-act="last" data-d="0">Hoje</button><button class="mini" data-act="last" data-d="1">Ontem</button><button class="mini" data-act="last" data-d="7">Há 1 semana</button><button class="mini" data-act="edit">Outra data</button></div>`;
  else h += `<button class="cbtn${btnCls}" data-act="done">${T.done}</button>`;
  if (r) h += `<p class="ritmo">Seu ritmo real: a cada ~${plural(r, 'dia')}.<button class="link" data-act="ritmo" data-v="${r}">Usar ${r} dias</button></p>`;
  return h + '</article>';
}
function telaCats() {
  const todos = todosInfo();
  const tiles = cats.map(c => {
    const arr = todos.filter(x => x.c.id === c.id).sort(porUrgencia);
    const late = arr.filter(x => x.i.st === 'late').length, hoje = arr.filter(x => x.i.st === 'today').length;
    const prox = arr.find(x => x.i.st === 'soon');
    const semData = arr.filter(x => x.i.st === 'novo').length;
    const [st, cor] = !arr.length ? ['Sem itens ainda', 'var(--mute)'] : late ? [late === 1 ? '1 atrasado' : late + ' atrasados', 'var(--pLate)'] : hoje ? [hoje === 1 ? '1 vence hoje' : hoje + ' vencem hoje', 'var(--pToday)'] : prox ? [label(prox.i), 'var(--pSoon)'] : semData ? [semData === 1 ? '1 sem data' : semData + ' sem data', 'var(--mute)'] : ['Em dia', 'var(--mute)'];
    const prev = arr.length ? arr.slice(0, 3).map(x => x.it.nome).join(', ') + (arr.length > 3 ? '…' : '') : 'Toque no + para adicionar';
    return `<div class="tile" style="${cvars(c)}"><div class="top"><span class="tico">${svg(c.ico)}</span><button class="edit" data-act="editcat" data-v="${esc(c.id)}" aria-label="Editar ${esc(c.nome)}">${svg('lapis', 18)}</button></div>
      <button class="tbody" data-act="vercat" data-v="${esc(c.id)}"><b>${esc(c.nome)}</b><span class="ts" style="color:${cor}">${esc(st)}</span><span class="tp">${esc(prev)}</span></button></div>`;
  }).join('');
  return `<header class="band"><h1 class="title">Categorias</h1><p class="bandsub">Separe por onde você compra ou resolve. A lista de compras sai organizada assim.</p></header>
  <div class="tiles">${tiles}<button class="newtile" data-act="newcat">${svg('mais', 28, 2.4)}Nova categoria</button></div>
  <p class="fine" style="margin:14px 20px calc(120px + var(--sb))">Toque numa categoria para ver só os itens dela no Hoje. O lápis edita nome, cor e ícone.</p>`;
}
function itensLista() {
  return todosInfo().filter(x => (x.it.tipo === 'comprar' || x.it.tipo === 'pedir') && x.i.st !== 'novo' && (periodo === 'semana' ? x.i.left <= 7 : x.i.left <= 0));
}
function telaLista() {
  const arr = itensLista();
  for (const id of [...marcados]) if (!arr.some(x => x.id === id)) marcados.delete(id);
  const grupos = cats.map(c => ({ c, arr: arr.filter(x => x.c.id === c.id).sort(porUrgencia) })).filter(g => g.arr.length);
  const corpo = grupos.length ? grupos.map(({ c, arr }) => {
    const acao = arr.every(x => x.it.tipo === 'pedir') ? 'Pedir' : arr.some(x => x.it.tipo === 'pedir') ? 'Comprar e pedir' : 'Comprar';
    return `<section class="lgroup" style="${cvars(c)}"><h2><i></i>${esc(c.nome)}<small>${acao}</small></h2>${arr.map(x => {
      const on = marcados.has(x.id);
      return `<button class="lrow" data-act="marca" data-v="${esc(x.id)}" aria-pressed="${on}"><span class="box">${on ? svg('check', 16, 3) : ''}</span><span><span class="ln">${esc(x.it.nome)}</span><span class="lm">${esc(x.it.nota || TIPOS[tipoDe(x.it)].v + ' a cada ' + plural(x.i.cada, 'dia'))}</span></span><span class="pill p-${x.i.st}">${x.i.st === 'late' ? 'Atrasado' : label(x.i)}</span></button>`;
    }).join('')}</section>`;
  }).join('<div style="height:12px"></div>') : `<div class="empty"><h2>Lista vazia</h2><p>${periodo === 'hoje' ? 'Nada vencendo até hoje.' : 'Nada pra comprar nos próximos 7 dias.'}</p></div>`;
  const n = marcados.size;
  return `<header class="band"><div class="brandrow"><button class="back" data-act="lvoltar">${svg('voltar', 22, 2.4)}Listas</button></div><h1 class="title">Do que está acabando</h1><p class="bandsub">Seus lembretes de comprar e pedir, por categoria. Marque o que já foi pro carrinho.</p>
  <div class="seg" role="group" aria-label="Período"><button data-act="periodo" data-v="hoje" aria-pressed="${periodo === 'hoje'}">Até hoje</button><button data-act="periodo" data-v="semana" aria-pressed="${periodo === 'semana'}">Próximos 7 dias</button></div></header>
  <main class="wrap" style="padding-top:14px;padding-bottom:calc(180px + var(--sb))">${msgLista ? `<p class="msg" role="status">${esc(msgLista)}</p>` : ''}${corpo}</main>
  <div class="actionbar"><button class="primary" style="flex:1" data-act="share">${svg('enviar', 20, 2.2)}Enviar lista</button><button class="secondary${n ? ' ok' : ''}" data-act="comprei">${n ? `Comprei (${n})` : 'Comprei'}</button></div>`;
}
/* ---------- listas de compras (checklists) ---------- */
function telaListas() {
  if (vista === 'auto') return telaLista();
  const l = listaAtual();
  if (!l) { vista = null; addSec = null; return telaListasInicio(); }
  return telaListaDet(l);
}
function cardLista(l) {
  const c = catDe(l.cat), tot = l.itens.length, f = l.itens.filter(i => i.ok).length, pct = tot ? Math.round(f / tot * 100) : 0;
  const ns = secoes(l.itens).filter(g => g.nome).length;
  const st = !tot ? 'vazia' : f === tot ? 'tudo no carrinho' : f ? `faltam ${tot - f} de ${tot}` : nItens(tot) + (ns ? ' em ' + nSecoes(ns) : '');
  return `<button class="lcard" style="${cvars(c)}" data-act="lver" data-v="${esc(l.id)}"><span class="cico">${svg(c.ico)}</span><span><span class="cname">${esc(l.nome)}</span><span class="cmeta">${esc(c.nome)} · ${esc(st)}</span>${tot ? `<span class="lbar"><i style="width:${pct}%"></i></span>` : ''}</span>${svg('seta', 20, 2.2)}</button>`;
}
function telaListasInicio() {
  const auto = itensLista(), ord = [...listas].sort((a, b) => b.mexido - a.mexido);
  const quando = periodo === 'hoje' ? 'até hoje' : 'nos próximos 7 dias';
  const minhas = ord.length ? `<div class="stack">${ord.map(cardLista).join('')}</div>`
    : `<div class="empty" style="padding:20px 12px 6px"><h2>Nenhuma lista ainda</h2><p>Cole a lista do WhatsApp ou das notas: eu separo as seções, os itens e as quantidades. Ou crie uma vazia e vá adicionando.</p></div>`;
  const autoCard = `<button class="lcard" style="--c:#1446a0;--cb:${tint('#1446a0', .12)}" data-act="lver" data-v="auto"><span class="cico">${svg('hoje')}</span><span><span class="cname">Do que está acabando</span><span class="cmeta">${auto.length ? `${nItens(auto.length)} vencendo ${quando}` : `Nada vencendo ${quando}`}</span></span>${svg('seta', 20, 2.2)}</button>`;
  return `<header class="band"><h1 class="title">Listas</h1><p class="bandsub">Checklists pra levar ao mercado. Cole a lista do WhatsApp que eu organizo por seção.</p></header>
  <main class="wrap" style="padding-top:16px"><section class="sec"><h2>Minhas listas${ord.length ? ` <small>${ord.length}</small>` : ''}</h2>${minhas}<button class="newlist" data-act="lnova">${svg('mais', 22, 2.4)}Nova lista</button></section>
  <section class="sec"><h2>Dos seus lembretes</h2><p class="hint">Junta, por categoria, o que está pra acabar.</p>${autoCard}</section></main>`;
}
function telaListaDet(l) {
  const c = catDe(l.cat), tot = l.itens.length, feitos = l.itens.filter(i => i.ok).length, falta = tot - feitos;
  const pct = tot ? Math.round(feitos / tot * 100) : 0;
  const sub = !tot ? 'Lista vazia' : !falta ? 'Tudo no carrinho!' : feitos ? `Faltam ${falta} de ${tot}` : nItens(tot);
  const grupos = secoes(l.itens);
  const add = g => addSec === chaveSec(g.nome)
    ? `<form class="addrow" data-sec="${esc(g.nome)}"><input class="input" id="addIn" placeholder="Ex.: 2 kg de arroz" autocomplete="off" enterkeyhint="done" aria-label="Novo item${g.nome ? ' em ' + esc(g.nome) : ''}"><button type="submit" class="small">OK</button></form>`
    : `<button class="addl" data-act="laddsec" data-v="${esc(g.nome)}">${svg('mais', 18, 2.4)}Adicionar${g.nome ? ' em ' + esc(g.nome) : ' item'}</button>`;
  const corpo = !tot
    ? `<div class="empty"><h2>Lista vazia</h2><p>Cole a lista do WhatsApp ou escreva um item por linha.</p><button class="primary" data-act="ledit" style="margin:16px auto 0">${svg('lapis', 20, 2.2)}Escrever itens</button></div>`
    : grupos.map(g => {
      const vis = ocultarOk ? g.itens.filter(i => !i.ok) : g.itens, f = g.itens.filter(i => i.ok).length;
      const rows = vis.map(i => `<button class="lrow" data-act="lmarca" data-v="${esc(i.id)}" aria-pressed="${i.ok}"><span class="box">${i.ok ? svg('check', 16, 3) : ''}</span><span class="ln">${esc(i.nome)}</span>${i.qtd ? `<span class="q">${esc(i.qtd)}</span>` : '<span></span>'}</button>`).join('');
      const pronto = ocultarOk && !vis.length ? `<p class="lok">${svg('check', 16, 3)}Tudo pego aqui</p>` : '';
      return `<section class="lgroup${f === g.itens.length ? ' feito' : ''}" style="${cvars(c)}">${g.nome ? `<h2><i></i>${esc(g.nome)}<small>${f}/${g.itens.length}</small></h2>` : ''}${rows}${pronto}${add(g)}</section>`;
    }).join('<div style="height:12px"></div>');
  const ocultar = feitos ? `<button class="link" data-act="locultar" style="margin:0 0 8px">${ocultarOk ? 'Mostrar' : 'Esconder'} o que já peguei (${feitos})</button>` : '';
  return `<header class="band"><div class="brandrow"><button class="back" data-act="lvoltar">${svg('voltar', 22, 2.4)}Listas</button><button class="iconbtn" data-act="ledit" aria-label="Editar lista">${svg('lapis', 22)}</button></div>
  <p class="date">${esc(c.nome)}</p><h1 class="title">${esc(l.nome)}</h1><p class="bandsub"><b>${esc(sub)}</b></p>${tot ? `<div class="prog" role="progressbar" aria-label="Itens pegos" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>` : ''}</header>
  <main class="wrap" style="padding-top:14px;${tot ? 'padding-bottom:calc(180px + var(--sb))' : ''}">${ocultar}${corpo}</main>
  ${tot ? `<div class="actionbar"><button class="primary" style="flex:1" data-act="lshare">${svg('enviar', 20, 2.2)}Enviar lista</button><button class="secondary" data-act="lrecomecar" ${feitos ? '' : 'disabled'}>Desmarcar tudo</button></div>` : ''}`;
}

function telaAjustes() {
  const q = quando(cfg);
  const slots = cfg.horarios.map((s, k) => `<div class="srow"><button class="switch" role="switch" aria-checked="${s.on}" aria-label="Aviso ${k + 1}" data-act="slot" data-v="${k}"></button><span class="grow"><b>Aviso ${k + 1}</b></span><input class="time" type="time" value="${s.h}" data-hora="${k}" aria-label="Horário do aviso ${k + 1}" ${s.on ? '' : 'disabled'}></div>`).join('');
  const dias = DIAS.map((d, k) => `<button data-act="dia" data-v="${k}" aria-pressed="${cfg.dias.includes(k)}" aria-label="${d}">${LETRAS[k]}</button>`).join('');
  const opc = [['amanha', 'Incluir o que vence amanhã', 'Para já pôr na lista antes de acabar.'], ['agrupar', 'Agrupar por categoria', 'Ex.: Mercado: café, papel. Casa: pedir água.']]
    .map(([k, t, d]) => `<div class="srow"><span class="grow"><b>${t}</b><small>${d}</small></span><button class="switch" role="switch" aria-checked="${cfg[k]}" aria-label="${t}" data-act="opc" data-v="${k}"></button></div>`).join('');
  let permis;
  if (!NATIVE) permis = '<div class="srow"><span class="grow"><b>Versão de teste no navegador</b><small>No app instalado, os avisos tocam sozinhos.</small></span></div>';
  else {
    const nOk = perm.notif === 'granted';
    permis = `<div class="srow"><span class="stat ${nOk ? 'ok' : 'warn'}">${svg(nOk ? 'check' : 'alerta', 16, 3)}</span><span class="grow"><b>Notificações</b><small>${nOk ? 'Permitidas' : perm.notif === 'denied' ? 'Bloqueadas: libere em Configurações do Android → Apps → Lembra Aí.' : 'Ainda não permitidas'}</small></span>${!nOk && perm.notif !== 'denied' ? '<button class="small" data-act="perm">Permitir</button>' : ''}</div>`;
    const eOk = perm.exato !== 'denied';
    permis += `<div class="srow"><span class="stat ${eOk ? 'ok' : 'warn'}">${svg(eOk ? 'check' : 'alerta', 16, 3)}</span><span class="grow"><b>Horário exato</b><small>${eOk ? 'Ligado: o aviso chega no minuto certo.' : 'Desligado: o aviso pode atrasar alguns minutos.'}</small></span>${eOk ? '' : '<button class="small" data-act="exato">Ativar</button>'}</div>`;
    if (nOk) permis += `<button class="wide" data-act="teste">Testar aviso agora</button>`;
  }
  const prox = proximo ? `<p class="fine" style="margin:8px 0 0">Próximo aviso: ${esc(fmtProx(proximo))}.</p>` : '';
  return `<header class="band"><h1 class="title">Ajustes</h1><p class="bandsub">${q ? 'Você recebe avisos ' + esc(q) + '.' : 'Avisos desligados: ligue um horário e um dia.'}</p></header>
  <main class="wrap" style="padding-top:14px">${msgAjustes ? `<p class="msg" role="status">${esc(msgAjustes)}</p>` : ''}
  <section class="scard"><h2>Horários dos avisos</h2><p>Até 4 por dia, cada um com o minuto que você quiser.</p>${slots}</section>
  <section class="scard"><h2>Dias da semana</h2><div class="days">${dias}</div></section>
  <section class="scard" style="padding-bottom:6px"><h2>O que entra no aviso</h2>${opc}</section>
  <section class="scard"><h2>Permissões do celular</h2>${permis}${prox}</section>
  <button class="linkcard" data-tab="cats"><span class="cico" style="--c:#1446a0;--cb:${tint('#1446a0', .12)}">${svg('todas')}</span><span style="flex:1"><b style="display:block;font-size:16px">Gerenciar categorias</b><small style="color:var(--mute);font-size:13px">${plural(cats.length, 'categoria')} · nomes, cores e ícones</small></span>${svg('seta', 20, 2.2)}</button>
  <section class="scard"><h2>Backup</h2><p style="margin-bottom:12px">Seus lembretes ficam guardados só neste celular. Exporte uma cópia antes de trocar de aparelho.</p><div class="two"><button class="primary" data-act="bkexp">Exportar</button><button class="secondary" data-act="bkimp">Importar</button></div></section>
  <p class="ver">Lembra Aí${versao ? ' · versão ' + esc(versao) : ''}</p></main>`;
}

/* ---------- ações nas telas ---------- */
function withDate(it, d) {
  let h = (Array.isArray(it.historico) ? it.historico : []).filter(x => valid(x) && x !== d); h.push(d); h.sort();
  return { ...clone(it), ultima: d, historico: h.slice(-12), adiado: null };
}
function markDone(id, silencioso) {
  const it = items.get(id); if (!it) return; const prev = clone(it);
  put(id, withDate(it, today()));
  if (!silencioso) toast(`${it.nome}: anotado! Próximo aviso em ${plural(info(it).cada, 'dia')}.`, () => put(id, prev));
}
$('#app').addEventListener('click', async e => {
  const tb = e.target.closest('[data-tab]'); if (tb) { irPara(tb.dataset.tab); return; }
  const b = e.target.closest('[data-act]'); if (!b) return;
  const act = b.dataset.act, v = b.dataset.v;
  const id = b.closest('[data-id]')?.dataset.id, it = id ? items.get(id) : null;
  switch (act) {
    case 'filtro': filtro = v; render(); break;
    case 'preset': { const p = PRESETS[+b.dataset.p]; abrirItem(null, { nome: p[0], tipo: p[1], cada: p[2], cat: p[3] }); break; }
    case 'done': if (it) markDone(id); break;
    case 'edit': if (it) abrirItem(id); break;
    case 'last': if (it) { put(id, withDate(it, addDays(today(), -(+b.dataset.d || 0)))); toast(`${it.nome}: data anotada.`); } break;
    case 'ritmo': if (it) { const prev = clone(it); put(id, { ...clone(it), cada: +v }); toast(`Ritmo ajustado para ${v} dias.`, () => put(id, prev)); } break;
    case 'vercat': filtro = v; irPara('hoje'); break;
    case 'editcat': abrirCat(v); break;
    case 'newcat': abrirCat(null); break;
    case 'periodo': periodo = v; msgLista = ''; render(); break;
    case 'marca': marcados.has(v) ? marcados.delete(v) : marcados.add(v); msgLista = ''; render(); break;
    case 'comprei': {
      if (!marcados.size) { toast('Marque primeiro o que já foi pro carrinho.'); break; }
      const ids = [...marcados], antes = ids.map(i => [i, clone(items.get(i))]);
      marcados.clear(); ids.forEach(i => { const x = items.get(i); if (x) items.set(i, withDate(x, today())); });
      msgLista = `${ids.length === 1 ? '1 item marcado' : ids.length + ' itens marcados'} como comprado. Os próximos avisos já foram recalculados.`;
      depois(); toast('Anotado!', () => { antes.forEach(([i, x]) => x && items.set(i, x)); msgLista = ''; depois(); });
      break;
    }
    case 'share': enviarLista(); break;
    case 'slot': cfg.horarios[+v].on = !cfg.horarios[+v].on; mudouCfg(); break;
    case 'dia': { const d = +v; cfg.dias = cfg.dias.includes(d) ? cfg.dias.filter(x => x !== d) : [...cfg.dias, d].sort((a, b) => a - b); mudouCfg(); break; }
    case 'opc': cfg[v] = !cfg[v]; mudouCfg(); break;
    case 'perm': try { perm.notif = (await LocalNotifications.requestPermissions()).display; } catch (err) { } render(); agendar(); break;
    case 'exato': try { perm.exato = (await LocalNotifications.changeExactNotificationSetting()).exact_alarm; } catch (err) { } render(); agendar(); break;
    case 'teste':
      try {
        await LocalNotifications.schedule({ notifications: [{ ...base(), id: TESTE_ID, title: 'Lembra Aí', body: 'Teste: é assim que seus lembretes vão aparecer.', schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true } }] });
        msgAjustes = perm.exato === 'granted' ? 'Aviso de teste enviado. Deve chegar em 5 segundos.' : 'Aviso de teste enviado. Deve chegar em alguns segundos.'; render();
      } catch (err) { toast('Não consegui criar o aviso de teste. Confira as permissões.'); }
      break;
    case 'bkexp': compartilhar(JSON.stringify({ app: 'lembra-ai', v: 3, em: new Date().toISOString(), itens: Object.fromEntries(items), cats, cfg, listas }), 'Backup do Lembra Aí'); break;
    case 'bkimp': abrirImport(); break;
    /* listas de compras */
    case 'lver': vista = v; addSec = null; irPara('lista'); break;
    case 'lvoltar': vista = null; addSec = null; irPara('lista'); break;
    case 'lnova': abrirLista(null); break;
    case 'ledit': if (listaAtual()) abrirLista(vista); break;
    case 'locultar': ocultarOk = !ocultarOk; render(); break;
    case 'lmarca': {
      const l = listaAtual(), i = l && l.itens.find(x => x.id === v); if (!i) break;
      i.ok = !i.ok; l.mexido = Date.now(); salvarListas(); render();
      if (i.ok && l.itens.every(x => x.ok)) toast('Tudo no carrinho! Boas compras.');
      break;
    }
    case 'laddsec': addSec = chaveSec(v); render(); $('#addIn')?.focus(); break;
    case 'lrecomecar': {
      const l = listaAtual(); if (!l) break;
      const antes = new Map(l.itens.map(i => [i.id, i.ok]));
      l.itens.forEach(i => { i.ok = false; }); ocultarOk = false; salvarListas(); render();
      toast('Tudo desmarcado. Pronta pra próxima compra.', () => { l.itens.forEach(i => { if (antes.has(i.id)) i.ok = antes.get(i.id); }); salvarListas(); render(); });
      break;
    }
    case 'lshare': { const l = listaAtual(); if (l) compartilhar(escreverLista(l, { titulo: true, negrito: true }), l.nome); break; }
  }
});
$('#app').addEventListener('submit', e => {
  const f = e.target.closest('.addrow'); if (!f) return;
  e.preventDefault();
  const l = listaAtual(), inp = f.querySelector('input'), txt = inp.value.trim(); if (!l) return;
  if (!txt) { addSec = null; render(); return; }
  const sec = f.dataset.sec || '', k = chaveSec(sec);
  const novos = lerItensLinha(txt).map(i => ({ id: newId('x'), nome: i.nome.slice(0, 80), qtd: i.qtd.slice(0, 20), sec, ok: false }));
  if (!novos.length) return;
  let pos = -1; l.itens.forEach((i, n) => { if (chaveSec(i.sec) === k) pos = n; });
  l.itens.splice(pos < 0 ? l.itens.length : pos + 1, 0, ...novos); l.mexido = Date.now();
  salvarListas(); render(); $('#addIn')?.focus();
});
$('#app').addEventListener('change', e => {
  const k = e.target.dataset?.hora; if (k == null) return;
  if (okH(e.target.value)) { cfg.horarios[+k].h = e.target.value; mudouCfg(); }
});
function mudouCfg() { msgAjustes = ''; salvarCfg(); render(); agendarLogo(); }

/* ---------- enviar lista ---------- */
async function compartilhar(texto, titulo) {
  if (NATIVE && Capacitor.isNativePlatform()) { try { await Share.share({ title: titulo, text: texto, dialogTitle: titulo }); return; } catch (e) { if (/cancel/i.test(String(e && e.message))) return; } }
  try { await navigator.clipboard.writeText(texto); toast('Copiado. Cole no WhatsApp ou nas notas.'); }
  catch (e) { abrirTexto('Copie o texto', 'Selecione e copie o texto abaixo.', texto, false); }
}
function enviarLista() {
  const arr = itensLista();
  if (!arr.length) { toast(periodo === 'hoje' ? 'Nada pra comprar até hoje.' : 'Nada pra comprar nos próximos 7 dias.'); return; }
  const partes = [`Lista — ${fmt(today())}`];
  for (const c of cats) {
    const g = arr.filter(x => x.c.id === c.id).sort(porUrgencia); if (!g.length) continue;
    partes.push('', c.nome + (g.every(x => x.it.tipo === 'pedir') ? ' (pedir)' : ''), ...g.map(x => '• ' + x.it.nome + (x.it.nota ? ' — ' + x.it.nota : '')));
  }
  compartilhar(partes.join('\n'), 'Lista de compras');
}

/* ---------- folha de texto (copiar / importar backup) ---------- */
const txtSheet = $('#txtSheet');
let impArm = false;
function abrirTexto(titulo, sub, texto, importar) {
  impArm = false;
  $('#txtPanel').innerHTML = `<span class="grab"></span><div class="phead"><h2>${esc(titulo)}</h2><button class="link" data-x="fechar">Fechar</button></div><p class="fine" style="margin:0">${esc(sub)}</p>
    <textarea class="input" id="txtArea" ${importar ? 'placeholder="Cole aqui o texto do backup"' : 'readonly'}>${esc(texto)}</textarea>
    ${importar ? '<p class="fine" id="txtMsg" style="margin:0" role="status"></p><button class="primary danger" style="background:var(--late)!important;color:#fff!important" data-x="restaurar">Substituir meus lembretes</button>' : ''}`;
  txtSheet.hidden = false; if (!importar) setTimeout(() => $('#txtArea').select(), 60);
}
const abrirImport = () => abrirTexto('Importar backup', 'Cole o texto que você exportou antes. Isso substitui a lista atual.', '', true);
txtSheet.addEventListener('click', async e => {
  if (e.target === txtSheet) { txtSheet.hidden = true; return; }
  const x = e.target.closest('[data-x]')?.dataset.x; if (!x) return;
  if (x === 'fechar') { txtSheet.hidden = true; return; }
  let d; try { d = JSON.parse($('#txtArea').value); } catch (err) { d = null; }
  if (!d || d.app !== 'lembra-ai' || !d.itens || typeof d.itens !== 'object') { $('#txtMsg').textContent = 'Esse texto não parece um backup do Lembra Aí.'; return; }
  if (!impArm) { impArm = true; e.target.closest('[data-x]').textContent = 'Toque de novo: isso apaga a lista atual'; return; }
  cats = normCats(d.cats || null);
  items = new Map(Object.entries(d.itens).filter(([, v]) => v && typeof v === 'object' && typeof v.nome === 'string').map(([k, v]) => [k, cats.some(c => c.id === v.cat) ? v : { ...v, cat: adivinharCat(v) }]));
  cfg = normCfg(d.cfg); await salvarCats(); await salvarCfg();
  if (Array.isArray(d.listas)) { listas = normListas(d.listas); vista = null; addSec = null; }
  else listas = listas.map(l => cats.some(c => c.id === l.cat) ? l : { ...l, cat: 'outros' });
  await salvarListas(); txtSheet.hidden = true; depois();
  toast(`Backup restaurado: ${plural(items.size, 'lembrete')}${Array.isArray(d.listas) && d.listas.length ? ' e ' + (listas.length === 1 ? '1 lista' : listas.length + ' listas') : ''}.`);
});

/* ---------- folha de lembrete ---------- */
const sheet = $('#sheet');
let rasc = null, delArm = false;
function abrirItem(id, pre) {
  const it = id ? items.get(id) : null; delArm = false;
  rasc = it ? { id, nome: it.nome, cat: catDe(it.cat).id, tipo: tipoDe(it), cada: info(it).cada, ult: valid(it.ultima) ? 'data' : 'nao', data: valid(it.ultima) ? it.ultima : today(), nota: it.nota || '' }
    : { id: null, nome: '', cat: filtro !== 'todas' ? filtro : 'mercado', tipo: 'comprar', cada: 7, ult: 'hoje', data: today(), nota: '', ...(pre || {}) };
  if (!cats.some(c => c.id === rasc.cat)) rasc.cat = 'outros';
  desenharItem(); sheet.hidden = false; if (!it && !rasc.nome) setTimeout(() => $('#fNome')?.focus(), 80);
}
const fecharItem = () => { sheet.hidden = true; rasc = null; };
function resumoItem() {
  const c = catDe(rasc.cat).nome, d = rasc.cada;
  let quando;
  if (rasc.ult === 'nao') quando = 'quando você disser a última vez';
  else {
    const ult = rasc.ult === 'hoje' ? today() : rasc.ult === 'ontem' ? addDays(today(), -1) : rasc.data;
    const left = valid(ult) ? diff(today(), addDays(ult, d)) : d;
    quando = left < 0 ? `já está atrasado ${plural(-left, 'dia')}` : left === 0 ? 'hoje' : left === 1 ? 'amanhã' : `daqui a ${left} dias`;
  }
  return `${c} · primeiro aviso ${quando}`;
}
function desenharItem() {
  const r = rasc, ed = !!r.id, it = ed ? items.get(r.id) : null, i = it ? info(it) : null;
  const catBtns = cats.map(c => `<button type="button" class="pickc" style="${cvars(c)}" data-f="cat" data-v="${esc(c.id)}" aria-pressed="${r.cat === c.id}"><span class="ci">${svg(c.ico, 15, 2.2)}</span>${esc(c.nome)}</button>`).join('');
  const tipos = Object.entries(TIPOS).map(([k, t]) => `<button type="button" data-f="tipo" data-v="${k}" aria-pressed="${r.tipo === k}">${t.v}</button>`).join('');
  const ults = [['hoje', 'Hoje'], ['ontem', 'Ontem'], ['data', 'Outra data'], ['nao', 'Não lembro']].map(([k, t]) => `<button type="button" class="opt" data-f="ult" data-v="${k}" aria-pressed="${r.ult === k}">${t}</button>`).join('');
  $('#sheetPanel').innerHTML = `<span class="grab"></span>
  <div class="phead"><h2>${ed ? 'Editar lembrete' : 'Novo lembrete'}</h2><button type="button" class="link" data-f="fechar">Cancelar</button></div>
  <label class="field">O quê?<input class="input" id="fNome" maxlength="60" placeholder="Ex.: Água (galão)" value="${esc(r.nome)}" autocomplete="off"></label>
  <div class="field">Categoria<div class="pick">${catBtns}<button type="button" class="pickn" data-f="novacat">+ Nova</button></div></div>
  <div class="field">Tipo<div class="tipo">${tipos}</div></div>
  <div class="field">Lembrar a cada<div class="rowwrap"><div class="stepper"><button type="button" data-f="menos" aria-label="Menos um dia">−</button><span>${plural(r.cada, 'dia')}</span><button type="button" data-f="mais" aria-label="Mais um dia">+</button></div>
    <button type="button" class="mini" data-f="cada" data-v="7">1 semana</button><button type="button" class="mini" data-f="cada" data-v="15">15 dias</button><button type="button" class="mini" data-f="cada" data-v="30">1 mês</button></div></div>
  <div class="field">Última vez<div class="pick">${ults}</div>${r.ult === 'data' ? `<input class="input" type="date" id="fData" value="${esc(r.data)}" max="${today()}" style="margin-top:4px">` : ''}</div>
  <label class="field">Observação <small>opcional</small><input class="input" id="fNota" maxlength="120" placeholder="Ex.: pacote de 10 kg" value="${esc(r.nota)}" autocomplete="off"></label>
  <p class="resumo">${esc(resumoItem())}</p>
  <p class="fine" id="fErro" style="margin:0;color:var(--late)" role="status"></p>
  <div class="btns"><button type="submit" class="primary">Salvar lembrete</button>${ed && i && (i.st === 'late' || i.st === 'today') ? '<button type="button" class="secondary" data-f="adiar">Adiar 1 dia</button>' : ''}${ed ? `<button type="button" class="secondary danger" data-f="apagar">${delArm ? 'Toque de novo' : 'Apagar'}</button>` : ''}</div>`;
}
sheet.addEventListener('input', e => {
  if (!rasc) return;
  if (e.target.id === 'fNome') rasc.nome = e.target.value;
  if (e.target.id === 'fNota') rasc.nota = e.target.value;
  if (e.target.id === 'fData') { rasc.data = e.target.value; $('.resumo').textContent = resumoItem(); }
});
sheet.addEventListener('click', e => {
  if (e.target === sheet) { fecharItem(); return; }
  const b = e.target.closest('[data-f]'); if (!b || !rasc) return;
  const f = b.dataset.f, v = b.dataset.v;
  if (f === 'fechar') { fecharItem(); return; }
  if (f === 'cat') rasc.cat = v;
  else if (f === 'tipo') { rasc.tipo = v; if (v === 'pagar' && rasc.cat === 'mercado' && cats.some(c => c.id === 'contas')) rasc.cat = 'contas'; }
  else if (f === 'menos') rasc.cada = Math.max(1, rasc.cada - 1);
  else if (f === 'mais') rasc.cada = Math.min(365, rasc.cada + 1);
  else if (f === 'cada') rasc.cada = +v;
  else if (f === 'ult') rasc.ult = v;
  else if (f === 'novacat') { abrirCat(null, novo => { if (rasc) { rasc.cat = novo; desenharItem(); } }); return; }
  else if (f === 'adiar') { const id = rasc.id, it = items.get(id); if (it) { const prev = clone(it); fecharItem(); put(id, { ...clone(it), adiado: addDays(today(), 1) }); toast(`${it.nome}: adiado para amanhã.`, () => put(id, prev)); } return; }
  else if (f === 'apagar') {
    if (!delArm) { delArm = true; b.textContent = 'Toque de novo'; return; }
    const id = rasc.id, prev = items.get(id); fecharItem(); if (prev) { remove(id); toast(`${prev.nome} apagado.`, () => put(id, prev)); } return;
  }
  desenharItem();
});
$('#sheetPanel').addEventListener('submit', e => {
  e.preventDefault(); if (!rasc) return;
  const nome = rasc.nome.trim().slice(0, 60); if (!nome) { $('#fErro').textContent = 'Diga o que é o lembrete.'; $('#fNome').focus(); return; }
  const ult = rasc.ult === 'hoje' ? today() : rasc.ult === 'ontem' ? addDays(today(), -1) : rasc.ult === 'data' ? (valid(rasc.data) && rasc.data <= today() ? rasc.data : null) : null;
  if (rasc.ult === 'data' && !ult) { $('#fErro').textContent = 'Escolha uma data até hoje.'; return; }
  const old = rasc.id ? items.get(rasc.id) : null;
  let hist = (Array.isArray(old?.historico) ? old.historico : []).filter(valid);
  if (ult && !hist.includes(ult)) { hist.push(ult); hist.sort(); hist = hist.slice(-12); }
  const data = { nome, cat: rasc.cat, tipo: rasc.tipo, cada: rasc.cada, ultima: ult, historico: hist, nota: rasc.nota.trim().slice(0, 120), adiado: old && old.ultima === ult ? (old.adiado || null) : null, criado: old?.criado || Date.now() };
  const id = rasc.id || newId(); fecharItem(); put(id, data); toast(old ? 'Alterações salvas.' : `${nome} adicionado.`);
});

/* ---------- folha de categoria ---------- */
const catSheet = $('#catSheet');
let rcat = null, catDel = false, aoCriar = null;
function abrirCat(id, cb) {
  const c = id ? cats.find(x => x.id === id) : null; catDel = false; aoCriar = cb || null;
  rcat = c ? { ...c } : { id: null, nome: '', cor: CORES[5][1], ico: 'carro' };
  desenharCat(); catSheet.hidden = false; if (!c) setTimeout(() => $('#cNome')?.focus(), 80);
}
const fecharCat = () => { catSheet.hidden = true; rcat = null; aoCriar = null; };
function desenharCat() {
  const r = rcat, ed = !!r.id, n = ed ? [...items.values()].filter(it => it.cat === r.id).length : 0;
  $('#catPanel').innerHTML = `<span class="grab"></span>
  <div class="phead"><h2>${ed ? 'Editar categoria' : 'Nova categoria'}</h2><button type="button" class="link" data-g="fechar">Cancelar</button></div>
  <label class="field">Nome<input class="input" id="cNome" maxlength="24" placeholder="Ex.: Carro" value="${esc(r.nome)}" autocomplete="off"></label>
  <div class="field">Cor<div class="swatches">${CORES.map(([nm, c]) => `<button type="button" class="swatch" style="--c:${c}" data-g="cor" data-v="${c}" aria-label="${nm}" aria-pressed="${r.cor === c}"></button>`).join('')}</div></div>
  <div class="field">Ícone<div class="icogrid" style="--c:${r.cor}">${ICONES_CAT.map(k => `<button type="button" data-g="ico" data-v="${k}" aria-label="${NOMES_ICONE[k]}" aria-pressed="${r.ico === k}">${svg(k)}</button>`).join('')}</div></div>
  <p class="fine" id="cErro" style="margin:0;color:var(--late)" role="status"></p>
  <div class="btns"><button type="submit" class="primary">${ed ? 'Salvar' : 'Criar categoria'}</button>${ed && r.id !== 'outros' ? `<button type="button" class="secondary danger" data-g="apagar">${catDel ? 'Toque de novo' : 'Apagar'}</button>` : ''}</div>
  ${ed && r.id !== 'outros' && n ? `<p class="fine" style="margin:0">Se apagar, ${n === 1 ? 'o lembrete dela vai' : `os ${n} lembretes dela vão`} para Outros.</p>` : ''}`;
}

/* ---------- folha de lista de compras (criar, colar, editar) ---------- */
const listSheet = $('#listSheet');
const EXEMPLO = 'Lista do mercado\n\nCarnes\n- 1kg de filé\n- frango\n\nLegumes e verduras\n- Tomate 2\n- alface';
let rl = null, lDel = false;
function abrirLista(id) {
  const l = id ? listas.find(x => x.id === id) : null; lDel = false;
  const catPadrao = filtro !== 'todas' && cats.some(c => c.id === filtro) ? filtro : cats.some(c => c.id === 'mercado') ? 'mercado' : cats[0].id;
  rl = l ? { id, nome: l.nome, auto: false, cat: l.cat, texto: escreverLista(l) } : { id: null, nome: '', auto: true, cat: catPadrao, texto: '' };
  desenharLista(); listSheet.hidden = false;
  if (!l) setTimeout(() => $('#lTexto')?.focus(), 80);
}
const fecharLista = () => { listSheet.hidden = true; rl = null; };
function previa() {
  if (!rl.texto.trim()) return '<p class="pv0">Cole a lista aqui em cima. Linhas sem traço viram seções (Carnes, Temperos…) e cada linha com traço vira um item.</p>';
  const p = lerLista(rl.texto);
  if (!p.itens.length) return '<p class="pv0">Ainda não achei nenhum item. Escreva um por linha.</p>';
  const gs = secoes(p.itens), ns = gs.filter(g => g.nome).length;
  return `<b>Entendi ${nItens(p.itens.length)}${ns ? ' em ' + nSecoes(ns) : ''}:</b>` + gs.map(g => `<p>${g.nome ? `<span class="pvs">${esc(g.nome)}</span>` : ''}${g.itens.map(i => `<span class="pvi">${i.ok ? '✓ ' : ''}${esc(i.nome)}${i.qtd ? ` <em>${esc(i.qtd)}</em>` : ''}</span>`).join('')}</p>`).join('');
}
function desenharLista() {
  const r = rl, ed = !!r.id;
  const catBtns = cats.map(c => `<button type="button" class="pickc" style="${cvars(c)}" data-l="cat" data-v="${esc(c.id)}" aria-pressed="${r.cat === c.id}"><span class="ci">${svg(c.ico, 15, 2.2)}</span>${esc(c.nome)}</button>`).join('');
  $('#listPanel').innerHTML = `<span class="grab"></span>
  <div class="phead"><h2>${ed ? 'Editar lista' : 'Nova lista'}</h2><button type="button" class="link" data-l="fechar">Cancelar</button></div>
  <label class="field">Itens <small>Cole do WhatsApp ou escreva um por linha${ed ? '. O que já foi pego aparece com ✓.' : ''}</small><textarea class="input lista" id="lTexto" spellcheck="false" placeholder="${esc(EXEMPLO)}">${esc(r.texto)}</textarea></label>
  <div class="prev" id="lPrev" aria-live="polite">${previa()}</div>
  <label class="field">Nome <small>${ed ? '' : 'se a lista começar com “Lista…”, eu uso esse nome'}</small><input class="input" id="lNome" maxlength="40" placeholder="Ex.: Mercado da semana" value="${esc(r.nome)}" autocomplete="off"></label>
  <div class="field">Categoria<div class="pick">${catBtns}</div></div>
  <div class="btns"><button type="submit" class="primary">${ed ? 'Salvar lista' : 'Criar lista'}</button>${ed ? `<button type="button" class="secondary danger" data-l="apagar">${lDel ? 'Toque de novo' : 'Apagar lista'}</button>` : ''}</div>`;
}
listSheet.addEventListener('input', e => {
  if (!rl) return;
  if (e.target.id === 'lNome') { rl.nome = e.target.value; rl.auto = !rl.nome.trim(); }
  if (e.target.id === 'lTexto') {
    rl.texto = e.target.value; $('#lPrev').innerHTML = previa();
    if (rl.auto && !rl.id) { rl.nome = lerLista(rl.texto).titulo.slice(0, 40); $('#lNome').value = rl.nome; }
  }
});
listSheet.addEventListener('click', e => {
  if (e.target === listSheet) { fecharLista(); return; }
  const b = e.target.closest('[data-l]'); if (!b || !rl) return;
  const k = b.dataset.l;
  if (k === 'fechar') { fecharLista(); return; }
  if (k === 'cat') { rl.cat = b.dataset.v; desenharLista(); return; }
  if (k === 'apagar') {
    if (!lDel) { lDel = true; b.textContent = 'Toque de novo'; return; }
    const idx = listas.findIndex(x => x.id === rl.id); fecharLista(); if (idx < 0) return;
    const [velha] = listas.splice(idx, 1); vista = null; addSec = null; salvarListas(); irPara('lista');
    toast(`${velha.nome} apagada.`, () => { listas.splice(Math.min(idx, listas.length), 0, velha); salvarListas(); render(); });
  }
});
$('#listPanel').addEventListener('submit', e => {
  e.preventDefault(); if (!rl) return;
  const p = lerLista(rl.texto);
  const nome = (rl.nome.trim() || p.titulo || `Lista de ${fmt(today())}`).slice(0, 40);
  const itens = p.itens.map(i => ({ id: newId('x'), nome: i.nome.slice(0, 80), qtd: i.qtd.slice(0, 20), sec: i.sec.slice(0, 40), ok: !!i.ok }));
  const agora = Date.now();
  if (rl.id) {
    const l = listas.find(x => x.id === rl.id); if (!l) { fecharLista(); return; }
    const antes = clone(l);
    Object.assign(l, { nome, cat: rl.cat, itens, mexido: agora });
    fecharLista(); addSec = null; salvarListas(); render();
    toast('Lista salva.', () => { Object.assign(l, antes); salvarListas(); render(); });
  } else {
    const l = { id: newId('l'), nome, cat: rl.cat, criado: agora, mexido: agora, itens };
    listas.push(l); fecharLista(); salvarListas(); vista = l.id; addSec = null; ocultarOk = false; irPara('lista');
    const ns = secoes(itens).filter(g => g.nome).length;
    toast(itens.length ? `${nome}: ${nItens(itens.length)}${ns ? ' em ' + nSecoes(ns) : ''}.` : `${nome} criada. Agora é só pôr os itens.`);
  }
});
catSheet.addEventListener('input', e => { if (rcat && e.target.id === 'cNome') rcat.nome = e.target.value; });
catSheet.addEventListener('click', e => {
  if (e.target === catSheet) { fecharCat(); return; }
  const b = e.target.closest('[data-g]'); if (!b || !rcat) return;
  const g = b.dataset.g, v = b.dataset.v;
  if (g === 'fechar') { fecharCat(); return; }
  if (g === 'cor') rcat.cor = v;
  else if (g === 'ico') rcat.ico = v;
  else if (g === 'apagar') {
    if (!catDel) { catDel = true; b.textContent = 'Toque de novo'; return; }
    const id = rcat.id, nome = rcat.nome; cats = cats.filter(c => c.id !== id);
    for (const [k, it] of items) if (it.cat === id) items.set(k, { ...it, cat: 'outros' });
    if (listas.some(l => l.cat === id)) { listas.forEach(l => { if (l.cat === id) l.cat = 'outros'; }); salvarListas(); }
    if (filtro === id) filtro = 'todas';
    fecharCat(); salvarCats(); depois(); toast(`Categoria ${nome} apagada.`); return;
  }
  desenharCat();
});
$('#catPanel').addEventListener('submit', e => {
  e.preventDefault(); if (!rcat) return;
  const nome = rcat.nome.trim().slice(0, 24); if (!nome) { $('#cErro').textContent = 'Dê um nome para a categoria.'; $('#cNome').focus(); return; }
  if (cats.some(c => c.id !== rcat.id && c.nome.toLowerCase() === nome.toLowerCase())) { $('#cErro').textContent = 'Já existe uma categoria com esse nome.'; return; }
  let id = rcat.id;
  if (id) cats = cats.map(c => c.id === id ? { ...c, nome, cor: rcat.cor, ico: rcat.ico } : c);
  else { id = newId('c'); const k = cats.findIndex(c => c.id === 'outros'); cats.splice(k < 0 ? cats.length : k, 0, { id, nome, cor: rcat.cor, ico: rcat.ico }); }
  const cb = aoCriar, novo = !rcat.id; fecharCat(); salvarCats(); render(); agendarLogo();
  toast(novo ? `Categoria ${nome} criada.` : 'Categoria salva.');
  if (cb && novo) cb(id);
});

/* ---------- notificações no celular ---------- */
const CANAL = 'lembretes', TESTE_ID = 99999;
const base = () => ({ channelId: CANAL, smallIcon: 'ic_stat_bell', iconColor: '#1446A0', isExactNotification: perm.exato === 'granted' });
function textoAviso(dia) {
  const pend = [], am = [];
  for (const [, it] of items) {
    const i = infoEm(it, dia); if (i.st === 'novo') continue;
    if (i.left <= 0) pend.push({ it, i, c: catDe(it.cat) }); else if (i.left === 1 && cfg.amanha) am.push({ it, i, c: catDe(it.cat) });
  }
  if (!pend.length && !am.length) return null;
  pend.sort((a, b) => a.i.left - b.i.left);
  const v = x => `${TIPOS[tipoDe(x.it)].v.toLowerCase()} ${x.it.nome}` + (x.i.left < 0 ? ` (atrasado ${plural(-x.i.left, 'dia')})` : '');
  let corpo = '';
  if (pend.length) {
    if (cfg.agrupar) corpo = cats.map(c => { const g = pend.filter(x => x.c.id === c.id); return g.length ? `${c.nome}: ${g.map(v).join(', ')}.` : ''; }).filter(Boolean).join(' ');
    else corpo = 'Hoje: ' + pend.map(v).join(', ') + '.';
  }
  if (am.length) corpo += (corpo ? ' ' : '') + 'Amanhã: ' + am.map(x => `${TIPOS[tipoDe(x.it)].v.toLowerCase()} ${x.it.nome}`).join(', ') + '.';
  return { titulo: pend.length ? `${pend.length} ${pend.length === 1 ? 'coisa' : 'coisas'} pra resolver hoje` : 'Pra amanhã', corpo };
}
let agTimer = null;
function agendarLogo() { clearTimeout(agTimer); agTimer = setTimeout(agendar, 600); }
async function agendar() {
  if (!NATIVE) { proximo = null; return; }
  try {
    await checarPerm();
    const p = await LocalNotifications.getPending();
    const velhos = p.notifications.filter(n => n.id !== TESTE_ID).map(n => ({ id: n.id }));
    if (velhos.length) await LocalNotifications.cancel({ notifications: velhos });
    const agora = new Date(), novos = [], slots = horasOn(cfg), t0 = today(); let id = 1;
    if (slots.length && cfg.dias.length) {
      for (let d = 0; d < 30; d++) {
        const dia = addDays(t0, d);
        if (!cfg.dias.includes(parse(dia).getDay())) continue;
        const tx = textoAviso(dia); if (!tx) continue;
        for (const h of slots) {
          const [hh, mm] = h.split(':').map(Number), at = parse(dia); at.setHours(hh, mm, 0, 0);
          if (at > agora) novos.push({ ...base(), id: id++, title: tx.titulo, body: tx.corpo, largeBody: tx.corpo, schedule: { at, allowWhileIdle: true } });
        }
      }
      const [hh, mm] = slots[0].split(':').map(Number), at = parse(addDays(t0, 27)); at.setHours(hh, mm, 0, 0);
      novos.push({ ...base(), id: id++, title: 'Lembra Aí', body: 'Abra o app para continuar recebendo seus lembretes.', schedule: { at, allowWhileIdle: true }, extra: { lembrete: true } });
    }
    if (novos.length) await LocalNotifications.schedule({ notifications: novos });
    const reais = novos.filter(n => !n.extra);
    proximo = reais.length ? reais.reduce((a, b) => a.schedule.at < b.schedule.at ? a : b) : null;
  } catch (e) { console.error(e); proximo = null; toast('Não consegui agendar os avisos. Confira as permissões em Ajustes.'); }
  if (tab === 'ajustes') render();
}
async function checarPerm() {
  if (!NATIVE) { perm = { notif: 'web', exato: 'web' }; return; }
  try { perm.notif = (await LocalNotifications.checkPermissions()).display; } catch (e) { perm.notif = '?'; }
  try { perm.exato = (await LocalNotifications.checkExactNotificationSetting()).exact_alarm; } catch (e) { perm.exato = 'granted'; }
}
function fmtProx(n) {
  const at = n.schedule.at, d = iso(at), t = today();
  const dia = d === t ? 'hoje' : d === addDays(t, 1) ? 'amanhã' : at.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' });
  return `${dia} às ${hm(`${pad(at.getHours())}:${pad(at.getMinutes())}`)}`;
}

/* ---------- ciclo do app ---------- */
let lastDay = today();
document.addEventListener('keydown', e => { if (e.key === 'Escape') { fecharItem(); fecharCat(); fecharLista(); txtSheet.hidden = true; } });
(async () => {
  await carregar(); ready = true; render();
  if (!NATIVE) return;
  try { versao = (await App.getInfo()).version || ''; } catch (e) { }
  try { await LocalNotifications.createChannel({ id: CANAL, name: 'Lembretes', description: 'Avisos do que está vencendo', importance: 4, visibility: 1, vibration: true }); } catch (e) { }
  await checarPerm();
  if (perm.notif !== 'granted' && !(await getJSON('pediuPerm', false))) {
    await setJSON('pediuPerm', true);
    try { perm.notif = (await LocalNotifications.requestPermissions()).display; } catch (e) { }
  }
  await agendar(); render();
  try {
    App.addListener('backButton', () => {
      if (!catSheet.hidden) fecharCat(); else if (!sheet.hidden) fecharItem(); else if (!listSheet.hidden) fecharLista(); else if (!txtSheet.hidden) txtSheet.hidden = true;
      else if (tab === 'lista' && vista) { vista = null; addSec = null; irPara('lista'); }
      else if (tab !== 'hoje') irPara('hoje'); else App.minimizeApp();
    });
    App.addListener('appStateChange', async ({ isActive }) => {
      if (!isActive) return;
      lastDay = today(); await checarPerm(); render(); agendar();
    });
  } catch (e) { }
})();
setInterval(() => { const t = today(); if (t !== lastDay) { lastDay = t; render(); agendarLogo(); } }, 60000);
render();
