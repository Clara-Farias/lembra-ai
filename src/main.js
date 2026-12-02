import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Preferences } from '@capacitor/preferences';
import { App } from '@capacitor/app';
import { Share } from '@capacitor/share';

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
const newId = () => 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* ---------- tipos e atalhos ---------- */
const G = {
  comprar: '<path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  pedir: '<path d="M6.5 3.5h3l1.5 4.5-2.2 1.4a11 11 0 0 0 5.8 5.8l1.4-2.2 4.5 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5.5a2 2 0 0 1 2-2z"/>',
  pagar: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  fazer: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>'
};
const TIPOS = { comprar: { v: 'Comprar', done: 'Comprei' }, pedir: { v: 'Pedir', done: 'Pedi' }, pagar: { v: 'Pagar', done: 'Paguei' }, fazer: { v: 'Fazer', done: 'Feito' } };
const tipoDe = it => TIPOS[it.tipo] ? it.tipo : 'comprar';
const PRESETS = [['Água (galão)', 'pedir', 7], ['Gás de cozinha', 'pedir', 45], ['Papel higiênico', 'comprar', 15], ['Café', 'comprar', 15], ['Sabão de roupa', 'comprar', 30], ['Ração do pet', 'comprar', 20], ['Remédio contínuo', 'comprar', 30], ['Conta de luz', 'pagar', 30], ['Trocar roupa de cama', 'fazer', 7], ['Trocar filtro de água', 'fazer', 180]];
const SEED = [['agua', 'Água (galão)', 'pedir', 7], ['gas', 'Gás de cozinha', 'pedir', 45], ['papel', 'Papel higiênico', 'comprar', 15], ['cafe', 'Café', 'comprar', 15]];

/* ---------- configurações ---------- */
const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'], DIASL = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const DEFCFG = { horarios: [{ h: '08:00', on: true }, { h: '12:00', on: false }, { h: '19:00', on: false }, { h: '21:00', on: false }], dias: [0, 1, 2, 3, 4, 5, 6], amanha: true };
const okH = s => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
function normCfg(c) {
  c = c && typeof c === 'object' ? c : {};
  const hs = Array.isArray(c.horarios) ? c.horarios : [];
  return {
    horarios: DEFCFG.horarios.map((d, k) => ({ h: okH(hs[k]?.h) ? hs[k].h : d.h, on: hs[k] ? !!hs[k].on : d.on })),
    dias: Array.isArray(c.dias) ? [...new Set(c.dias.filter(x => Number.isInteger(x) && x >= 0 && x <= 6))].sort((a, b) => a - b) : DEFCFG.dias.slice(),
    amanha: c.amanha !== false
  };
}
const hm = s => { const [h, m] = s.split(':').map(Number); return m ? `${h}h${pad(m)}` : `${h}h`; };
const horasOn = c => [...new Set(c.horarios.filter(s => s.on).map(s => s.h))].sort();
function quando(c) {
  const t = horasOn(c);
  if (!t.length || !c.dias.length) return '';
  const k = c.dias.join(',');
  const d = c.dias.length === 7 ? ', todos os dias' : k === '1,2,3,4,5' ? ', de segunda a sexta' : k === '1,2,3,4,5,6' ? ', de segunda a sábado' : k === '0,6' ? ', nos fins de semana'
    : c.dias.length === 6 ? `, exceto ${DIASL[[0, 1, 2, 3, 4, 5, 6].find(x => !c.dias.includes(x))]}` : ` (${lista(c.dias.map(x => DIASL[x]))})`;
  return `às ${lista(t.map(hm))}${d}`;
}

/* ---------- estado e armazenamento no celular ---------- */
let items = new Map(), cfg = normCfg(null), ready = false, editing = null, delArm = false, curTipo = 'comprar', lastDay = today();
let perm = { notif: '?', exato: '?' }, proximo = null, tmp = null;

