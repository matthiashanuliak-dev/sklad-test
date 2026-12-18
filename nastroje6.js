/* Sklad – nástroje (dávka 6): viac miest, presun, kalkulačka marže, AI kódy z obalu.
   Načítať v index.html po hlavnom skripte. Vyžaduje nový Code.gs (5 miest, import s cenami, AI kódy).
   Používa globálne: got, opt, call, send, render, items, amadeus, ceny, esc, ak, $.
   Model: it.sklad = súčet všetkých skladov (aby súčty, filtre a porovnanie Amadeusu ostali správne);
   skutočné počty skladov sú v it.st {sklad, male, vstavane, rury}; predajňa ostáva it.predajna. */
(() => {
  const L = { sklad: 'Sklad', male: 'Malé spotrebiče – sklad', vstavane: 'Vstavané spotrebiče – sklad (dosky, digestory)', rury: 'Vstavané rúry – sklad' };
  const ST = Object.keys(L), ALL = { ...L, predajna: 'Predajňa' };
  const byId = id => items.find(i => i.id === id);
  const eur = n => n.toLocaleString('sk-SK', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  const pct = n => (n * 100).toLocaleString('sk-SK', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' %';
  document.head.insertAdjacentHTML('beforeend', `<style>
  .foot [data-a="mv"]{display:none}
  .loc2{padding:.3rem 1rem!important}.loc2 b{font-weight:600;font-size:.9rem}
  .loc2 .step{width:2.4rem;min-height:2.4rem;font-size:1.2rem}.loc2 .n{min-width:2.6rem;height:2.4rem;font-size:1.2rem}
  #md table,#pd table{width:100%;border-collapse:collapse;font-size:.9rem;margin:.5rem 0}
  #md th,#md td{padding:.35rem .4rem;border-bottom:1px solid var(--edge);text-align:left}
  #md .big{font-size:1.5rem;font-weight:800}#md .src{font-size:.8rem;color:var(--muted)}
  </style>`);
  document.body.insertAdjacentHTML('beforeend', '<dialog id="md"></dialog><dialog id="pd"></dialog>');
  const fl = $('#fl'); if (fl) ST.slice(1).forEach(k => fl.insertAdjacentHTML('beforeend', `<option value="${k}">${esc(L[k])}</option>`));

  // ---- Model údajov: it.sklad = súčet skladov, it.st = skutočné počty ----
  const sum = it => { it.sklad = ST.reduce((s, k) => s + it.st[k], 0); };
  const g0 = got;
  got = function (j) {
    (j.products || []).forEach(i => { i.st = {}; ST.forEach(k => { i.st[k] = Number(i[k]) || 0; }); sum(i); });
    return g0.apply(this, arguments);
  };
  const o0 = opt;
  opt = function (b) {
    const it = byId(b.id); if (!it || !it.st) return o0.apply(this, arguments);
    if (b.action === 'adjust' && ST.includes(b.loc)) {
      it.st[b.loc] = Math.max(0, it.st[b.loc] + b.delta); if (b.loc !== 'sklad') it[b.loc] = it.st[b.loc]; sum(it); render(); return;
    }
    if (b.action === 'move') {
      const from = b.from, to = b.to || (from === 'sklad' ? 'predajna' : 'sklad'), q = Math.max(1, parseInt(b.qty, 10) || 1);
      const get = k => ST.includes(k) ? it.st[k] : Number(it[k]);
      const add = (k, d) => { if (ST.includes(k)) { it.st[k] += d; if (k !== 'sklad') it[k] = it.st[k]; } else it[k] = Number(it[k]) + d; };
      if (from === to || get(from) < q) return;
      add(from, -q); add(to, q); sum(it); render(); return;
    }
    return o0.apply(this, arguments);
  };

  // ---- Karta: súčet skladov, riadky miest, tlačidlá Presunúť a Marža ----
  const row = (k, v) => `<div class="loc loc2"><b>${esc(L[k])}</b><button class="step" data-a="adj" data-l="${k}" data-d="-1" aria-label="Ubrať">−</button><span class="n">${v}</span><button class="step plus" data-a="adj" data-l="${k}" data-d="1" aria-label="Pridať">+</button></div>`;
  const decorate = () => document.querySelectorAll('#list .card').forEach(c => {
    if (c.dataset.x6) return; const i = byId(c.dataset.id); if (!i || !i.st) return; c.dataset.x6 = '1';
    const rows = c.querySelectorAll('.loc'), first = rows[0], last = rows[rows.length - 1];
    if (first) { first.querySelector('b').textContent = 'Sklady spolu'; first.querySelectorAll('.step').forEach(x => x.remove()); }
    if (last) last.insertAdjacentHTML('afterend', ST.map(k => row(k, i.st[k])).join(''));
    c.querySelector('.foot')?.insertAdjacentHTML('afterbegin', '<button class="sm" data-p="move">Presunúť</button><button class="sm" data-p="margin">Marža</button>');
  });
  new MutationObserver(decorate).observe($('#list'), { childList: true });
  decorate();

  // ---- Presun medzi miestami ----
  const have = (it, k) => ST.includes(k) ? it.st[k] : Number(it.predajna) || 0;
  function moveDlg(id) {
    const it = byId(id), keys = Object.keys(ALL), from0 = keys.find(k => have(it, k) > 0) || 'sklad';
    const opts = sel => keys.map(k => `<option value="${k}" ${k === sel ? 'selected' : ''}>${esc(ALL[k])} (${have(it, k)} ks)</option>`).join('');
    $('#pd').innerHTML = `<h2 style="margin:0">Presunúť</h2><p>${esc(it.znacka)} ${esc(it.model)}</p>
      <label>Odkiaľ<select id="pf">${opts(from0)}</select></label><label>Kam<select id="pt">${opts(from0 === 'predajna' ? 'sklad' : 'predajna')}</select></label>
      <label>Počet kusov<input id="pq" type="number" min="1" value="1"></label>
      <div class="row"><button data-p="x">Zavrieť</button><button class="main" data-p="go" data-id="${esc(id)}">Presunúť</button></div>`;
    $('#pd').showModal();
  }
  function moveGo(id) {
    const it = byId(id), from = $('#pf').value, to = $('#pt').value, q = Math.max(1, parseInt($('#pq').value, 10) || 1);
    if (from === to) { alert('Vyber rôzne miesta.'); return; }
    if (have(it, from) < q) { alert(`V mieste „${ALL[from]}" je len ${have(it, from)} ks.`); return; }
    $('#pd').close(); send({ action: 'move', id, from, to, qty: q });
  }

  // ---- Kalkulačka marže ----
  let amRef = null, amKeys = [];
  const amInfo = it => {   // nákupná a predajná cena z Amadeusu (riadok s najnovším pohybom)
    if (amRef !== amadeus) { amRef = amadeus; amKeys = amadeus.map(r => ak(r[0])); }
    const k = ak(it.model); let best = null;
    if (k.length >= 4) amadeus.forEach((r, n) => { if (amKeys[n].includes(k) && Number(r[3]) > 0 && (!best || String(r[2]) > String(best[2]))) best = r; });
    return best ? { cost: Number(best[3]), sell: Number(best[4]) || 0 } : { cost: 0, sell: 0 };
  };
  const lsn = (k, d) => { const v = Number(String(localStorage.getItem(k) || '').replace(',', '.')); return v > 0 ? v : d; };
  let mid = '', mam = { cost: 0, sell: 0 };
  function marginDlg(id) {
    const it = byId(id); mid = id; mam = amInfo(it);
    $('#md').innerHTML = `<h2 style="margin:0">Kalkulačka marže</h2><p>${esc(it.znacka)} ${esc(it.model)}</p>
      <label>Nákupná cena bez DPH (€)<input id="mc" inputmode="decimal" value="${mam.cost ? String(mam.cost).replace('.', ',') : ''}"></label>
      <div class="src">${mam.cost ? 'Predvyplnené z Amadeusu.' : 'V Amadeuse sa nenašla, zadaj ručne.'}</div>
      <label>DPH (%)<input id="mv" inputmode="decimal" value="${lsn('dph', 23)}"></label>
      <label>Cieľová % <select id="mt"><option value="p">prirážka z nákupnej ceny</option><option value="m">marža z predajnej ceny (bez DPH)</option></select></label>
      <label>Hodnota (%)<input id="mp" inputmode="decimal" value="${lsn('marza', 20)}"></label>
      <div id="mo"></div><div class="row"><button class="main" data-p="x2">Zavrieť</button></div>`;
    $('#md').showModal(); marginCalc();
  }
  const n = id => Number(String($(id).value).replace(/\s/g, '').replace(',', '.')) || 0;
  function marginCalc() {
    const it = byId(mid); if (!it) return;
    const cost = n('#mc'), dph = n('#mv') / 100, p = n('#mp') / 100, mode = $('#mt').value;
    try { localStorage.setItem('dph', n('#mv') || 23); localStorage.setItem('marza', n('#mp') || 20); } catch (e) {}
    if (!(cost > 0)) { $('#mo').innerHTML = '<p>Zadaj nákupnú cenu.</p>'; return; }
    const net = mode === 'p' ? cost * (1 + p) : (p < 1 ? cost / (1 - p) : 0), gross = net * (1 + dph);
    const refs = [['Predajná cena v Amadeuse', mam.sell], ['Heureka (medián)', Number(ceny[it.id]?.med) || 0], ['Cena v appke', Number(String(it.cena).replace(',', '.')) || 0]].filter(r => r[1] > 0);
    $('#mo').innerHTML = `<p>Pri ${pct(p)} ${mode === 'p' ? 'prirážke' : 'marži'}: <span class="big">${eur(gross)}</span> s DPH <span class="src">(${eur(net)} bez DPH)</span></p>
      <table><tr><th>Porovnanie (s DPH)</th><th>Cena</th><th>Prirážka</th><th>Marža</th></tr>${refs.map(([t, c]) => { const nn = c / (1 + dph); return `<tr><td>${t}</td><td>${eur(c)}</td><td>${pct((nn - cost) / cost)}</td><td>${pct((nn - cost) / nn)}</td></tr>`; }).join('') || '<tr><td colspan="4">Žiadna porovnávacia cena.</td></tr>'}</table>
      <div class="src">Prirážka = zisk z nákupnej ceny. Marža = zisk z predajnej ceny bez DPH.</div>`;
  }
  document.addEventListener('input', e => { if (['mc', 'mv', 'mp'].includes(e.target.id)) marginCalc(); });
  document.addEventListener('change', e => { if (e.target.id === 'mt') marginCalc(); });

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-p]'); if (!b) return; const a = b.dataset.p, id = b.closest('.card')?.dataset.id;
    if (a === 'move' && id) moveDlg(id); else if (a === 'margin' && id) marginDlg(id);
    else if (a === 'go') moveGo(b.dataset.id); else if (a === 'x') $('#pd').close(); else if (a === 'x2') $('#md').close();
  });

  // ---- AI kódy z obalu: pošli existujúce kategórie, zhoduj podľa všetkých kódov, ulož kódy do poznámky ----
  let pending = [], pendingT = 0;
  const findByCodes = list => {
    for (const c of list) {
      const k = ak(c), dg = String(c || '').replace(/\D/g, ''); if (k.length < 5) continue;
      const hit = items.find(i => ak(i.model) === k || (dg.length >= 8 && String(i.ean) === dg) || ak(i.poznamka).includes(k));
      if (hit) return hit;
    }
    return null;
  };
  const c0 = call;
  call = async function (body) {
    if (body && body.action === 'ai') body.cats = [...new Set(items.map(i => i.kategoria).filter(Boolean))].slice(0, 40);
    const j = await c0.apply(this, arguments);
    if (body && body.action === 'ai' && j.ai) {
      const ai = j.ai; pending = (Array.isArray(ai.codes) ? ai.codes : []).map(String).filter(x => ak(x).length >= 5); pendingT = Date.now();
      const hit = findByCodes([ai.model, ai.ean, ...pending]);
      if (hit) { ai.brand = hit.znacka; ai.model = hit.model; ai.category = hit.kategoria; ai.ean = hit.ean || ai.ean; pending = []; }
    }
    return j;
  };
  const s0 = send;
  send = function (b) {
    if (b && b.action === 'add' && pending.length && !b.note && Date.now() - pendingT < 120000) { b.note = 'Kódy: ' + pending.join('; '); pending = []; }
    return s0.apply(this, arguments);
  };
})();
