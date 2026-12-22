// ARGOS · homologação: comentários no estilo artifact (pedido do João, 21/12/2026).
// Login: argos_homolog_entrar(login, senha) no Supabase devolve um token de 30 dias; o navegador guarda só o token
// (nunca a senha). Comentários em argos_comentarios (pagina 'homolog').
// "+ Novo comentário" e depois um clique: no mapa fixa o ponto (lat/lon) e vira marcador; em qualquer outra tela fixa o
// elemento clicado e vira um balão numerado. O painel lista as conversas (respostas, resolver, ir até o ponto).
// O admin define as senhas dos usuários no próprio painel (argos_homolog_admin_senha); ninguém mais vê senha.
(function () {
  'use strict';
  if (window.__cmh) return;
  window.__cmh = 1;
  const API = 'https://uabpevnjfcwidbjscowq.supabase.co/rest/v1/rpc/';
  const CHAVE = 'sb_publishable_SHH7EV0MT5grOTdCFM-V-w_FqPrtzPh';
  const SK = 'argos-homolog-token', IR = 'argos-homolog-ir';
  try { sessionStorage.removeItem('argos-homolog-sessao'); } catch (e) { /* versão de 21/12 guardava a senha aqui */ }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- qual tela é esta ----------
  const caminho = location.pathname, iSite = caminho.indexOf('/site/');
  const RAIZ = iSite >= 0 ? caminho.slice(0, iSite + 6) : '/';
  const rel = iSite >= 0 ? caminho.slice(iSite + 6) : caminho.replace(/^\//, '');
  const VIEW = (() => {
    const m = rel.match(/^alimentadores\/([^/]+)/);
    if (m) return 'al:' + decodeURIComponent(m[1]);
    if (rel === '' || rel === 'index.html') return 'mapa';
    const s = rel.split('/')[0].replace(/\.html$/, '');
    return s === 'central' ? 'inicio' : s;
  })();
  const NOMES = { inicio: 'Início', mapa: 'Mapa', painel: 'Painel gerencial', priorizacao: 'Priorizador', carteira: 'Carteira de faixa',
    'insights-orcamento': 'Insights orçamento', podas: 'Mapa de podas', apresentacao: 'Apresentação', relatorio: 'Relatório de validação' };
  const MODULO = { 'insights-orcamento': 'orcamento' };              // id do módulo na central, quando difere da pasta
  const nomeView = v => (v.indexOf('al:') === 0 ? 'Alimentador ' + v.slice(3) : (NOMES[v] || v));

  // ---------- sessão (vale para a central e os módulos da mesma aba) ----------
  const ses = {
    get() { try { return JSON.parse(localStorage.getItem(SK)); } catch (e) { return null; } },
    set(v) { try { if (v) localStorage.setItem(SK, JSON.stringify(v)); else localStorage.removeItem(SK); } catch (e) { /* sem armazenamento */ } }
  };
  const auth = () => { const s = ses.get(); return s && s.token ? { p_token: s.token } : null; };
  async function rpc(fn, corpo) {
    const r = await fetch(API + fn, { method: 'POST', headers: { apikey: CHAVE, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
    const t = await r.text();
    if (!r.ok) {
      let m = ''; try { m = JSON.parse(t).message || ''; } catch (e) { /* resposta sem json */ }
      throw new Error(/login inválido/.test(m) ? 'Login ou senha inválidos.' : (m || 'Falha ao falar com o servidor.'));
    }
    return t ? JSON.parse(t) : null;
  }

  // ---------- estilo ----------
  const css = document.createElement('style');
  css.textContent = `
  .cmh-ui{font:14px/1.4 system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#e8eaed;box-sizing:border-box}
  .cmh-ui *{box-sizing:border-box}
  .cmh-fab{position:fixed;right:16px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:2147482000;display:flex;align-items:center;gap:8px;
    background:#1b1f24;border:1px solid #f08a3c;border-radius:999px;padding:9px 15px;color:#e8eaed;font-weight:600;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.45)}
  .cmh-fab:hover{background:#23282e}.cmh-fab[hidden]{display:none}
  .cmh-fab i{font-style:normal;background:#f08a3c;color:#111;border-radius:999px;padding:0 7px;font-size:12px;line-height:18px}
  .cmh-pn{position:fixed;top:0;right:0;bottom:0;z-index:2147482001;width:min(400px,100%);background:#15191d;border-left:1px solid #2c333a;
    display:flex;flex-direction:column;transform:translateX(102%);transition:transform .18s ease-out;box-shadow:-8px 0 30px rgba(0,0,0,.4)}
  .cmh-pn.on{transform:none}
  .cmh-cab{display:flex;align-items:center;gap:8px;padding:14px 16px;border-bottom:1px solid #2c333a}
  .cmh-cab b{font-size:16px}.cmh-cab small{color:#9aa3ad;flex:1}
  .cmh-x{background:none;border:0;color:#9aa3ad;font-size:22px;cursor:pointer;line-height:1}
  .cmh-corpo{flex:1;overflow:auto;padding:12px 16px 24px}
  .cmh-ui input,.cmh-ui textarea,.cmh-ui select{width:100%;font:inherit;color:#e8eaed;background:#0f1215;border:1px solid #2c333a;border-radius:8px;padding:9px 10px}
  .cmh-ui textarea{min-height:74px;resize:vertical}
  .cmh-bt{font:inherit;font-weight:600;border-radius:8px;padding:8px 12px;cursor:pointer;border:1px solid #2c333a;background:#1f252b;color:#e8eaed}
  .cmh-bt.pri{background:#f08a3c;border-color:#f08a3c;color:#111}.cmh-bt:disabled{opacity:.5;cursor:default}
  .cmh-bt.lk{background:none;border:0;padding:4px 6px;color:#f0a565}
  .cmh-lg{display:grid;gap:10px;margin-top:6px}.cmh-lg p{margin:0;color:#9aa3ad}
  .cmh-erro{color:#ff7b72;min-height:1.2em;font-size:13px}.cmh-ok{color:#7ee787;font-size:13px}
  .cmh-barra{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px}
  .cmh-barra select{width:auto;flex:1;min-width:120px;padding:7px 8px}
  .cmh-barra label{display:flex;gap:5px;align-items:center;color:#9aa3ad;font-size:13px;white-space:nowrap}
  .cmh-barra label input{width:auto}
  .cmh-eu{color:#9aa3ad;font-size:13px;display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
  .cmh-th{border:1px solid #2c333a;border-radius:10px;padding:10px 12px;margin-bottom:10px;background:#181c21}
  .cmh-th.foco{border-color:#f08a3c;box-shadow:0 0 0 1px #f08a3c}
  .cmh-th.res{opacity:.65}
  .cmh-tt{display:flex;align-items:center;gap:8px;margin-bottom:6px}
  .cmh-n{background:#f08a3c;color:#111;border-radius:999px;min-width:22px;height:22px;display:inline-grid;place-items:center;font-weight:700;font-size:12px;padding:0 6px}
  .cmh-th.res .cmh-n{background:#6b7280;color:#fff}
  .cmh-onde{flex:1;color:#9aa3ad;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .cmh-msg{margin:6px 0}.cmh-msg b{font-size:13px}.cmh-msg time{color:#8b949e;font-size:12px;margin-left:6px}
  .cmh-msg p{margin:2px 0 0;white-space:pre-wrap;word-break:break-word}
  .cmh-resp{margin-left:14px;padding-left:10px;border-left:2px solid #2c333a}
  .cmh-ac{display:flex;gap:4px;flex-wrap:wrap;margin-top:4px}
  .cmh-nr{display:grid;gap:6px;margin-top:6px}.cmh-nr[hidden]{display:none}
  .cmh-vazio{color:#9aa3ad;text-align:center;padding:24px 8px}
  .cmh-adm{margin-top:18px;border-top:1px solid #2c333a;padding-top:12px}
  .cmh-adm summary{cursor:pointer;color:#f0a565;font-weight:600}
  .cmh-adm .cmh-lg{margin-top:10px}
  .cmh-camada{position:fixed;inset:0;pointer-events:none;z-index:2147481999}
  .cmh-pine{position:fixed;pointer-events:auto;width:24px;height:24px;border-radius:50% 50% 50% 4px;background:#f08a3c;color:#111;border:2px solid #fff;
    font:700 12px/20px system-ui,sans-serif;text-align:center;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.5);padding:0}
  .cmh-pine.ok{background:#6b7280;color:#fff}
  .cmh-pinm{background:none;border:0}
  .cmh-pinm b{display:grid;place-items:center;width:26px;height:26px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#f08a3c;border:2px solid #fff;
    box-shadow:0 2px 8px rgba(0,0,0,.55);cursor:pointer}
  .cmh-pinm b span{transform:rotate(45deg);font:700 12px system-ui,sans-serif;color:#111}
  .cmh-pinm.ok b{background:#6b7280}.cmh-pinm.ok b span{color:#fff}
  .cmh-pinm.novo b{background:#fff}.cmh-pinm.novo b span{color:#f08a3c}
  .cmh-aviso{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:2147482002;background:#1b1f24;border:1px solid #f08a3c;border-radius:10px;
    padding:9px 14px;max-width:calc(100% - 24px);box-shadow:0 6px 20px rgba(0,0,0,.45)}
  .cmh-aviso[hidden]{display:none}
  .cmh-realce{position:fixed;pointer-events:none;z-index:2147481998;border:2px dashed #f08a3c;border-radius:4px;background:rgba(240,138,60,.08)}
  .cmh-realce[hidden]{display:none}
  html.cmh-escolhendo,html.cmh-escolhendo *{cursor:crosshair !important}
  .cmh-comp{position:fixed;z-index:2147482003;width:min(320px,calc(100% - 16px));background:#15191d;border:1px solid #f08a3c;border-radius:12px;padding:12px;
    display:grid;gap:8px;box-shadow:0 10px 30px rgba(0,0,0,.5)}
  .cmh-comp small{color:#9aa3ad}
  .cmh-comp div{display:flex;gap:8px;justify-content:flex-end}
  .cmh-piscar{animation:cmhp 1.2s ease-out 2}
  @keyframes cmhp{0%{box-shadow:0 0 0 0 rgba(240,138,60,.9)}100%{box-shadow:0 0 0 14px rgba(240,138,60,0)}}`;
  document.head.appendChild(css);

  // ---------- elementos fixos ----------
  const fab = document.createElement('button');
  fab.type = 'button';
  fab.className = 'cmh-ui cmh-fab';
  fab.title = 'Comentários da homologação';
  fab.innerHTML = 'Comentários <i hidden>0</i>';
  const pn = document.createElement('aside');
  pn.className = 'cmh-ui cmh-pn';
  pn.setAttribute('aria-label', 'Comentários da homologação');
  const aviso = document.createElement('div');
  aviso.className = 'cmh-ui cmh-aviso';
  aviso.hidden = true;
  const realce = document.createElement('div');
  realce.className = 'cmh-realce';
  realce.hidden = true;
  const camada = document.createElement('div');
  camada.className = 'cmh-camada';
  function poe() {
    if (!document.body) return setTimeout(poe, 50);
    document.body.append(camada, realce, fab, pn, aviso);
    visibilidade();
  }

  // na central só aparece na tela inicial (nos módulos, cada página tem o seu)
  function visibilidade() {
    if (VIEW !== 'inicio') { fab.hidden = false; return; }
    const ids = new Set((window.ARGOS_MODULOS || []).map(m => m.id));
    const h = location.hash.replace('#', '');
    const noModulo = h && h !== 'inicio' && ids.has(h);
    fab.hidden = noModulo;
    if (noModulo) { fechaPainel(); camada.hidden = true; } else camada.hidden = false;
  }
  addEventListener('hashchange', visibilidade);

  // ---------- dados ----------
  let lista = [], erroLista = '', admin = false, usuarios = [], todas = false, resolvidos = false, foco = null, focoMostrado = null, carregando = false;
  const raizes = () => {
    const r = lista.filter(c => !c.resposta_de).sort((a, b) => String(a.criado_em).localeCompare(String(b.criado_em)));
    r.forEach((c, i) => { c.n = i + 1; });
    return r;
  };
  const respostas = id => lista.filter(c => c.resposta_de === id).sort((a, b) => String(a.criado_em).localeCompare(String(b.criado_em)));
  function alvoDe(c) {
    const p = String(c.alvo || '').split('|');
    return { view: p[0] || '', tipo: p[1] || 'g', dado: p.slice(2).join('|') };
  }
  // desta tela: o que foi comentado aqui e, num mapa, os pontos de outras telas que caem na área à vista
  function daqui(c) {
    const a = alvoDe(c);
    if (a.view === VIEW) return true;
    const M = a.tipo === 'm' ? mapaAtivo() : null;
    if (!M) return false;
    const [la, lo] = a.dado.split(',').map(Number);
    try { return isFinite(la) && isFinite(lo) && M.map.getBounds().pad(0.25).contains([la, lo]); } catch (e) { return false; }
  }
  async function carrega() {
    const a = auth();
    if (!a || carregando) { if (!a) { lista = []; desenha(); } return; }
    carregando = true;
    try { lista = (await rpc('argos_homolog_lista', a)) || []; erroLista = ''; }
    catch (e) { erroLista = e.message; if (/inválidos/.test(e.message)) { ses.set(null); lista = []; } }
    carregando = false;
    desenha();
    pendente();
  }
  setInterval(() => { if (auth() && !document.hidden) carrega(); }, 45000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && auth()) carrega(); });

  // ---------- mapa (satélite do ARGOS ou mapa da página antiga do alimentador) ----------
  function mapaAtivo() {
    const S = window.ARGOS_SATMAP;
    try {
      if (S && S.estado && S.estado() === 'on' && S.map && S.map()) return { map: S.map(), L: (S.L && S.L()) || window.L };
    } catch (e) { /* mapa ainda montando */ }
    if (window.__map && window.L && window.__map.getContainer) return { map: window.__map, L: window.L };
    return null;
  }
  let grupo = null, mapaDoGrupo = null, marcaNova = null;
  function pinsMapa() {
    const M = mapaAtivo();
    if (!M || !M.L) return;
    if (mapaDoGrupo !== M.map) {
      try { if (grupo && mapaDoGrupo) mapaDoGrupo.removeLayer(grupo); } catch (e) { /* mapa antigo já foi */ }
      grupo = M.L.layerGroup().addTo(M.map);
      mapaDoGrupo = M.map;
      M.map.on('moveend', conta);
    }
    grupo.clearLayers();
    for (const t of raizes()) {
      const a = alvoDe(t);
      if (a.tipo !== 'm' || (t.resolvido && !resolvidos)) continue;
      const [la, lo] = a.dado.split(',').map(Number);
      if (!isFinite(la) || !isFinite(lo)) continue;
      const mk = M.L.marker([la, lo], {
        icon: M.L.divIcon({ className: 'cmh-pinm' + (t.resolvido ? ' ok' : ''), html: '<b><span>' + t.n + '</span></b>', iconSize: [26, 26], iconAnchor: [13, 31] }),
        zIndexOffset: 1000, keyboard: false, title: (t.nome || t.login) + ': ' + String(t.texto).slice(0, 80)
      });
      mk.on('click', ev => { if (ev && ev.originalEvent) ev.originalEvent.stopPropagation(); abreThread(t.id); });
      grupo.addLayer(mk);
    }
  }
  setInterval(() => { const M = mapaAtivo(); if (M && M.map !== mapaDoGrupo && auth()) pinsMapa(); }, 1500);

  // ---------- balões na tela ----------
  function pinsTela() {
    camada.textContent = '';
    for (const t of raizes()) {
      const a = alvoDe(t);
      if (a.tipo !== 'e' || a.view !== VIEW || (t.resolvido && !resolvidos)) continue;
      let el = null;
      try { el = document.querySelector(a.dado); } catch (e) { el = null; }
      if (!el) continue;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cmh-ui cmh-pine' + (t.resolvido ? ' ok' : '');
      b.textContent = t.n;
      b.title = (t.nome || t.login) + ': ' + String(t.texto).slice(0, 80);
      b.addEventListener('click', e => { e.stopPropagation(); abreThread(t.id); });
      b._el = el;
      camada.appendChild(b);
    }
    posiciona();
  }
  function posiciona() {
    for (const b of camada.children) {
      const r = b._el && b._el.isConnected ? b._el.getBoundingClientRect() : null;
      const vis = r && (r.width || r.height) && r.bottom > 0 && r.top < innerHeight;
      b.style.display = vis ? '' : 'none';
      if (vis) {
        b.style.left = Math.min(innerWidth - 28, Math.max(2, r.right - 14)) + 'px';
        b.style.top = Math.min(innerHeight - 28, Math.max(2, r.top - 12)) + 'px';
      }
    }
  }
  let rafP = 0;
  const pede = () => { if (!rafP) rafP = requestAnimationFrame(() => { rafP = 0; posiciona(); }); };
  addEventListener('scroll', pede, true);
  addEventListener('resize', pede);
  setInterval(posiciona, 900);

  // ---------- escolher o ponto ----------
  let escolhendo = false;
  const naUI = el => !!(el && el.closest && el.closest('.cmh-ui'));
  function mostraAviso(txt) { aviso.textContent = txt || ''; aviso.hidden = !txt; }
  let tAviso = 0;
  function avisoRapido(txt) { mostraAviso(txt); clearTimeout(tAviso); tAviso = setTimeout(() => { if (!escolhendo) mostraAviso(null); }, 3500); }
  function comecaEscolha() {
    if (!auth()) { abrePainel(); return; }
    fechaPainel();
    escolhendo = true;
    document.documentElement.classList.add('cmh-escolhendo');
    mostraAviso(mapaAtivo() ? 'Clique no ponto do mapa (ou em qualquer item da tela) que quer comentar · Esc cancela'
      : 'Clique no ponto da tela que quer comentar · Esc cancela');
  }
  function terminaEscolha() {
    escolhendo = false;
    document.documentElement.classList.remove('cmh-escolhendo');
    realce.hidden = true;
    mostraAviso(null);
  }
  function noMapa(el) {
    const M = mapaAtivo();
    if (!M) return null;
    const c = M.map.getContainer();
    if (!c.contains(el) || (el.closest && el.closest('.leaflet-control'))) return null;
    return M;
  }
  const engole = e => { if (!escolhendo || naUI(e.target)) return; e.stopPropagation(); e.stopImmediatePropagation(); if (e.type === 'mousedown' || e.type === 'dblclick' || e.type === 'contextmenu') e.preventDefault(); };
  ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'dblclick', 'contextmenu'].forEach(t =>
    addEventListener(t, engole, { capture: true, passive: false }));
  addEventListener('click', e => {
    if (!escolhendo || naUI(e.target)) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    escolhe(e);
  }, true);
  addEventListener('mousemove', e => {
    if (!escolhendo) return;
    if (naUI(e.target) || noMapa(e.target)) { realce.hidden = true; return; }
    const r = e.target.getBoundingClientRect();
    Object.assign(realce.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    realce.hidden = false;
  }, true);
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (escolhendo) { terminaEscolha(); e.stopPropagation(); e.preventDefault(); }
    else if (comp) { fechaComp(); e.stopPropagation(); }
  }, true);
  function seletor(el) {
    const partes = [];
    while (el && el.nodeType === 1 && el !== document.body && el !== document.documentElement && partes.length < 10) {
      if (el.id && !/\d{5,}/.test(el.id)) {
        let unico = false;
        try { unico = document.querySelectorAll('#' + CSS.escape(el.id)).length === 1; } catch (e) { unico = false; }
        if (unico) { partes.unshift('#' + CSS.escape(el.id)); return partes.join(' > '); }
      }
      let s = el.tagName.toLowerCase();
      const pai = el.parentElement;
      if (pai) {
        const irmaos = Array.prototype.filter.call(pai.children, x => x.tagName === el.tagName);
        if (irmaos.length > 1) s += ':nth-of-type(' + (irmaos.indexOf(el) + 1) + ')';
      }
      partes.unshift(s);
      el = pai;
    }
    partes.unshift('body');
    return partes.join(' > ');
  }
  function textoDe(el) {
    const t = (el.getAttribute && (el.getAttribute('aria-label') || el.getAttribute('title'))) || el.innerText || el.textContent || el.alt || '';
    const s = String(t).replace(/\s+/g, ' ').trim();
    return s ? s.slice(0, 70) : el.tagName.toLowerCase();
  }
  function escolhe(e) {
    const M = noMapa(e.target);
    let alvo, rotulo;
    if (M) {
      const r = M.map.getContainer().getBoundingClientRect();
      const ll = M.map.containerPointToLatLng([e.clientX - r.left, e.clientY - r.top]);
      const z = Math.round(M.map.getZoom());
      alvo = VIEW + '|m|' + ll.lat.toFixed(6) + ',' + ll.lng.toFixed(6) + ',' + z;
      rotulo = nomeView(VIEW) + ' · ' + ll.lat.toFixed(5) + ', ' + ll.lng.toFixed(5);
      try { marcaNova = M.L.marker(ll, { icon: M.L.divIcon({ className: 'cmh-pinm novo', html: '<b><span>+</span></b>', iconSize: [26, 26], iconAnchor: [13, 31] }), interactive: false }).addTo(M.map); } catch (x) { marcaNova = null; }
    } else {
      alvo = VIEW + '|e|' + seletor(e.target);
      rotulo = nomeView(VIEW) + ' · ' + textoDe(e.target);
    }
    terminaEscolha();
    abreComp(alvo, rotulo, e.clientX, e.clientY);
  }

  // ---------- escrever o comentário ----------
  let comp = null;
  function fechaComp() {
    if (comp) comp.remove();
    comp = null;
    if (marcaNova) { try { marcaNova.remove(); } catch (e) { /* já saiu */ } marcaNova = null; }
  }
  function abreComp(alvo, rotulo, x, y) {
    fechaComp();
    comp = document.createElement('div');
    comp.className = 'cmh-ui cmh-comp';
    comp.innerHTML = '<small>' + esc(rotulo) + '</small><textarea maxlength="2000" placeholder="Escreva o comentário (o que está errado, o que deveria ser)"></textarea>' +
      '<span class="cmh-erro"></span><div><button type="button" class="cmh-bt" data-a="cancela">Cancelar</button><button type="button" class="cmh-bt pri" data-a="salva">Comentar</button></div>';
    document.body.appendChild(comp);
    const w = comp.offsetWidth, h = comp.offsetHeight;
    comp.style.left = Math.max(8, Math.min(innerWidth - w - 8, x + 12)) + 'px';
    comp.style.top = Math.max(8, Math.min(innerHeight - h - 8, y + 12)) + 'px';
    const ta = comp.querySelector('textarea');
    ta.focus();
    comp.addEventListener('click', async ev => {
      const a = ev.target.dataset && ev.target.dataset.a;
      if (a === 'cancela') fechaComp();
      if (a !== 'salva') return;
      const txt = ta.value.trim();
      if (!txt) { ta.focus(); return; }
      ev.target.disabled = true;
      try {
        const id = await rpc('argos_homolog_comenta', Object.assign({}, auth(), { p_alvo: alvo, p_alvo_rotulo: rotulo, p_texto: txt, p_resposta_de: null }));
        fechaComp();
        foco = id;
        await carrega();
        abrePainel();
      } catch (e) { comp.querySelector('.cmh-erro').textContent = e.message; ev.target.disabled = false; }
    });
  }

  // ---------- painel ----------
  const quando = s => { const d = new Date(s); return isNaN(d) ? '' : d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); };
  const msgHtml = c => '<div class="cmh-msg"><b>' + esc(c.nome || c.login) + '</b><time>' + esc(quando(c.criado_em)) + '</time><p>' + esc(c.texto) + '</p></div>';
  function abrePainel() { pn.classList.add('on'); desenha(); }
  function fechaPainel() { pn.classList.remove('on'); }
  function abreThread(id) {
    foco = id;
    const t = lista.find(c => c.id === id);
    if (t && !daqui(t)) todas = true;
    if (t && t.resolvido) resolvidos = true;
    abrePainel();
  }
  function conta() {
    const abertas = raizes().filter(t => !t.resolvido && daqui(t)).length;
    const bi = fab.querySelector('i');
    bi.textContent = abertas;
    bi.hidden = !abertas;
  }
  function desenha() {
    conta();
    pinsTela();
    pinsMapa();
    if (!pn.classList.contains('on')) return;
    const s = ses.get();
    let h = '<div class="cmh-cab"><b>Comentários</b><small>homologação · ' + esc(nomeView(VIEW)) + '</small><button type="button" class="cmh-x" data-a="fecha" aria-label="Fechar">×</button></div><div class="cmh-corpo">';
    if (!s) {
      h += '<form class="cmh-lg" data-f="login"><p>Entre com seu login para comentar nesta versão de homologação.</p>' +
        '<input name="u" data-k="lu" placeholder="Login" autocomplete="username" autocapitalize="none" required>' +
        '<input name="s" data-k="ls" type="password" placeholder="Senha" autocomplete="current-password" required>' +
        '<span class="cmh-erro"></span><button class="cmh-bt pri">Entrar</button></form>';
    } else {
      h += '<div class="cmh-eu"><span>' + esc(s.nome) + '</span><button type="button" class="cmh-bt lk" data-a="sair">Sair</button></div>' +
        '<div class="cmh-barra"><button type="button" class="cmh-bt pri" data-a="novo">+ Novo comentário</button>' +
        '<select data-a="todas"><option value="0"' + (todas ? '' : ' selected') + '>Esta tela</option><option value="1"' + (todas ? ' selected' : '') + '>Todas as telas</option></select>' +
        '<label><input type="checkbox" data-a="resolvidos"' + (resolvidos ? ' checked' : '') + '>Resolvidos</label></div>';
      if (erroLista) h += '<p class="cmh-erro">' + esc(erroLista) + '</p>';
      const ts = raizes().filter(t => (todas || daqui(t)) && (resolvidos || !t.resolvido)).reverse();
      if (!ts.length) h += '<p class="cmh-vazio">Nenhum comentário ' + (todas ? '' : 'nesta tela ') + 'ainda. Use "+ Novo comentário" e clique no ponto que quer comentar.</p>';
      for (const t of ts) {
        const a = alvoDe(t);
        h += '<div class="cmh-th' + (t.resolvido ? ' res' : '') + (foco === t.id ? ' foco' : '') + '" data-id="' + t.id + '">' +
          '<div class="cmh-tt"><span class="cmh-n">' + t.n + '</span><span class="cmh-onde" title="' + esc(t.alvo_rotulo) + '">' + esc(t.alvo_rotulo || nomeView(a.view)) + '</span>' +
          (a.tipo !== 'g' ? '<button type="button" class="cmh-bt lk" data-a="ir">Ver</button>' : '') + '</div>' + msgHtml(t);
        const rs = respostas(t.id);
        if (rs.length) h += '<div class="cmh-resp">' + rs.map(msgHtml).join('') + '</div>';
        h += '<div class="cmh-ac"><button type="button" class="cmh-bt lk" data-a="resp">Responder</button>' +
          '<button type="button" class="cmh-bt lk" data-a="res">' + (t.resolvido ? 'Reabrir' : 'Resolver') + '</button></div>' +
          '<div class="cmh-nr" hidden><textarea data-k="r' + t.id + '" maxlength="2000" placeholder="Sua resposta"></textarea><span class="cmh-erro"></span>' +
          '<button type="button" class="cmh-bt pri" data-a="envia">Responder</button></div></div>';
      }
      if (admin) {
        h += '<details class="cmh-adm" data-k="adm"><summary>Senhas dos usuários (admin)</summary><form class="cmh-lg" data-f="senha">' +
          '<select name="u" data-k="au">' + usuarios.map(u => '<option value="' + esc(u.login) + '">' + esc(u.nome) + ' (' + esc(u.login) + ')' +
          (u.paginas.filter(p => p !== 'homolog').length ? ' · também em ' + esc(u.paginas.filter(p => p !== 'homolog').join(', ')) : '') + '</option>').join('') + '</select>' +
          '<input name="s1" data-k="a1" type="password" placeholder="Nova senha (mínimo 8)" autocomplete="new-password" required>' +
          '<input name="s2" data-k="a2" type="password" placeholder="Repita a nova senha" autocomplete="new-password" required>' +
          '<p>Quem também usa outra página do ARGOS (Programação, Escopo) passa a entrar lá com a senha nova.</p>' +
          '<span class="cmh-erro"></span><button class="cmh-bt pri">Definir senha</button></form></details>';
      }
    }
    const guarda = {}, rolagem = (pn.querySelector('.cmh-corpo') || {}).scrollTop || 0;
    pn.querySelectorAll('[data-k]').forEach(el => {
      if (el.tagName === 'DETAILS') guarda[el.dataset.k] = el.open;
      else if (!(el.closest('.cmh-nr') && el.closest('.cmh-nr').hidden)) guarda[el.dataset.k] = el.value;
    });
    const ativo = pn.contains(document.activeElement) && document.activeElement.dataset ? document.activeElement.dataset.k : null;
    pn.innerHTML = h + '</div>';
    pn.querySelectorAll('[data-k]').forEach(el => {
      const v = guarda[el.dataset.k];
      if (v === undefined) return;
      if (el.tagName === 'DETAILS') { el.open = v; return; }
      if (el.closest('.cmh-nr')) el.closest('.cmh-nr').hidden = false;
      if (v !== '') el.value = v;
    });
    if (ativo) {
      const el = pn.querySelector('[data-k="' + ativo + '"]');
      if (el) { el.focus(); try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) { /* lista de opções */ } }
    }
    const corpo = pn.querySelector('.cmh-corpo');
    if (corpo) corpo.scrollTop = rolagem;
    const f = pn.querySelector('.cmh-th.foco');
    if (f && foco !== focoMostrado) f.scrollIntoView({ block: 'nearest' });
    focoMostrado = foco;
  }
  pn.addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, er = f.querySelector('.cmh-erro'), bt = f.querySelector('button');
    er.textContent = '';
    bt.disabled = true;
    try {
      if (f.dataset.f === 'login') {
        const u = f.u.value.trim().toLowerCase();
        const r = ((await rpc('argos_homolog_entrar', { p_login: u, p_senha: f.s.value })) || [])[0];
        if (!r || !r.token) throw new Error('Login ou senha inválidos.');
        ses.set({ token: r.token, login: u, nome: r.nome, admin: !!r.admin });
        await veAdmin();
        await carrega();
        desenha();
      } else if (f.dataset.f === 'senha') {
        if (f.s1.value !== f.s2.value) throw new Error('As duas senhas não são iguais.');
        await rpc('argos_homolog_admin_senha', Object.assign({}, auth(), { p_usuario: f.u.value, p_nova: f.s1.value }));
        const quem = f.u.options[f.u.selectedIndex].text;
        f.reset();
        er.className = 'cmh-ok';
        er.textContent = 'Senha definida para ' + quem + '.';
      }
    } catch (x) { er.className = 'cmh-erro'; er.textContent = x.message; }
    bt.disabled = false;
  });
  pn.addEventListener('change', e => {
    const a = e.target.dataset && e.target.dataset.a;
    if (a === 'todas') { todas = e.target.value === '1'; desenha(); }
    if (a === 'resolvidos') { resolvidos = e.target.checked; desenha(); }
  });
  pn.addEventListener('click', async e => {
    const bt = e.target.closest('[data-a]');
    if (!bt || bt.tagName === 'SELECT' || bt.type === 'checkbox') return;
    const a = bt.dataset.a, th = bt.closest('.cmh-th'), id = th ? Number(th.dataset.id) : null;
    const t = id ? lista.find(c => c.id === id) : null;
    if (a === 'fecha') fechaPainel();
    else if (a === 'sair') {
      const a0 = auth();
      if (a0) rpc('argos_homolog_sair', a0).catch(() => { /* expira sozinho */ });
      ses.set(null); lista = []; admin = false; usuarios = []; desenha();
    }
    else if (a === 'novo') comecaEscolha();
    else if (a === 'resp') { const nr = th.querySelector('.cmh-nr'); nr.hidden = !nr.hidden; if (!nr.hidden) nr.querySelector('textarea').focus(); }
    else if (a === 'envia' && t) {
      const ta = th.querySelector('.cmh-nr textarea'), txt = ta.value.trim();
      if (!txt) return;
      bt.disabled = true;
      try {
        await rpc('argos_homolog_comenta', Object.assign({}, auth(), { p_alvo: t.alvo, p_alvo_rotulo: t.alvo_rotulo, p_texto: txt, p_resposta_de: t.id }));
        ta.value = '';
        th.querySelector('.cmh-nr').hidden = true;
        foco = t.id;
        await carrega();
      } catch (x) { th.querySelector('.cmh-nr .cmh-erro').textContent = x.message; bt.disabled = false; }
    } else if (a === 'res' && t) {
      bt.disabled = true;
      try {
        await rpc('argos_homolog_resolve', Object.assign({}, auth(), { p_id: t.id, p_resolvido: !t.resolvido }));
        foco = t.id;
        await carrega();
      } catch (x) { bt.disabled = false; avisoRapido(x.message); }
    } else if (a === 'ir' && t) ir(t);
  });
  async function veAdmin() {
    const s = ses.get();
    if (!s || !s.admin) { usuarios = []; admin = false; return; }
    try { usuarios = (await rpc('argos_homolog_admin_usuarios', auth())) || []; admin = true; }
    catch (e) { usuarios = []; admin = false; }
  }

  // ---------- ir até o ponto (nesta tela ou em outra) ----------
  function piscaEl(el) { el.classList.add('cmh-piscar'); setTimeout(() => el.classList.remove('cmh-piscar'), 2600); }
  function voaPara(a) {
    const M = mapaAtivo();
    const [la, lo, z] = a.dado.split(',').map(Number);
    if (!M || !isFinite(la)) return false;
    M.map.flyTo([la, lo], Math.max(isFinite(z) ? z : 15, 15), { duration: 1 });
    return true;
  }
  function ir(t) {
    const a = alvoDe(t);
    foco = t.id;
    if (a.tipo === 'm') {
      if (voaPara(a)) { if (innerWidth < 700) fechaPainel(); return; }
      if (VIEW === 'mapa') {
        let n = 0;
        const tenta = () => {
          if (voaPara(a)) return;
          const S = window.ARGOS_SATMAP;
          try { if (S && S.abre) S.abre(); } catch (e) { /* abre quando der */ }
          if (++n < 50) setTimeout(tenta, 400);
        };
        tenta();
        return;
      }
    }
    if (a.tipo === 'e' && a.view === VIEW) {
      let el = null;
      try { el = document.querySelector(a.dado); } catch (e) { el = null; }
      if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); piscaEl(el); if (innerWidth < 700) fechaPainel(); }
      else avisoRapido('Esse ponto não aparece agora nesta tela.');
      return;
    }
    let destino = a.tipo === 'm' ? 'mapa' : a.view, P = null;
    try { P = window.parent !== window && window.parent.ARGOS_SATMAP ? window.parent : null; } catch (e) { P = null; }
    if (P && destino === 'mapa') {
      try { P.ARGOS_SATMAP.fechaAl(); } catch (e) { /* já fechou */ }
      if (P.__cmhAbre) P.__cmhAbre(t.id);
      return;
    }
    try { sessionStorage.setItem(IR, String(t.id)); } catch (e) { /* sem armazenamento */ }
    if (destino.indexOf('al:') === 0) {
      const cod = destino.slice(3);
      const S = VIEW === 'mapa' ? window.ARGOS_SATMAP : P && P.ARGOS_SATMAP;
      if (S && S.abreAl && S.abreAl(cod) !== false) return;
      try { sessionStorage.setItem(IR + '-al', cod); } catch (e) { /* sem armazenamento */ }
      destino = 'mapa';
    }
    const mod = MODULO[destino] || destino;
    let topo = null;
    try { topo = window.top; if (!/\/central\//.test(topo.location.pathname)) topo = null; } catch (e) { topo = null; }
    if (topo) topo.location.hash = '#' + mod;
    else location.href = RAIZ + 'central/#' + mod;
  }
  // chegou de outra tela com um comentário para mostrar
  function pendente() {
    let id = null, cod = null;
    try { id = Number(sessionStorage.getItem(IR)) || null; cod = sessionStorage.getItem(IR + '-al'); } catch (e) { /* sem armazenamento */ }
    if (cod && VIEW === 'mapa') {
      const tenta = (n) => {
        const S = window.ARGOS_SATMAP;
        if (S && S.estado && S.estado() === 'on' && S.abreAl) { try { sessionStorage.removeItem(IR + '-al'); } catch (e) { /* */ } S.abreAl(cod); return; }
        try { if (S && S.abre) S.abre(); } catch (e) { /* abre quando der */ }
        if (n < 50) setTimeout(() => tenta(n + 1), 400);
      };
      tenta(0);
      return;
    }
    if (!id) return;
    const t = lista.find(c => c.id === id);
    if (!t) return;
    const a = alvoDe(t);
    const aqui = a.view === VIEW || (a.tipo === 'm' && (VIEW === 'mapa' || mapaAtivo()));
    if (!aqui) return;
    try { sessionStorage.removeItem(IR); } catch (e) { /* */ }
    abreThread(t.id);
    setTimeout(() => ir(t), 600);
  }

  // outra tela (a página do alimentador por cima do mapa) pede para mostrar um comentário daqui
  window.__cmhAbre = id => Promise.resolve(carrega()).then(() => {
    const t = lista.find(c => c.id === id);
    if (t) { abreThread(id); setTimeout(() => ir(t), 300); }
  });

  // ---------- começo ----------
  fab.addEventListener('click', () => { if (pn.classList.contains('on')) fechaPainel(); else { abrePainel(); if (auth()) carrega(); } });
  poe();
  addEventListener('storage', e => {
    if (e.key !== SK) return;
    if (auth()) veAdmin().then(carrega);
    else { lista = []; admin = false; usuarios = []; desenha(); }
  });
  if (auth()) { veAdmin().then(carrega); }
})();
