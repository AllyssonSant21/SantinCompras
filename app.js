// Santin Compras — lista compartilhada pelo Firebase (Firestore)
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  collection, doc, setDoc, deleteDoc, onSnapshot, writeBatch
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

// chave pública do projeto (não é senha: quem protege a lista são as regras do Firestore)
const firebaseConfig = {
  apiKey: "AIzaSyC5XYoH9QdGDa6bPJRooJ9t2ff4SaIFjIM",
  authDomain: "santin-compras.firebaseapp.com",
  projectId: "santin-compras",
  storageBucket: "santin-compras.firebasestorage.app",
  messagingSenderId: "124531510476",
  appId: "1:124531510476:web:35b7864a9342136785c669"
};

const app = initializeApp(firebaseConfig);
// guarda uma cópia no aparelho: abre e edita sem internet, sincroniza quando a conexão volta
const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  ignoreUndefinedProperties: true
});

const KCOD = 'lista-codigo';
const KOLD = 'lista-compras-v1', KOLDH = 'lista-compras-precos-v1'; // dados da versão antiga (só neste aparelho)
let itens = [], hist = {}, filtro = 'todos', editando = null, codigo = null, pararItens = null, pararPrecos = null, pendente = false;
let unAdd = 'un', unManual = false, unEd = 'un', sugAtual = [], sugSel = -1;

const brl = v => v.toLocaleString('pt-BR', {style:'currency', currency:'BRL'});
const fq = v => (+v || 0).toLocaleString('pt-BR', {maximumFractionDigits:3});
const num = s => { s = String(s||'').replace(/[^\d,.-]/g,''); if (s.includes(',')) s = s.replace(/\./g,'').replace(',','.'); return parseFloat(s) || 0; };
// mesmo item escrito de jeitos diferentes ("Café", "cafe ", "CAFÉ") vira a mesma chave
const chave = n => String(n||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = id => document.getElementById(id);
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const ler = (k, padrao) => { try { return JSON.parse(localStorage.getItem(k)) ?? padrao; } catch(e) { return padrao; } };
const unDe = i => i.un === 'kg' ? 'kg' : 'un';
const mes = t => t ? new Date(t).toLocaleDateString('pt-BR', {day:'2-digit', month:'short'}).replace('.', '') : '';

// banco de sugestões fixo (catalogo.js) — " *" no fim = vendido por quilo
const CAT = (window.CATALOGO || []).map(s => {
  const kg = /\s\*$/.test(s), nome = s.replace(/\s\*$/, '');
  return { nome, un: kg ? 'kg' : 'un', k: chave(nome) };
});

// ---------- gravação no Firebase ----------
const erro = e => { $('erro').textContent = 'Não consegui salvar (' + (e.code || e.message) + '). Confira a internet e tente de novo.'; };
const refItem = id => doc(db, 'listas', codigo, 'itens', id);
const refPreco = k => doc(db, 'listas', codigo, 'precos', 'p_' + encodeURIComponent(k));
const gravaItem = i => { const { id, ...d } = i; setDoc(refItem(id), d).catch(erro); };
const apagaItem = id => deleteDoc(refItem(id)).catch(erro);
const gravaPreco = k => setDoc(refPreco(k), { k, ...hist[k] }).catch(erro);

// ---------- código da lista ----------
const normaliza = c => String(c || '').trim().toLowerCase().replace(/\s+/g, '');
const codigoValido = c => /^[a-z0-9-]{12,60}$/.test(c);
function gerarCodigo(){
  const a = 'abcdefghjkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint32Array(8));
  const s = Array.from(r, x => a[x % a.length]).join('');
  return `santin-${s.slice(0,4)}-${s.slice(4)}`;
}
const linkDaLista = () => location.origin + location.pathname + '?lista=' + codigo;

function abrirLista(c){
  codigo = c;
  try { localStorage.setItem(KCOD, c); } catch(e) {}
  if (pararItens) pararItens();
  if (pararPrecos) pararPrecos();
  itens = []; hist = {}; render();
  pararItens = onSnapshot(collection(db, 'listas', c, 'itens'), { includeMetadataChanges: true }, snap => {
    itens = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a,b) => (a.ordem||0) - (b.ordem||0));
    pendente = snap.metadata.hasPendingWrites;
    $('erro').textContent = '';
    render();
  }, e => { $('erro').textContent = 'Não consegui abrir a lista (' + e.code + ').'; });
  pararPrecos = onSnapshot(collection(db, 'listas', c, 'precos'), snap => {
    hist = {};
    snap.docs.forEach(d => {
      const v = d.data(), k = chave(v.k);
      if (!k) return;
      const atual = hist[k];
      if (atual && (atual.em || 0) >= (v.em || 0)) return; // fica o registro mais novo
      hist[k] = { nome: v.nome || (v.k.charAt(0).toUpperCase() + v.k.slice(1)), preco: v.preco || 0, un: v.un, id: v.id ?? null, em: v.em || 0, ps: v.ps };
    });
    render();
  }, () => {});
}