async function getJSON(key, def) { try { const { value } = await Preferences.get({ key }); return value == null ? def : JSON.parse(value); } catch (e) { return def; } }
async function setJSON(key, v) { try { await Preferences.set({ key, value: JSON.stringify(v) }); } catch (e) { toast('Não consegui salvar no aparelho.'); } }
const salvarItens = () => setJSON('itens', Object.fromEntries(items));

async function carregar() {
  const raw = await getJSON('itens', null);
  if (raw && typeof raw === 'object') items = new Map(Object.entries(raw).filter(([, v]) => v && typeof v === 'object'));
  else {
    const t = Date.now();
    for (const [id, nome, tipo, cada] of SEED) items.set(id, { nome, tipo, cada, ultima: null, historico: [], nota: '', adiado: null, criado: t });
    await salvarItens();
  }
  cfg = normCfg(await getJSON('cfg', null));
}
function put(id, data) { items.set(id, data); depois(); }
function remove(id) { items.delete(id); depois(); }
function depois() { render(); salvarItens(); agendarLogo(); }

/* ---------- cálculo de vencimentos ---------- */
function infoEm(it, ref) {
  const cada = Math.max(1, Math.round(+it.cada) || 7);
  if (!valid(it.ultima)) return { st: 'novo', left: Infinity, cada };
  let due = addDays(it.ultima, cada);
  if (valid(it.adiado) && it.adiado > due) due = it.adiado;
  const left = diff(ref, due);
  const st = left < 0 ? 'late' : left === 0 ? 'today' : left <= 3 ? 'soon' : 'ok';
  const pct = Math.max(4, Math.min(100, Math.round(diff(it.ultima, ref) / cada * 100)));
  return { st, left, due, pct, cada };
}
const info = it => infoEm(it, today());
function label(i) {
  if (i.st === 'late') return `Atrasado há ${plural(-i.left, 'dia')}`;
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
function groups() {
  const g = { agora: [], breve: [], depois: [], novo: [] };
  for (const [id, it] of items) {
    const i = info(it), x = { id, it, i };
    (i.st === 'late' || i.st === 'today' ? g.agora : i.st === 'soon' ? g.breve : i.st === 'ok' ? g.depois : g.novo).push(x);
  }
  const by = (a, b) => a.i.left - b.i.left || String(a.it.nome).localeCompare(String(b.it.nome), 'pt-BR');
  for (const k in g) g[k].sort(by);
  return g;
}

/* ---------- tela ---------- */
function card({ id, it, i }) {
  const k = tipoDe(it), T = TIPOS[k];
  const meta = [T.v, `a cada ${plural(i.cada, 'dia')}`];
  if (valid(it.ultima)) meta.push(`última: ${fmt(it.ultima)}`);
  if (i.st === 'soon' || i.st === 'ok') meta.push(`próximo: ${fmt(i.due)}`);
  const r = i.st === 'novo' ? null : ritmo(it, i.cada);
  let main = `<h3>${esc(it.nome)}</h3><p class="meta">${esc(meta.join(' · '))}</p>`;
  if (it.nota) main += `<p class="nota">${esc(it.nota)}</p>`;
  if (i.st === 'novo') main += `<div class="ask"><p>Quando foi a última vez?</p><div class="chips"><button class="chip" data-act="last" data-d="0">Hoje</button><button class="chip" data-act="last" data-d="1">Ontem</button><button class="chip" data-act="last" data-d="7">Há 1 semana</button><button class="chip" data-act="edit">Outra data</button></div></div>`;
  else main += `<div class="bar" aria-hidden="true"><i style="width:${i.pct}%"></i></div>`;
  if (r) main += `<p class="ritmo">Pelo seu histórico, você faz isso a cada ~${plural(r, 'dia')}.<button class="link" data-act="ritmo" data-v="${r}">Usar ${r} dias</button></p>`;
  const right = i.st === 'novo' ? '' : `<div class="right"><span class="pill">${label(i)}</span><button class="btn done" data-act="done">${T.done}</button><div class="links">${i.st === 'late' || i.st === 'today' ? '<button class="link" data-act="snooze">Adiar 1 dia</button>' : ''}<button class="link" data-act="edit">Editar</button></div></div>`;
  return `<article class="card s-${i.st}" data-id="${esc(id)}"><div class="ico"><svg viewBox="0 0 24 24" aria-hidden="true">${G[k]}</svg></div><div>${main}</div>${right}</article>`;
}
const sec = (t, hint, arr) => arr.length ? `<section class="sec"><h2>${t}</h2>${hint ? `<p class="hint">${hint}</p>` : ''}${arr.map(card).join('')}</section>` : '';

function render() {
  const g = groups(), n = g.agora.length;
  let h, sub = cap(new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }));
  if (!ready) h = 'Abrindo seus lembretes…';
  else if (!items.size) h = 'O que você vive esquecendo?';
  else if (n) { h = `${n} ${n === 1 ? 'coisa' : 'coisas'} pra resolver hoje`; sub += ' · ' + g.agora.slice(0, 3).map(x => x.it.nome).join(', ') + (n > 3 ? '…' : ''); }
  else if (g.novo.length === items.size) h = 'Falta só dizer quando foi a última vez';
  else { h = 'Tudo em dia por hoje'; const nx = g.breve[0] || g.depois[0]; if (nx) sub += ` · Próximo: ${nx.it.nome}, ${label(nx.i).toLowerCase()}`; }
  $('#headline').textContent = h; $('#sub').textContent = sub;
  const L = $('#lista');
  if (!ready) L.innerHTML = '<p class="note">Carregando…</p>';
  else if (!items.size) L.innerHTML = `<div class="empty"><h2>Comece pelo que mais escapa</h2><p>Toque num atalho para criar o lembrete, ou use “Novo lembrete” para qualquer outra coisa.</p><div class="chips">${PRESETS.map((p, k) => `<button class="chip" data-act="preset" data-p="${k}">${esc(p[0])}</button>`).join('')}</div></div>`;
  else L.innerHTML = sec('Pra resolver agora', '', g.agora) + sec('Nos próximos 3 dias', '', g.breve) + sec('Mais pra frente', '', g.depois) + sec('Sem data ainda', 'Diga quando foi a última vez e eu calculo o próximo aviso. Para apagar o que não serve, toque em “Outra data”.', g.novo);
}

