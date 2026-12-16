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

const brl = v => v.toLocaleString('pt-BR', {style:'currency', currency:'BRL'});
const num = s => { s = String(s||'').replace(/[^\d,.-]/g,''); if (s.includes(',')) s = s.replace(/\./g,'').replace(',','.'); return parseFloat(s) || 0; };
const chave = n => n.trim().toLowerCase();
const esc = s => s.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const $ = id => document.getElementById(id);
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const ler = (k, padrao) => { try { return JSON.parse(localStorage.getItem(k)) ?? padrao; } catch(e) { return padrao; } };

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
    hist = {}; snap.docs.forEach(d => { const v = d.data(); hist[v.k] = { preco: v.preco, id: v.id }; });
    render();
  }, () => {});
}

// leva a lista antiga deste aparelho para a lista nova na nuvem
async function migrarDadosAntigos(){
  const velhos = ler(KOLD, []), velhosH = ler(KOLDH, {});
  if (!velhos.length && !Object.keys(velhosH).length) return;
  const b = writeBatch(db);
  velhos.forEach((i, n) => { const { id, ...d } = i; b.set(refItem(id), { ...d, ordem: n }); });
  Object.entries(velhosH).forEach(([k, v]) => b.set(refPreco(k), { k, ...v }));
  await b.commit();
  try { localStorage.removeItem(KOLD); localStorage.removeItem(KOLDH); } catch(e) {}
}

$('criar').onclick = async () => {
  abrirLista(gerarCodigo());
  $('entrar').classList.remove('show');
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
  $('entrar').classList.remove('show');
  abrirLista(c);
});

function abrirCompartilhar(){ $('cCod').textContent = codigo; $('comp').classList.add('show'); }
$('share').onclick = () => codigo ? abrirCompartilhar() : $('entrar').classList.add('show');
$('cFechar').onclick = () => $('comp').classList.remove('show');
$('cZap').onclick = () => {
  const txt = `Minha lista do Santin Compras: ${linkDaLista()}\nCódigo: ${codigo}`;
  window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank');
};
$('cCopiar').onclick = async () => {
  try { await navigator.clipboard.writeText(linkDaLista()); $('cCopiar').textContent = 'Link copiado!'; }
  catch(e) { $('cCopiar').textContent = 'Copie o código acima'; }
  setTimeout(() => $('cCopiar').textContent = 'Copiar link', 2000);
};
$('cTrocar').onclick = () => { $('comp').classList.remove('show'); $('entrar').classList.add('show'); };

// ---------- comparação de preço ----------
function compara(i){
  const h = hist[chave(i.nome)];
  const base = i.ant != null ? i.ant : (h && h.id !== i.id ? h.preco : null);
  if (base == null) return null;
  if (!i.preco) return {t:`Última vez: ${brl(base)}`, c:''};
  const d = i.preco - base;
  if (Math.abs(d) < 0.005) return {t:`Mesmo preço da última vez`, c:''};
  const pct = Math.round(Math.abs(d)/base*100);
  return d > 0 ? {t:`▲ ${brl(d)} (${pct}%) mais caro que da última vez`, c:'sobe'} : {t:`▼ ${brl(-d)} (${pct}%) mais barato que da última vez`, c:'desce'};
}

// quando o item vai pro carrinho com preço, guarda o preço para comparar na próxima compra
function guardaPreco(i){
  if (!i.ok || !i.preco) return;
  const k = chave(i.nome), h = hist[k];
  if (h && h.id !== i.id && i.ant == null) i.ant = h.preco;
  hist[k] = { preco: i.preco, id: i.id };
  gravaPreco(k);
}