// leva a lista antiga deste aparelho para a lista nova na nuvem
async function migrarDadosAntigos(){
  const velhos = ler(KOLD, []), velhosH = ler(KOLDH, {});
  if (!velhos.length && !Object.keys(velhosH).length) return;
  const b = writeBatch(db);
  velhos.forEach((i, n) => { const { id, ...d } = i; b.set(refItem(id), { ...d, ordem: n }); });
  Object.entries(velhosH).forEach(([k, v]) => b.set(refPreco(chave(k)), { k: chave(k), nome: k, ...v }));
  await b.commit();
  try { localStorage.removeItem(KOLD); localStorage.removeItem(KOLDH); } catch(e) {}
}

$('criar').onclick = async () => {
  abrirLista(gerarCodigo());
  fecha('entrar');
  try { await migrarDadosAntigos(); } catch(e) { erro(e); }
  abrirCompartilhar();
};
$('jF').addEventListener('submit', e => {
  e.preventDefault();
  let c = $('jCod').value;
  const m = c.match(/[?&]lista=([^&#\s]+)/); if (m) c = decodeURIComponent(m[1]); // aceita o link inteiro também
  c = normaliza(c);
  if (!codigoValido(c)) { $('jErro').textContent = 'Código inválido. Ele tem o formato santin-xxxx-xxxx.'; return; }
  $('jErro').textContent = ''; $('jCod').value = '';
  fecha('entrar');
  abrirLista(c);
});

const abre = id => $(id).classList.add('show');
const fecha = id => $(id).classList.remove('show');
function abrirCompartilhar(){ $('cCod').textContent = codigo; abre('comp'); }
$('share').onclick = () => codigo ? abrirCompartilhar() : abre('entrar');
$('cFechar').onclick = () => fecha('comp');
$('cZap').onclick = () => {
  const txt = `Nossa lista do Santin Compras: ${linkDaLista()}\nCódigo: ${codigo}`;
  window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank');
};
$('cCopiar').onclick = async () => {
  try { await navigator.clipboard.writeText(linkDaLista()); $('cCopiar').textContent = 'Link copiado!'; }
  catch(e) { $('cCopiar').textContent = 'Copie o código acima'; }
  setTimeout(() => $('cCopiar').textContent = 'Copiar link', 2000);
};
$('cTrocar').onclick = () => { fecha('comp'); abre('entrar'); };
// toque no fundo escuro fecha a janela (menos a de entrar, que é obrigatória sem lista)
['modal','comp','ed'].forEach(id => $(id).addEventListener('click', e => { if (e.target.id === id) { fecha(id); editando = null; } }));

// ---------- aviso com "Desfazer" ----------
let tTimer = null, tDesfazer = null;
function aviso(txt, desfazer){
  $('tTxt').textContent = txt; tDesfazer = desfazer || null;
  $('tBtn').hidden = !desfazer; $('toast').hidden = false;
  clearTimeout(tTimer); tTimer = setTimeout(() => { $('toast').hidden = true; tDesfazer = null; }, 5000);
}
$('tBtn').onclick = () => { if (tDesfazer) tDesfazer(); tDesfazer = null; $('toast').hidden = true; };

// ---------- histórico de preços ----------
function compara(i){
  const h = hist[chave(i.nome)];
  const base = i.ant != null ? i.ant : (h && h.preco && h.id !== i.id ? h.preco : null);
  if (base == null) return null;
  const por = unDe(i) === 'kg' ? '/kg' : '';
  if (!i.preco) return {t:`Última vez: ${brl(base)}${por}`, c:''};
  const d = i.preco - base;
  if (Math.abs(d) < 0.005) return {t:`Mesmo preço da última vez`, c:''};
  const pct = Math.round(Math.abs(d)/base*100);
  return d > 0 ? {t:`▲ ${pct}% mais caro (era ${brl(base)})`, c:'sobe'} : {t:`▼ ${pct}% mais barato (era ${brl(base)})`, c:'desce'};
}

// quando o item vai pro carrinho com preço, guarda o preço para comparar na próxima compra
function guardaPreco(i){
  if (!i.ok || !i.preco) return;
  const k = chave(i.nome), h = hist[k] || {};
  if (h.preco && h.id !== i.id && i.ant == null) i.ant = h.preco;
  let ps = Array.isArray(h.ps) ? h.ps.slice() : (h.preco ? [{ p: h.preco, em: h.em || 0 }] : []);
  if (h.id === i.id && ps.length) ps.pop(); // mesmo item de novo: corrige o último preço em vez de repetir
  ps.push({ p: i.preco, em: Date.now() });
  hist[k] = { nome: i.nome, preco: i.preco, un: unDe(i), id: i.id, em: Date.now(), ps: ps.slice(-6) };
  gravaPreco(k);
}
// lembra o nome (e se é por kg) para sugerir da próxima vez, mesmo sem preço
function lembraItem(nome, un){
  const k = chave(nome), h = hist[k];
  if (h && h.un === un) return;
  hist[k] = { preco: 0, id: null, ps: [], ...h, nome: h ? h.nome : nome, un, em: Date.now() };
  gravaPreco(k);
}

// ---------- sugestões enquanto digita ----------
function sugestoes(q){
  const nq = chave(q); if (!nq) return [];
  const vistos = new Set(), out = [];
  const nota = (k) => k.startsWith(nq) ? 0 : (' ' + k).includes(' ' + nq) ? 1 : k.includes(nq) ? 2 : -1;
  const meus = Object.entries(hist).map(([k, h]) => ({ nome: h.nome, un: h.un || 'un', k, h, meu: 1 }));
  for (const c of [...meus, ...CAT]) {
    if (vistos.has(c.k)) continue;
    const s = nota(c.k); if (s < 0) continue;
    vistos.add(c.k); out.push({ ...c, s });
  }
  return out.sort((a, b) => a.s - b.s || (b.meu||0) - (a.meu||0) || a.nome.length - b.nome.length).slice(0, 7);
}
function destaca(nome, q){
  const k = chave(nome), nq = chave(q), p = k.indexOf(nq);
  if (p < 0 || k.length !== nome.length) return esc(nome);
  return esc(nome.slice(0, p)) + '<b>' + esc(nome.slice(p, p + nq.length)) + '</b>' + esc(nome.slice(p + nq.length));
}
const icoHist = '<svg class="ico-h" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/></svg>';
const icoBusca = '<svg class="ico-c" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
function mostraSug(){
  const q = $('nome').value;
  sugAtual = sugestoes(q); sugSel = -1;
  if (!sugAtual.length || (sugAtual.length === 1 && sugAtual[0].k === chave(q))) { $('sug').hidden = true; return; }
  $('sug').innerHTML = sugAtual.map((s, n) => {
    const naLista = itens.some(i => !i.ok && chave(i.nome) === s.k);
    const info = naLista ? 'já na lista' : (s.h && s.h.preco ? `${brl(s.h.preco)}${s.un === 'kg' ? '/kg' : ''}` : (s.un === 'kg' ? 'por kg' : ''));
    return `<li><button type="button" data-n="${n}">${s.meu ? icoHist : icoBusca}<span class="sn">${destaca(s.nome, q)}</span><span class="sm">${esc(info)}</span></button></li>`;
  }).join('');
  $('sug').hidden = false;
}
function escolheSug(n){
  const s = sugAtual[n]; if (!s) return;
  $('nome').value = s.nome;
  setUnAdd(s.un, false);
  $('sug').hidden = true;
  $('nome').focus();
}
$('nome').addEventListener('input', mostraSug);
$('nome').addEventListener('focus', () => { if ($('nome').value) mostraSug(); });
$('nome').addEventListener('blur', () => setTimeout(() => $('sug').hidden = true, 150));
$('nome').addEventListener('keydown', e => {
  if ($('sug').hidden) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    sugSel = (sugSel + (e.key === 'ArrowDown' ? 1 : -1) + sugAtual.length) % sugAtual.length;
    $('sug').querySelectorAll('button').forEach((b, n) => b.classList.toggle('on', n === sugSel));
  } else if (e.key === 'Enter' && sugSel >= 0) { e.preventDefault(); escolheSug(sugSel); }
  else if (e.key === 'Escape') $('sug').hidden = true;
});
$('sug').addEventListener('pointerdown', e => e.preventDefault()); // não deixa o teclado fechar ao tocar
$('sug').addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) escolheSug(+b.dataset.n); });