/* ---------- ações nos itens ---------- */
function withDate(it, d) {
  let h = (Array.isArray(it.historico) ? it.historico : []).filter(x => valid(x) && x !== d); h.push(d); h.sort();
  return { ...clone(it), ultima: d, historico: h.slice(-12), adiado: null };
}
function markDone(id) {
  const it = items.get(id); if (!it) return; const prev = clone(it);
  put(id, withDate(it, today()));
  toast(`${it.nome}: anotado! Próximo aviso em ${plural(info(it).cada, 'dia')}.`, () => put(id, prev));
}
$('#lista').addEventListener('click', e => {
  const b = e.target.closest('button[data-act]'); if (!b) return;
  const act = b.dataset.act;
  if (act === 'preset') { openSheet(null, PRESETS[+b.dataset.p]); return; }
  const id = b.closest('[data-id]')?.dataset.id, it = items.get(id); if (!it) return;
  if (act === 'done') markDone(id);
  else if (act === 'edit') openSheet(id);
  else if (act === 'last') { put(id, withDate(it, addDays(today(), -(+b.dataset.d || 0)))); toast(`${it.nome}: data anotada.`); }
  else if (act === 'snooze') { const prev = clone(it); put(id, { ...clone(it), adiado: addDays(today(), 1) }); toast(`${it.nome}: adiado para amanhã.`, () => put(id, prev)); }
  else if (act === 'ritmo') { const prev = clone(it); put(id, { ...clone(it), cada: +b.dataset.v }); toast(`Ritmo ajustado para ${b.dataset.v} dias.`, () => put(id, prev)); }
});

