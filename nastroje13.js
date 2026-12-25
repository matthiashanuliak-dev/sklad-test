/* Sklad – dávka 13: diktovanie kódov, vyradenie produktu, Pomocník. Načítať po nastroje-all.js. */
(() => {
  // ---- dotykové zariadenia: ľahší vzhľad pre plynulé rolovanie (PC ostáva bez zmeny) ----
  document.head.insertAdjacentHTML('beforeend', `<style>@media (hover:none) and (pointer:coarse){
    *,*::before,*::after{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
    body::before{display:none!important}body{background-attachment:scroll!important}
    body.scrolled header,body.light.scrolled header{background:var(--bg)!important}
    .card{opacity:1!important;animation:none!important;transition:none!important;box-shadow:none!important}.card::after{display:none!important}
    button,input,select{box-shadow:none!important}
  }</style>`);
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const plain = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const W = { nula:'0', jeden:'1', jedna:'1', jedno:'1', dva:'2', dve:'2', tri:'3', styri:'4', pat:'5', sest:'6', sedem:'7', osem:'8', devat:'9',
    be:'B', ce:'C', de:'D', ef:'F', ge:'G', ha:'H', jot:'J', je:'J', ka:'K', el:'L', em:'M', en:'N', pe:'P', kve:'Q', er:'R', es:'S', te:'T', ve:'V', iks:'X', ypsilon:'Y', zet:'Z',
    pomlcka:'-', lomka:'/', bodka:'.', plus:'+', medzera:' ',
    adam:'A', bozena:'B', cyril:'C', david:'D', emil:'E', frantisek:'F', gustav:'G', helena:'H', ivan:'I', jozef:'J', karol:'K', ladislav:'L', maria:'M', norbert:'N', oto:'O', otto:'O', peter:'P', quido:'Q', rudolf:'R', stefan:'S', tomas:'T', urban:'U', vaclav:'V', walter:'W', xaver:'X', zuzana:'Z', zofia:'Z' };
  const toCode = t => String(t).trim().replace(/[.,!?]+$/, '').split(/\s+/).map(x => W[plain(x)] ?? plain(x).toUpperCase()).join('');
  const eanOk = s => { if (!/^(\d{8}|\d{12}|\d{13})$/.test(s)) return false; const d = [...s].map(Number), c = d.pop(); return (10 - d.reverse().reduce((a, x, i) => a + x * (i % 2 ? 1 : 3), 0) % 10) % 10 === c; };

  // ---- diktovanie: každé pole má svoj typ (hľadanie, značka, model, EAN, cena, telefón, dátum, poznámka) ----
  /*D*/const smart = (t, list, retry) => {   // hľadanie: slová, potom zmes (značka + hláskovaný kód), potom čistý kód/EAN
    const raw = t.replace(/[.,!?]+$/, '').trim(), words = raw.split(/\s+/), isW = x => W[plain(x)] !== undefined || /\d/.test(x);
    const mixed = words.reduce((a, x, i) => a + (i && !(isW(x) && isW(words[i - 1])) ? ' ' : '') + (isW(x) ? toCode(x) : x), '');
    const code = toCode(raw);
    if (/^\d{8,14}$/.test(code)) return code;
    const hay = list.map(i => plain(`${i.znacka} ${i.model} ${i.kategoria} ${i.ean || ''}`));
    const found = q => q && hay.some(h => plain(q).split(/\s+/).every(w => h.includes(w)));
    const hit = [mixed, raw, code].find(found);
    if (hit || retry) return hit || '';
    const run = (code.match(/\d{3,}/g) || []).sort((a, b) => b.length - a.length).find(found);   // písmená zle počuté: hľadaj podľa čísel
    return run || (words.every(isW) ? code : raw);
  };
  const NW = { nula: 0, jeden: 1, jedna: 1, jedno: 1, dva: 2, dve: 2, tri: 3, styri: 4, pat: 5, sest: 6, sedem: 7, osem: 8, devat: 9, desat: 10, jedenast: 11, dvanast: 12, trinast: 13, strnast: 14, patnast: 15, sestnast: 16, sedemnast: 17,
    osemnast: 18, devatnast: 19, dvadsat: 20, tridsat: 30, styridsat: 40, patdesiat: 50, sestdesiat: 60, sedemdesiat: 70, osemdesiat: 80, devatdesiat: 90, sto: 100, dvesto: 200, tristo: 300, styristo: 400, patsto: 500, seststo: 600, sedemsto: 700, osemsto: 800, devatsto: 900, tisic: 1000 };
  const NK = Object.keys(NW).sort((a, b) => b.length - a.length);
  const wordNum = tok => { let t = plain(tok), v = 0; if (!t) return null; while (t) { const k = NK.find(k => t.startsWith(k)); if (!k) return null; v += NW[k]; t = t.slice(k.length); } return v; };
  const lvl = v => v >= 100 ? 3 : v >= 20 ? 2 : v >= 10 ? 1 : 0;   // stovky, desiatky, násť, jednotky
  const numsOf = t => {   // čísla z hovoru: „19 euro 50“ → [19, 50]; „dvadsať päť“ → [25]; „devätnásť päťdesiat“ → [19, 50]
    const out = []; let grp = null, last = 0; const flush = () => { if (grp !== null) out.push(grp); grp = null; };
    String(t).replace(/€/g, ' eur ').split(/\s+/).filter(Boolean).map(x => x.replace(/\.$/, '')).forEach(x => {
      if (/^\d+([.,]\d+)?$/.test(x)) { flush(); out.push(Number(x.replace(',', '.'))); return; }
      const v = wordNum(x); if (v === null) { flush(); return; }
      if (v === 1000) { grp = grp && grp < 10 ? grp * 1000 : (grp || 0) + 1000; last = 3; return; }
      if (grp !== null && last !== 1 && lvl(v) < last) grp += v; else { flush(); grp = v; }
      last = lvl(v);
    });
    flush(); return out;
  };
  const price = t => { const n = numsOf(t); if (!n.length) return ''; const c = n.length > 1 && Number.isInteger(n[0]) && Number.isInteger(n[1]) && n[1] < 100 ? n[1] : null; return c === null ? String(n[0]) : `${n[0]}.${String(c).padStart(2, '0')}`; };
  const phoneOf = t => String(t).toLowerCase().split(/\s+/).map(x => /^plus$/i.test(plain(x)) ? '+' : /^[+\d()-]+$/.test(x) ? x : (/^\d$/.test(W[plain(x)] || '') ? W[plain(x)] : '')).join('').replace(/[^\d+]/g, '');
  const MON = [/januar/, /februar/, /mar/, /apri/, /maj/, /jun/, /jul/, /augus/, /septemb/, /oktob/, /novemb/, /decemb/];
  const dateOf = t => {
    const s = plain(t), now = new Date(), pad = n => String(n).padStart(2, '0'), iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, add = n => { const d = new Date(now); d.setDate(d.getDate() + n); return iso(d); };
    if (/pozajtra/.test(s)) return add(2); if (/zajtra/.test(s)) return add(1); if (/\bdnes/.test(s)) return add(0);
    if (/o dva tyzdne/.test(s)) return add(14); if (/o tyzden/.test(s)) return add(7);
    const m = MON.findIndex(r => r.test(s)), n = numsOf(t).filter(Number.isInteger), day = n.find(x => x >= 1 && x <= 31); if (m < 0 || !day) return '';
    const yr = n.find(x => x >= 2000); let d = new Date(yr || now.getFullYear(), m, day); if (!yr && d < new Date(now.getFullYear(), now.getMonth(), now.getDate())) d = new Date(now.getFullYear() + 1, m, day);
    return iso(d);
  };
  const pickFrom = (t, vals) => { const p = plain(t).trim(); return p.length < 2 ? '' : vals.find(v => plain(v) === p) || (p.length >= 3 && vals.find(v => plain(v).startsWith(p))) || ''; };
  const clean = t => String(t).replace(/[.,!?]+$/, '').trim();
  const KIND = { search: { single: 1 }, brand: { single: 1 }, cat: { single: 1 }, price: { single: 1 }, int: { single: 1 }, date: { single: 1 }, text: { single: 1 }, model: { wait: 2500 }, ean: { wait: 2500 }, phone: { wait: 2000 }, note: { wait: 2500 } };
  const conv = (type, heard, alts) => {
    if (type === 'search') return alts.map(a => smart(a, items, true)).find(Boolean) || smart(heard, items);
    if (type === 'brand') return pickFrom(heard, [...new Set(items.map(i => i.znacka))]) || heard.toUpperCase();
    if (type === 'cat') return pickFrom(heard, [...new Set(items.map(i => i.kategoria))]) || heard.toLowerCase();
    if (type === 'model') return toCode(heard);
    if (type === 'ean') return toCode(heard).replace(/\D/g, '');
    if (type === 'price') return price(heard);
    if (type === 'int') return String(numsOf(heard)[0] ?? '');
    if (type === 'phone') return phoneOf(heard);
    if (type === 'date') return dateOf(heard);
    return heard;   // text, note
  };/*DE*/
  let active = null;   // druhé ťuknutie diktovanie ukončí
  function listen(input, type, btn) {
    if (active) { active.stop(); return; }
    const K = KIND[type] || { single: 1 }, r = active = new SR(); r.lang = 'sk-SK'; r.interimResults = false; r.maxAlternatives = 5; r.continuous = !K.single;
    let heard = '', got = '', tm; const quiet = ms => { clearTimeout(tm); tm = setTimeout(() => r.stop(), ms); };
    r.onresult = e => {
      const all = [...e.results], alts = [0, 1, 2, 3, 4].map(k => clean(all.map(x => (x[k] || x[0]).transcript.trim()).join(' ')));
      heard = alts[0]; got = conv(type, heard, alts);
      if (got) { input.value = got; input.dispatchEvent(new Event('input', { bubbles: true })); }
      if (K.single || (type === 'ean' && eanOk(got))) r.stop(); else quiet(K.wait);   // jedna veta = hneď koniec; kód = krátke ticho
    };
    r.onerror = e => { if (e.error === 'not-allowed') alert('Povoľ mikrofón pre túto stránku.'); };
    r.onend = () => {
      clearTimeout(tm); active = null; btn.textContent = 'Diktovať';
      if (!heard) return;
      if (type === 'ean' && !eanOk(got)) alert(`Počul som „${heard}“ – to nie je platný EAN. Skús znova.`);
      else if (!got && type === 'date') alert(`Dátum som nerozumel: „${heard}“. Povedz napr. „27. januára“ alebo „zajtra“.`);
      else if (!got && (type === 'price' || type === 'int')) alert(`Číslo som nerozumel: „${heard}“.`);
    };
    btn.textContent = K.single ? 'Počúvam…' : 'Hotovo'; r.start(); quiet(7000);
  }
  const mic = (input, type) => {
    if (!SR || !input || input.dataset.mic) return; input.dataset.mic = '1';
    const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Diktovať';
    b.onclick = e => { e.preventDefault(); listen(input, type, b); };
    input.insertAdjacentElement('afterend', b);
  };
  $('#fm').closest('label').insertAdjacentHTML('afterend', '<label>EAN (čiarový kód)<input id="fe" inputmode="numeric"></label>');
  $('#save').addEventListener('click', () => { const v = $('#fe').value.trim(); if (v) curEan = v; }, true);
  $('#dlg').addEventListener('close', () => { $('#fe').value = ''; });
  $('#mic')?.remove();   // starý „Hlas“: ostáva len jedno tlačidlo
  const SPEC = [['#q', 'search'], ['#ivq', 'search'], ['#fb', 'brand'], ['#eb', 'brand'], ['#fm', 'model'], ['#em', 'model'], ['#fe', 'ean'], ['#fc', 'cat'], ['#ec', 'cat'], ['#fp', 'price'], ['#ep', 'price'], ['#mc', 'price'],
    ['#fq', 'int'], ['#rq', 'int'], ['#nqv', 'int'], ['#en', 'note'], ['#rn', 'text'], ['#rt', 'phone'], ['#ru', 'date']];
  const attach = () => SPEC.forEach(([s, t]) => mic($(s), t));
  attach(); ['#nd', '#md', '#nq', '#iv'].forEach(s => $(s) && new MutationObserver(attach).observe($(s), { childList: true }));   // okná, ktoré sa kreslia až pri otvorení


  // ---- telefón (do 700 px): menu v hlavičke a kompaktná karta ----
  /*C*/const phone = matchMedia('(max-width:700px)').matches;
  const compact = c => {
    const f = c.querySelector('.foot'); if (!phone || !f || c.dataset.x14) return; c.dataset.x14 = '1';
    c.querySelectorAll('.loc2').forEach(r => { const l = r.querySelector('.step[data-l]')?.dataset.l; if (['male', 'vstavane', 'rury'].includes(l) && r.querySelector('.n')?.textContent.trim() === '0') r.classList.add('zr'); });
    const rest = [...f.children].filter(b => !b.matches('[data-p=move],[data-a=edit]')); if (!rest.length) return;
    const m = document.createElement('div'); m.className = 'more'; m.hidden = true;
    if (c.querySelector('.zr')) m.insertAdjacentHTML('beforeend', '<button class="sm" data-z="locs">Všetky miesta</button>');
    rest.forEach(x => m.append(x)); f.insertAdjacentHTML('beforeend', '<button class="sm" data-z="more">Viac ▾</button>'); f.append(m);
  };/*E*/
  document.head.insertAdjacentHTML('beforeend', `<style>.more[hidden]{display:none!important}.more{display:flex;flex-wrap:wrap;gap:.5rem;width:100%}#mnu{display:none}
  @media (max-width:700px){
    #mnu{display:inline-flex;align-items:center;justify-content:center;order:5;flex:0 0 auto}
    .bar>*{order:6}header .logo{order:1;height:2.2rem}#q{order:2}#q+button{order:3}#add{order:4}.bar>.mn{order:10}
    body:not(.menu-open) .mn{display:none!important}body.menu-open header{position:static}
    header{padding:.4rem .5rem}.bar{gap:.4rem}.bar>button,.bar>input{min-height:2.6rem;font-size:.95rem}
    #sum div{padding:.35rem .6rem}#sum b{font-size:1.1rem}
    .loc,.loc2{padding:.2rem .75rem!important}.step{width:2.6rem;min-height:2.6rem}.n{height:2.6rem;min-width:2.8rem;font-size:1.3rem}
    .head{padding:.6rem .75rem}.model{font-size:1.15rem}.foot{padding:.4rem .75rem .6rem}.sm{min-height:2.4rem}
    .card:not(.all) .loc2.zr{display:none}}</style>`);
  const bar = $('header .bar'); bar.insertAdjacentHTML('beforeend', '<button id="mnu" type="button">Menu</button>');
  [$('#brand'), $('#sortsel'), $('#acct'), $('#tools'), bar.querySelector('[data-z=help]')].forEach(x => x && x.classList.add('mn'));
  const menu = open => { document.body.classList.toggle('menu-open', open); $('#mnu').textContent = open ? 'Zavrieť' : 'Menu'; if (open) scrollTo(0, 0); };
  $('#mnu').onclick = () => menu(!document.body.classList.contains('menu-open'));
  document.addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.closest('.mn') && document.body.classList.contains('menu-open')) setTimeout(() => menu(false), 0); });
  document.querySelectorAll('#list .card').forEach(compact);

  // ---- marža: predvolene z predajnej ceny (Amadeus); predvyplnená súčasná marža ----
  let mId = '';
  document.addEventListener('click', e => { const b = e.target.closest('[data-p=margin]'); if (b) mId = b.closest('.card')?.dataset.id || ''; }, true);
  if ($('#md')) new MutationObserver(() => {
    if (!$('#mt') || $('#md').dataset.m === $('#mt').outerHTML + mId) return;
    const it = items.find(i => i.id === mId), am = it && window.skladAm ? window.skladAm(it) : { cost: 0, sell: 0 }, own = am.sell || Number(String(it?.cena || '').replace(',', '.')) || 0;
    $('#mt').value = 'm'; $('#mt').dispatchEvent(new Event('change', { bubbles: true }));
    const dph = (Number(String($('#mv').value).replace(',', '.')) || 23) / 100, net = am.sell / (1 + dph);
    if (am.cost > 0 && net > 0) { $('#mp').value = (((net - am.cost) / net) * 100).toFixed(1).replace('.', ','); $('#mp').dispatchEvent(new Event('input', { bubbles: true })); }
    if (!$('#mpn')) $('#mp').insertAdjacentHTML('afterend', `<div id="mpn" class="src">${am.cost > 0 && net > 0 ? 'Predvyplnené: súčasná marža z predajnej ceny v Amadeuse.' : own ? 'Naša predajná cena: ' + own.toLocaleString('sk-SK', { minimumFractionDigits: 2 }) + ' €. Zadaj nákupnú cenu a uvidíš maržu.' : 'Produkt nemá predajnú cenu.'}</div>`);
    $('#md').dataset.m = $('#mt').outerHTML + mId;
  }).observe($('#md'), { childList: true });

  // ---- oprava značiek (jednorazový nástroj; vyžaduje Doplnok.gs v Apps Scripte) ----
  document.body.insertAdjacentHTML('beforeend', '<dialog id="bd"></dialog>');
  $('#acct').insertAdjacentHTML('beforeend', '<button data-bz="open">Opraviť značky</button>');
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-bz]'); if (!b) return; const a = b.dataset.bz, d = $('#bd');
    if (a === 'close') { d.close(); return; }
    d.innerHTML = '<p>Počítam…</p>'; if (!d.open) d.showModal();
    try {
      const j = await call({ action: 'brands', apply: a === 'apply' }), n = j.caseRows + j.moveCount;
      d.innerHTML = `<h2 style="margin:0">Oprava značiek</h2>${j.applied ? '<p class="pos"><b>Uložené.</b> Zoznam sa obnovuje.</p>' : ''}
        <p><b>Veľkosť písmen:</b> ${j.caseRows} produktov v ${j.caseGroups} značkách${j.caseTop.length ? '<br><small>' + j.caseTop.map(([k, c]) => esc(k) + ' (' + c + ')').join(', ') + '</small>' : ''}</p>
        <p><b>Zlá značka:</b> ${j.moveCount} produktov</p>
        <div class="list" style="max-height:35vh;overflow:auto;font-size:.85rem">${j.moves.map(m => `<div>${esc(m[0])} | ${esc(m[1])} → <b>${esc(m[2])} | ${esc(m[3])}</b></div>`).join('')}</div>
        <div class="row"><button data-bz="close">Zavrieť</button>${!j.applied && n ? '<button class="main" data-bz="apply">Uplatniť (' + n + ')</button>' : ''}</div>`;
      if (j.applied) load();
    } catch (err) { d.innerHTML = `<p class="zero">Chyba: ${esc(err.message)}</p><p>Treba nahrať Doplnok.gs a nové nasadenie.</p><div class="row"><button data-bz="close">Zavrieť</button></div>`; }
  });

  // ---- vyradenie (nič sa nemaže: značka v poznámke) ----
  const TAG = '[VYRADENÉ]', isOut = i => String(i.poznamka || '').includes(TAG);
  let gone = [];
  const g = got; got = function (j) { gone = (j.products || []).filter(isOut); j.products = (j.products || []).filter(i => !isOut(i)); return g.call(this, j); };
  const o = opt; opt = function (b) {
    const r = o.apply(this, arguments);
    const it = items.find(i => i.id === b.id); if (it && isOut(it)) { items = items.filter(i => i !== it); gone.push(it); render(); }
    return r;
  };
  const edit = (i, note) => send({ action: 'edit', id: i.id, brand: i.znacka, model: i.model, category: i.kategoria, price: i.cena, note });
  const restore = i => { gone = gone.filter(x => x !== i); return edit(i, String(i.poznamka).replace(TAG, '').trim()); };
  const s = send; send = function (b) {   // pridanie už vyradeného modelu ho najprv obnoví
    if (b.action === 'add') { const i = gone.find(x => ak(x.znacka + x.model) === ak(b.brand + b.model)); if (i) restore(i); }
    return s.apply(this, arguments);
  };
  const decorate = () => document.querySelectorAll('#list .card').forEach(c => {
    if (c.dataset.x13) return; c.dataset.x13 = '1';
    c.querySelector('.foot').insertAdjacentHTML('beforeend', '<button class="sm" data-z="out">Vyradiť</button>'); compact(c);
  });
  new MutationObserver(decorate).observe($('#list'), { childList: true }); decorate();

  // ---- Pomocník: postupy pre zamestnancov (doplň do zoznamu) ----
  const HELP = [
    ['Ako diktovať kód?', 'Stlač Diktovať a povedz značku, produkt alebo kód (po jednom znaku). Skončí samo. Ak zle počuje písmená, nájde produkt podľa čísel.'],
    ['Ako nájdem produkt?', 'Napíš alebo nadiktuj model, značku alebo EAN do hľadania.'],
    ['Prišiel nový tovar', 'Pridať produkt → naskenuj kód alebo odfoť štítok → vyber miesto → ulož.'],
    ['Nesedí počet kusov', 'Ťukni na číslo pri mieste a zadaj správny počet.'],
    ['Nesiem tovar zo skladu na predajňu', 'Na karte produktu: Presunúť → odkiaľ, kam, počet.'],
    ['Zákazník si chce tovar odložiť', 'Na karte produktu: Rezervácia → meno, telefón, dátum.'],
    ['Produkt už nepredávame', 'Na karte: Vyradiť. Vrátiť sa dá tu v Pomocníkovi, úplne dole.']
  ];
  document.body.insertAdjacentHTML('beforeend', '<dialog id="hp"></dialog>');
  const openHelp = () => {
    $('#hp').innerHTML = `<h2 style="margin:0">Pomocník</h2>${HELP.map(([q, a]) => `<details><summary><b>${esc(q)}</b></summary><p>${esc(a)}</p></details>`).join('')}
      <details><summary><b>Vyradené produkty (${gone.length})</b></summary>${gone.map(i => `<p>${esc(i.znacka)} ${esc(i.model)} <button class="sm" data-z="back" data-id="${esc(i.id)}">Vrátiť</button></p>`).join('')}</details>
      <div class="row"><button data-z="close">Zavrieť</button></div>`;
    if (!$('#hp').open) $('#hp').showModal();
  };
  $('#add').insertAdjacentHTML('afterend', '<button class="mn" data-z="help">Pomocník</button>');
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-z]'); if (!b) return; const a = b.dataset.z;
    if (a === 'help') openHelp();
    else if (a === 'more') { const m = b.closest('.foot').querySelector('.more'); m.hidden = !m.hidden; b.textContent = m.hidden ? 'Viac ▾' : 'Menej ▴'; }
    else if (a === 'locs') b.closest('.card').classList.toggle('all');
    else if (a === 'close') $('#hp').close();
    else if (a === 'back') { const i = gone.find(x => x.id === b.dataset.id); if (i) restore(i); $('#hp').close(); }
    else if (a === 'out') { const i = items.find(x => x.id === b.closest('.card').dataset.id); if (i && confirm(`Vyradiť ${i.znacka} ${i.model}?`)) edit(i, `${i.poznamka || ''} ${TAG}`.trim()); }
  });
})();