// ---------- botão un / kg ----------
function marcaSeg(grupo, un){ grupo.querySelectorAll('[data-un]').forEach(b => b.setAttribute('aria-pressed', b.dataset.un === un)); }
function setUnAdd(un, manual){
  unAdd = un; unManual = manual;
  marcaSeg($('f'), un);
  $('qtd').setAttribute('aria-label', un === 'kg' ? 'Peso em kg' : 'Quantidade');
}
$('f').querySelector('.seg').addEventListener('click', e => { const b = e.target.closest('[data-un]'); if (b) setUnAdd(b.dataset.un, true); });
function setUnEd(un){
  unEd = un; marcaSeg($('eUn'), un);
  $('eQtdL').textContent = un === 'kg' ? 'Peso (kg)' : 'Quantidade';
  $('ePrecoL').textContent = un === 'kg' ? 'Preço por kg' : 'Preço (un.)';
  atualizaComp();
}
$('eUn').addEventListener('click', e => { const b = e.target.closest('[data-un]'); if (b) setUnEd(b.dataset.un); });

// ---------- tela ----------
function metaDe(i){
  const q = fq(i.qtd);
  if (unDe(i) === 'kg') return `${q} kg` + (i.preco ? ` × ${brl(i.preco)}/kg` : '');
  return `${q} un.` + (i.preco ? ` × ${brl(i.preco)}` : '');
}
function render(){
  const bq = filtro === 'busca' ? $('busca').value.trim() : '', nbq = chave(bq);
  const vis = itens.filter(i => filtro==='busca' ? (!nbq || chave(i.nome).includes(nbq)) : filtro==='todos' || (filtro==='ok' ? i.ok : !i.ok));
  $('lista').innerHTML = vis.map(i => {
    const sub = i.preco * i.qtd, cp = compara(i);
    return `<li class="${i.ok?'done':''}" data-id="${esc(i.id)}">
      <button class="chk" data-a="chk" aria-label="${i.ok ? 'Tirar do carrinho' : 'Pôr no carrinho'}">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3 3 7-7" stroke="#FED13D" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
      <div class="info" data-a="ed"><div class="n">${nbq ? destaca(i.nome, bq) : esc(i.nome)}</div>
        <div class="meta">${metaDe(i)}</div>
        ${cp ? `<div class="cp ${cp.c}">${esc(cp.t)}</div>` : ''}</div>
      ${i.preco ? `<div class="preco" data-a="ed">${brl(sub)}</div>` : `<button class="sempreco" data-a="ed">+ preço</button>`}
    </li>`;
  }).join('');
  $('vazio').hidden = !!vis.length;
  $('vazio').innerHTML = nbq
    ? `<b>${esc(bq)}</b> não está na lista.<br><button class="btn pri" data-nome="${esc(bq)}">Pôr ${esc(bq)} na lista</button>` +
      (() => { const sg = sugestoes(bq).filter(x => x.k !== nbq).slice(0, 3);
        return sg.length ? '<div class="chips">' + sg.map(x => `<button data-nome="${esc(x.nome)}">+ ${esc(x.nome)}</button>`).join('') + '</div>' : ''; })()
    : itens.length ? 'Nada aqui neste filtro.' : 'A lista está vazia.<br>Escreva o primeiro item ali em cima.';

  const total = itens.reduce((s,i)=>s+i.preco*i.qtd,0);
  const ok = itens.filter(i=>i.ok).reduce((s,i)=>s+i.preco*i.qtd,0);
  const nOk = itens.filter(i=>i.ok).length, nSem = itens.filter(i=>!i.preco).length;
  $('tTotal').textContent = brl(total);
  $('tOk').textContent = brl(ok);
  $('tFalta').textContent = brl(total-ok);
  $('prog').style.width = itens.length ? (nOk/itens.length*100)+'%' : 0;
  const sync = pendente ? ' · salvando…' : '';
  $('resumo').textContent = (itens.length ? `${nOk} de ${itens.length} no carrinho` + (nSem ? ` · ${nSem} sem preço` : '') : 'Lista compartilhada') + sync;
  $('limpar').hidden = !nOk;
}

