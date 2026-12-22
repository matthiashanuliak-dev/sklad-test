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

  // ---- diktovanie ----
  // hľadanie: skúsi slová (značka/produkt), potom zmes (značka + hláskovaný kód), potom čistý kód/EAN
  const smart = (t, list, retry) => {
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
  let active = null;   // druhý klik = koniec diktovania
  function listen(input, mode, btn) {
    if (active) { active.stop(); return; }
    const r = active = new SR(); r.lang = 'sk-SK'; r.continuous = mode !== 'text'; r.interimResults = false; r.maxAlternatives = 5;
    let heard = '', tm; const quiet = ms => { clearTimeout(tm); tm = setTimeout(() => r.stop(), ms); };   // ticho = koniec
    r.onresult = e => {
      heard = [...e.results].map(x => x[0].transcript.trim()).join(' ');
      const alts = [0, 1, 2, 3, 4].map(k => [...e.results].map(x => (x[k] || x[0]).transcript.trim()).join(' '));
      const exact = mode === 'smart' && alts.map(a => smart(a, items, true)).find(Boolean);   // ktorý z pokusov sedí na zoznam
      input.value = mode === 'smart' ? exact || smart(heard, items) : mode === 'text' ? heard.replace(/[.,!?]+$/, '') : mode === 'ean' ? toCode(heard).replace(/\D/g, '') : toCode(heard);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      quiet(mode === 'smart' && !heard.split(/\s+/).some(x => W[plain(x)] !== undefined || /\d/.test(x)) ? 2500 : 6000);   // názov = krátke ticho, kód = dlhšie
    };
    r.onerror = e => { if (e.error === 'not-allowed') alert('Povoľ mikrofón pre túto stránku.'); };
    r.onend = () => { clearTimeout(tm); active = null; btn.textContent = 'Diktovať'; if (mode === 'ean' && heard && !eanOk(input.value)) alert(`Počul som „${heard}“ – to nie je platný EAN. Skús znova.`); };
    btn.textContent = mode === 'text' ? 'Počúvam…' : 'Hotovo'; r.start(); quiet(6000);
  }
  const mic = (input, mode) => {
    if (!SR || !input || input.dataset.mic) return; input.dataset.mic = '1';
    const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Diktovať';
    b.onclick = e => { e.preventDefault(); listen(input, mode, b); };
    input.insertAdjacentElement('afterend', b);
  };
  $('#fm').closest('label').insertAdjacentHTML('afterend', '<label>EAN (čiarový kód)<input id="fe" inputmode="numeric"></label>');
  $('#save').addEventListener('click', () => { const v = $('#fe').value.trim(); if (v) curEan = v; }, true);
  $('#dlg').addEventListener('close', () => { $('#fe').value = ''; });
  $('#mic')?.remove();   // starý „Hlas“: ostáva len jedno tlačidlo
  [['#q','smart'], ['#fb','text'], ['#fm','code'], ['#fe','ean'], ['#fc','text'], ['#eb','text'], ['#em','code']].forEach(([s, m]) => mic($(s), m));
  if ($('#iv')) new MutationObserver(() => mic($('#ivq'), 'code')).observe($('#iv'), { childList: true });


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
    ['Ako diktovať kód?', 'Stlač Diktovať a povedz značku alebo produkt. Kód hovor po jednom znaku, čísla po číslici. Ak appka zle počuje písmená, nájde produkt podľa čísel a stlač Hotovo.'],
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
(() => {
  if (typeof Html5Qrcode === 'undefined') return;
  const gs1 = t => { const m = String(t).match(/01(\d{14})/); return m ? m[1].replace(/^0(?=\d{13}$)/, '') : t; };
  const findAll = t => {
    const c = gs1(t), dg = String(c).replace(/\D/g, ''), k = ak(c);
    return items.find(i => (dg.length >= 8 && (String(i.ean) === dg || String(i.amcislo) === dg)) || ak(i.model) === k || ak(i.amcislo) === k ||
      (k.length >= 5 && [i.kody, i.poznamka].some(v => v && ak(v).includes(k))));
  };
  const S = Html5Qrcode.prototype.start;
  Html5Qrcode.prototype.start = async function (cam, cfg, ok, err) {
    const r = await S.call(this, cam, cfg, t => { const h = findAll(t); return ok(h ? (h.ean || h.model) : gs1(t)); }, err);
    try {
      const tf = this.getRunningTrackCameraCapabilities().torchFeature(), box = document.querySelector('dialog[open]');
      if (tf?.isSupported() && box) {
        box.querySelector('.xtorch')?.remove();
        let on = false; const b = document.createElement('button');
        b.type = 'button'; b.className = 'sm xtorch'; b.textContent = 'Blesk';
        b.onclick = () => { on = !on; tf.apply(on); b.classList.toggle('on', on); };
        box.append(b);
      }
    } catch (e) {}
    return r;
  };
  new MutationObserver(() => {
    const tip = $('#tips .tip'); if (!tip || $('#xkq')) return;
    const m = tip.textContent.match(/^Neznámy kód (.+?)\./); if (!m) return;
    const code = gs1(m[1].trim());
    tip.insertAdjacentHTML('beforeend', '<div style="margin-top:.5rem"><input id="xkq" placeholder="Alebo priradiť k produktu (hľadaj model)…"><div id="xkl"></div></div>');
    $('#xkq').oninput = () => {
      const tk = norm($('#xkq').value).split(/\s+/).filter(Boolean);
      $('#xkl').innerHTML = tk.length ? items.filter(i => Number(i.archiv) !== 1 && tk.every(w => norm(`${i.znacka} ${i.model}`).includes(w))).slice(0, 5)
        .map(i => `<button type="button" class="sm" data-xk="${esc(i.id)}" style="margin:.25rem .25rem 0 0">+1 ${esc(i.znacka)} ${esc(i.model)}</button>`).join('') : '';
    };
    $('#xkl').onclick = e => {
      const it = items.find(x => x.id === e.target.dataset?.xk); if (!it) return;
      send({ action: 'edit', id: it.id, brand: it.znacka, model: it.model, category: it.kategoria, price: it.cena, note: it.poznamka, par: { kody: [it.kody, code].filter(Boolean).join(', ') } });
      send({ action: 'adjust', id: it.id, loc: $('#fl').value, delta: 1 });
      $('#dlg').close();
      if (window.skladToast) window.skladToast(`Kód ${esc(code)} priradený k ${esc(it.znacka)} ${esc(it.model)} (+1)`);
    };
  }).observe($('#tips'), { childList: true });
})();
