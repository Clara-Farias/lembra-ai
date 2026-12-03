// Lê uma lista de compras escrita à mão (WhatsApp, notas do celular) e separa título, seções, itens e quantidades.
// Também faz o caminho de volta: transforma a lista guardada em texto para editar ou enviar.

const NUM = String.raw`\d+(?:[.,]\d+)?(?:\/\d+)?|[½¼¾]`;
const QTD = String.raw`(?:${NUM})(?:\s*[-–]\s*(?:${NUM})|\s+(?:a|ou)\s+(?:${NUM}))?`;
const PAL = String.raw`uma?|dois|duas|tr[eê]s|quatro|cinco|seis|sete|oito|nove|dez|doze|meio|meia`;
const PAL_N = { um: '1', uma: '1', dois: '2', duas: '2', tres: '3', 'três': '3', quatro: '4', cinco: '5', seis: '6', sete: '7', oito: '8', nove: '9', dez: '10', doze: '12' };
const UN = [
  'kgs?', 'quilos?', 'kilos?', 'gramas?', 'grs?', 'g', 'mg', 'litros?', 'lts?', 'l', 'ml',
  'unidades?', 'unid', 'und', 'un', 'pacotes?', 'pacotinhos?', 'pcts?', 'pcte', 'caixas?', 'caixinhas?', 'cxs?',
  'latas?', 'latinhas?', 'd[uú]zias?', 'dz', 'garrafas?', 'garrafinhas?', 'ma[cç]os?', 'bandejas?', 'bandejinhas?',
  'potes?', 'potinhos?', 'sacos?', 'saquinhos?', 'sach[eê]s?', 'rolos?', 'fardos?', 'vidros?', 'tabletes?',
  'barras?', 'barrinhas?', 'cabe[cç]as?', 'dentes?', 'p[eé]s?', 'cachos?', 'fatias?', 'pe[cç]as?', 'bisnagas?',
  'envelopes?', 'frascos?', 'tubos?', 'gal[oõ]es', 'gal[aã]o', 'kits?', 'copos?', 'x[ií]caras?', 'embalagens?', 'refis?'
].join('|');
const FIM_UN = String.raw`(?=[\s.,;:)]|$)`;
const DE = String.raw`(?:(?:de|d[aeo]s?)\s+)?`;
const RE_INI_UN = new RegExp(String.raw`^(?:(?<n>${QTD})\s*|(?<p>${PAL})\s+)(?<u>${UN})${FIM_UN}\.?\s*${DE}(?<r>.*)$`, 'i');
const RE_INI = new RegExp(String.raw`^(?<n>${QTD})\s*(?:[x×](?=\s))?\s+${DE}(?<r>.+)$`, 'i');
const RE_FIM = new RegExp(String.raw`^(?<r>.+?)(?:\s*[-–—:(]\s*|\s+)(?:[x×]\s*)?(?<n>${QTD})\s*(?:(?<u>${UN})${FIM_UN}\.?)?\s*[x×]?\s*\)?$`, 'i');

const UN_CURTA = [['kg', /^(kgs?|quilos?|kilos?)$/], ['g', /^(g|grs?|gramas?)$/], ['L', /^(l|lts?|litros?)$/], ['un', /^(un|und|unid|unidades?)$/], ['pct', /^(pcts?|pcte)$/], ['cx', /^cxs?$/]];
function fmtQtd(n, u) {
  let q = String(n).trim().toLowerCase();
  q = PAL_N[q] || q;
  const nums = q.match(/\d+(?:[.,]\d+)?(?:\/\d+)?|[½¼¾]/g);
  if (nums && nums.length === 2) {
    const v = nums.map(x => parseFloat(x.replace(',', '.')));
    if (v.every(Number.isFinite) && v[0] > v[1]) nums.reverse();
    q = nums.join(' a ');
  }
  q = q.replace(/(\d)\.(\d)/g, '$1,$2');
  if (u) {
    let uu = u.toLowerCase();
    for (const [k, re] of UN_CURTA) if (re.test(uu)) { uu = k; break; }
    q += ' ' + uu;
  }
  return q;
}
const limparNome = s => s.replace(/\s+/g, ' ').replace(/^[\s\-–—:,.;]+|[\s,;:\-–—]+$/g, '').trim();
const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;

/** Um item solto: "1kg de filezinho", "Batatas 8-7", "2 creme de leite", "Limão 5". */
export function lerItem(t) {
  const s = limparNome(String(t || ''));
  let m;
  if ((m = s.match(RE_INI_UN)) && limparNome(m.groups.r)) return { nome: cap(limparNome(m.groups.r)), qtd: fmtQtd(m.groups.n || m.groups.p, m.groups.u) };
  if ((m = s.match(RE_INI)) && /\p{L}/u.test(m.groups.r)) return { nome: cap(limparNome(m.groups.r)), qtd: fmtQtd(m.groups.n) };
  if (/[\d½¼¾]/.test(s) && (m = s.match(RE_FIM)) && /\p{L}/u.test(m.groups.r)) return { nome: cap(limparNome(m.groups.r)), qtd: fmtQtd(m.groups.n, m.groups.u) };
  return { nome: cap(s), qtd: '' };
}
const temQtd = s => lerItem(s).qtd !== '';