// ---------- adicionar ----------
$('f').addEventListener('submit', e => {
  e.preventDefault();
  if (!codigo) return abre('entrar');
  adicionar($('nome').value, num($('qtd').value) || 1);
  $('nome').value = ''; $('qtd').value = '1'; setUnAdd('un', false);
  $('sug').hidden = true; $('nome').focus();
});
function adicionar(texto, q){
  let nome = String(texto).trim().replace(/\s+/g, ' '); if (!nome) return;
  nome = nome.charAt(0).toUpperCase() + nome.slice(1); // "sabao" vira "Sabao"
  let k = chave(nome), h = hist[k];
  if (!h) { // "cafe" vira "Café 500 g" se for o único café que vocês já compraram
    const parecidos = Object.keys(hist).filter(x => x.startsWith(k + ' '));
    if (parecidos.length === 1) { k = parecidos[0]; h = hist[k]; }
  }
  const cat = CAT.find(c => c.k === k);
  const un = unManual ? unAdd : (h && h.un) || (cat && cat.un) || unAdd;
  const igual = itens.find(i => !i.ok && chave(i.nome) === k);
  if (igual) {
    igual.qtd = +(igual.qtd + q).toFixed(3);
    gravaItem(igual);
    aviso(`${igual.nome} já estava na lista: agora são ${fq(igual.qtd)} ${unDe(igual)}.`);
  } else {
    gravaItem({ id: novoId(), nome: h ? h.nome : nome, qtd: q, un, preco: 0, ok: false, ordem: Date.now() });
    lembraItem(h ? h.nome : nome, un);
  }
  return igual ? igual.nome : (h ? h.nome : nome);
}