/* ---------- formulário de item ---------- */
const sheet = $('#sheet'), fNome = $('#fNome'), fCada = $('#fCada'), fUltima = $('#fUltima'), fNota = $('#fNota'), fDel = $('#fDel');
$('#presets').innerHTML = PRESETS.map((p, k) => `<button type="button" class="chip" data-p="${k}">${esc(p[0])}</button>`).join('');
function setTipo(t) { curTipo = TIPOS[t] ? t : 'comprar'; for (const b of document.querySelectorAll('#fTipo .chip')) b.setAttribute('aria-pressed', String(b.dataset.t === curTipo)); }
function fillPreset(p) { fNome.value = p[0]; setTipo(p[1]); fCada.value = p[2]; }
function openSheet(id, preset) {
  editing = id || null; delArm = false; const it = id ? items.get(id) : null;
  $('#formTitle').textContent = it ? 'Editar lembrete' : 'Novo lembrete';
  $('#presetsWrap').hidden = !!it; fDel.hidden = !it; fDel.textContent = 'Apagar';
  fNome.value = it?.nome || ''; setTipo(it?.tipo || 'comprar'); fCada.value = it ? info(it).cada : 7;
  fUltima.value = valid(it?.ultima) ? it.ultima : ''; fUltima.max = today(); fNota.value = it?.nota || '';
  if (preset) fillPreset(preset);
  sheet.hidden = false; if (!it) setTimeout(() => fNome.focus(), 60);
}
const closeSheet = () => { sheet.hidden = true; editing = null; };
$('#presets').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) fillPreset(PRESETS[+b.dataset.p]); });
$('#fTipo').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) setTipo(b.dataset.t); });
$('#cadaRow').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) fCada.value = b.dataset.d; });
$('#fCancel').addEventListener('click', closeSheet);
sheet.addEventListener('click', e => { if (e.target === sheet) closeSheet(); });
$('#form').addEventListener('submit', e => {
  e.preventDefault();
  const nome = fNome.value.trim().slice(0, 60); if (!nome) { fNome.focus(); return; }
  const cada = Math.round(+fCada.value); if (!(cada >= 1 && cada <= 365)) { fCada.focus(); return; }
  const ult = valid(fUltima.value) && fUltima.value <= today() ? fUltima.value : null;
  const old = editing ? items.get(editing) : null;
  let hist = (Array.isArray(old?.historico) ? old.historico : []).filter(valid);
  if (ult && !hist.includes(ult)) { hist.push(ult); hist.sort(); hist = hist.slice(-12); }
  const data = { nome, tipo: curTipo, cada, ultima: ult, historico: hist, nota: fNota.value.trim().slice(0, 120), adiado: old && old.ultima === ult ? (old.adiado || null) : null, criado: old?.criado || Date.now() };
  put(editing || newId(), data); closeSheet(); toast(old ? 'Alterações salvas.' : `${nome} adicionado.`);
});
fDel.addEventListener('click', () => {
  if (!delArm) { delArm = true; fDel.textContent = 'Toque de novo para apagar'; return; }
  const id = editing, prev = items.get(id); if (!prev) return; remove(id); closeSheet(); toast(`${prev.nome} apagado.`, () => put(id, prev));
});
$('#btnAdd').addEventListener('click', () => openSheet(null));