// ---------- tela ----------
function render(){
  const vis = itens.filter(i => filtro==='todos' || (filtro==='ok' ? i.ok : !i.ok));
  $('lista').innerHTML = vis.map(i => {
    const sub = i.preco * i.qtd, cp = compara(i);
    return `<li class="${i.ok?'done':''}" data-id="${esc(i.id)}">
      <button class="chk" data-a="chk" aria-label="Marcar como comprado">
        <svg width="16" height="16" viewBox="0 0 16 16"><path d="M3 8.5l3 3 7-7" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
      <div class="info" data-a="ed"><div class="n">${esc(i.nome)}</div>
        <div class="meta">${i.qtd} ${i.preco ? '× ' + brl(i.preco) : (i.qtd==1?'unidade':'unidades')}</div>
        ${cp ? `<div class="cp ${cp.c}">${cp.t}</div>` : ''}</div>
      ${i.preco ? `<div class="preco" data-a="ed">${brl(sub)}</div>` : `<button class="sempreco" data-a="ed">+ preço</button>`}
      <button class="del" data-a="del" aria-label="Excluir"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button>
    </li>`;
  }).join('');
  $('vazio').hidden = !!vis.length;
  $('vazio').innerHTML = itens.length ? 'Nada aqui neste filtro.' : 'Sua lista está vazia.<br>Adicione o primeiro item acima.';

  const total = itens.reduce((s,i)=>s+i.preco*i.qtd,0);
  const ok = itens.filter(i=>i.ok).reduce((s,i)=>s+i.preco*i.qtd,0);
  const nOk = itens.filter(i=>i.ok).length, nSem = itens.filter(i=>!i.preco).length;
  $('tTotal').textContent = brl(total);
  $('tOk').textContent = brl(ok);
  $('tFalta').textContent = brl(total-ok);
  $('prog').style.width = itens.length ? (nOk/itens.length*100)+'%' : 0;
  const sync = pendente ? ' · salvando…' : '';
  $('resumo').textContent = (itens.length ? `${nOk} de ${itens.length} itens no carrinho` + (nSem ? ` · ${nSem} sem preço` : '') : 'Lista compartilhada.') + sync;
  $('limpar').hidden = !nOk;
}

$('f').addEventListener('submit', e => {
  e.preventDefault();
  if (!codigo) return $('entrar').classList.add('show');
  const nome = $('nome').value.trim(); if (!nome) return;
  gravaItem({ id: novoId(), nome, qtd: num($('qtd').value) || 1, preco: 0, ok: false, ordem: Date.now() });
  $('nome').value=''; $('qtd').value='1'; $('nome').focus();
});

function abrirEdicao(it){
  editando = it;
  $('eNome').value = it.nome; $('eQtd').value = it.qtd;
  $('ePreco').value = it.preco ? it.preco.toFixed(2).replace('.',',') : '';
  $('eOk').checked = it.preco ? it.ok : true;
  atualizaComp();
  $('ed').classList.add('show');
  setTimeout(() => $('ePreco').focus(), 50);
}
function atualizaComp(){
  if (!editando) return;
  const cp = compara({...editando, nome:$('eNome').value, preco:num($('ePreco').value)});
  $('eComp').className = 'comp ' + (cp ? cp.c : '');
  $('eComp').textContent = cp ? cp.t : '';
}
['ePreco','eNome'].forEach(id => $(id).addEventListener('input', atualizaComp));
$('eNo').onclick = () => { $('ed').classList.remove('show'); editando = null; };
$('edF').addEventListener('submit', e => {
  e.preventDefault();
  const it = editando; if (!it) return;
  it.nome = $('eNome').value.trim() || it.nome;
  it.qtd = num($('eQtd').value) || 1;
  it.preco = num($('ePreco').value);
  it.ok = $('eOk').checked;
  guardaPreco(it);
  gravaItem(it);
  $('ed').classList.remove('show'); editando = null;
});

$('lista').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const id = b.closest('li').dataset.id, it = itens.find(i=>i.id===id); if (!it) return;
  if (b.dataset.a==='ed') return abrirEdicao(it);
  if (b.dataset.a==='chk') { it.ok = !it.ok; guardaPreco(it); gravaItem(it); }
  if (b.dataset.a==='del') apagaItem(id);
});

document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
  filtro = b.dataset.f;
  document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on', x===b));
  render();
});

$('limpar').onclick = () => {
  $('mTxt').textContent = `Remover ${itens.filter(i=>i.ok).length} item(ns) já comprado(s)? Os preços ficam guardados para comparar na próxima compra.`;
  $('modal').classList.add('show');
};
$('mNo').onclick = () => $('modal').classList.remove('show');
$('mYes').onclick = () => {
  const b = writeBatch(db);
  itens.filter(i => i.ok).forEach(i => b.delete(refItem(i.id)));
  b.commit().catch(erro);
  $('modal').classList.remove('show');
};

// ---------- início ----------
const daUrl = normaliza(new URLSearchParams(location.search).get('lista'));
if (daUrl) history.replaceState(null, '', location.pathname); // tira o código da barra de endereço
const inicial = codigoValido(daUrl) ? daUrl : normaliza((() => { try { return localStorage.getItem(KCOD); } catch(e) { return ''; } })());
if (codigoValido(inicial)) abrirLista(inicial);
else { render(); $('resumo').textContent = 'Crie ou abra uma lista para começar.'; $('entrar').classList.add('show'); }

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