// ---------- editar ----------
function abrirEdicao(it){
  editando = it;
  $('eTit').textContent = it.nome;
  $('eNome').value = it.nome; $('eQtd').value = fq(it.qtd);
  $('ePreco').value = it.preco ? it.preco.toFixed(2).replace('.',',') : '';
  $('eOk').checked = it.preco ? it.ok : true;
  setUnEd(unDe(it));
  const h = hist[chave(it.nome)], ps = (h && h.ps) || [];
  $('eHist').innerHTML = ps.length ? '<span>Últimas compras:</span>' + ps.slice().reverse().map(x => `<span>${brl(x.p)}${x.em ? ' · ' + esc(mes(x.em)) : ''}</span>`).join('') : '';
  abre('ed');
  setTimeout(() => $('ePreco').focus(), 60);
}
function atualizaComp(){
  if (!editando) return;
  const cp = compara({...editando, nome:$('eNome').value, preco:num($('ePreco').value), un: unEd});
  $('eComp').className = 'comp ' + (cp ? cp.c : '');
  $('eComp').textContent = cp ? cp.t : '';
}
['ePreco','eNome','eQtd'].forEach(id => $(id).addEventListener('input', atualizaComp));
$('eNo').onclick = () => { fecha('ed'); editando = null; };
$('eDel').onclick = () => {
  const it = editando; if (!it) return;
  fecha('ed'); editando = null;
  apagaItem(it.id);
  aviso(`${it.nome} apagado.`, () => gravaItem(it));
};
$('edF').addEventListener('submit', e => {
  e.preventDefault();
  const it = editando; if (!it) return;
  it.nome = $('eNome').value.trim() || it.nome;
  it.qtd = num($('eQtd').value) || 1;
  it.un = unEd;
  it.preco = num($('ePreco').value);
  it.ok = $('eOk').checked;
  guardaPreco(it);
  gravaItem(it);
  fecha('ed'); editando = null;
});