/* ---------- enviar lista ---------- */
async function compartilhar(texto, titulo) {
  if (NATIVE) { try { await Share.share({ title: titulo, text: texto, dialogTitle: titulo }); return; } catch (e) { if (/cancel/i.test(String(e && e.message))) return; } }
  try { await navigator.clipboard.writeText(texto); toast('Copiado. Cole no WhatsApp ou nas notas.'); }
  catch (e) { $('#copyText').value = texto; $('#copySheet').hidden = false; $('#copyText').select(); }
}
$('#btnShare').addEventListener('click', () => {
  const g = groups(), pend = [...g.agora, ...g.breve];
  if (!pend.length) { toast('Nada pendente para os próximos 3 dias.'); return; }
  const by = {}; for (const x of pend) (by[tipoDe(x.it)] ||= []).push(x.it.nome);
  compartilhar([`Lista — ${fmt(today())}`, ...Object.keys(TIPOS).filter(k => by[k]).map(k => `${TIPOS[k].v}: ${by[k].join(', ')}`)].join('\n'), 'Lista de compras');
});
$('#copyClose').addEventListener('click', () => { $('#copySheet').hidden = true; });

/* ---------- aviso rápido na tela ---------- */
let tt = null, undoFn = null;
function toast(msg, undo) {
  $('#toastMsg').textContent = msg; undoFn = undo || null; $('#toastUndo').hidden = !undo; $('#toast').hidden = false;
  clearTimeout(tt); tt = setTimeout(() => { $('#toast').hidden = true; undoFn = null; }, undo ? 7000 : Math.max(3500, msg.length * 70));
}
$('#toastUndo').addEventListener('click', () => { const f = undoFn; undoFn = null; $('#toast').hidden = true; if (f) f(); });

/* ---------- notificações no celular ---------- */
const CANAL = 'lembretes', TESTE_ID = 99999;
// isExactNotification só fica ligado quando o Android já permite alarmes exatos;
// assim o app nunca abre a tela de ajustes sozinho (só pelo botão "Ativar horário exato").
const base = () => ({ channelId: CANAL, smallIcon: 'ic_stat_bell', iconColor: '#1446A0', isExactNotification: perm.exato === 'granted' });
function textoAviso(dia) {
  const pend = [], am = [];
  for (const [, it] of items) {
    const i = infoEm(it, dia); if (i.st === 'novo') continue;
    if (i.left <= 0) pend.push({ it, i }); else if (i.left === 1 && cfg.amanha) am.push({ it, i });
  }
  if (!pend.length && !am.length) return null;
  pend.sort((a, b) => a.i.left - b.i.left);
  const v = x => `${TIPOS[tipoDe(x.it)].v.toLowerCase()} ${x.it.nome}`;
  let corpo = '';
  if (pend.length) corpo += 'Hoje: ' + pend.map(x => v(x) + (x.i.left < 0 ? ` (atrasado ${plural(-x.i.left, 'dia')})` : '')).join(', ') + '.';
  if (am.length) corpo += (corpo ? ' ' : '') + 'Amanhã: ' + am.map(v).join(', ') + '.';
  return { titulo: pend.length ? `${pend.length} ${pend.length === 1 ? 'coisa' : 'coisas'} pra resolver hoje` : 'Pra amanhã', corpo };
}
let agTimer = null;
function agendarLogo() { clearTimeout(agTimer); agTimer = setTimeout(agendar, 600); }
async function agendar() {
  if (!NATIVE) { proximo = null; renderAvisos(); return; }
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
      novos.push({ ...base(), id: id++, title: 'Lembra Aí', body: 'Abra o app para continuar recebendo seus lembretes.', schedule: { at, allowWhileIdle: true } });
    }
    if (novos.length) await LocalNotifications.schedule({ notifications: novos });
    const reais = novos.filter(n => n.body !== 'Abra o app para continuar recebendo seus lembretes.');
    proximo = reais.length ? reais.reduce((a, b) => a.schedule.at < b.schedule.at ? a : b) : null;
  } catch (e) { console.error(e); proximo = null; toast('Não consegui agendar os avisos. Confira as permissões do app.'); }
  renderAvisos();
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
function renderAvisos() {
  const q = quando(cfg); let h = '';
  if (!NATIVE) h += '<p>Esta é a versão de teste no navegador. No app instalado no celular, os avisos tocam sozinhos.</p>';
  else if (perm.notif === 'denied') h += '<p><b>As notificações estão bloqueadas.</b> Libere em Configurações do Android → Apps → Lembra Aí → Notificações e volte para o app.</p>';
  else if (perm.notif !== 'granted') h += '<p>Falta permitir as notificações.</p><div class="row2" style="margin-bottom:12px"><button class="btn blue" data-a="perm">Permitir notificações</button></div>';
  else {
    h += q ? `<p><b>Avisos ligados</b> ${esc(q)}.</p>` : '<p><b>Avisos desligados.</b> Escolha horários em Configurações.</p>';
    if (proximo) h += `<p class="note">Próximo aviso: ${esc(fmtProx(proximo))}.</p>`;
    else if (q) h += '<p class="note">Nenhum aviso nos próximos dias: está tudo em dia ou falta a data da última vez.</p>';
    if (perm.exato === 'denied') h += '<p>Para tocar no minuto certo, ative “Alarmes e lembretes” para o Lembra Aí.</p><div class="row2" style="margin-bottom:12px"><button class="btn" data-a="exato">Ativar horário exato</button></div>';
  }
  h += `<div class="row2"><button class="btn" data-a="cfg">Alterar horários</button>${NATIVE && perm.notif === 'granted' ? '<button class="btn" data-a="teste">Testar aviso</button>' : ''}</div>`;
  $('#avisos').innerHTML = h;
}
$('#avisos').addEventListener('click', async e => {
  const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
  if (a === 'cfg') openCfg();
  else if (a === 'perm') { try { perm.notif = (await LocalNotifications.requestPermissions()).display; } catch (err) { } renderAvisos(); agendar(); }
  else if (a === 'exato') { try { perm.exato = (await LocalNotifications.changeExactNotificationSetting()).exact_alarm; } catch (err) { } renderAvisos(); agendar(); }
  else if (a === 'teste') {
    try {
      await LocalNotifications.schedule({ notifications: [{ ...base(), id: TESTE_ID, title: 'Lembra Aí', body: 'Teste: é assim que seus lembretes vão aparecer.', schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true } }] });
      toast(perm.exato === 'granted' ? 'Em 5 segundos chega um aviso de teste.' : 'Em alguns segundos chega um aviso de teste.');
    } catch (err) { toast('Não consegui criar o aviso de teste. Confira as permissões.'); }
  }
});