export const chaveSec = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, ' ').replace(/\s+/g, ' ').trim();
const SECOES = new Set(['carnes', 'carne', 'acougue', 'aves', 'peixes', 'frios', 'frios e laticinios', 'laticinios', 'padaria', 'hortifruti', 'hortifrutti',
  'legumes', 'verduras', 'frutas', 'legumes e verduras', 'frutas e verduras', 'frutas legumes e verduras', 'temperos', 'tempero', 'cozinha', 'mercearia',
  'limpeza', 'produtos de limpeza', 'higiene', 'higiene pessoal', 'bebidas', 'lanche', 'lanches', 'cafe da manha', 'congelados', 'massas', 'graos',
  'enlatados', 'doces', 'pet', 'farmacia', 'bebe', 'outros', 'diversos', 'utilidades', 'casa', 'banheiro', 'lavanderia', 'despensa', 'cereais',
  'molhos', 'biscoitos', 'sobremesa', 'churrasco', 'festa', 'feira']);

function lerLinha(l) {
  let s = l.replace(/[​-‏‪-‮⁠﻿️]/g, '').replace(/[ \t]/g, ' ').trim();
  if (!s) return null;
  let marcador = false, ok = false, m;
  for (let k = 0; k < 3; k++) {
    if ((m = s.match(/^(?:\[\s*[xX✓✔]\s*\]|\(\s*[xX✓✔]\s*\)|[✓✔✅☑])\s*/u))) ok = marcador = true;
    else if ((m = s.match(/^(?:\[\s*\]|\(\s*\)|[☐□⬜◻▢○◦])\s*/u))) marcador = true;
    else if ((m = s.match(/^(?:[-–—•·▪▫►▸➤→>+]\s*|\*\s+|\d{1,3}[.)]\s+)/u))) marcador = true;
    else break;
    s = s.slice(m[0].length);
  }
  s = s.replace(/^[*_~]+(?=\S)/, '').replace(/(\S)[*_~]+$/, '$1').trim();
  let doisPontos = false;
  if (/:\s*[*_~]*$/.test(s)) { doisPontos = true; s = s.replace(/\s*:\s*[*_~]*$/, '').replace(/^[*_~]+|[*_~]+$/g, '').trim(); }
  return s ? { s, marcador, ok, doisPontos } : null;
}

function dividir(s) {
  const partes = s.split(/\s*;\s*|,\s+/).filter(Boolean);
  if (partes.length > 1) { const ult = partes.pop(); partes.push(...ult.split(/\s+e\s+/)); }
  return partes;
}
const precisaDividir = (s, soUma) => s.split(/\s*;\s*|,\s+/).length > 2 || (soUma && /,\s|;/.test(s));

/** Itens digitados numa linha só ("arroz, 2 feijão e café"). */
export function lerItensLinha(t) {
  const p = lerLinha(String(t || '')); if (!p) return [];
  return (precisaDividir(p.s, true) ? dividir(p.s) : [p.s]).map(lerItem).filter(i => i.nome);
}

/** Lista inteira: devolve { titulo, itens: [{ nome, qtd, sec, ok }] }. */
export function lerLista(texto) {
  const ps = String(texto || '').split(/\r?\n/).map(lerLinha).filter(Boolean);
  const usaMarcador = ps.some(p => p.marcador);
  const cabecalho = p => {
    if (p.s.length > 40 || p.ok) return false;
    if (p.doisPontos) return true;
    if (p.marcador || temQtd(p.s)) return false;
    return usaMarcador || SECOES.has(chaveSec(p.s));
  };
  let titulo = '', i0 = 0;
  const p0 = ps[0];
  if (p0 && !p0.ok && p0.s.length <= 40 && !temQtd(p0.s)) {
    const outros = ps.slice(1).filter(cabecalho);
    if (/^(lista|compras)\b/i.test(p0.s)) titulo = p0.s;
    else if (!p0.marcador && cabecalho(p0) && ps[1] && cabecalho(ps[1])) titulo = p0.s;
    else if (!p0.marcador && cabecalho(p0) && !outros.length && ps.length > 1 && !SECOES.has(chaveSec(p0.s))) titulo = p0.s;
    if (titulo) i0 = 1;
  }
  const itens = [], soUma = ps.length - i0 === 1;
  let sec = '';
  for (const p of ps.slice(i0)) {
    if (cabecalho(p)) { sec = cap(p.s); continue; }
    for (const x of precisaDividir(p.s, soUma) ? dividir(p.s) : [p.s]) {
      const it = lerItem(x);
      if (it.nome) itens.push({ ...it, sec, ok: p.ok });
    }
  }
  return { titulo: cap(titulo), itens };
}

/** Agrupa os itens por seção, na ordem em que aparecem (itens sem seção vêm primeiro). */
export function secoes(itens) {
  const ordem = [], mapa = new Map();
  for (const it of itens) {
    const k = chaveSec(it.sec);
    if (!mapa.has(k)) { const g = { k, nome: it.sec || '', itens: [] }; mapa.set(k, g); ordem.push(g); }
    mapa.get(k).itens.push(it);
  }
  const semSec = ordem.findIndex(g => g.k === '');
  if (semSec > 0) ordem.unshift(...ordem.splice(semSec, 1));
  return ordem;
}

/** Lista guardada → texto (para editar ou mandar no WhatsApp). Itens já pegos saem com ✓. */
export function escreverLista(l, { titulo = false, negrito = false } = {}) {
  const b = s => negrito ? `*${s}*` : s, out = [];
  if (titulo) out.push(b(l.nome));
  for (const g of secoes(l.itens)) {
    if (out.length) out.push('');
    if (g.nome) out.push(b(g.nome));
    for (const it of g.itens) out.push(`${it.ok ? '✓' : '-'} ${it.nome}${it.qtd ? ` (${it.qtd})` : ''}`);
  }
  return out.join('\n');
}