$('lista').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const id = b.closest('li').dataset.id, it = itens.find(i=>i.id===id); if (!it) return;
  if (b.dataset.a==='ed') return abrirEdicao(it);
  if (b.dataset.a==='chk') { it.ok = !it.ok; guardaPreco(it); gravaItem(it); }
});

document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
  filtro = b.dataset.f;
  $('buscaBox').hidden = filtro !== 'busca';
  if (filtro === 'busca') setTimeout(() => $('busca').focus(), 30);
  document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on', x===b));
  render();
});

// ---------- buscar na lista ----------
$('busca').addEventListener('input', () => { $('buscaX').hidden = !$('busca').value; render(); });
$('busca').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
$('buscaX').onclick = () => { $('busca').value = ''; $('buscaX').hidden = true; render(); $('busca').focus(); };
$('vazio').addEventListener('click', e => {
  const bt = e.target.closest('[data-nome]'); if (!bt) return;
  if (!codigo) return abre('entrar');
  const nome = adicionar(bt.dataset.nome, 1);
  if (nome) aviso(`${nome} entrou na lista.`);
});

// ---------- terminar compra ----------
$('limpar').onclick = () => {
  const n = itens.filter(i=>i.ok).length;
  $('mTxt').textContent = `Tirar ${n} ${n === 1 ? 'item' : 'itens'} do carrinho da lista? Os preços ficam guardados no histórico para comparar na próxima compra.`;
  abre('modal');
};
$('mNo').onclick = () => fecha('modal');
$('mYes').onclick = () => {
  const tirados = itens.filter(i => i.ok).map(i => ({...i}));
  const b = writeBatch(db);
  tirados.forEach(i => b.delete(refItem(i.id)));
  b.commit().catch(erro);
  fecha('modal');
  aviso(`Compra terminada: ${tirados.length} ${tirados.length === 1 ? 'item saiu' : 'itens saíram'} da lista.`, () => {
    const v = writeBatch(db);
    tirados.forEach(i => { const { id, ...d } = i; v.set(refItem(id), d); });
    v.commit().catch(erro);
  });
};

// ---------- início ----------
const daUrl = normaliza(new URLSearchParams(location.search).get('lista'));
if (daUrl) history.replaceState(null, '', location.pathname); // tira o código da barra de endereço
const inicial = codigoValido(daUrl) ? daUrl : normaliza((() => { try { return localStorage.getItem(KCOD); } catch(e) { return ''; } })());
if (codigoValido(inicial)) abrirLista(inicial);
else { render(); $('resumo').textContent = 'Crie ou abra uma lista para começar.'; abre('entrar'); }

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