/* ---------- tela de configurações ---------- */
const cfgSheet = $('#cfgSheet');
$('#slots').innerHTML = [0, 1, 2, 3].map(k => `<div class="slot"><label class="tog"><input type="checkbox" id="sOn${k}">Aviso ${k + 1}</label><input type="time" id="sH${k}" aria-label="Horário do aviso ${k + 1}"></div>`).join('');
$('#dias').innerHTML = DIAS.map((d, k) => `<button type="button" class="chip" data-dia="${k}">${d}</button>`).join('');
function lerCfg() { return normCfg({ horarios: [0, 1, 2, 3].map(k => ({ h: $('#sH' + k).value, on: $('#sOn' + k).checked })), dias: tmp.dias, amanha: $('#cAmanha').checked }); }
function paintCfg() {
  for (const b of document.querySelectorAll('#dias [data-dia]')) b.setAttribute('aria-pressed', String(tmp.dias.includes(+b.dataset.dia)));
  const q = quando(lerCfg());
  $('#cfgPrev').textContent = q ? `O celular vai te avisar ${q}.` : 'Avisos desligados: ligue pelo menos um horário e um dia.';
}
function openCfg() {
  tmp = normCfg(cfg);
  tmp.horarios.forEach((s, k) => { $('#sOn' + k).checked = s.on; $('#sH' + k).value = s.h; });
  $('#cAmanha').checked = tmp.amanha; $('#cfgStatus').textContent = ''; $('#bkImp').hidden = true; $('#bkTxt').value = ''; bkArm = false; $('#bkRest').textContent = 'Substituir meus lembretes';
  paintCfg(); cfgSheet.hidden = false;
}
const closeCfg = () => { cfgSheet.hidden = true; };
$('#dias').addEventListener('click', e => { const b = e.target.closest('[data-dia]'); if (!b) return; const d = +b.dataset.dia; tmp.dias = tmp.dias.includes(d) ? tmp.dias.filter(x => x !== d) : [...tmp.dias, d].sort((a, b) => a - b); paintCfg(); });
$('#slots').addEventListener('input', paintCfg); $('#cAmanha').addEventListener('change', paintCfg);
$('#cfgCancel').addEventListener('click', closeCfg);
cfgSheet.addEventListener('click', e => { if (e.target === cfgSheet) closeCfg(); });
$('#btnCfg').addEventListener('click', openCfg);
$('#cfgForm').addEventListener('submit', async e => {
  e.preventDefault();
  for (let k = 0; k < 4; k++) if ($('#sOn' + k).checked && !okH($('#sH' + k).value)) { $('#cfgStatus').textContent = `Escolha o horário do aviso ${k + 1}.`; $('#sH' + k).focus(); return; }
  cfg = lerCfg(); await setJSON('cfg', cfg); closeCfg();
  const q = quando(cfg); toast(q ? `Pronto! O celular vai te avisar ${q}.` : 'Pronto! Avisos desligados.');
  renderAvisos(); agendar();
});

