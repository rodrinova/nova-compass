/* O ecrã grande manda: guarda o estado e envia-o aos telemóveis. Os telemóveis só enviam decisões.
   Tudo passa por um canal Realtime temporário; nada é escrito na base de dados.
   Compatível com Safari 13.1 e Chrome 80: nada de .at(), ||=, linear() ou gap em flex. */
(function () {
const URL_SB = 'https://syatogsavmrcgjcuydtu.supabase.co', KEY = 'sb_publishable_S5IlOhc6CCf8nUPeRzrv1w_YblrUuth';
const TEMPO = 75, LETRA = 'ABCD', NP = PESSOAS.length, DEMO = !!window.DEMO; /* DEMO: pré-visualização com seis jogadores simulados */
const app = document.getElementById('app'), par = new URLSearchParams(location.search);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const guarda = { ler(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, por(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem memória, joga-se na mesma */ } } };
const pess = id => PESSOAS.find(p => p.id === id);
const av = (i, c) => SIMBOLOS[i] ? `<span class="av ${c || ''}"><svg viewBox="0 0 100 100" aria-hidden="true">${SIMBOLOS[i][1]}</svg></span>` : '';
const marca = i => 'Auto ' + SIMBOLOS[i][0];
const eur = n => n.toFixed(2).replace('.', ',') + '\u00a0€';
const pct = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(Math.round(n)) + '%';
const cor = n => n < 10 ? 'mau' : n < 14 ? 'med' : 'bom';

/* desenhos das explicações */
const DESENHO = {
  barras: v => `<div class="d-barras">${v.l.map(x => `<div><p><span class="r">${x[0]}</span><span class="g ${x[3] === 1 ? 'am' : x[3] === 2 ? 'neg' : ''}">${x[1]}</span></p><div class="trk"><i class="c${x[3] || 0}" data-x="${x[2] / 100}"></i></div></div>`).join('')}</div>`,
  fita: v => `<div class="d-fita">${v.l.map(x => `<div class="${x[3] ? 'on' : ''}${x[1] < 10 ? ' fin' : ''}" style="flex:${x[1]} 1 0"><u></u><p><strong>${x[2]}</strong>${x[0]}</p></div>`).join('')}</div>`,
  passos: v => `<ol class="d-passos">${v.l.map((t, i) => `<li style="--i:${i}">${t}</li>`).join('')}</ol>`,
  formas: v => `<div class="d-formas">${v.l.map((x, i) => `<div style="--i:${i}"><strong>${x[0]}</strong><span>${x[1]}</span></div>`).join('')}</div>`,
  tabela: v => `<table class="d-tab"><thead><tr>${v.c.map(t => `<th>${t}</th>`).join('')}</tr></thead><tbody>${v.l.map(x => `<tr class="${x[4] ? 'on' : ''}">${x.slice(0, 4).map(t => `<td>${t}</td>`).join('')}</tr>`).join('')}</tbody></table>`,
  risco: v => `<div class="d-risco"><p class="r y">Impacto</p><div class="q">${['Transferir', 'Evitar', 'Aceitar', 'Reduzir'].map((t, i) => `<div class="${i ? '' : 'f'}">${t}</div>`).join('')}${v.p.map(x => `<span class="${x[3] ? 'on' : ''}" style="left:${x[1]}%;bottom:${x[2] - (x[3] ? 16 : 0)}%">${x[0]}</span>`).join('')}</div><p class="r x-l">Probabilidade</p></div>`,
  dois: v => `<div class="d-dois"><div><p class="r">${v.a[0]}</p><p class="g">${v.a[1]}</p></div><svg viewBox="0 0 600 150" aria-hidden="true"><text x="300" y="22" text-anchor="middle" fill="#714D79">pensar</text><path d="M585 50H20M40 34L20 50l20 16" stroke="#714D79"/><path d="M15 100h565M560 84l20 16-20 16" stroke="#1D1D1F"/><text x="300" y="138" text-anchor="middle" fill="#1D1D1F">fazer</text></svg><div><p class="r">${v.b[0]}</p><p class="g am">${v.b[1]}</p></div></div>`
};
/* o conselho de administração: cinco pessoas atrás de uma mesa */
const CONSELHO = `<svg class="mesa-c" viewBox="0 0 330 92" aria-hidden="true">${[['#C98F6B', '#3A2A24'], ['#E7B796', '#B9B4BE'], ['#8E5B3F', '#1D1D1F'], ['#F0C7A6', '#8A4B2A'], ['#D9A27C', '#E8E3DA']].map((c, i) => { const x = 35 + i * 65; return `<g class="cs" style="animation-delay:${-i * .7}s"><path d="M${x - 25} 84q2-28 25-28t25 28z" fill="${i % 2 ? '#1D1D1F' : '#714D79'}"/><path d="M${x - 6} 56l6 12 6-12z" fill="#fff"/><circle cx="${x}" cy="36" r="16" fill="${c[0]}"/>${[`<path d="M${x - 17} 34q0-18 17-18t17 18q-8-9-17-9t-17 9z" fill="${c[1]}"/>`, `<path d="M${x - 17} 40q-3-26 17-26t17 26q-2-14-10-15-13 0-24 15z" fill="${c[1]}"/>`, `<path d="M${x - 16} 31q2-16 16-16t16 16q-16-7-32 0z" fill="${c[1]}"/>`, `<path d="M${x - 18} 52q-5-38 18-38t18 38q-6-6-6-21-12 1-22-6-3 12-8 27z" fill="${c[1]}"/>`, `<path d="M${x - 17} 38q0-9 4-13M${x + 17} 38q0-9-4-13" stroke="${c[1]}" stroke-width="5" fill="none" stroke-linecap="round"/>`][i]}${i === 0 || i === 4 ? `<g fill="none" stroke="#1D1D1F" stroke-width="1.6"><circle cx="${x - 6}" cy="37" r="4.6"/><circle cx="${x + 6}" cy="37" r="4.6"/><path d="M${x - 1.4} 37h2.8"/></g>` : `<circle cx="${x - 5.5}" cy="37" r="1.7" fill="#1D1D1F"/><circle cx="${x + 5.5}" cy="37" r="1.7" fill="#1D1D1F"/>`}<path class="boca" d="M${x - 4} 45h8" stroke="#1D1D1F" stroke-width="1.7" stroke-linecap="round"/></g>`; }).join('')}<rect x="0" y="80" width="330" height="12" rx="4" fill="#D2D2D7"/></svg>`;

/* guião. Fases: q decidir (só se vê quantos já responderam) · v votos · r notas do conselho · e explicação · l cotações */
const PASSOS = [{ t: 'sala' }, { t: 'regras' }], PERGS = [];
ATOS.forEach((a, ai) => {
  PASSOS.push({ t: 'ato', a: ai });
  if (a.base) PASSOS.push({ t: 'base', a: ai });
  a.itens.forEach(it => { PASSOS.push({ t: 'perg', a: ai, it: it, k: PERGS.length }); PERGS.push(it); });
});
PASSOS.push({ t: 'metas' }, { t: 'fim' });
const PRIM = PASSOS.findIndex(p => p.k === 0);

function canal(cod, ouvir, estado) {
  if (DEMO) { setTimeout(() => estado(true)); const f = () => {}; f.refazer = f; return f; }
  if (par.has('local')) { /* ensaio num só computador, sem internet */
    const b = new BroadcastChannel('jogo-' + cod);
    b.onmessage = e => ouvir(e.data); setTimeout(() => estado(true));
    const f = m => b.postMessage(m); f.refazer = () => {}; return f;
  }
  const cliente = () => window.supabase.createClient(URL_SB, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  let sb = cliente();
  let ch = null, vivo = false, espera = 0;
  const abrir = () => {
    const este = ch = sb.channel('nova-jogo-' + cod, { config: { broadcast: { self: false } } });
    ch.on('broadcast', { event: 'm' }, e => ouvir(e.payload)).subscribe(s => {
      if (este !== ch) return;
      vivo = s === 'SUBSCRIBED'; estado(vivo);
      if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') { clearTimeout(espera); espera = setTimeout(() => { ch = null; sb.removeChannel(este); abrir(); }, 2500); }
    });
  };
  abrir();
  const f = m => { if (vivo) ch.send({ type: 'broadcast', event: 'm', payload: m }); };
  /* um telemóvel que esteve bloqueado pode ficar com uma ligação morta: começa-se outra de raiz */
  f.refazer = () => { const velho = sb; clearTimeout(espera); ch = null; vivo = false; sb = cliente(); abrir(); try { velho.realtime.disconnect(); } catch (e) { /* já estava fechada */ } };
  return f;
}

/* ================= ecrã grande ================= */
function ecra() {
  const novo = () => ({ v: 5, cod: String(1000 + Math.floor(Math.random() * 9000)), i: 0, ph: 'q', fim: 0, on: {}, desde: {}, ans: {}, metas: {} });
  let S = DEMO ? null : guarda.ler('nova-jogo'); if (!S || S.v !== 5 || !PASSOS[S.i]) S = novo();
  let env = () => {}, ligado = false, chave = '', som = null, tic = 0;
  const base = DEMO ? 'https://rodrinova.github.io/nova-compass/jogo/' : location.origin + location.pathname;
  if (DEMO) PESSOAS.forEach((p, i) => { S.on[p.id] = [0, 1, 5, 3, 7, 6][i]; S.desde[p.id] = 0; });
  const passo = () => PASSOS[S.i], ids = () => Object.keys(S.on), resp = p => S.ans[p.k] || {};

  /* cotação: começa em 10 €. Nota 20 sobe 20%, nota 10 fica igual, nota 0 desce 20%. Não decidir vale 5. */
  const nota = (p, id) => { const a = resp(p)[id]; return a == null ? 5 : p.it.o[a][1]; };
  const conta = (p, i, id, antes) => p.k != null && i >= (S.desde[id] || 0) && (i < S.i || (i === S.i && S.ph !== 'q' && S.ph !== 'v' && !antes));
  const cot = (id, antes) => PASSOS.reduce((c, p, i) => conta(p, i, id, antes) ? c * (1 + (nota(p, id) - 10) * .02) : c, 10);
  const ordem = antes => ids().sort((a, b) => cot(b, antes) - cot(a, antes) || S.on[a] - S.on[b]);
  const porPessoa = f => { const r = {}; ids().forEach(id => { r[id] = f(id); }); return r; };
  const resumo = () => { const p = passo(), o = ordem(); return { t: 'estado', i: S.i, ph: S.ph, ms: S.fim ? S.fim - Date.now() : 0, on: S.on,
    ans: p.k != null ? resp(p) : {}, cot: porPessoa(id => cot(id)), lug: porPessoa(id => 1 + o.filter(x => cot(x) > cot(id) + 1e-9).length), metas: Object.keys(S.metas) }; };
  const emitir = () => { if (!DEMO) guarda.por('nova-jogo', S); env(resumo()); };
  const mudou = () => { pintar(); emitir(); };

  const toca = (f, d, em) => { if (!som) return; const t = som.currentTime + (em || 0), o = som.createOscillator(), v = som.createGain(); o.type = 'triangle'; o.frequency.value = f; v.gain.setValueAtTime(.05, t); v.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(v); v.connect(som.destination); o.start(t); o.stop(t + d); };
  const acordes = fs => fs.forEach((f, i) => toca(f, .28, i * .09));
  const abreSom = () => { const A = window.AudioContext || window.webkitAudioContext; if (!som && A) try { som = new A(); } catch (e) { som = null; } };
  const revelar = () => { S.ph = 'v'; S.fim = 0; mudou(); };
  function seguinte() {
    abreSom();
    const p = passo();
    if (p.t === 'sala' && !ids().length) return;
    if (p.k != null) {
      if (S.ph === 'q') return revelar();
      if (S.ph === 'v') { S.ph = 'r'; return mudou(); }
      if (S.ph === 'r') { S.ph = 'e'; return mudou(); }
      if (S.ph === 'e' && p.k < PERGS.length - 1) { S.ph = 'l'; return mudou(); }
    }
    if (S.i >= PASSOS.length - 1) return;
    S.i++; S.ph = 'q'; S.fim = passo().k != null ? Date.now() + TEMPO * 1000 : 0;
    if (passo().t === 'fim') acordes([523, 659, 784, 1047, 1319]);
    mudou(); if (DEMO) simular();
  }
  function atras() {
    if (S.i < 1) return; const p = passo();
    if (p.k != null && S.ph !== 'q') { S.ph = { l: 'e', e: 'r', r: 'v', v: 'q' }[S.ph]; if (S.ph === 'q') { delete S.ans[p.k]; S.fim = Date.now() + TEMPO * 1000; if (DEMO) simular(); } }
    else { S.i--; const k = passo().k; S.ph = k == null ? 'q' : k < PERGS.length - 1 ? 'l' : 'e'; S.fim = 0; }
    mudou();
  }
  function simular() {
    const i = S.i, p = passo();
    if (p.k != null) ids().forEach((id, j) => setTimeout(() => { if (S.i === i && S.ph === 'q') receber({ t: 'resp', id: id, i: i, c: Math.floor(Math.random() * 4) }); }, 1500 + j * 900));
    if (p.t === 'metas') ids().forEach((id, j) => setTimeout(() => { if (S.i === i) receber({ t: 'meta', id: id, x: ['Trabalhar quatro dias. Este mês, largo uma tarefa que não dá valor.', 'Um negócio que ande sozinho. Este mês, escrevo o primeiro processo.', 'Uma máquina com o meu nome. Este mês, faço o esboço.', 'Clientes que nos procuram. Este mês, ligo aos dois melhores.', 'Três pessoas na oficina. Este mês, ensino uma coisa a alguém.'][j] }); }, 900 + j * 700));
  }
  function receber(m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'ola') return env(resumo());
    if (!pess(m.id)) return;
    const p = passo();
    if (m.t === 'entrar') {
      if (S.on[m.id] == null) { const usados = Object.values(S.on), l = SIMBOLOS.map((x, i) => i).filter(i => usados.indexOf(i) < 0); S.on[m.id] = l[Math.floor(Math.random() * l.length)]; S.desde[m.id] = S.i <= PRIM ? 0 : p.k != null && S.ph === 'q' ? S.i : S.i + 1; toca(440 + 60 * ids().length, .12); }
      return mudou();
    }
    if (m.t === 'sair' && p.t === 'sala') { delete S.on[m.id]; return mudou(); }
    if (S.on[m.id] == null) return;
    if (m.t === 'resp' && m.i === S.i && p.k != null && S.ph === 'q') {
      if (!S.ans[p.k]) S.ans[p.k] = {};
      const a = S.ans[p.k];
      if (a[m.id] != null || !(m.c === 0 || m.c === 1 || m.c === 2 || m.c === 3)) return;
      a[m.id] = m.c; toca(330, .08); mudou();
      const i = S.i, todos = () => S.i === i && S.ph === 'q' && ids().every(x => resp(p)[x] != null);
      if (todos()) setTimeout(() => { if (todos()) revelar(); }, 1600);
    }
    if (m.t === 'meta' && p.t === 'metas') { S.metas[m.id] = String(m.x || '').slice(0, 140); mudou(); }
  }

  const melhor = it => it.o.reduce((b, x, i) => x[1] > it.o[b][1] ? i : b, 0);
  function boca(p) { const r = ids().filter(id => resp(p)[id] != null), md = r.reduce((s, id) => s + nota(p, id), 0) / (r.length || 1), l = BOCAS[!r.length ? 'nada' : md < 10 ? 'mau' : md < 14 ? 'medio' : 'bom']; return l[p.k % l.length]; }
  const factos = f => f.length ? `<div class="fac">${f.map(x => `<div><strong>${x[0]}</strong><span>${x[1]}</span></div>`).join('')}</div>` : '';

  const corpo = {
    sala: () => { const q = qrcode(0, 'M'); q.addData(base + '?s=' + S.cod + (par.has('local') ? '&local' : '')); q.make();
      return `<div class="sala"><div class="qr cart">${q.createSvgTag({ scalable: true, margin: 0 })}</div><div><h1>${TITULO}</h1><p>${esc(base.replace(/^https?:\/\//, ''))}<b>${S.cod}</b></p><div class="fila"></div></div></div>`; },
    regras: () => `<div class="regras"><h1>Três regras, que ninguém vai ler</h1><div class="ent"><h2 class="cart">Cada um é CEO da sua oficina</h2><h2 class="cart">O conselho dá nota de 0 a 20</h2><h2 class="cart">Ganha a oficina mais bem cotada</h2></div></div>`,
    ato: p => `<div class="ato ent"><div>${CONSELHO}</div><h1>${ATOS[p.a].nome}</h1><p>${ATOS[p.a].intro}</p></div>`,
    base: p => `<div class="regras"><h1>A oficina, no primeiro dia</h1><div class="ent b4">${ATOS[p.a].base.map(x => `<div class="cart"><strong>${x[0]}</strong><span>${x[1]}</span></div>`).join('')}</div></div>`,
    perg: p => S.ph === 'q' || S.ph === 'v' || S.ph === 'r'
      ? `<div class="perg"><h1 class="${p.it.q.length > 66 ? 'lg' : ''}">${p.it.q}</h1><div class="faixa"><div class="f-q">${factos(p.it.f)}<div class="conta"><p></p><div>${ids().map(() => '<i></i>').join('')}</div></div></div><div class="f-r"></div></div><div class="ops">${p.it.o.map((o, i) => `<div class="op"><i></i><b>${LETRA[i]}</b><span>${o[0]}</span><span class="n"></span></div>`).join('')}</div></div>`
      : S.ph === 'e'
      ? `<div class="exp"><header class="ent"><h1>${p.it.t}</h1><p>${p.it.j}</p></header><div class="cart des">${DESENHO[p.it.v.k](p.it.v)}</div></div>`
      : `<div class="clas"><h1>Cotações</h1>${lugares()}</div>`,
    metas: () => `<div class="metas"><h1>Daqui a 10 anos. E este mês?</h1><div class="mur">${PESSOAS.filter(p => S.on[p.id] != null).map(p => `<div class="cart" data-m="${p.id}"><b>${p.n}</b><p></p></div>`).join('')}</div></div>`,
    fim: () => { const o = ordem(), g = o.filter(x => Math.abs(cot(x) - cot(o[0])) < 1e-9); return `<div class="clas"><div class="ent"><h1>${g.length > 1 ? 'Empate técnico. Fusão?' : marca(S.on[o[0]]) + ' ganha'}</h1><p class="venc">${g.map(x => pess(x).n).join(' e ')}</p></div>${lugares(true)}</div>`; }
  };
  function lugares(nomes) {
    const p = passo(), mx = Math.max.apply(null, ids().map(id => cot(id)));
    return `<div class="lug" data-lug>${ordem(!nomes).map((id, i) => { const d = p.k != null && S.i >= S.desde[id] ? (nota(p, id) - 10) * 2 : 0; return `<div data-id="${id}" style="transform:translateY(${i * 11.4}vh)"><i data-x="${cot(id) / mx}"></i>${av(S.on[id])}<span>${nomes ? pess(id).n + ', ' : ''}${marca(S.on[id])}</span><em class="${d < 0 ? 'neg' : ''}">${d ? pct(d) : ''}</em><strong>${eur(cot(id))}</strong></div>`; }).join('')}</div>`;
  }

  function pintar() {
    const p = passo(), q = p.k != null, vota = q && 'qvr'.indexOf(S.ph) >= 0, k = [S.i, vota ? 'v' : S.ph].join('|');
    if (k !== chave) {
      chave = k;
      app.innerHTML = `<div class="ecra"><div class="topo"><img src="vendor/nova.png" alt="NOVA">${q ? `<span class="mom">${p.it.m}</span>` : ''}<span class="dir" id="rel"></span></div><div class="corpo">${corpo[p.t](p)}</div><div class="pe"></div></div>`;
      setTimeout(() => {
        $$('[data-x]').forEach(e => { e.style.transform = `scaleX(${e.dataset.x})`; });
        if ($('[data-lug]') && p.t !== 'fim') setTimeout(() => ordem().forEach((id, i) => { const e = $(`[data-lug] [data-id="${id}"]`); if (e) e.style.transform = `translateY(${i * 11.4}vh)`; }), 650);
      }, 60);
    }
    if (vota) {
      const a = Object.values(resp(p)), n = a.length, rev = S.ph === 'r', P = $('.perg');
      /* enquanto se decide só se vê quantos já responderam, nunca o quê */
      $('.conta p').innerHTML = `<b>${n}</b> de ${ids().length} ${n === 1 ? 'já respondeu' : 'já responderam'}`;
      $$('.conta i').forEach((e, i) => e.classList.toggle('on', i < n));
      if (S.ph === 'v' && !P.classList.contains('vot')) { P.classList.add('vot'); $('#rel').innerHTML = ''; mostrarVotos(a); }
      if (S.ph !== 'v' && P.classList.contains('vot') && !rev) { chave = ''; return pintar(); }
      if (rev && !P.classList.contains('rev')) { P.classList.add('rev'); $('#rel').innerHTML = ''; darNotas(p, a); }
      if (S.ph !== 'r' && P.classList.contains('rev')) { chave = ''; return pintar(); }
    }
    if (p.t === 'sala') { const f = $('.fila'), l = Object.values(S.on); if (f.dataset.k !== l.join()) { f.dataset.k = l.join(); f.innerHTML = Array.from({ length: NP }, (x, i) => l[i] != null ? av(l[i]) : '<span class="av vaga"></span>').join(''); } }
    if (p.t === 'metas') $$('[data-m]').forEach(e => { const x = S.metas[e.dataset.m]; e.classList.toggle('on', !!x); $('p', e).textContent = x || 'A pensar'; });
    pe(p, q);
  }
  /* as respostas aparecem uma a uma: a barra cresce e a percentagem conta ao mesmo tempo */
  function mostrarVotos(a) {
    const DUR = 1100;
    $$('.ops .op').forEach((e, i) => {
      const c = a.filter(x => x === i).length, f = a.length ? c / a.length : 0, n = $('.n', e);
      n.innerHTML = `<span>0%</span><small>${c} ${c === 1 ? 'voto' : 'votos'}</small>`;
      setTimeout(() => {
        if (!n.isConnected) return;
        n.classList.add('ve'); $('i', e).style.transform = `scaleX(${f})`; toca(262 + 66 * i, .16);
        const t0 = Date.now(), s = $('span', n), id = setInterval(() => {
          const t = Math.min(1, (Date.now() - t0) / DUR); s.textContent = Math.round(100 * f * (1 - Math.pow(1 - t, 3))) + '%';
          if (t === 1 || !s.isConnected) clearInterval(id);
        }, 33);
      }, 450 + i * 320);
    });
  }
  /* as notas saem da pior para a melhor, com a faixa a encher até à nota */
  function darNotas(p, a) {
    const i0 = S.i, els = $$('.ops .op'), b = melhor(p.it), ord = p.it.o.map((o, i) => i).sort((x, y) => p.it.o[x][1] - p.it.o[y][1]);
    $('.f-r').innerHTML = `${CONSELHO}<p><span>O conselho está a deliberar.</span></p>`;
    els.forEach((e, i) => { const c = a.filter(x => x === i).length; $('i', e).style.transform = 'scaleX(0)'; $('.n', e).classList.add('ve'); $('.n', e).innerHTML = `<small>${c} ${c === 1 ? 'voto' : 'votos'}</small>`; });
    const vivo = () => S.i === i0 && S.ph === 'r' && els[0].isConnected;
    ord.forEach((x, j) => setTimeout(() => {
      if (!vivo()) return;
      const e = els[x], n = p.it.o[x][1], c = a.filter(y => y === x).length;
      e.classList.add(cor(n)); $('i', e).style.transform = `scaleX(${n / 20})`;
      $('.n', e).innerHTML = `${n}<small>${c} ${c === 1 ? 'voto' : 'votos'}</small>`; toca(n < 10 ? 196 : n < 14 ? 330 : 523, .3);
      if (j === 3) { e.classList.add('top'); acordes([523, 659, 784]); $('.f-r p').innerHTML = `<span>${boca(p)}</span><b>${a.indexOf(b) >= 0 ? `Quem escolheu a ${LETRA[b]}, explica.` : `Ninguém escolheu a ${LETRA[b]}. Porque será?`}</b>`; }
    }, 1100 + j * 850));
  }
  function pe(p, q) {
    const nome = p.t === 'sala' ? 'Começar' : q && S.ph === 'q' ? 'Ver respostas' : q && S.ph === 'v' ? 'Ouvir o conselho' : q && S.ph === 'r' ? 'Explicação' : 'Seguinte';
    const avi = !ligado ? 'Sem ligação aos telemóveis' : p.t === 'sala' ? (ids().length ? `${ids().length} de ${NP} já entraram` : 'À espera do primeiro corajoso') : '';
    const k = [nome, avi, S.i, p.t === 'sala' && !ids().length].join('|'), e = $('.pe'); if (e.dataset.k === k) return; e.dataset.k = k;
    e.innerHTML = `<p>${avi}</p>${q && (S.ph === 'r' || S.ph === 'e') ? '<button class="sec" id="not">Notas</button>' : ''}${p.t !== 'sala' ? '<button class="sec" id="tras">Voltar</button>' : ''}${q && S.ph === 'q' ? '<button class="sec" id="mais">+30 s</button>' : ''}${p.t !== 'sala' ? `<button class="sec" id="novo">${p.t === 'fim' ? 'Jogar outra vez' : 'Recomeçar'}</button>` : ''}${p.t !== 'fim' ? `<button class="bt" id="seg" ${p.t === 'sala' && !ids().length ? 'disabled' : ''}>${nome}</button>` : ''}`;
    const on = (s, f) => { const b = $(s); if (b) b.addEventListener('click', () => { f(b); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }); };
    on('#not', () => { const n = $('.notas'); if (n) n.parentNode.removeChild(n); else $('.ecra').insertAdjacentHTML('beforeend', `<p class="notas cart">${passo().it.n}</p>`); });
    on('#seg', seguinte); on('#tras', atras);
    on('#mais', () => { S.fim = Math.max(S.fim, Date.now()) + 3e4; mudou(); });
    on('#novo', b => { if (b.dataset.c) { const s = S; S = novo(); S.cod = s.cod; if (DEMO) S.on = s.on; /* quem ainda cá está volta a entrar sozinho */ ids().forEach(id => { S.desde[id] = 0; }); mudou(); } else { const t = b.textContent; b.dataset.c = 1; b.textContent = 'Apagar tudo e recomeçar?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.c; b.textContent = t; } }, 4000); } });
  }
  setInterval(() => {
    if (!S.fim || S.ph !== 'q') return;
    const r = $('#rel'), s = Math.max(0, Math.ceil((S.fim - Date.now()) / 1000));
    if (s === tic && r && r.firstChild) return;
    if (r) { if (!r.firstChild) r.innerHTML = '<span class="anel"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18"/><circle cx="20" cy="20" r="18" stroke-dasharray="113.1"/></svg><span></span></span>'; $('.anel>span', r).textContent = s; $('circle+circle', r).style.strokeDashoffset = 113.1 * (1 - Math.min(1, s / TEMPO)); $('.anel', r).classList.toggle('fim', s <= 10); }
    if (s && s <= 5) toca(660, .07);
    tic = s; if (!s) revelar();
  }, 200);
  addEventListener('keydown', e => {
    const noBotao = e.target && e.target.closest && e.target.closest('button');
    if (noBotao && (e.key === ' ' || e.key === 'Enter')) return;
    if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); if (!e.repeat) seguinte(); }
    if ((e.key === 'ArrowLeft' || e.key === 'PageUp') && !e.repeat) atras();
  });
  env = canal(S.cod, receber, v => { ligado = v; pintar(); if (v) emitir(); });
  setInterval(emitir, 2500);
  pintar();
}

/* ================= telemóvel ================= */
function telemovel(cod) {
  const K = 'nova-jogo-eu-' + cod;
  let eu = guarda.ler(K), E = null, visto = Date.now(), prazo = 0, chave = '', cena = '', pend = null, edita = false, espera = 0; /* espera: a nota só chega ao telemóvel depois de sair no ecrã */
  if (!pess(eu)) eu = null;
  const env = canal(cod, m => {
    if (!m || m.t !== 'estado') return;
    if (E && E.i !== m.i) { pend = null; edita = false; }
    if (m.ph === 'r' && E && (E.ph === 'q' || E.ph === 'v') && E.i === m.i) { espera = Date.now() + 4000; setTimeout(pintar, 4050); }
    E = m; visto = Date.now(); prazo = m.ms ? Date.now() + m.ms : 0;
    if (pend && m.ans[eu] != null) pend = null;
    if (eu && m.on[eu] == null) env({ t: 'entrar', id: eu });
    pintar();
  }, v => { if (v) env({ t: 'ola' }); });
  let refeito = Date.now(), aceso = null;
  /* enquanto se joga o ecrã não se apaga (onde o browser deixa); ao voltar, pede logo o estado */
  const acende = () => { if (eu && navigator.wakeLock && !aceso && !document.hidden) { aceso = navigator.wakeLock.request('screen'); aceso.then(l => l.addEventListener('release', () => { aceso = null; }), () => { aceso = null; }); } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { env({ t: 'ola' }); acende(); } });
  document.addEventListener('click', acende);
  setInterval(() => { const a = Date.now(); if (!document.hidden && a - visto > 7000 && a - refeito > 7000) { refeito = a; env.refazer(); } }, 1000);
  const mandar = m => env(Object.assign({}, m, { id: eu }));
  setInterval(() => { if (pend && E && E.ph === 'q') mandar(pend); if (Date.now() - visto > 6000) { env({ t: 'ola' }); pintar(); } }, 1500);
  setInterval(() => { const t = $('#tmp'); if (t) t.textContent = prazo ? Math.max(0, Math.ceil((prazo - Date.now()) / 1000)) + ' s' : ''; }, 250);

  function pintar() {
    const p = E && PASSOS[E.i], dentro = !!(eu && E && E.on[eu] != null), sim = dentro ? E.on[eu] : null, minha = pend ? pend.c : E && E.ans[eu] != null ? E.ans[eu] : null, perdido = Date.now() - visto > 6000, delib = Date.now() < espera && E.ph === 'r';
    const k = JSON.stringify([delib, eu, sim, E && E.i, E && E.ph, minha, edita, E && E.cot[eu], perdido, eu ? 0 : E && E.on, E && E.metas.indexOf(eu)]);
    if (k === chave) return;
    const ta = $('textarea'), txt = ta && ta.value, c0 = [eu, E && E.i, E && E.ph, dentro, delib].join(), nova = c0 !== cena;
    chave = k; cena = c0;
    let h;
    if (!E) h = `<h1>À procura do ecrã grande</h1><p class="sub">Se demorar, confirmem que ele está aberto e que o código é ${esc(cod)}.</p><a class="tx" href="?entrar">Escrever outro código</a>`;
    else if (!eu) h = `<h1>Quem és tu?</h1><p class="sub">Fica entre nós até ao fim do jogo.</p><div class="esc">${PESSOAS.map(x => `<button class="cart" data-eu="${x.id}">${x.n}${E.on[x.id] != null ? '<small>já entrou</small>' : ''}</button>`).join('')}</div>`;
    else if (!dentro) h = '<h1>A registar a tua oficina</h1>';
    else if (p.t === 'sala') h = `${av(sim, 'av-g')}<h1>${marca(sim)}</h1><p class="sub">É a tua oficina. Não mostres a ninguém, sobretudo a quem dorme contigo.</p><button class="tx" id="troca">Não sou ${pess(eu).n}</button>`;
    else if (p.k != null && E.ph === 'q') h = `<h2>${p.it.q}</h2>${p.it.f.length ? `<p class="fc">${p.it.f.map(x => `<span><b>${x[0]}</b> ${x[1]}</span>`).join('')}</p>` : ''}${p.it.o.map((o, i) => `<button class="op ${minha != null ? (minha === i ? 'eu' : 'no') : ''}" data-c="${i}" ${minha != null ? 'disabled' : ''}><b>${LETRA[i]}</b><span>${o[0]}</span></button>`).join('')}<p class="sub">${minha != null ? 'Resposta entregue. Já não dá para mudar.' : 'Só podes responder uma vez.'}</p>`;
    else if (p.k != null && E.ph === 'v') h = `<h1>As respostas estão no ecrã</h1><p class="sub">${minha == null ? 'A tua não chegou a tempo.' : `Escolheste a ${LETRA[minha]}. Podes negar.`}</p>`;
    else if (delib) h = '<h1>O conselho está a deliberar</h1><p class="sub">Olha para o ecrã grande.</p>';
    else if (p.k != null && E.ph === 'r') { const n = minha == null ? 5 : p.it.o[minha][1], d = (n - 10) * 2; h = `<div class="nt-g ${cor(n)}"><i style="transform:scaleX(${n / 20})"></i><strong>${n}</strong><span>${d ? pct(d) + ' na cotação' : 'Cotação igual'}</span></div><h2>${minha == null ? 'Não decidir também é uma decisão.' : p.it.o[minha][2]}</h2>${minha == null ? '' : `<p class="sub">${LETRA[minha]}. ${p.it.o[minha][0]}</p>`}`; }
    else if (p.k != null && E.ph === 'e') h = `<h1>${p.it.t}</h1><p class="sub">${p.it.j}</p>`;
    else if (p.k != null) h = `${av(sim, 'av-g')}<h1>${eur(E.cot[eu])}</h1><p class="sub">${E.lug[eu]}.º lugar. Não faças cara de nada.</p>`;
    else if (p.t === 'metas') h = E.metas.indexOf(eu) >= 0 && !edita ? '<h1>Fica em ata</h1><p class="sub">Há cinco testemunhas.</p><button class="tx" id="edita">Mudar o texto</button>' : '<h1>Daqui a 10 anos. E este mês?</h1><p class="sub">Aparece no ecrã, com o teu nome.</p><textarea id="meta" maxlength="140" aria-label="A tua meta" placeholder="Daqui a 10 anos quero... Por isso, este mês vou..."></textarea><button class="bt" id="pmeta">Mandar para o ecrã</button>';
    else if (p.t === 'fim') h = `${av(sim, 'av-g')}<h1>${E.lug[eu]}.º lugar, a ${eur(E.cot[eu])}</h1><p class="sub">Para levar para casa:</p><ul class="cad">${PERGS.map(x => `<li class="cart"><b>${x.t}</b><span>${x.j}</span></li>`).join('')}</ul>`;
    else h = `${av(sim, 'av-g')}<h1>${p.t === 'ato' ? ATOS[p.a].nome : 'Olha para o ecrã grande'}</h1><p class="sub">${p.t === 'ato' ? ATOS[p.a].intro : 'É lá que as coisas acontecem.'}</p>`;
    app.innerHTML = `<div class="tel">${dentro ? `<header>${av(sim)}<span>${marca(sim)}</span>${p.k != null && E.ph === 'q' ? '<span id="tmp" class="sub"></span>' : ''}<em>${delib ? '' : eur(E.cot[eu])}</em></header>` : ''}${E && perdido ? '<p class="av-l">Perdemos o ecrã grande. A tentar voltar.</p>' : ''}<main class="${nova ? 'ent' : ''}${p && p.k != null && E.ph === 'q' ? ' vt' : ''}">${h}</main></div>`;
    if (nova) scrollTo(0, 0);
    if ($('textarea') && txt) $('textarea').value = txt;
    const on = (s, f) => $$(s).forEach(b => b.addEventListener('click', () => f(b)));
    on('[data-eu]', b => { eu = b.dataset.eu; guarda.por(K, eu); mandar({ t: 'entrar' }); pintar(); });
    on('[data-c]', b => { pend = { t: 'resp', i: E.i, c: +b.dataset.c }; mandar(pend); pintar(); });
    on('#troca', () => { mandar({ t: 'sair' }); eu = null; guarda.por(K, null); pintar(); });
    on('#pmeta', () => { const x = $('#meta').value.trim(); if (x) { edita = false; mandar({ t: 'meta', x: x }); } });
    on('#edita', () => { edita = true; pintar(); });
  }
  pintar();
}

/* o mesmo endereço serve os dois: um computador abre o ecrã grande, um telemóvel pede o código */
const PC = innerWidth >= 900 && !(window.matchMedia && matchMedia('(pointer: coarse)').matches);
if (DEMO || par.has('ecra') || (PC && !par.has('s') && !par.has('entrar'))) ecra();
else if (/^\d{4}$/.test(par.get('s') || '')) telemovel(par.get('s'));
else {
  app.innerHTML = `<div class="abrir"><img src="vendor/nova.png" alt="NOVA"><h1>${TITULO}</h1><form><label for="cod">O código que está no ecrã grande</label><input id="cod" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" required autocomplete="off"><button class="bt">Entrar</button></form><a class="tx" href="?ecra">Este é o ecrã grande</a></div>`;
  $('form').onsubmit = e => { e.preventDefault(); location.search = '?s=' + $('#cod').value; };
}
})();
