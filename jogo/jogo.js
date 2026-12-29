/* O ecrã grande manda: guarda o estado e envia-o aos telemóveis. Os telemóveis só enviam respostas.
   Tudo passa por um canal Realtime temporário; nada é escrito na base de dados. */
{
const URL_SB = 'https://syatogsavmrcgjcuydtu.supabase.co', KEY = 'sb_publishable_S5IlOhc6CCf8nUPeRzrv1w_YblrUuth';
const TEMPO = 75, LETRA = 'ABCD', NP = PESSOAS.length;
const app = document.getElementById('app'), par = new URLSearchParams(location.search);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const guarda = { ler(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, por(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const pess = id => PESSOAS.find(p => p.id === id);
const lista = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a.at(-1);
const av = (i, c = '') => SIMBOLOS[i] ? `<span class="av ${c}"><svg viewBox="0 0 100 100" aria-hidden="true">${SIMBOLOS[i][1]}</svg></span>` : '';
const daqui90 = () => new Date(Date.now() + 90 * 864e5).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long' });

/* guião. Fases de uma pergunta: q responder, r revelar, e explicar, l classificação */
const PASSOS = [{ t: 'sala' }, { t: 'regras' }, { t: 'caso' }], PERGS = RONDAS.flatMap(r => r.itens);
RONDAS.forEach((r, ri) => { PASSOS.push({ t: 'ronda', r: ri }); r.itens.forEach(it => PASSOS.push({ t: 'perg', r: ri, it, k: PERGS.indexOf(it) })); });
PASSOS.push({ t: 'metas' }, { t: 'fim' });
const corDe = p => p.r != null ? RONDAS[p.r].cor : '#3B2140';

function canal(cod, ouvir, estado) {
  if (par.has('local')) { /* ensaio num só computador, sem internet */
    const b = new BroadcastChannel('jogo-' + cod);
    b.onmessage = e => ouvir(e.data); setTimeout(() => estado(true));
    return m => b.postMessage(m);
  }
  const sb = window.supabase.createClient(URL_SB, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  let ch, vivo = false, espera;
  const abrir = () => {
    const este = ch = sb.channel('nova-jogo-' + cod, { config: { broadcast: { self: false } } });
    ch.on('broadcast', { event: 'm' }, e => ouvir(e.payload)).subscribe(s => {
      if (este !== ch) return;
      vivo = s === 'SUBSCRIBED'; estado(vivo);
      if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') { clearTimeout(espera); espera = setTimeout(() => { ch = null; sb.removeChannel(este); abrir(); }, 2500); }
    });
  };
  abrir();
  return m => { if (vivo) ch.send({ type: 'broadcast', event: 'm', payload: m }); };
}

/* ================= ecrã grande ================= */
function ecra() {
  const novo = () => ({ v: 2, cod: String(1000 + Math.floor(Math.random() * 9000)), i: 0, ph: 'q', fim: 0, on: {}, ans: {}, metas: {}, cmd: null, mix: false });
  let S = guarda.ler('nova-jogo'); if (S?.v !== 2 || !PASSOS[S.i]) S = novo();
  let env = () => {}, ligado = false, chave = '', som = null, tic = 0;
  const base = location.origin + location.pathname;
  const passo = () => PASSOS[S.i], ids = () => Object.keys(S.on), resp = p => S.ans[p.k] || {};

  /* certa 100 · aposta certa 200 · aposta errada −100 */
  const ganho = (p, id) => { const a = resp(p)[id]; return !a ? 0 : a.c === p.it.ok ? (a.b ? 200 : 100) : a.b ? -100 : 0; };
  const pontos = (id, antes) => PASSOS.reduce((s, p, i) => s + (p.k != null && (i < S.i || (i === S.i && S.ph !== 'q' && !antes)) ? ganho(p, id) : 0), 0);
  const apostou = (id, r) => PASSOS.some(p => p.k != null && p.r === r && resp(p)[id]?.b);
  const ordem = antes => ids().sort((a, b) => pontos(b, antes) - pontos(a, antes) || S.on[a] - S.on[b]);
  const equipas = () => (S.mix ? EQUIPAS : CASAIS).map((n, i) => ({ n, i, s: PESSOAS.filter(p => (S.mix ? p.mix : p.par) === i).reduce((s, p) => s + pontos(p.id), 0) })).sort((a, b) => b.s - a.s);

  const porPessoa = f => Object.fromEntries(ids().map(id => [id, f(id)]));
  const resumo = () => { const p = passo(), o = ordem(); return { t: 'estado', i: S.i, ph: S.ph, ms: S.fim ? S.fim - Date.now() : 0, on: S.on, cmd: S.cmd,
    ans: p.k != null ? resp(p) : {}, pts: porPessoa(id => pontos(id)), dado: p.k != null && S.ph !== 'q' ? porPessoa(id => ganho(p, id)) : {},
    lug: porPessoa(id => 1 + o.filter(x => pontos(x) > pontos(id)).length), ap: p.r != null ? porPessoa(id => apostou(id, p.r)) : {}, metas: Object.keys(S.metas) }; };
  const emitir = () => { guarda.por('nova-jogo', S); env(resumo()); };
  const mudou = () => { pintar(); emitir(); };

  const nota = (f, d = .12, g = .05, em = 0) => { if (!som) return; const t = som.currentTime + em, o = som.createOscillator(), v = som.createGain(); o.type = 'triangle'; o.frequency.value = f; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(v).connect(som.destination); o.start(t); o.stop(t + d); };
  const acordes = fs => fs.forEach((f, i) => nota(f, .28, .05, i * .09));
  const revelar = () => { S.ph = 'r'; S.fim = 0; acordes([523, 784]); mudou(); };
  function seguinte() {
    if (!som) try { som = new AudioContext(); } catch {}
    const p = passo();
    if (p.t === 'sala' && !ids().length) return;
    if (p.k != null) {
      if (S.ph === 'q') return revelar();
      if (S.ph === 'r') { S.ph = 'e'; acordes([523, 659, 784, 1047]); return mudou(); }
      if (S.ph === 'e' && p.k < PERGS.length - 1) { S.ph = 'l'; return mudou(); }
    }
    if (S.i >= PASSOS.length - 1) return;
    S.i++; S.ph = 'q'; S.fim = passo().k != null ? Date.now() + TEMPO * 1000 : 0;
    if (passo().t === 'fim') acordes([523, 659, 784, 1047, 1319]);
    mudou();
  }
  function atras() {
    if (S.i < 1) return; const p = passo();
    if (p.k != null && S.ph !== 'q') { S.ph = { l: 'e', e: 'r', r: 'q' }[S.ph]; if (S.ph === 'q') { delete S.ans[p.k]; S.fim = Date.now() + TEMPO * 1000; } }
    else { S.i--; const k = passo().k; S.ph = k == null ? 'q' : k < PERGS.length - 1 ? 'l' : 'e'; S.fim = 0; }
    mudou();
  }
  function receber(m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'ola') return env(resumo());
    if (!pess(m.id)) return;
    const p = passo();
    if (m.t === 'entrar') {
      if (S.on[m.id] == null) { const l = SIMBOLOS.map((_, i) => i).filter(i => !Object.values(S.on).includes(i)); S.on[m.id] = l[Math.floor(Math.random() * l.length)]; nota(440 + 60 * ids().length); }
      mudou();
    }
    if (m.t === 'sair' && p.t === 'sala') { delete S.on[m.id]; if (S.cmd === m.id) S.cmd = null; mudou(); }
    if (S.on[m.id] == null) return;
    if (m.t === 'resp' && m.i === S.i && p.k != null && S.ph === 'q') {
      const a = S.ans[p.k] ||= {};
      if (a[m.id] || !Number.isInteger(m.c) || m.c < 0 || m.c > 3) return;
      a[m.id] = { c: m.c, b: m.b && !apostou(m.id, p.r) ? 1 : 0 }; nota(330, .08, .04); mudou();
      const i = S.i, todos = () => S.i === i && S.ph === 'q' && ids().every(x => resp(p)[x]);
      if (todos()) setTimeout(() => todos() && revelar(), 1600);
    }
    if (m.t === 'comando') { S.cmd = m.id; mudou(); }
    if (m.t === 'seguinte' && S.cmd === m.id && m.i === S.i && m.ph === S.ph) seguinte();
    if (m.t === 'meta' && p.t === 'metas') { S.metas[m.id] = String(m.x || '').slice(0, 140); mudou(); }
  }

  const barra = (w, c) => `<div class="bar k${'abcd'.indexOf(c)}"><i data-x="${w / 100}"></i></div>`;
  const fig = (f, conta) => `<div class="fig">${conta ? `<p class="conta">${conta}</p>` : ''}${f.map(([l, v, w, c]) => `<div><p><span>${l}</span><b>${v}</b></p>${w ? barra(w, c) : ''}</div>`).join('')}</div>`;
  function boca(p) {
    const r = Object.values(resp(p)), n = r.length, c = r.filter(a => a.c === p.it.ok).length;
    const l = BOCAS[!n ? 'nada' : !c ? 'ninguem' : c === n ? 'todos' : c === 1 && n > 2 ? 'so' : c <= n / 2 ? 'minoria' : 'maioria'];
    return l[p.k % l.length];
  }
  const voz = p => { const L = LETRA[p.it.ok]; return Object.values(resp(p)).some(a => a.c === p.it.ok) ? `Quem escolheu a ${L} explica aos outros porquê, em trinta segundos.` : `Ninguém escolheu a ${L}. Alguém arrisca dizer porque é que está certa?`; };

  const corpo = {
    sala: () => { const q = qrcode(0, 'M'); q.addData(base + '?s=' + S.cod + (par.has('local') ? '&local' : '')); q.make();
      return `<div class="sala"><div class="qr">${q.createSvgTag({ scalable: true, margin: 0 })}</div><div><h1>${TITULO}</h1><p class="l">Um jogo para pensar como dono, mesmo para quem só veio pelo jantar.</p><p class="cod">Apontem a câmara, ou abram ${esc(base.replace(/^https?:\/\//, ''))} e escrevam <b>${S.cod}</b></p><div class="fila"></div></div></div>`; },
    regras: () => `<div class="regras ent"><h1>Três regras, que ninguém vai ler</h1><div><div><h2>Ninguém sabe quem é quem</h2><p>Cada um joga com um símbolo sorteado. Só no fim se descobre quem andou a noite toda a fingir que percebia.</p></div><div><h2>Acertar vale 100</h2><p>${S.mix ? 'No fim, os pontos da equipa somam-se. As culpas também.' : 'No fim, os pontos do casal somam-se, para bem ou para mal do casal.'}</p></div><div><h2>Apostar vale 200</h2><p>Uma aposta por ronda. Se falharem, perdem 100. É como a bolsa, mas com petiscos.</p></div></div></div>`,
    caso: () => `<div class="duas"><div class="ent"><h1>${CASO.nome}</h1>${CASO.texto.map(t => `<p class="t">${t}</p>`).join('')}</div>${fig(CASO.f)}</div>`,
    ronda: p => { const r = RONDAS[p.r]; return `<div class="duas"><div class="ent"><h1>${r.nome}</h1><p class="t">${r.intro}</p></div><div class="pedra"><h2>Mini-aula, para partirmos todos do mesmo sítio</h2><dl>${r.base.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></div></div>`; },
    perg: p => S.ph === 'q' || S.ph === 'r'
      ? `<div class="perg"><h1 class="${p.it.q.length > 125 ? 'lg' : p.it.q.length < 90 ? 'cu' : ''}">${p.it.q}</h1><div class="slot"></div><div class="ops ent">${p.it.o.map((o, i) => `<div class="op k${i} ${i === p.it.ok ? 'ok' : ''}"><i></i><b>${LETRA[i]}</b><span>${o}</span><span class="n"></span></div>`).join('')}</div></div>`
      : S.ph === 'e'
      ? `<div class="exp"><div class="duas"><div class="ent"><h1>${p.it.c}</h1><p class="d">${p.it.d}</p><p class="m">${p.it.m}</p></div>${fig(p.it.f, p.it.conta)}</div><div class="baixo"><p class="cx"><b>Fora do trabalho</b>${p.it.dia}</p>${p.it.mesa ? `<p class="cx mesa"><b>Para a mesa</b>${p.it.mesa}</p>` : ''}</div></div>`
      : `<div class="clas"><div><h1>Classificação</h1><p class="l">${p.k === PERGS.length - 2 ? 'Falta uma pergunta. Ainda dá para estragar tudo.' : `Vamos na pergunta ${p.k + 1} de ${PERGS.length}. Há tempo para remontadas e para desilusões.`}</p></div>${lugares()}</div>`,
    metas: () => `<div class="metas"><div><h1>Uma coisa até ${daqui90()}</h1><p class="l">São 90 dias. Ninguém vai perguntar a ninguém onde se vê daqui a cinco anos, por respeito à Inês. Escrevam no telemóvel: só depois há resultados.</p></div><div class="mur">${PESSOAS.filter(p => S.on[p.id] != null).map(p => `<div data-m="${p.id}"><b>${p.n}</b><p></p></div>`).join('')}</div></div>`,
    fim: () => { const o = equipas(), g = o.filter(x => x.s === o[0].s), mx = Math.max(100, o[0].s); return `<div class="clas" style="grid-template-columns:.85fr 1fr"><div><h1>${g.length > 1 ? 'Empate, para bem da amizade' : 'Ganharam ' + g[0].n}</h1>${o.map((x, j) => `<div class="par"><p><span>${x.n}</span><span>${x.s}</span></p>${barra(Math.max(0, x.s / mx * 100), 'bcd'[j])}</div>`).join('')}</div>${lugares(true)}</div>`; }
  };
  const lugares = nomes => { const mx = Math.max(100, ...ids().map(id => pontos(id))), p = passo();
    return `<div class="lug" data-lug>${ordem(!nomes).map((id, i) => { const g = p.k != null ? ganho(p, id) : 0, s = SIMBOLOS[S.on[id]][0]; return `<div data-id="${id}" style="transform:translateY(${i * 11.6}vh)"><i data-x="${Math.max(0, pontos(id) / mx)}"></i>${av(S.on[id])}<span>${nomes ? `${pess(id).n}, que era ${s}` : s}</span><em>${g ? (g > 0 ? '+' : '−') + Math.abs(g) : ''}</em><strong>${pontos(id)}</strong></div>`; }).join('')}</div>`; };

  function pintar() {
    const p = passo(), q = p.k != null, vota = q && (S.ph === 'q' || S.ph === 'r');
    const k = [S.i, vota ? 'v' : S.ph, S.mix].join('|');
    if (k !== chave) {
      chave = k; document.body.style.backgroundColor = corDe(p);
      app.innerHTML = `<div class="ecra"><div class="topo">${p.t === 'sala' ? '<img src="../assets/nova-logo-white-cropped.png" alt="NOVA">' : `<span>${p.r != null ? RONDAS[p.r].nome : TITULO}</span>`}${q ? `<span class="cad-l" role="img" aria-label="Pergunta ${p.k + 1} de ${PERGS.length}">${PERGS.map((_, i) => `<i class="${i < p.k || (i === p.k && !vota) ? 'on' : ''} ${i === p.k && S.ph === 'e' ? 'agora' : ''}"></i>`).join('')}</span>` : ''}<span class="dir" id="quantos"></span><span class="rel" id="rel"></span></div><div>${corpo[p.t](p)}</div><div class="pe"></div></div>`;
      setTimeout(() => {
        $$('[data-x]').forEach(e => e.style.transform = `scaleX(${e.dataset.x})`);
        if ($('[data-lug]') && p.t !== 'fim') setTimeout(() => ordem().forEach((id, i) => { const e = $(`[data-lug] [data-id="${id}"]`); if (e) e.style.transform = `translateY(${i * 11.6}vh)`; }), 650);
      }, 80);
    }
    if (vota) {
      const a = Object.values(resp(p)), n = a.length, rev = S.ph === 'r';
      $$('.ops .op').forEach((e, i) => { const c = a.filter(x => x.c === i).length, pc = n ? c / n : 0; $('i', e).style.transform = `scaleX(${pc})`; $('.n', e).innerHTML = n ? `${Math.round(pc * 100)}%<small>${c} ${c === 1 ? 'voto' : 'votos'}</small>` : ''; });
      $('.perg').classList.toggle('rev', rev);
      const slot = $('.slot'), sk = rev ? 'r' : 'q';
      if (slot.dataset.k !== sk) { slot.dataset.k = sk; slot.innerHTML = rev ? `<div class="voz ent"><p>${boca(p)}</p><p>${voz(p)}</p></div>` : `<div class="sabe">${p.it.s.map(x => `<span>${x}</span>`).join('')}</div>`; }
      $('#quantos').textContent = rev ? '' : `${n} de ${ids().length} ${ids().length === 1 ? 'respondeu' : 'responderam'}`;
      if (rev) $('#rel').textContent = '';
    }
    if (p.t === 'sala') { const f = $('.fila'), l = Object.values(S.on); if (f.dataset.k !== l.join()) { const h = (f.dataset.k || '').split(','); f.dataset.k = l.join(); f.innerHTML = Array.from({ length: NP }, (_, i) => l[i] != null ? av(l[i]) : '<span class="av vaga"></span>').join(''); $$('.av', f).forEach((e, i) => { if (l[i] != null && h.includes(String(l[i]))) e.style.animation = 'none'; }); } }
    if (p.t === 'metas') $$('[data-m]').forEach(e => { const x = S.metas[e.dataset.m]; e.classList.toggle('on', !!x); $('p', e).textContent = x || 'A pensar.'; });
    pe(p, q);
  }
  function pe(p, q) {
    const nome = p.t === 'sala' ? 'Começar' : !q ? 'Seguinte' : S.ph === 'q' ? 'Revelar' : S.ph === 'r' ? 'Abrir a explicação' : S.ph === 'e' && p.k < PERGS.length - 1 ? 'Ver a classificação' : 'Seguinte';
    const avi = !ligado ? 'Sem ligação aos telemóveis. A tentar de novo.' : p.t === 'sala' ? (ids().length ? `${ids().length} de ${NP} já entraram.` : 'À espera do primeiro corajoso.') : '';
    const k = [nome, avi, S.i, S.mix, p.t === 'sala' && !ids().length].join('|'), e = $('.pe'); if (e.dataset.k === k) return; e.dataset.k = k;
    e.innerHTML = `<p>${avi}</p>${p.t === 'sala' ? `<button class="sec" id="mix">${S.mix ? 'Jogar por casais' : 'Misturar as equipas'}</button>` : '<button class="sec" id="tras">Voltar atrás</button>'}${q && S.ph === 'q' ? '<button class="sec" id="mais">Mais 30 segundos</button>' : ''}${p.t !== 'sala' ? `<button class="sec" id="novo">${p.t === 'fim' ? 'Jogar outra vez' : 'Recomeçar'}</button>` : ''}${p.t !== 'fim' ? `<button class="bt" id="seg" ${p.t === 'sala' && !ids().length ? 'disabled' : ''}>${nome}</button>` : ''}`;
    const on = (s, f) => $(s)?.addEventListener('click', ev => { f(ev); document.activeElement?.blur?.(); });
    on('#seg', seguinte); on('#tras', atras); on('#mix', () => { S.mix = !S.mix; mudou(); });
    on('#mais', () => { S.fim = Math.max(S.fim, Date.now()) + 3e4; mudou(); });
    on('#novo', ev => { const b = ev.currentTarget; if (b.dataset.c) { const { cod, on, cmd, mix } = S; S = { ...novo(), cod, on, cmd, mix }; mudou(); } else { const t = b.textContent; b.dataset.c = 1; b.textContent = 'Apagar os pontos e recomeçar?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.c; b.textContent = t; } }, 4000); } });
  }
  setInterval(() => {
    if (!S.fim || S.ph !== 'q') return;
    const r = $('#rel'), s = Math.max(0, Math.ceil((S.fim - Date.now()) / 1000));
    if (r) { r.textContent = s; r.classList.toggle('fim', s <= 10); }
    if (s && s <= 5 && s !== tic) nota(660, .07); tic = s;
    if (!s) revelar();
  }, 200);
  addEventListener('keydown', e => {
    if (e.target.closest?.('button') && (e.key === ' ' || e.key === 'Enter')) return;
    if ([' ', 'ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); if (!e.repeat) seguinte(); }
    if (['ArrowLeft', 'PageUp'].includes(e.key) && !e.repeat) atras();
  });
  env = canal(S.cod, receber, v => { ligado = v; pintar(); if (v) emitir(); });
  setInterval(emitir, 2500);
  pintar();
}

/* ================= telemóvel ================= */
function telemovel(cod) {
  const K = 'nova-jogo-eu-' + cod;
  let eu = guarda.ler(K), E = null, visto = Date.now(), prazo = 0, chave = '', cena = '', pend = null, aposta = false, edita = false;
  if (!pess(eu)) eu = null;
  const env = canal(cod, m => {
    if (m?.t !== 'estado') return;
    if (E && E.i !== m.i) { pend = null; aposta = false; edita = false; }
    E = m; visto = Date.now(); prazo = m.ms ? Date.now() + m.ms : 0;
    if (pend && m.ans[eu]) pend = null;
    if (eu && m.on[eu] == null) env({ t: 'entrar', id: eu });
    pintar();
  }, v => { if (v) env({ t: 'ola' }); });
  const mandar = m => env({ ...m, id: eu });
  setInterval(() => { if (pend && E?.ph === 'q') mandar(pend); if (Date.now() - visto > 6000) { env({ t: 'ola' }); pintar(); } }, 1500);
  setInterval(() => { const t = $('#tmp'); if (t) t.textContent = prazo ? Math.max(0, Math.ceil((prazo - Date.now()) / 1000)) + ' s' : ''; }, 250);

  function pintar() {
    const p = E && PASSOS[E.i], dentro = eu && E?.on[eu] != null, sim = dentro ? E.on[eu] : null, minha = pend || E?.ans[eu], perdido = Date.now() - visto > 6000;
    const k = JSON.stringify([eu, sim, E?.i, E?.ph, minha?.c, minha?.b, aposta, edita, E?.cmd, E?.pts[eu], perdido, eu ? 0 : E?.on, E?.metas.includes(eu)]);
    if (k === chave) return;
    const txt = $('textarea')?.value, nova = [eu, E?.i, E?.ph, dentro].join() !== cena;
    chave = k; cena = [eu, E?.i, E?.ph, dentro].join(); document.body.style.backgroundColor = p ? corDe(p) : '#3B2140';
    let h;
    if (!E) h = `<h1>À procura do ecrã grande</h1><p class="sub">Se demorar, confirmem que ele está aberto e que o código é ${esc(cod)}.</p><a class="tx" style="color:inherit" href="./">Escrever outro código</a>`;
    else if (!eu) h = `<h1>Quem és tu?</h1><p class="sub">Não é uma pergunta filosófica. Fica entre nós até ao fim do jogo.</p><div class="esc">${PESSOAS.map(x => `<button data-eu="${x.id}">${x.n}${E.on[x.id] != null ? '<small>já entrou</small>' : ''}</button>`).join('')}</div>`;
    else if (!dentro) h = '<h1>A sortear o teu símbolo</h1>';
    else if (p.t === 'sala') h = `${av(sim, 'av-g')}<h1>Calhou-te: ${SIMBOLOS[sim][0]}</h1><p class="sub">É o teu símbolo, ${pess(eu).n}. Não o mostres a ninguém, sobretudo a quem dorme contigo.</p><button class="tx" id="troca">Não sou ${pess(eu).n}</button>`;
    else if (p.k != null && E.ph === 'q') h = `<div class="sabe">${p.it.s.map(x => `<span>${x}</span>`).join('')}</div><h2>${p.it.q}</h2>${p.it.o.map((o, i) => `<button class="op k${i} ${minha && minha.c !== i ? 'no' : ''}" data-c="${i}" ${minha ? 'disabled' : ''}><b>${LETRA[i]}</b>${o}</button>`).join('')}${minha ? `<p style="font-weight:700">${minha.b ? 'Apostado. Agora é aguardar com dignidade.' : 'Já está feito.'}</p>` : E.ap[eu] ? '<p class="sub">Já gastaste a aposta desta ronda.</p>' : `<button class="apo" id="apo" aria-pressed="${aposta}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="2.5" width="19" height="19" rx="5"/><path d="M7 12.5l3.5 3.5L17 9"/></svg>Apostar nesta: ganho 200 ou perco 100</button>`}`;
    else if (p.k != null && E.ph === 'r') { const g = E.dado[eu] || 0, a = E.ans[eu]; h = `<p class="pts">${g > 0 ? '+' : g < 0 ? '−' : ''}${Math.abs(g)}</p><h1>${!a ? 'Ficaste a ver' : g > 100 ? 'Apostaste bem' : g > 0 ? 'Certa' : 'Não era essa'}</h1><p>${LETRA[p.it.ok]}. ${p.it.o[p.it.ok]}</p>`; }
    else if (p.k != null && E.ph === 'e') h = `<h1>${p.it.c}</h1><p>${p.it.d}</p><p style="font-weight:700;color:var(--b)">${p.it.conta}</p><p class="sub">Fica guardado no teu caderno.</p>`;
    else if (p.k != null) h = `${av(sim, 'av-g')}<h1>${E.lug[eu]}.º lugar</h1><p class="sub">Não faças cara de nada. Estão todos a olhar.</p>`;
    else if (p.t === 'metas') h = E.metas.includes(eu) && !edita ? '<h1>Fica registado</h1><p class="sub">Há cinco testemunhas.</p><button class="tx" id="edita">Mudar o texto</button>' : `<h1>Uma coisa que vais fazer até ${daqui90()}</h1><p class="sub">Pequena e fácil de verificar. «Ser melhor pessoa» não conta. Aparece no ecrã de todos, com o teu nome.</p><textarea id="meta" maxlength="140" aria-label="A tua meta" placeholder="Até lá, vou..."></textarea><button class="bt" id="pmeta">Mandar para o ecrã</button>`;
    else if (p.t === 'fim') h = `${av(sim, 'av-g')}<h1>${E.lug[eu]}.º lugar, com ${E.pts[eu]} pontos</h1><p class="sub">Os pontos esquecem-se. Isto é para levar para casa:</p><ul class="cad">${PERGS.map(x => `<li><b>${x.c}</b>${x.d}<span>${x.conta}</span></li>`).join('')}</ul>`;
    else h = `${av(sim, 'av-g')}<h1>${p.t === 'ronda' ? RONDAS[p.r].nome : p.t === 'caso' ? CASO.nome : 'Olha para o ecrã grande'}</h1><p class="sub">${p.t === 'ronda' ? 'Tens uma aposta nova para esta ronda.' : 'É lá que as coisas acontecem.'}</p>`;
    const rot = p?.t === 'sala' ? 'Começar o jogo' : p?.k == null ? 'Seguinte' : E.ph === 'q' ? 'Revelar já' : E.ph === 'r' ? 'Abrir a explicação' : 'Seguinte';
    const cmd = !dentro ? '' : E.cmd === eu ? (p.t === 'fim' ? '' : `<button class="bt" id="seg">${rot}</button>`) : p.t === 'sala' ? `<button class="apo" id="cmd">${E.cmd ? 'Tirar o comando a quem o tem' : 'Quero o comando, para avançar o jogo'}</button>` : '';
    app.innerHTML = `<div class="tel">${dentro ? `<header>${av(sim)}<span>${SIMBOLOS[sim][0]}</span>${p.k != null && E.ph === 'q' ? '<span id="tmp" class="sub"></span>' : ''}<em>${E.pts[eu]} pontos</em></header>` : ''}${E && perdido ? '<p class="av-l">Perdemos o ecrã grande. A tentar voltar.</p>' : ''}<main class="${nova ? 'ent' : ''}">${h}</main>${cmd}</div>`;
    if (!nova) $('.av-g')?.style.setProperty('animation', 'none'); else scrollTo(0, 0);
    if ($('textarea') && txt) $('textarea').value = txt;
    const on = (s, f) => $$(s).forEach(b => b.addEventListener('click', () => f(b)));
    on('[data-eu]', b => { eu = b.dataset.eu; guarda.por(K, eu); mandar({ t: 'entrar' }); pintar(); });
    on('[data-c]', b => { pend = { t: 'resp', i: E.i, c: +b.dataset.c, b: aposta ? 1 : 0 }; mandar(pend); navigator.vibrate?.(15); pintar(); });
    on('#apo', () => { aposta = !aposta; pintar(); });
    on('#troca', () => { mandar({ t: 'sair' }); eu = null; guarda.por(K, null); pintar(); });
    on('#cmd', () => mandar({ t: 'comando' }));
    on('#seg', () => mandar({ t: 'seguinte', i: E.i, ph: E.ph }));
    on('#pmeta', () => { const x = $('#meta').value.trim(); if (x) { edita = false; mandar({ t: 'meta', x }); } });
    on('#edita', () => { edita = true; pintar(); });
  }
  pintar();
}

if (par.has('ecra')) ecra();
else if (/^\d{4}$/.test(par.get('s') || '')) telemovel(par.get('s'));
else {
  app.innerHTML = `<div class="abrir"><h1>${TITULO}</h1><form><label for="cod">O código que está no ecrã grande</label><input id="cod" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" required autocomplete="off"><button class="bt">Entrar</button></form><a href="?ecra">Este é o ecrã grande</a></div>`;
  $('form').onsubmit = e => { e.preventDefault(); location.search = '?s=' + $('#cod').value; };
}
}