/* ---------- backup ---------- */
let bkArm = false;
$('#bkExp').addEventListener('click', () => compartilhar(JSON.stringify({ app: 'lembra-ai', v: 1, em: new Date().toISOString(), itens: Object.fromEntries(items), cfg }), 'Backup do Lembra Aí'));
$('#bkImpOpen').addEventListener('click', () => { $('#bkImp').hidden = false; $('#bkTxt').focus(); });
$('#bkRest').addEventListener('click', async () => {
  let d; try { d = JSON.parse($('#bkTxt').value); } catch (e) { d = null; }
  if (!d || d.app !== 'lembra-ai' || !d.itens || typeof d.itens !== 'object') { $('#cfgStatus').textContent = 'Esse texto não parece um backup do Lembra Aí.'; return; }
  if (!bkArm) { bkArm = true; $('#bkRest').textContent = 'Toque de novo: isso apaga a lista atual'; return; }
  items = new Map(Object.entries(d.itens).filter(([, v]) => v && typeof v === 'object' && typeof v.nome === 'string'));
  cfg = normCfg(d.cfg); await setJSON('cfg', cfg); closeCfg(); depois(); renderAvisos();
  toast(`Backup restaurado: ${plural(items.size, 'lembrete')}.`);
});

/* ---------- ciclo do app ---------- */
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeSheet(); closeCfg(); $('#copySheet').hidden = true; } });
(async () => {
  await carregar(); ready = true; render(); renderAvisos();
  if (!NATIVE) return;
  try { await LocalNotifications.createChannel({ id: CANAL, name: 'Lembretes', description: 'Avisos do que está vencendo', importance: 4, visibility: 1, vibration: true }); } catch (e) { }
  await checarPerm();
  if (perm.notif !== 'granted' && !(await getJSON('pediuPerm', false))) {
    await setJSON('pediuPerm', true);
    try { perm.notif = (await LocalNotifications.requestPermissions()).display; } catch (e) { }
  }
  await agendar();
  App.addListener('backButton', () => {
    if (!sheet.hidden) closeSheet(); else if (!cfgSheet.hidden) closeCfg(); else if (!$('#copySheet').hidden) $('#copySheet').hidden = true; else App.minimizeApp();
  });
  App.addListener('appStateChange', async ({ isActive }) => {
    if (!isActive) return;
    if (today() !== lastDay) lastDay = today();
    render(); await checarPerm(); agendar();
  });
})();
setInterval(() => { const t = today(); if (t !== lastDay) { lastDay = t; render(); agendarLogo(); } }, 60000);
render();
