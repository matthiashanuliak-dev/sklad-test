/* RM Elektro – Sklad: všetky nástroje v jednom súbore (poradie je dôležité). V index.html stačí jeden riadok: <script src="nastroje-all.js"></script> */

/* ===== nastroje.js ===== */
/* Sklad – nástroje (dávka 1). Načíta sa po hlavnom skripte v index.html a používa jeho
   globálne: items, send, esc, ak, $, render. Nič v index.html nemení; len pridáva tlačidlá. */
(() => {
  const css = `
  #pr2{display:none}
  @page{margin:8mm}
  @media print{
    body.printing>*:not(#pr2){display:none!important}
    body.printing{background:#fff!important;padding:0!important}
    body.printing::before{display:none!important}
    body.printing #pr2{display:block}
    #pr2,#pr2 *{color:#000!important;background:none!important;box-shadow:none!important;font-family:Arial,sans-serif}
    #pr2 .tags{display:grid;grid-template-columns:repeat(2,90mm);gap:4mm;justify-content:center}
    #pr2 .t{position:relative;border:1px solid #000;border-radius:3mm;padding:4mm;height:55mm;overflow:hidden;break-inside:avoid}
    #pr2 .tb{font-size:10pt}
    #pr2 .tm{font-size:16pt;font-weight:800;line-height:1.1;overflow-wrap:anywhere}
    #pr2 .to{font-size:12pt;text-decoration:line-through;margin-top:1mm}
    #pr2 .tp{font-size:30pt;font-weight:900;position:absolute;left:4mm;bottom:3mm}
    #pr2 .td{font-size:12pt;font-weight:800;position:absolute;right:4mm;top:4mm}
    #pr2 .tq{position:absolute;right:4mm;bottom:4mm;width:20mm;height:20mm}
    #pr2 .tq svg{width:100%;height:100%}
    #pr2 table{width:100%;border-collapse:collapse;font-size:10pt}
    #pr2 th,#pr2 td{border:1px solid #000;padding:2mm;text-align:left}
    #pr2 thead{display:table-header-group}
    #pr2 tr{break-inside:avoid}
    #pr2 .slip{max-width:150mm;margin:0 auto;font-size:13pt;line-height:1.7}
    #pr2 .slip h1{font-size:20pt;margin:0 0 6mm}
    #pr2 .sig{margin-top:14mm;border-top:1px solid #000;width:70mm;font-size:10pt;padding-top:1mm}
  }
  #nd .list{max-height:50vh;overflow:auto;margin:.5rem 0;font-size:.95rem}
  #nd .list div{padding:.3rem 0;border-bottom:1px solid rgba(255,255,255,.12)}
  #nd .stack{display:grid;gap:.5rem;margin-top:.75rem}`;
  document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
  document.body.insertAdjacentHTML('beforeend', '<div id="pr2"></div><dialog id="nd"></dialog>');
  const qs = document.createElement('script'); qs.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js'; document.head.append(qs);
  const nd = $('#nd'), pr = $('#pr2');

  const money = v => { const n = Number(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return n > 0 ? n : 0; };
  const eur = n => n.toLocaleString('sk-SK', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  const qty = i => Number(i.sklad) + Number(i.predajna);
  const byId = id => items.find(i => i.id === id);
  const shown = () => window.skladAllShown ? window.skladAllShown() : [...document.querySelectorAll('#list .card')].map(c => byId(c.dataset.id)).filter(Boolean);   // všetky po filtri, nie len vykreslené
  const qr = t => { try { const q = qrcode(0, 'M'); q.addData(String(t)); q.make(); return q.createSvgTag({ cellSize: 2, margin: 0, scalable: true }); } catch (e) { return ''; } };
  const open = html => { nd.innerHTML = html + '<div class="row"><button data-n="x">Zavrieť</button></div>'; if (!nd.open) nd.showModal(); };
  const printHtml = html => { nd.close(); pr.innerHTML = html; document.body.classList.add('printing'); setTimeout(() => window.print(), 60); };
  addEventListener('afterprint', () => { document.body.classList.remove('printing'); pr.innerHTML = ''; });

  // ---- Cenovky (+ zľava) ----
  let tagIds = [];
  const tagHtml = (i, d) => {
    const p = money(i.cena), np = d ? Math.round(p * (100 - d)) / 100 : p;
    return `<div class="t"><div class="tb">${esc(i.znacka)} · ${esc(i.kategoria)}</div><div class="tm">${esc(i.model)}</div>` +
      (d ? `<div class="to">${eur(p)}</div><div class="td">−${d} %</div>` : '') +
      `<div class="tp">${eur(np)}</div><div class="tq">${qr(i.model)}</div></div>`;
  };
  function tagsDialog(ids) {
    tagIds = ids.filter(id => money(byId(id)?.cena) > 0);
    const skip = ids.length - tagIds.length;
    open(`<h2 style="margin:0">Cenovky</h2><p>${tagIds.length} produktov s cenou${skip ? `, ${skip} bez ceny sa preskočí` : ''}. Cena je pole „Orientačná cena" (z Heureky je to medián).</p>
      <label>Zľava v % (nepovinné)<input id="ndisc" inputmode="decimal" placeholder="napr. 10"></label>
      <div class="stack"><button class="main" data-n="tagprint" ${tagIds.length ? '' : 'disabled'}>Tlačiť cenovky</button></div>`);
  }

  // ---- Zoznam na objednanie ----
  const orderRows = t => items.filter(i => qty(i) <= t).sort((a, b) => (a.znacka + a.model).localeCompare(b.znacka + b.model, 'sk'));
  const orderLine = i => `${i.znacka} ${i.model} (${i.kategoria}) – skladom ${qty(i)} ks`;
  function orderDialog() {
    open(`<h2 style="margin:0">Na objednanie</h2><label>Skladom najviac (ks)<input id="ot" type="number" min="0" value="0"></label>
      <div class="list" id="ol"></div><div class="stack"><button data-n="ocopy">Kopírovať</button><button class="main" data-n="oprint">Tlačiť</button></div>`);
    fillOrder();
  }
  const orderT = () => Math.max(0, parseInt($('#ot').value, 10) || 0);
  const fillOrder = () => { const r = orderRows(orderT()); $('#ol').innerHTML = r.length ? r.map(i => `<div>${esc(orderLine(i))}</div>`).join('') : '<div>Nič také.</div>'; };

  // ---- Duplicity ----
  function dupDialog() {
    const k = items.map(i => ({ i, k: ak(i.model) })), pairs = [];
    for (let a = 0; a < k.length; a++) for (let b = a + 1; b < k.length; b++) {
      const x = k[a].k, y = k[b].k;
      if ((x.length >= 3 && x === y) || (x.length >= 5 && y.length >= 5 && (x.includes(y) || y.includes(x)))) pairs.push([k[a].i, k[b].i]);
    }
    const line = i => `${esc(i.znacka)} ${esc(i.model)} (${qty(i)} ks)`;
    open(`<h2 style="margin:0">Možné duplicity</h2><p>Podobné modely. Nič sa nespája automaticky: oprav cez „Upraviť" pri produkte.</p>
      <div class="list">${pairs.length ? pairs.slice(0, 60).map(([a, b]) => `<div>${line(a)} ≈ ${line(b)}</div>`).join('') + (pairs.length > 60 ? `<div>… a ďalších ${pairs.length - 60}</div>` : '') : '<div>Žiadne nenájdené.</div>'}</div>`);
  }

  // ---- Export a záloha ----
  const raw = () => window.skladRawProducts ? window.skladRawProducts() : items;
  const stamp = () => new Date().toISOString().slice(0, 10);
  const dl = (name, text, type) => { const u = URL.createObjectURL(new Blob([text], { type })), a = document.createElement('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000); };
  const XC = [['id', 'id'], ['znacka', 'Značka'], ['model', 'Model'], ['kategoria', 'Druh'], ['sklad', 'Sklad'], ['predajna', 'Predajňa'], ['male', 'Malé spotrebiče'], ['vstavane', 'Vstavané spotrebiče'], ['rury', 'Vstavané rúry'],
    ['amadeus', 'Amadeus ks'], ['amnakup', 'Nákupná cena'], ['amcena', 'Predajná cena'], ['cena', 'Cena v appke'], ['ean', 'EAN'], ['amcislo', 'Číslo Amadeus'], ['amdatum', 'Posledný pohyb'], ['archiv', 'Archív'], ['poznamka', 'Poznámka'],
    ['energ', 'Energ. trieda'], ['kapacita', 'Kapacita'], ['rozmery', 'Rozmery'], ['hlucnost', 'Hlučnosť'], ['farba', 'Farba'], ['typinst', 'Inštalácia'], ['kody', 'Alternatívne kódy'], ['eprel', 'EPREL'], ['parzdroj', 'Zdroj parametrov']];
  const NUMC = ['amnakup', 'amcena', 'cena'];
  const cc = (k, v) => { let s = v === undefined || v === null ? '' : String(v); if (NUMC.includes(k) && s !== '' && !isNaN(Number(s))) s = s.replace('.', ','); return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const exportCsv = () => { const r = raw(); dl(`sklad-${stamp()}.csv`, '\ufeff' + [XC.map(c => c[1]).join(';')].concat(r.map(i => XC.map(c => cc(c[0], i[c[0]])).join(';'))).join('\r\n'), 'text/csv;charset=utf-8'); };
  const exportJson = () => { const r = raw(); dl(`sklad-zaloha-${stamp()}.json`, JSON.stringify({ exportovane: new Date().toISOString(), kto: who, pocet: r.length, produkty: r }), 'application/json'); };

  // ---- Tlač inventúry ----
  function inventoryPrint() {
    const r = shown();
    if (!r.length) { alert('Nič na tlač.'); return; }
    printHtml(`<h2>Inventúra – ${new Date().toLocaleDateString('sk-SK')} (${r.length} produktov)</h2><table><thead><tr><th>Značka</th><th>Model</th><th>Druh</th><th>Sklad</th><th>Predajňa</th><th>Napočítané</th></tr></thead><tbody>` +
      r.map(i => `<tr><td>${esc(i.znacka)}</td><td>${esc(i.model)}</td><td>${esc(i.kategoria)}</td><td>${esc(i.sklad)}</td><td>${esc(i.predajna)}</td><td></td></tr>`).join('') + '</tbody></table>');
  }

  // ---- Rezervácia ----
  let resId = '';
  function resDialog(id) {
    const i = byId(id); if (!i) return; resId = id;
    open(`<h2 style="margin:0">Rezervácia</h2><p>${esc(i.znacka)} ${esc(i.model)}</p>
      <label>Meno zákazníka<input id="rn"></label><label>Telefón<input id="rt" inputmode="tel"></label>
      <label>Rezervované do<input id="ru" type="date"></label><label>Počet kusov<input id="rq" type="number" min="1" value="1"></label>
      <p>Uloží sa do poznámky produktu (stav skladu sa nemení) a vytlačí sa lístok.</p>
      <div class="stack"><button class="main" data-n="resgo">Uložiť a tlačiť</button></div>`);
  }
  function resGo() {
    const i = byId(resId), n = $('#rn').value.trim(), t = $('#rt').value.trim(), u = $('#ru').value, q = Math.max(1, parseInt($('#rq').value, 10) || 1);
    if (!n) { alert('Zadaj meno zákazníka.'); return; }
    const until = u ? new Date(u).toLocaleDateString('sk-SK') : '';
    const note = `REZERVÁCIA: ${n}${t ? ', ' + t : ''}, ${q} ks${until ? ', do ' + until : ''}`;
    send({ action: 'edit', id: i.id, brand: i.znacka, model: i.model, category: i.kategoria, price: i.cena, note: i.poznamka ? i.poznamka + ' | ' + note : note });
    printHtml(`<div class="slip"><h1>Rezervácia tovaru</h1><div>Produkt: <b>${esc(i.znacka)} ${esc(i.model)}</b></div><div>Počet: <b>${q} ks</b></div>
      <div>Zákazník: <b>${esc(n)}</b>${t ? ' · ' + esc(t) : ''}</div>${until ? `<div>Rezervované do: <b>${esc(until)}</b></div>` : ''}
      ${money(i.cena) ? `<div>Orientačná cena: <b>${eur(money(i.cena))}</b></div>` : ''}<div>Vystavené: ${new Date().toLocaleDateString('sk-SK')}</div><div class="sig">Podpis</div></div>`);
  }

  // ---- Tlačidlá a obsluha ----
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-n]'); if (!b) return;
    const a = b.dataset.n, id = b.closest('.card')?.dataset.id;
    if (a === 'x') nd.close();
    else if (a === 'tools') open(`<h2 style="margin:0">Nástroje</h2><div class="stack"><button data-n="tags">Cenovky zobrazených produktov</button><button data-n="order">Zoznam na objednanie</button><button data-n="dups">Možné duplicity</button><button data-n="inv">Tlač inventúry (zobrazené)</button><button data-n="csv">Export do Excelu (CSV)</button><button data-n="json">Záloha (JSON)</button></div>`);
    else if (a === 'tags') tagsDialog(shown().map(i => i.id));
    else if (a === 'tag1') tagsDialog([id]);
    else if (a === 'tagprint') { const d = Math.min(99, Math.max(0, Number(String($('#ndisc').value).replace(',', '.')) || 0)); printHtml(`<div class="tags">${tagIds.map(x => tagHtml(byId(x), d)).join('')}</div>`); }
    else if (a === 'order') orderDialog();
    else if (a === 'ocopy') navigator.clipboard?.writeText(orderRows(orderT()).map(orderLine).join('\n'));
    else if (a === 'oprint') printHtml('<h2>Na objednanie – ' + new Date().toLocaleDateString('sk-SK') + '</h2><table><tbody>' + orderRows(orderT()).map(i => `<tr><td>${esc(i.znacka)}</td><td>${esc(i.model)}</td><td>${esc(i.kategoria)}</td><td>${qty(i)} ks</td></tr>`).join('') + '</tbody></table>');
    else if (a === 'dups') dupDialog();
    else if (a === 'inv') inventoryPrint();
    else if (a === 'csv') { nd.close(); exportCsv(); } else if (a === 'json') { nd.close(); exportJson(); }
    else if (a === 'res') resDialog(id);
    else if (a === 'resgo') resGo();
  });
  document.addEventListener('input', e => { if (e.target.id === 'ot') fillOrder(); });

  $('#add').insertAdjacentHTML('afterend', '<button id="tools" data-n="tools">Nástroje</button>');
  const decorate = () => document.querySelectorAll('#list .card').forEach(c => {
    const i = byId(c.dataset.id); if (!i || c.dataset.x) return; c.dataset.x = '1';
    if (i.poznamka) c.querySelector('.head').insertAdjacentHTML('beforeend', `<div class="meta">Poznámka: ${esc(i.poznamka)}</div>`);
    c.querySelector('.foot').insertAdjacentHTML('afterbegin', '<button class="sm" data-n="tag1">Cenovka</button><button class="sm" data-n="res">Rezervácia</button>');
  });
  new MutationObserver(decorate).observe($('#list'), { childList: true });   // karty sa prekresľujú aj mimo render() (hľadanie, filtre)
  decorate();
})();

/* ===== nastroje2.js ===== */
/* Sklad – nástroje (dávka 2): hlasové hľadanie, porovnanie, „Späť" pri − a +.
   Načítať v index.html po hlavnom skripte (nezávisí od nastroje.js). Používa: items, ceny, send, esc, $, render. */
(() => {
  document.head.insertAdjacentHTML('beforeend', `<style>
  #mic.on{background:var(--blue-hi);color:#0a1030;border-color:var(--blue-hi)}
  #cd table{width:100%;border-collapse:collapse;font-size:.9rem}
  #cd th,#cd td{padding:.4rem .5rem;border-bottom:1px solid rgba(255,255,255,.14);text-align:left;vertical-align:top}
  #cd th{color:var(--muted);font-weight:700;white-space:nowrap}
  #cd .wide{overflow-x:auto;margin:.5rem 0}
  #cd .best{color:var(--ok);font-weight:800}#cd .pm{margin:.5rem 0;padding:.5rem .6rem;border:1px solid var(--edge);border-radius:12px}#cd .pl{color:var(--ok)}#cd .mn{color:var(--red)}#cd .src{font-size:.8rem;color:var(--muted)}#cd{width:min(52rem,98vw)}
  button.sm.cmp.on{background:var(--blue-hi);color:#0a1030;border-color:var(--blue-hi)}
  </style>`);
  document.body.insertAdjacentHTML('beforeend', '<dialog id="cd"></dialog>');
  const cd = $('#cd'), byId = id => items.find(i => i.id === id);
  const qty = i => Number(i.sklad) + Number(i.predajna);

  // ---- Hlasové vyhľadávanie (len prehliadače s Web Speech API; na telefóne s Chrome) ----
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SR) {
    $('#q').insertAdjacentHTML('afterend', '<button id="mic" type="button" aria-label="Hľadať hlasom">Hlas</button>');
    $('#mic').onclick = () => {
      const m = $('#mic'), r = new SR(); r.lang = 'sk-SK'; r.interimResults = false; r.maxAlternatives = 1;
      r.onresult = e => { $('#q').value = e.results[0][0].transcript.replace(/[.,!?]+$/, ''); $('#q').dispatchEvent(new Event('input')); };
      r.onerror = e => { m.classList.remove('on'); if (e.error === 'not-allowed') alert('Povoľ mikrofón pre túto stránku v prehliadači.'); };
      r.onend = () => m.classList.remove('on');
      m.classList.add('on'); try { r.start(); } catch (e) { m.classList.remove('on'); }
    };
  }

  // ---- Porovnanie (2 až 3 produkty) ----
  const sel = new Set();
  const cmpBtn = () => {
    let b = $('#cmpgo');
    if (sel.size < 2) { b?.remove(); return; }
    if (!b) { $('#add').insertAdjacentHTML('afterend', '<button id="cmpgo" data-c="go"></button>'); b = $('#cmpgo'); }
    b.textContent = `Porovnať (${sel.size})`;
  };
  const num = x => { const m = String(x || '').replace(',', '.').match(/\d+(\.\d+)?/); return m ? Number(m[0]) : 0; };
  const price = i => Number(i.amcena) || num(i.cena);
  const ENR = ['A+++', 'A++', 'A+', 'A', 'B', 'C', 'D', 'E', 'F', 'G'];
  const enr = i => { const n = ENR.indexOf(String(i.energ || '').trim().toUpperCase()); return n < 0 ? null : n; };
  const dims = i => (String(i.rozmery || '').replace(',', '.').match(/\d+(\.\d+)?/g) || []).map(Number);
  const eur = n => n.toLocaleString('sk-SK', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  const hk = id => { const c = ceny[id]; return c ? `${eur(Number(c.min))} – ${eur(Number(c.max))}, medián ${eur(Number(c.med))} (${esc(c.n)} ponúk, ${new Date(c.at).toLocaleDateString('sk-SK')})` : '—'; };
  const bestSet = (vals, mode) => { const v = vals.filter(x => x !== null); if (v.length < 2) return new Set(); const t = mode === 'min' ? Math.min(...v) : Math.max(...v); if (v.every(x => x === t)) return new Set(); return new Set(vals.map((x, k) => x === t ? k : -1).filter(k => k >= 0)); };
  function compare() {
    const r = [...sel].map(byId).filter(Boolean);
    const P = r.map(i => price(i) || null), K = r.map(i => num(i.kapacita) || null), H = r.map(i => num(i.hlucnost) || null), E = r.map(enr), W = r.map(i => dims(i)[0] || null);
    const bP = bestSet(P, 'min'), bK = bestSet(K, 'max'), bH = bestSet(H, 'min'), bE = bestSet(E, 'min'), bW = bestSet(W, 'min');
    const wP = bestSet(P, 'max'), wK = bestSet(K, 'min'), wH = bestSet(H, 'max'), wE = bestSet(E, 'max'), wW = bestSet(W, 'max');
    const vs = i => { const m = Number(ceny[i.id] && ceny[i.id].med) || 0, p = price(i); return m && p ? p / m - 1 : null; };
    const pm = d => d === null ? '—' : `${d > 0 ? '+' : ''}${(d * 100).toFixed(0)} %`;
    const row = (l, f) => `<tr><th>${l}</th>${r.map((i, k) => `<td>${f(i, k)}</td>`).join('')}</tr>`;
    const cell = (set, k, t) => set.has(k) ? `<b class="best">${t}</b>` : t;
    const verdict = r.map((i, k) => {   // plusy a mínusy z čísel v kartách (nie od AI)
      const plus = [], minus = [], d = vs(i), tot = Number(i.sklad) + Number(i.predajna);
      if (bP.has(k)) plus.push(`najnižšia cena (${eur(P[k])})`); if (wP.has(k)) minus.push(`najvyššia cena (${eur(P[k])})`);
      if (d !== null && d <= -0.03) plus.push(`pod mediánom Heureky (${pm(d)})`); if (d !== null && d >= 0.03) minus.push(`nad mediánom Heureky (${pm(d)})`);
      if (bK.has(k)) plus.push(`najväčšia kapacita (${i.kapacita})`); if (wK.has(k)) minus.push(`najmenšia kapacita (${i.kapacita})`);
      if (bH.has(k)) plus.push(`najtichší (${i.hlucnost})`); if (wH.has(k)) minus.push(`najhlučnejší (${i.hlucnost})`);
      if (bE.has(k)) plus.push(`najlepšia energ. trieda (${i.energ})`); if (wE.has(k)) minus.push(`najhoršia energ. trieda (${i.energ})`);
      if (bW.has(k)) plus.push(`najužší (${W[k]} cm)`); if (wW.has(k)) minus.push(`najširší (${W[k]} cm)`);
      if (tot > 0) plus.push(`skladom ${tot} ks`); else minus.push('nie je skladom');
      return `<div class="pm"><b>${esc(i.znacka)} ${esc(i.model)}</b>${plus.map(x => `<div class="pl">+ ${esc(x)}</div>`).join('')}${minus.map(x => `<div class="mn">− ${esc(x)}</div>`).join('')}${/AI/.test(i.parzdroj || '') ? '<div class="src">Parametre sú od AI, treba ich overiť.</div>' : ''}</div>`;
    }).join('');
    cd.innerHTML = `<h2 style="margin:0">Porovnanie</h2><div class="wide"><table>
      ${row('Značka', i => esc(i.znacka))}${row('Model', i => '<b>' + esc(i.model) + '</b>')}${row('Druh', i => esc(i.kategoria))}
      ${row('Naša cena', (i, k) => P[k] ? cell(bP, k, eur(P[k])) : '—')}${row('Heureka', i => hk(i.id))}${row('Oproti Heureke', i => pm(vs(i)))}
      ${row('Energ. trieda', (i, k) => i.energ ? cell(bE, k, esc(i.energ)) : '—')}${row('Kapacita', (i, k) => i.kapacita ? cell(bK, k, esc(i.kapacita)) : '—')}
      ${row('Rozmery', (i, k) => i.rozmery ? cell(bW, k, esc(i.rozmery)) : '—')}${row('Hlučnosť', (i, k) => i.hlucnost ? cell(bH, k, esc(i.hlucnost)) : '—')}
      ${row('Farba', i => esc(i.farba || '—'))}${row('Inštalácia', i => esc(i.typinst || '—'))}
      ${row('Skladom spolu', i => Number(i.sklad) + Number(i.predajna))}${row('Predajňa', i => esc(i.predajna))}${row('Poznámka', i => esc(i.poznamka || '—'))}
      </table></div><h3 style="margin:.75rem 0 0">Plusy a mínusy</h3><div class="src">Vypočítané z čísel v kartách (nie od AI). Chýbajúce parametre sa nepočítajú.</div>${verdict}
      <div class="row"><button data-c="clear">Zrušiť výber</button><button class="main" data-c="close">Zavrieť</button></div>`;
    cd.showModal();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-c]'); if (!b) return;
    const a = b.dataset.c, id = b.closest('.card')?.dataset.id;
    if (a === 'toggle' && id) {
      if (sel.has(id)) sel.delete(id); else if (sel.size < 3) sel.add(id); else { alert('Porovnať sa dá najviac 3 produkty.'); return; }
      b.classList.toggle('on', sel.has(id)); cmpBtn();
    } else if (a === 'go') compare();
    else if (a === 'clear') { sel.clear(); cd.close(); cmpBtn(); render(); }
    else if (a === 'close') cd.close();
  });

  // ---- „Späť" pri − a + (capture: zistí počet ešte pred zmenou) ----
  let prev = null;
  document.addEventListener('click', e => {
    const b = e.target.closest('button[data-a="adj"]'); if (!b) return;
    const id = b.closest('.card')?.dataset.id, it = byId(id); if (!it) return;
    const loc = b.dataset.l, before = Number(it[loc]), after = Math.max(0, before + Number(b.dataset.d));
    prev = { id, loc, undo: before - after, txt: `${it.znacka} ${it.model}: ${loc === 'sklad' ? 'sklad' : 'predajňa'} ${before} → ${after}` };
    if (!prev.undo) { prev = null; return; }
    setTimeout(() => {
      const t = $('#toast'); t.hidden = false;
      t.innerHTML = `${esc(prev.txt)} <button id="undo2">Späť</button>`;
      const p = prev;
      $('#undo2').onclick = () => { t.hidden = true; send({ action: 'adjust', id: p.id, loc: p.loc, delta: p.undo }); };
      clearTimeout(window.tt); window.tt = setTimeout(() => { t.hidden = true; }, 8000);
    }, 0);
  }, true);

  const decorate = () => document.querySelectorAll('#list .card').forEach(c => {
    if (c.dataset.c2) return; c.dataset.c2 = '1';
    c.querySelector('.foot').insertAdjacentHTML('afterbegin', `<button class="sm cmp ${sel.has(c.dataset.id) ? 'on' : ''}" data-c="toggle">Porovnať</button>`);
  });
  new MutationObserver(decorate).observe($('#list'), { childList: true });   // karty sa prekresľujú aj mimo render() (hľadanie, filtre)
  decorate();
})();

/* ===== nastroje3.js ===== */
/* Sklad – nástroje (dávka 3): import Amadeusu (pôvodný export bez úprav) a riadky Amadeus na karte.
   Vyžaduje nový Code.gs (akcia amimport). Používa: parseCSV, norm, call, got, who, items, esc, $. */
(() => {
  const CUT = '2024-01-01';   // posielame položky so zásobou alebo s pohybom od tohto dňa (zvyšok je pre appku nepodstatný)
  const INTRO = 'Vyber súbor <b>ZASOBY_SKLADU_AMADEUS.CSV</b> (export Stavu zásob z Amadeusu, bez úprav). Produkty sa pridajú do zoznamu, počty z Amadeusu sa uložia zvlášť a predaje z pokladne sa odpíšu zo skladu.';
  const dec = buf => { try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { return new TextDecoder('windows-1250').decode(buf); } };
  const iso = s => { const m = String(s || '').trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; };
  const num = x => Number(String(x || '').replace(/\s/g, '').replace(',', '.')) || 0;
  let pending = [];
  if (!$('#idlg p')) $('#idlg h2').insertAdjacentHTML('afterend', '<p></p>');   // odsek s popisom
  const intro = () => { $('#idlg p').innerHTML = INTRO; pending = []; };
  intro(); $('#imap').hidden = true;
  $('#imp').addEventListener('click', intro);

  $('#ifile').onchange = async e => {
    const f = e.target.files[0]; pending = []; $('#igo').hidden = true; if (!f) return;
    const rows = parseCSV(dec(await f.arrayBuffer())); if (!rows.length) return;
    const H = rows[0].map(h => norm(h).trim()), col = re => H.findIndex(h => re.test(h));
    const c = { cis: col(/^cislo/), nam: col(/^nazov/), qty: col(/^mnozstvo|^pocet/), nak: col(/^sklad\.?\s*cena|^nakup/), pre: col(/^p\.?\s*cena|^predaj/), pri: col(/^pos\.?\s*prijem/), vyd: col(/^pos\.?\s*vydaj/) };
    if (c.cis < 0 || c.nam < 0 || c.qty < 0) { alert('V súbore chýba stĺpec ČÍSLO TOVARU, NÁZOV TOVARU alebo MNOŽSTVO. Použi pôvodný export z Amadeusu.'); return; }
    pending = rows.slice(1).map(r => [String(r[c.cis] || '').trim(), String(r[c.nam] || '').trim(), num(r[c.qty]), c.nak < 0 ? 0 : num(r[c.nak]), c.pre < 0 ? 0 : num(r[c.pre]), [iso(r[c.pri]), iso(r[c.vyd])].sort().pop()])
      .filter(r => r[0] && r[1] && (r[2] > 0 || r[5] >= CUT));
    $('#idlg p').innerHTML = `Nájdených ${rows.length - 1} riadkov, odošle sa <b>${pending.length}</b> (so zásobou alebo s pohybom od ${CUT.slice(0, 4)}). Hlavný zoznam: zásoba nad 0 ks a pohyb od roku 2022; ostatné ide do Archívu.`;
    $('#igo').hidden = !pending.length;
  };
  $('#igo').onclick = async () => {
    if (!pending.length || !confirm(`Importovať ${pending.length} položiek z Amadeusu? Trvá to asi minútu. Predaje sa odpíšu zo skladu.`)) return;
    const b = $('#igo'); b.disabled = true; b.textContent = 'Importujem…';
    try { const j = await call({ action: 'amimport', rows: pending, cutoff: '2022-01-01', who }); got(j); $('#idlg').close(); if (window.skladToast) window.skladToast('Import z Amadeusu hotový.'); }
    catch (err) { alert('Import zlyhal: ' + err.message); }
    finally { b.disabled = false; b.textContent = 'Nahrať'; }
  };

  // ---- Karta: archív, treba rozmiestniť, posledný pohyb ----
  const OLD_YEARS = 3;
  const decorate = () => document.querySelectorAll('#list .card').forEach(c => {
    if (c.dataset.x3) return; const i = items.find(x => x.id === c.dataset.id); if (!i || !i.amcislo) return; c.dataset.x3 = '1';
    const tot = Number(i.sklad) + Number(i.predajna), gap = (Number(i.amadeus) || 0) - tot, d = i.amdatum, old = d && (Date.now() - new Date(d)) / 31557600000 > OLD_YEARS;
    c.querySelector('.head').insertAdjacentHTML('beforeend',
      (Number(i.archiv) === 1 ? '<div class="meta">Archív</div>' : '') +
      (gap > 0 ? `<div class="meta zero">Treba rozmiestniť: ${gap} ks (Amadeus ${esc(i.amadeus)}, v appke ${tot})</div>` : '') +
      (d ? `<div class="meta ${old ? 'zero' : ''}">Amadeus: posledný pohyb ${new Date(d).toLocaleDateString('sk-SK')}${old ? ' · stará karta' : ''}</div>` : ''));
  });
  new MutationObserver(decorate).observe($('#list'), { childList: true });
  decorate();
})();

/* ===== nastroje4.js ===== */
/* Sklad – nástroje (dávka 4): prihlásený používateľ, odhlásenie, svetlý/tmavý režim, História.
   Načítať v index.html po hlavnom skripte. Používa: who, items, call, load, logout, esc, $.
   História vyžaduje aktualizovaný Code.gs (akcia history). */
(() => {
  document.head.insertAdjacentHTML('beforeend', `<style>
  #acct{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;margin-top:.4rem;font-size:.9rem}
  #acct .who{flex:1 1 10rem;color:var(--muted)}#acct .who b{color:var(--ink)}
  #acct button{min-height:2.4rem;font-size:.85rem;padding:.2rem .7rem}
  #hd .chips{padding:.5rem 0}
  #hd .list{max-height:45vh;overflow:auto;font-size:.9rem}
  #hd .list div{padding:.35rem 0;border-bottom:1px solid var(--edge)}
  #hd .t{color:var(--muted);font-size:.8rem}
  #hs{display:flex;gap:.5rem;margin:.5rem 0}#hs div{flex:1;text-align:center;padding:.5rem;border:1px solid var(--edge);border-radius:14px}
  #hs b{display:block;font-size:1.4rem;font-variant-numeric:tabular-nums}
  /* ===== Vzhľad: Teplý grafit (tmavý) a Jemná oliva (svetlý) režim, jemné sklo a modré ohraničenie tlačidiel ===== */
  :root{--bg:#1f1e1d;--ink:#f1efe8;--muted:#b9b6aa;--glass:rgba(255,255,255,.06);--edge:rgba(255,255,255,.11);--btn-edge:rgba(104,142,255,.46);--btn-edge-hi:#7fa1ff;--blue-hi:#3b64db;--red:#ff8a73;--ok:#a8cf86;--glass-bg:rgba(44,43,41,.74);--hi:rgba(255,255,255,.15);--sh:rgba(0,0,0,.62);--btn-a:rgba(255,255,255,.10);--btn-b:rgba(255,255,255,.04);--on-t:#fff;--surf:rgba(38,37,35,.94)}
  body{color-scheme:dark;background:#1f1e1d;color:var(--ink)}
  body::before{background:radial-gradient(640px 460px at 86% 6%,rgba(217,119,87,.16),transparent 70%),radial-gradient(560px 420px at 6% 92%,rgba(251,240,0,.07),transparent 70%),radial-gradient(460px 360px at 55% 58%,rgba(206,38,17,.06),transparent 70%)}
  body.light{--bg:#e1e0ce;--ink:#24251b;--muted:#555745;--edge:rgba(36,37,27,.14);--btn-edge:rgba(47,86,216,.46);--btn-edge-hi:#2447bf;--glass:rgba(255,250,238,.52);--blue-hi:#2f56d8;--red:#9e1f10;--ok:#1f6e3a;--glass-bg:rgba(230,229,212,.82);--hi:rgba(249,248,234,.62);--sh:rgba(52,52,32,.26);--btn-a:rgba(241,240,226,.95);--btn-b:rgba(228,227,208,.85);--on-t:#fff;--surf:rgba(231,230,213,.97);color-scheme:light;background:#e1e0ce;color:var(--ink)}
  body.light::before{background:radial-gradient(640px 460px at 86% 6%,rgba(56,92,202,.10),transparent 70%),radial-gradient(560px 420px at 6% 92%,rgba(208,186,82,.20),transparent 70%),radial-gradient(460px 360px at 55% 58%,rgba(148,158,86,.13),transparent 70%)}
  input,select,button{background:linear-gradient(180deg,var(--btn-a),var(--btn-b));border:1px solid var(--edge);color:var(--ink);box-shadow:inset 0 1px 0 var(--hi),0 1px 2px rgba(0,0,0,.12)}button{border-color:var(--btn-edge)}
  header button,header select,.chips button,#sum div,.tip{-webkit-backdrop-filter:blur(12px) saturate(140%);backdrop-filter:blur(12px) saturate(140%)}
  button:hover{background:linear-gradient(180deg,rgba(104,142,255,.20),rgba(59,100,219,.10));border-color:var(--btn-edge-hi);transform:translateY(-1px)}
  body.light button:hover{background:linear-gradient(180deg,rgba(252,248,238,.98),rgba(232,237,252,.85));border-color:var(--btn-edge-hi)}
  button:disabled:hover{transform:none;border-color:var(--btn-edge)}
  input:focus,select:focus{border-color:var(--btn-edge-hi);box-shadow:0 0 0 3px rgba(59,100,219,.24),inset 0 1px 0 var(--hi);outline:none}
  #q{background:rgba(0,0,0,.22);border-color:var(--edge)}body.light #q{background:rgba(239,238,224,.92);border-color:var(--btn-edge)}
  button.main,#toast button{background:linear-gradient(180deg,#f5e95a,#e8da00 60%,#d8c900);color:#17160c;border-color:#bfb200;box-shadow:inset 0 1px 0 rgba(255,255,255,.65),0 6px 18px -10px rgba(180,168,0,.45)}button.main:hover,#toast button:hover{background:linear-gradient(180deg,#f9f076,#efe21f 60%,#dfd100);color:#17160c;border-color:#9e9200}
  .step.plus{background:linear-gradient(180deg,color-mix(in srgb,var(--blue-hi) 18%,transparent),color-mix(in srgb,var(--blue-hi) 10%,transparent));color:var(--ink);border-color:var(--btn-edge);box-shadow:inset 0 1px 0 var(--hi)}.step.plus:hover{background:color-mix(in srgb,var(--blue-hi) 26%,transparent);color:var(--ink);border-color:var(--btn-edge-hi)}body.light .step.plus{background:linear-gradient(180deg,rgba(235,240,254,.92),rgba(221,230,252,.82));color:#1f388f;border-color:var(--btn-edge)}body.light .step.plus:hover{background:rgba(214,225,252,.96);border-color:var(--btn-edge-hi)}
  body .chips .on,body .logo-pick .on,body #iv .tabs .on,body button.sm.cmp.on,body #mic.on{background:linear-gradient(180deg,#4c72e4,var(--blue-hi));color:var(--on-t);border-color:var(--blue-hi)}
  .card{background:linear-gradient(180deg,rgba(255,255,255,.09),rgba(255,255,255,.02)),var(--glass-bg);border:1px solid rgba(104,142,255,.22);-webkit-backdrop-filter:blur(18px) saturate(145%);backdrop-filter:blur(18px) saturate(145%);box-shadow:inset 0 1px 0 var(--hi),0 18px 34px -22px var(--sh)}
  body.light .card{background:linear-gradient(180deg,rgba(238,237,223,.88),rgba(228,227,208,.76)),var(--glass-bg);border-color:rgba(47,86,216,.20)}
  .card::after{background:radial-gradient(260px circle at var(--mx,50%) var(--my,0%),rgba(76,114,228,.16),transparent 70%)}
  @media (hover:hover){.card:hover{border-color:rgba(104,142,255,.48);box-shadow:inset 0 1px 0 var(--hi),0 20px 38px -22px rgba(47,86,216,.30)}body.light .card:hover{border-color:rgba(47,86,216,.46);box-shadow:inset 0 1px 0 var(--hi),0 0 0 1px rgba(47,86,216,.20),0 20px 38px -24px rgba(47,86,216,.28)}}
  @media (max-width:700px){.card{-webkit-backdrop-filter:none;backdrop-filter:none}}   /* telefón: bez rozmazania kariet (rýchlejšie, vzhľad takmer rovnaký) */
  .head{background:rgba(255,255,255,.045);border-bottom:1px solid var(--edge)}body.light .head{background:rgba(217,216,195,.68)}
  .loc+.loc,.foot{border-top:1px solid var(--edge)}#cd th,#cd td,#nd .list div{border-bottom-color:var(--edge)}#login .logo-pick{border-top-color:var(--edge)}
  .n{background:rgba(0,0,0,.20);border:1px solid var(--edge)}body.light .n{background:rgba(237,236,221,.92);border-color:rgba(36,37,27,.14)}
  .n.zero{background:transparent;border:1px dashed var(--edge);color:var(--muted);opacity:.78}body.light .n.zero{background:rgba(0,0,0,.025);border-color:var(--edge);color:var(--muted)}
  .meter{background:rgba(0,0,0,.25)}body.light .meter{background:rgba(37,34,28,.10)}
  #sum div,.tip{background:linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,.02)),var(--glass-bg);border:1px solid var(--edge)}body.light #sum div,body.light .tip{background:linear-gradient(180deg,rgba(238,237,223,.88),rgba(228,227,208,.76)),var(--glass-bg)}body.light .tip{border-color:var(--btn-edge)}
  dialog,#login{background:var(--surf);border:1px solid var(--btn-edge);color:var(--ink);-webkit-backdrop-filter:blur(22px) saturate(145%);backdrop-filter:blur(22px) saturate(145%);box-shadow:0 26px 60px -30px var(--sh)}
  dialog::backdrop{background:rgba(12,12,11,.56)}body.light dialog::backdrop{background:rgba(56,44,24,.30)}
  select option{background:#2c2b29;color:#f1efe8}body.light select option{background:#e5e4d2;color:#24251b}
  body.scrolled header{background:rgba(31,30,29,.78);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);box-shadow:0 1px 0 var(--edge)}
  body.light.scrolled header{background:rgba(225,224,206,.90);box-shadow:0 1px 0 rgba(47,86,216,.14)}
  #toast{background:rgba(48,47,44,.94);color:#f1efe8;border:1px solid var(--btn-edge);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}body.light #toast{background:rgba(233,232,215,.96);color:#24251b;border-color:var(--btn-edge)}
  #top{background:rgba(48,47,44,.94);border:1px solid var(--btn-edge)}body.light #top{background:rgba(233,232,215,.96);color:#24251b}
  .lnk{color:#8eadff}body.light .lnk,body.light #sd .foot2 a{color:#2649bd}
  body.light .logo{background:#1f1e1d;border-radius:12px;padding:.2rem .5rem}
  </style>`);
  document.body.insertAdjacentHTML('beforeend', '<dialog id="hd"></dialog>');

  // ---- Účet: meno, História, Obnoviť, režim, Odhlásiť ----
  $('header .wrap').insertAdjacentHTML('beforeend', '<div id="acct"><span class="who"></span><button id="hbtn" data-h="open">História</button><button id="rbtn" data-h="reload">Obnoviť</button><button id="tbtn" data-h="theme"></button><button id="obtn" data-h="out">Odhlásiť</button></div>');
  const setTheme = l => { document.body.classList.toggle('light', l); $('#tbtn').textContent = l ? 'Tmavý režim' : 'Svetlý režim'; try { localStorage.setItem('theme', l ? 'light' : 'dark'); } catch (e) {} };
  const who0 = () => { $('#acct .who').innerHTML = `Prihlásený: <b>${esc(who)}</b>`; };
  who0();
  let saved = null; try { saved = localStorage.getItem('theme'); } catch (e) {}
  setTheme(saved === 'light');   // predvolene tmavý

  // ---- História ----
  const hd = $('#hd');
  let hrows = [], per = 'all', kto = '';
  const nameOf = k => { const i = items.find(x => x.id === k || x.kluc === k); return i ? `${i.znacka} ${i.model}` : ''; };
  const MOVE = ['pridanie', 'zmena počtu', 'presun'];
  const delta = r => {   // [prijaté, vydané] v ks; staré záznamy bez zmeny v zátvorke sa počítajú len ako pohyb
    const d = String(r[4]);
    if (r[2] === 'pridanie') { const m = d.match(/\+(\d+)$/); return [m ? +m[1] : 0, 0]; }
    if (r[2] === 'zmena počtu') { const m = d.match(/\(([+-]\d+)\)$/); if (!m) return [0, 0]; const n = +m[1]; return n > 0 ? [n, 0] : [0, -n]; }
    return [0, 0];
  };
  const since = () => { const t = new Date(); t.setHours(0, 0, 0, 0); if (per === 'today') return [t, null]; if (per === 'yest') { const y = new Date(t); y.setDate(y.getDate() - 1); return [y, t]; } if (per === '7') { t.setDate(t.getDate() - 6); return [t, null]; } return [null, null]; };
  function drawH() {
    const [from, to] = since(), people = [...new Set(hrows.map(r => r[1]))].sort();
    const rs = hrows.filter(r => { const d = new Date(r[0]); return (!from || d >= from) && (!to || d < to) && (!kto || r[1] === kto); });
    const mv = rs.filter(r => MOVE.includes(r[2])), sum = mv.reduce((a, r) => { const [p, v] = delta(r); return [a[0] + p, a[1] + v]; }, [0, 0]);
    const ch = [['all', 'Všetko'], ['today', 'Dnes'], ['yest', 'Včera'], ['7', '7 dní']];
    hd.innerHTML = `<h2 style="margin:0">História a denná uzávierka</h2>
      <div class="chips">${ch.map(([k, t]) => `<button class="${k === per ? 'on' : ''}" data-h="per" data-v="${k}">${t}</button>`).join('')}
      <select id="hk"><option value="">Všetci kolegovia</option>${people.map(p => `<option ${p === kto ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></div>
      <div id="hs"><div><b>${mv.length}</b>Pohybov</div><div><b class="pos">+${sum[0]} ks</b>Prijaté</div><div><b class="zero">−${sum[1]} ks</b>Vydané</div></div>
      <div class="list">${rs.length ? rs.slice(0, 200).map(r => `<div><span class="t">${new Date(r[0]).toLocaleString('sk-SK', { dateStyle: 'short', timeStyle: 'short' })} · ${esc(r[1])}</span><br>${esc(r[2])}${nameOf(r[3]) ? ': <b>' + esc(nameOf(r[3])) + '</b>' : ''} · ${esc(r[4])}</div>`).join('') + (rs.length > 200 ? `<div>… a ďalších ${rs.length - 200}</div>` : '') : '<p>Pre zvolené obdobie nie sú žiadne záznamy.</p>'}</div>
      <div class="row"><button data-h="close">Zavrieť</button></div>`;
  }
  const openH = async () => {
    hd.innerHTML = '<p>Načítavam…</p>'; hd.showModal();
    try { hrows = (await call({ action: 'history' })).rows; drawH(); }
    catch (e) { hd.innerHTML = `<p class="zero">Nepodarilo sa načítať: ${esc(e.message)}</p><p>Treba nasadiť nový Code.gs.</p><div class="row"><button data-h="close">Zavrieť</button></div>`; }
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-h]'); if (!b) return; const a = b.dataset.h;
    if (a === 'open') openH(); else if (a === 'close') hd.close();
    else if (a === 'per') { per = b.dataset.v; drawH(); }
    else if (a === 'theme') setTheme(!document.body.classList.contains('light'));
    else if (a === 'reload') load();
    else if (a === 'out') logout();
  });
  document.addEventListener('change', e => { if (e.target.id === 'hk') { kto = e.target.value; drawH(); } });
  $('#go').addEventListener('click', () => setTimeout(who0, 300));   // po novom prihlásení obnov meno
})();

/* ===== nastroje5.js ===== */
/* Sklad – nástroje (dávka 5): okno „Skenovať alebo nájsť podľa fotky".
   Načítať v index.html po hlavnom skripte. Používa: items, send, esc, ak, check, F, curEan, $, Html5Qrcode.
   Zhoda produktu: podľa EAN, alebo podľa modelu v QR (z našich cenoviek). */
(() => {
  document.head.insertAdjacentHTML('beforeend', `<style>
  #sd .seg{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;margin:.75rem 0}
  #sd .seg .on{background:var(--yellow);color:#14150a;border-color:var(--yellow)}
  #sd .seg label{margin:0 0 0 auto;display:flex;align-items:center;gap:.5rem;font-weight:700}
  #sd .seg input{width:1.4rem;min-height:auto;height:1.4rem}
  #sd .big{display:grid;grid-template-columns:1fr 1fr;gap:.5rem}
  #sd .big button{min-height:3.5rem;font-size:1.05rem}
  #sd #live{width:100%;min-height:15rem;margin-top:.75rem;border-radius:14px;overflow:hidden;background:#000}
  #sd #camsel{flex:1;min-width:0}
  #sd .help{font-size:.85rem;color:var(--muted);margin:.75rem 0}
  #sd .foot2{display:flex;justify-content:space-between;align-items:center;gap:.5rem;border-top:1px solid var(--edge);padding-top:.75rem}
  #sd .foot2 a{color:#9db7ff;font-weight:700;text-decoration:underline;cursor:pointer}
  </style>`);
  document.body.insertAdjacentHTML('beforeend', `<dialog id="sd"><h2 style="margin:0">Skenovať alebo nájsť podľa fotky</h2>
    <div class="seg"><span>Cieľ:</span><button type="button" data-s="loc" data-v="sklad">Sklad</button><button type="button" data-s="loc" data-v="predajna">Predajňa</button><button type="button" data-s="loc" data-v="male">Malé spotrebiče</button><button type="button" data-s="loc" data-v="vstavane">Vstavané spotrebiče</button><button type="button" data-s="loc" data-v="rury">Vstavané rúry</button>
    <label><input type="checkbox" id="bt"> Dávkový príjem (+1 bez zatvárania)</label></div>
    <div class="big"><button class="main" data-s="cam">Živá kamera</button><button data-s="photo">Odfoť / nahraj fotku</button></div>
    <div id="camrow" class="seg" hidden><select id="camsel"></select><button type="button" data-s="camnext">Zmeniť kameru</button></div><div id="live" hidden></div><input id="camzoom" type="range" hidden style="width:100%;min-height:auto;margin-top:.5rem">
    <p class="help">Živá kamera číta čiarové kódy (EAN-13/8, UPC, ITF, Code 128/39), QR a DataMatrix. Výrobný štítok odfoť, prečíta ho AI (ako pri pridávaní z fotky).</p>
    <div class="foot2"><a data-s="manual">Zadať produkt ručne</a><button data-s="close">Zavrieť</button></div></dialog>`);
  const sd = $('#sd');
  const openDlg = $('#add').onclick;   // pôvodné okno pridania (fotka, formulár)
  $('#add').onclick = () => { paintLoc(); sd.showModal(); };   // „+ Pridať produkt" otvára skenovanie
  let cam = null, last = '', lastT = 0;
  const loc = () => ['predajna', 'male', 'vstavane', 'rury'].includes(localStorage.getItem('loc')) ? localStorage.getItem('loc') : 'sklad';
  const LB = { sklad: 'sklad', predajna: 'predajňa', male: 'malé spotrebiče', vstavane: 'vstavané spotrebiče', rury: 'vstavané rúry' };
  const paintLoc = () => sd.querySelectorAll('[data-s=loc]').forEach(b => b.classList.toggle('on', b.dataset.v === loc()));

  async function stopCam() { if (cam) { const c = cam; cam = null; try { await c.stop(); } catch (e) {} try { c.clear(); } catch (e) {} } $('#live').hidden = true; $('#camrow').hidden = true; $('#camzoom').hidden = true; }
  const closeAll = async () => { await stopCam(); if (sd.open) sd.close(); };
  sd.addEventListener('close', stopCam);

  function manual(ean, msg) {   // formulár pridania existujúceho okna #dlg
    $('#fl').value = loc(); openDlg();
    $('#form').hidden = $('#save').hidden = false;
    F.forEach(id => { $('#' + id).value = ''; }); $('#fp').value = ''; $('#fq').value = 1; curEan = ean || '';
    check(); $('#tips').innerHTML = msg ? `<div class="tip">${esc(msg)}</div>` : '';
  }

  async function onCode(text) {
    const now = Date.now(); if (text === last && now - lastT < 2500) return; last = text; lastT = now;
    const dg = String(text).replace(/\D/g, '');
    const hit = items.find(i => dg.length >= 8 && String(i.ean) === dg) || items.find(i => ak(i.model) === ak(text));
    if (!hit) { await closeAll(); manual(dg.length >= 8 ? dg : '', `Neznámy kód ${text}. Odfoť štítok alebo vyplň údaje ručne.`); return; }
    const l = loc(); navigator.vibrate && navigator.vibrate(60);
    send({ action: 'adjust', id: hit.id, loc: l, delta: 1 });
    const t = $('#toast'); t.hidden = false;
    t.innerHTML = `Pridané: ${esc(hit.znacka)} ${esc(hit.model)} (+1 → ${LB[l]}) <button id="undo5">Späť</button>`;
    $('#undo5').onclick = () => { t.hidden = true; send({ action: 'adjust', id: hit.id, loc: l, delta: -1 }); };
    clearTimeout(window.tt); window.tt = setTimeout(() => { t.hidden = true; }, 8000);
    if (!$('#bt').checked) await closeAll();
  }

  // Výber kamery: uprednostní hlavnú zadnú (nie ultra širokú „0,5×"), pamätá si poslednú voľbu
  const BACK = /back|rear|environment|zadn|facing back/i, BAD = /ultra|wide|0[.,]5|širok|sirok/i;
  let cams = [];
  const best = list => { const back = list.filter(c => BACK.test(c.label)), main = back.filter(c => !BAD.test(c.label)); return (main[0] || back[0] || list[list.length - 1] || {}).id; };
  async function startCam(forceId) {
    if (typeof Html5Qrcode === 'undefined') { alert('Knižnica na čítanie kódov sa nenačítala. Skontroluj internet.'); return; }
    await stopCam(); $('#live').hidden = false;
    try {
      if (!cams.length || !cams[0].label) { try { cams = await Html5Qrcode.getCameras(); } catch (e) { cams = []; } }   // vyžiada povolenie; až potom sú známe názvy
      let id = forceId || localStorage.getItem('camId'); if (!cams.some(c => c.id === id)) id = best(cams);
      $('#camsel').innerHTML = cams.map((c, i) => `<option value="${esc(c.id)}" ${c.id === id ? 'selected' : ''}>${esc(c.label || 'Kamera ' + (i + 1))}</option>`).join('');
      $('#camrow').hidden = cams.length < 2;
      const f = window.Html5QrcodeSupportedFormats, fm = f ? [f.EAN_13, f.EAN_8, f.UPC_A, f.UPC_E, f.ITF, f.CODE_128, f.CODE_39, f.QR_CODE, f.DATA_MATRIX] : undefined;
      cam = new Html5Qrcode('live', fm ? { formatsToSupport: fm } : undefined);
      await cam.start(id ? { deviceId: { exact: id } } : { facingMode: 'environment' }, { fps: 10, qrbox: { width: 280, height: 160 } }, onCode, () => {});
      if (id) localStorage.setItem('camId', id);
      try { await cam.applyVideoConstraints({ width: { ideal: 1920 }, height: { ideal: 1080 }, advanced: [{ focusMode: 'continuous' }] }); } catch (e) {}   // ostrosť a rozlíšenie, ak to zariadenie dovolí
      const z = $('#camzoom'); z.hidden = true;
      try { const zf = cam.getRunningTrackCameraCapabilities().zoomFeature(); if (zf.isSupported()) { z.min = zf.min(); z.max = zf.max(); z.step = zf.step() || 0.1; z.value = zf.value() || zf.min(); z.oninput = () => zf.apply(Number(z.value)); z.hidden = false; } } catch (e) {}
    } catch (e) { await stopCam(); alert('Kameru sa nepodarilo spustiť: ' + (e.message || e) + '. Povoľ kameru pre túto stránku alebo použi „Odfoť / nahraj fotku".'); }
  }
  document.addEventListener('change', e => { if (e.target.id === 'camsel') startCam(e.target.value); });

  window.skladOnCode = onCode;   // pre čítačku kódov a inventúru
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-s]'); if (!b) return; const a = b.dataset.s;
    if (a === 'open') { paintLoc(); sd.showModal(); }
    else if (a === 'loc') { localStorage.setItem('loc', b.dataset.v); paintLoc(); }
    else if (a === 'cam') startCam();
    else if (a === 'camnext') { const back = cams.filter(c => BACK.test(c.label)), list = back.length > 1 ? back : cams, cur = $('#camsel').value, k = list.findIndex(c => c.id === cur); if (list.length > 1) startCam(list[(k + 1) % list.length].id); }
    else if (a === 'photo') { stopCam(); sd.close(); $('#fl').value = loc(); openDlg(); $('#file').click(); }   // bez await: výber súboru potrebuje priamy klik
    else if (a === 'manual') { await closeAll(); manual('', ''); }
    else if (a === 'close') closeAll();
  });
})();

/* ===== nastroje6.js ===== */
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
  const amInfo = it => ({ cost: Number(it.amnakup) || 0, sell: Number(it.amcena) || 0 });   // nákupná a predajná cena z Amadeusu
  window.skladAm = amInfo;
  const lsn = (k, d) => { const v = Number(String(localStorage.getItem(k) || '').replace(',', '.')); return v > 0 ? v : d; };
  let mid = '', mam = { cost: 0, sell: 0 };
  function marginDlg(id) {
    const it = byId(id); mid = id; mam = amInfo(it);
    $('#md').innerHTML = `<h2 style="margin:0">Kalkulačka marže</h2><p>${esc(it.znacka)} ${esc(it.model)}</p>
      <label>Nákupná cena bez DPH (€)<input id="mc" inputmode="decimal" value="${mam.cost ? String(mam.cost).replace('.', ',') : ''}"></label>
      <div class="src">${mam.cost ? 'Predvyplnené z Amadeusu.' : 'Produkt nemá nákupnú cenu z Amadeusu, zadaj ručne.'}</div>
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

/* ===== nastroje7.js ===== */
/* Sklad – nástroje (dávka 7): „stará appka" → Amadeus a rýchle prihlásenie (vyrovnávacia pamäť, zapamätanie zariadenia).
   Načítať po nastroje6.js, pred nastroje8.js. Používa: got, flush, banner, logout, start, pw, who, items, $. */
(() => {
  // ---- 1) Text: stará appka → Amadeus (v celej stránke, aj v dynamicky kreslených kartách) ----
  const MAP = [[/zo starej appky/gi, 'z Amadeusu'], [/oproti starej appke/gi, 'oproti Amadeusu'], [/starej appk[ey]/gi, 'Amadeusu'], [/star[áa] appka/gi, 'Amadeus']];
  const fix = t => MAP.reduce((s, [r, x]) => s.replace(r, x), t);
  const text = n => { const f = fix(n.nodeValue); if (f !== n.nodeValue) n.nodeValue = f; };
  const walk = root => { if (!root) return; if (root.nodeType === 3) { text(root); return; } const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) text(n); };
  new MutationObserver(ms => ms.forEach(m => { if (m.type === 'characterData') text(m.target); else m.addedNodes.forEach(walk); }))
    .observe(document.body, { childList: true, subtree: true, characterData: true });
  walk(document.body);

  // ---- 2) Po načítaní: porovnanie s Amadeusom z polí produktu (amadeus = počet v Amadeuse), bez prechodu riadkov ----
  let hold = false, cacheStr = '', t1 = 0;
  const r7 = render; render = function () { if (hold) return; return r7.apply(this, arguments); };
  const g1 = got;
  got = function (j) {
    if (!j._cache) { try { cacheStr = JSON.stringify({ products: j.products, importAt: j.importAt, ceny: j.ceny }); } catch (e) {}   // pred úpravami z iných skriptov
      clearTimeout(t1); t1 = setTimeout(() => { try { localStorage.setItem('cacheP', cacheStr); } catch (e) {} }, 1500); }
    let r; hold = true; try { r = g1.apply(this, arguments); } finally { hold = false; }
    amadeus = []; amC = {}; let any = false;
    items.forEach(i => { if (i.amcislo) { amC[i.id] = Number(i.amadeus) || 0; any = true; } });
    $('#difflbl').hidden = !any; render();
    return r;
  };

  // ---- 3) Rýchle prihlásenie: vyrovnávacia pamäť + jedna požiadavka namiesto dvoch + zapamätanie zariadenia ----
  $('#go').insertAdjacentHTML('beforebegin', '<label style="display:flex;gap:.5rem;align-items:center;margin-top:.75rem"><input type="checkbox" id="rem" style="width:1.3rem;min-height:auto"> Zapamätať na tomto zariadení</label>');
  const lo = logout; logout = function () { try { localStorage.removeItem('pwL'); } catch (e) {} return lo.apply(this, arguments); };
  if (!pw && who) { try { const r = localStorage.getItem('pwL'); if (r) { pw = r; sessionStorage.setItem('pw', r); start(); } } catch (e) {} }
  const cached = () => { try { const c = JSON.parse(localStorage.getItem('cacheP') || 'null'); if (c) c._cache = 1; return c; } catch (e) { return null; } };
  if (pw && who && !$('#app').hidden && !items.length) { const c = cached(); if (c) got(c); }   // obnovenie stránky: hneď ukáž poslednú známu tabuľku

  $('#go').onclick = async () => {
    who = $('#who').value.trim(); pw = $('#pw').value;
    if (!who || !pw) { $('#lerr').textContent = 'Vyplň meno aj heslo.'; return; }
    localStorage.setItem('who', who); sessionStorage.setItem('pw', pw);
    $('#lerr').textContent = ''; $('#go').disabled = true;
    const c = cached(); if (c) { $('#login').hidden = true; $('#app').hidden = false; got(c); }   // ukáž hneď, overí sa na pozadí
    try { const j = await call({ action: 'list' }); try { if ($('#rem').checked) localStorage.setItem('pwL', pw); else localStorage.removeItem('pwL'); } catch (e) {} $('#login').hidden = true; $('#app').hidden = false; got(j); banner(); flush(); }
    catch (e) {
      if (e instanceof TypeError && c) { banner(); }                                         // bez internetu: ostane posledná známa tabuľka
      else { pw = ''; sessionStorage.removeItem('pw'); try { localStorage.removeItem('pwL'); } catch (e2) {} $('#app').hidden = true; $('#login').hidden = false; $('#lerr').textContent = e.message; items = []; }
    } finally { $('#go').disabled = false; }
  };
})();

/* ===== nastroje8.js ===== */
/* Sklad – nástroje (dávka 8): rýchlosť a poistky proti chybám. Načítať po nastroje7.js.
   Používa: items, who, call, got, load, send, render, ak, esc, $. Pre synchronizáciu zmien treba nový Code.gs. */
(() => {
  const byId = id => items.find(i => i.id === id);
  const LBL = { sklad: 'Sklad', predajna: 'Predajňa', male: 'Malé spotrebiče', vstavane: 'Vstavané spotrebiče', rury: 'Vstavané rúry' };
  const lbl = k => LBL[k] || k;
  const toast = (html, undo) => {
    const t = $('#toast'); t.hidden = false; t.innerHTML = html + (undo ? ' <button id="undo8">Späť</button>' : '');
    if (undo) $('#undo8').onclick = () => { t.hidden = true; undo(); };
    clearTimeout(window.tt); window.tt = setTimeout(() => { t.hidden = true; }, 8000);
  };
  window.skladToast = toast;
  document.head.insertAdjacentHTML('beforeend', '<style>#list .n{cursor:pointer}#nq input{width:100%;font-size:1.6rem;text-align:center}#more button{min-width:14rem}</style>');
  document.body.insertAdjacentHTML('beforeend', '<dialog id="nq"></dialog><datalist id="catlist"></datalist>');

  // ---- 1) Zobrazenie: stránkovanie, vlastný filter a zoradenie na hotovom HTML kariet ----
  const view = window.skladView = { pred: null, cmp: null };
  let limit = 60, shownIds = [];
  const preds = () => [view.pred, view.pred2].filter(Boolean);   // filter z nastroje10 + filter parametrov z nastroje12
  const MARK = '<div class="card" data-id="', desc = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { limit += 60; render(); } }), { rootMargin: '400px' }) : null;
  Object.defineProperty($('#list'), 'innerHTML', {
    get() { return desc.get.call(this); },
    set(v) {
      const parts = String(v).split(MARK); let head = parts.shift(), cards = parts.map(p => MARK + p);
      const idOf = c => c.slice(MARK.length, c.indexOf('"', MARK.length));
      if (preds().length || view.cmp) {
        const mp = new Map(items.map(i => [i.id, i])); let rows = cards.map(c => ({ c, it: mp.get(idOf(c)) })).filter(r => r.it);
        if (preds().length) rows = rows.filter(r => preds().every(f => f(r.it)));
        if (view.cmp) rows.sort((a, b) => view.cmp(a.it, b.it));
        cards = rows.map(r => r.c); if (!cards.length) head = '<p>Nič sa nenašlo. Skús iný filter.</p>';
      }
      shownIds = cards.map(idOf);
      const more = cards.length > limit ? `<div id="more" style="grid-column:1/-1;text-align:center;padding:1rem"><button data-m="more">Zobraziť ďalších ${Math.min(60, cards.length - limit)} (zostáva ${cards.length - limit})</button></div>` : '';
      desc.set.call(this, head + cards.slice(0, limit).join('') + more);
      const m = $('#more'); if (m && io) io.observe(m);
    }
  });
  window.skladAllShown = () => { const mp = new Map(items.map(i => [i.id, i])); return shownIds.map(id => mp.get(id)).filter(Boolean); };
  window.skladRerender = () => { limit = 60; render(); };
  // Archív (staré karty z Amadeusu) je skrytý, kým sa nehľadá alebo nezapne: pôvodný render dostane menší zoznam (rýchlejšie)
  view.showArchive = false;
  // Hľadanie vo všetkom (značka, model, druh, poznámka, EAN, číslo z Amadeusu, parametre); pôvodný render dostane len zhody (rýchlejšie)
  const hay = i => norm([i.znacka, i.model, i.kategoria, i.poznamka, i.ean, i.amcislo, i.kapacita, i.energ, i.farba, i.typinst, i.popis, i.kody].join(' '));
  const r8 = render;
  render = function () {
    const qEl = $('#q'), qv = qEl.value, tk = norm(qv).split(/\s+/).filter(Boolean), all = items, brSel = $('#brand').value;
    if (tk.length) items = all.filter(i => { const h = hay(i); return tk.every(w => h.includes(w)); });
    else if (!view.showArchive) items = all.filter(i => Number(i.archiv) !== 1);
    const base = (view.showArchive || tk.length) ? all : items, a = qEl.selectionStart, b = qEl.selectionEnd;
    if (tk.length) qEl.value = '';
    try { return r8.apply(this, arguments); }
    finally {
      if (tk.length) { qEl.value = qv; try { qEl.setSelectionRange(a, b); } catch (e) {} }
      items = all;
      // druhy a značky ostávajú úplné aj pri hľadaní
      const cats = [...new Set(base.map(i => i.kategoria))].sort(), brands = [...new Set(base.map(i => i.znacka))].sort();
      $('#cats').innerHTML = ['', ...cats].map(c => `<button class="${c === cat ? 'on' : ''}" data-cat="${esc(c)}">${c ? esc(c) : 'Všetko'}</button>`).join('');
      if ($('#brand').options.length !== brands.length + 1) $('#brand').innerHTML = '<option value="">Všetky značky</option>' + brands.map(x => `<option>${esc(x)}</option>`).join('');
      $('#brand').value = brSel;
    }
  };
  window.skladRawProducts = () => raw.size ? [...raw.values()] : items;
  const debounce = (f, ms) => { let t; return function () { clearTimeout(t); t = setTimeout(() => f.apply(this, arguments), ms); }; };
  $('#q').oninput = debounce(() => { limit = 60; render(); }, 150);     // hľadanie s malým oneskorením
  $('#diff').onchange = () => { limit = 60; render(); }; $('#brand').onchange = () => { limit = 60; render(); };
  document.addEventListener('click', e => {
    if (e.target.closest('[data-cat],[data-flt]')) limit = 60;
    if (e.target.closest('[data-m=more]')) { limit += 60; render(); }
  }, true);

  // ---- 2) Synchronizácia len zmien (rýchlejšie + a −) ----
  const raw = new Map(); let syncT = 0, lastFull = 0;
  const l0 = load; load = function () { syncT = 0; return l0.apply(this, arguments); };   // Obnoviť = vždy plný zoznam
  const c1 = call;
  call = async function (body) {
    body = body || {}; if (body.who === undefined && who) body.who = who;
    if (!['ai', 'aipar', 'history', 'amimport'].includes(body.action) && syncT && raw.size && Date.now() - lastFull < 600000) body.since = syncT;
    let j = await c1.call(this, body), merged = false;
    if (j && j.products && j.partial) {
      j.products.forEach(p => raw.set(p.id, { ...p }));
      if (raw.size === j.total) { j.products = [...raw.values()].map(p => ({ ...p })); j.partial = false; merged = true; }
      else j = await c1.call(this, { action: 'list', who: body.who });          // počty nesedia: načítaj všetko
    }
    if (j && j.products) {
      if (!merged) { raw.clear(); j.products.forEach(p => raw.set(p.id, { ...p })); lastFull = Date.now(); }
      syncT = j.serverTime || 0;
    }
    return j;
  };

  // ---- 3) Zadanie počtu číslom ----
  const cur = (it, loc) => it.st && loc in it.st ? it.st[loc] : Number(it[loc]) || 0;
  let nq = null;
  document.addEventListener('click', e => {
    const n = e.target.closest('.loc .n'); if (!n) return;
    const loc = n.parentElement.querySelector('.step[data-l]')?.dataset.l, id = n.closest('.card')?.dataset.id; if (!loc || !id) return;
    const it = byId(id); if (!it) return; nq = { id, loc, was: cur(it, loc) };
    $('#nq').innerHTML = `<h2 style="margin:0">${esc(it.znacka)} ${esc(it.model)}</h2><p>${esc(lbl(loc))}: teraz ${nq.was} ks. Zadaj nový počet.</p>
      <input id="nqv" type="number" inputmode="numeric" min="0" value="${nq.was}">
      <div class="row"><button data-q="5">+5</button><button data-q="10">+10</button><button data-q="20">+20</button></div>
      <div class="row"><button data-q="x">Zavrieť</button><button class="main" data-q="ok">Uložiť</button></div>`;
    $('#nq').showModal(); $('#nqv').select();
  });
  const nqSave = () => {
    const nv = Math.max(0, parseInt($('#nqv').value, 10) || 0), d = nv - nq.was, c = nq, it = byId(c.id); $('#nq').close();
    if (!d || !it) return;
    send({ action: 'adjust', id: c.id, loc: c.loc, delta: d });
    toast(`${esc(it.znacka)} ${esc(it.model)}: ${esc(lbl(c.loc))} ${c.was} → ${nv}`, () => send({ action: 'adjust', id: c.id, loc: c.loc, delta: -d }));
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-q]'); if (!b) return;
    if (b.dataset.q === 'x') $('#nq').close(); else if (b.dataset.q === 'ok') nqSave();
    else $('#nqv').value = (Number($('#nqv').value) || 0) + Number(b.dataset.q);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'nqv') nqSave(); });

  // ---- 4) Poistky: podobný produkt pri pridaní, Späť pri presune a úprave ----
  const guardAdd = b => {
    if (items.some(i => ak(i.znacka + i.model) === ak(b.brand + b.model))) return;       // presne ten istý: server pripočíta
    const m = ak(b.model); if (m.length < 4) return;
    const sim = items.find(i => { const x = ak(i.model); return x === m || (x.length >= 5 && m.length >= 5 && (x.includes(m) || m.includes(x))); });
    if (sim && confirm(`Podobný produkt už existuje:\n${sim.znacka} ${sim.model} (${Number(sim.sklad) + Number(sim.predajna)} ks)\n\nOK = pridať +1 k nemu\nZrušiť = vytvoriť nový produkt`)) { b.brand = sim.znacka; b.model = sim.model; b.category = sim.kategoria; }
  };
  const s1 = send;
  send = function (b) {
    if (b && b.action === 'add') guardAdd(b);
    const it = b && b.id ? byId(b.id) : null;
    const before = it && b.action === 'edit' ? { brand: it.znacka, model: it.model, category: it.kategoria, price: it.cena, note: it.poznamka } : null;
    const r = s1.apply(this, arguments);
    if (b && it && !b._undo) {
      if (b.action === 'move') { const to = b.to || (b.from === 'sklad' ? 'predajna' : 'sklad'), q = Math.max(1, parseInt(b.qty, 10) || 1);
        toast(`Presunuté: ${esc(it.znacka)} ${esc(it.model)} (${esc(lbl(b.from))} → ${esc(lbl(to))}${q > 1 ? ', ' + q + ' ks' : ''})`, () => send({ action: 'move', id: b.id, from: to, to: b.from, qty: q, _undo: 1 })); }
      if (b.action === 'edit' && before) toast(`Upravené: ${esc(it.znacka)} ${esc(it.model)}`, () => send({ action: 'edit', id: b.id, ...before, _undo: 1 }));
    }
    return r;
  };
  const ig = $('#igo').onclick; $('#igo').onclick = function () { if (!confirm('Import prepíše predošlý import z Amadeusu. Pokračovať?')) return; return ig.apply(this, arguments); };

  // ---- 5) Zoznam druhov pri písaní (menej preklepov) ----
  ['fc', 'ec'].forEach(id => { const el = $('#' + id); if (el) el.setAttribute('list', 'catlist'); });
  const g8 = got; got = function () { const r = g8.apply(this, arguments);
    $('#catlist').innerHTML = [...new Set(items.map(i => i.kategoria).filter(Boolean))].sort().map(c => `<option value="${esc(c)}">`).join(''); return r; };
})();

/* ===== nastroje9.js ===== */
/* Sklad – nástroje (dávka 9): Inventúra. Načítať po nastroje8.js.
   Vyžaduje nový Code.gs (akcia adjmany). Používa: items, send, esc, norm, ak, $, Html5Qrcode (kamera). */
(() => {
  const LBL = { sklad: 'Sklad', predajna: 'Predajňa', male: 'Malé spotrebiče – sklad', vstavane: 'Vstavané spotrebiče – sklad (dosky, digestory)', rury: 'Vstavané rúry – sklad' };
  const byId = id => items.find(i => i.id === id);
  const sys = (it, loc) => it.st && loc in it.st ? it.st[loc] : Number(it[loc]) || 0;
  const toast = (h, u) => window.skladToast ? window.skladToast(h, u) : alert(h.replace(/<[^>]+>/g, ''));
  let inv = null; try { inv = JSON.parse(localStorage.getItem('inv') || 'null'); } catch (e) {}
  const save = () => { try { inv ? localStorage.setItem('inv', JSON.stringify(inv)) : localStorage.removeItem('inv'); } catch (e) {} };
  let tab = 'find', q = '', cam = null, lastC = '', lastT = 0;

  document.head.insertAdjacentHTML('beforeend', `<style>
  #iv{width:min(46rem,98vw)}#iv .tabs{display:flex;gap:.4rem;margin:.5rem 0;flex-wrap:wrap}#iv .tabs .on{background:var(--blue-hi);color:#0a1030;border-color:var(--blue-hi)}
  #iv .rows{max-height:40vh;overflow:auto;margin:.5rem 0}#iv .r{display:flex;gap:.5rem;align-items:center;padding:.4rem 0;border-bottom:1px solid var(--edge)}
  #iv .r .t{flex:1;min-width:0}#iv .r .t small{display:block;color:var(--muted)}#iv .r input{width:4.5rem;min-height:2.4rem;text-align:center}#iv .r .step{width:2.4rem;min-height:2.4rem}
  #iv #ivlive{width:100%;min-height:12rem;border-radius:14px;overflow:hidden;background:#000;margin-top:.5rem}#iv table{width:100%;border-collapse:collapse;font-size:.9rem}
  #iv td,#iv th{padding:.3rem .4rem;border-bottom:1px solid var(--edge);text-align:left}#iv .dn{color:var(--red)}#iv .up{color:var(--ok)}</style>`);
  document.body.insertAdjacentHTML('beforeend', '<dialog id="iv"></dialog>');
  const iv = $('#iv');
  const btn = '<button data-iv="open">Inventúra</button>';
  if ($('#hbtn')) $('#hbtn').insertAdjacentHTML('beforebegin', btn); else ($('#acct') || $('header .bar')).insertAdjacentHTML('beforeend', btn);

  const stopCam = async () => { if (cam) { const c = cam; cam = null; try { await c.stop(); } catch (e) {} try { c.clear(); } catch (e) {} } const l = $('#ivlive'); if (l) l.hidden = true; };
  const close = async () => { await stopCam(); if (iv.open) iv.close(); };

  // ---- začiatok: výber miesta alebo pokračovanie ----
  function startDlg() {
    if (inv) { const n = Object.keys(inv.counts).length;
      iv.innerHTML = `<h2 style="margin:0">Inventúra</h2><p>Máš rozpracovanú inventúru: <b>${esc(LBL[inv.loc])}</b>, spočítaných ${n} produktov.</p>
        <div class="row"><button class="main" data-iv="resume">Pokračovať</button><button data-iv="cancel">Zrušiť a začať novú</button></div><div class="row"><button data-iv="close">Zavrieť</button></div>`; }
    else iv.innerHTML = `<h2 style="margin:0">Inventúra</h2><p>Vyber miesto, ktoré počítaš. Počítaj len jedno miesto naraz a kým trvá, nech ho kolegovia nemenia.</p>
      <div class="row" style="flex-direction:column">${Object.keys(LBL).map(k => `<button data-iv="begin" data-v="${k}">${esc(LBL[k])}</button>`).join('')}</div><div class="row"><button data-iv="close">Zavrieť</button></div>`;
    if (!iv.open) iv.showModal();
  }

  // ---- počítanie ----
  const diffOf = it => inv.counts[it.id] === undefined ? null : inv.counts[it.id] - sys(it, inv.loc);
  const row = it => { const c = inv.counts[it.id], d = diffOf(it), s = sys(it, inv.loc);
    return `<div class="r" data-id="${esc(it.id)}"><div class="t"><b>${esc(it.znacka)} ${esc(it.model)}</b><small>v systéme ${s} ks${d ? ` · <span class="${d > 0 ? 'up' : 'dn'}">rozdiel ${d > 0 ? '+' : ''}${d}</span>` : ''}</small></div>
      ${c === undefined && s > 0 ? '<button class="sm" data-iv="zero">Nie je</button>' : ''}<button class="step" data-iv="dec">−</button><input type="number" min="0" inputmode="numeric" data-iv="set" value="${c ?? ''}" placeholder="—"><button class="step plus" data-iv="inc">+</button></div>`; };
  const counted = () => items.filter(i => inv.counts[i.id] !== undefined), left = () => items.filter(i => sys(i, inv.loc) > 0 && inv.counts[i.id] === undefined);
  function rows() {
    let h = '';
    if (tab === 'find') { const t = norm(q).split(/\s+/).filter(Boolean);
      h = t.length ? (items.filter(i => t.every(w => norm(`${i.znacka} ${i.model} ${i.kategoria} ${i.ean || ''}`).includes(w))).slice(0, 12).map(row).join('') || '<p>Nič sa nenašlo. <button class="sm" data-iv="addnew">Pridať nový produkt</button></p>') : '<p>Napíš model alebo naskenuj kód (čítačka kódov alebo tlačidlo Kamera).</p>'; }
    else { const l = tab === 'done' ? counted() : left(); h = l.slice(0, 150).map(row).join('') + (l.length > 150 ? `<p>… a ďalších ${l.length - 150}</p>` : '') || '<p>Nič tu nie je.</p>'; }
    $('#ivrows').innerHTML = h;
    const c = counted(); $('#ivhead').innerHTML = `Spočítané: <b>${c.length}</b> · s rozdielom: <b>${c.filter(i => diffOf(i) !== 0).length}</b> · zostáva v systéme: <b>${left().length}</b>`;
    document.querySelectorAll('#iv .tabs button').forEach(b => b.classList.toggle('on', b.dataset.v === tab));
  }
  async function shell() {
    await stopCam();
    iv.innerHTML = `<h2 style="margin:0">Inventúra: ${esc(LBL[inv.loc])}</h2><p id="ivhead"></p>
      <div class="tabs"><button data-iv="tab" data-v="find">Hľadať</button><button data-iv="tab" data-v="done">Spočítané</button><button data-iv="tab" data-v="left">Zostáva</button></div>
      ${tab === 'find' ? '<div class="row"><input id="ivq" placeholder="Hľadaj alebo naskenuj kód…" autocomplete="off"><button class="sm" data-iv="cam" style="flex:0 0 auto">Kamera</button></div><div id="ivlive" hidden></div>' : ''}
      <div class="rows" id="ivrows"></div>
      <div class="row"><button data-iv="close">Zavrieť (uloží sa)</button><button data-iv="cancel">Zrušiť</button><button class="main" data-iv="finish">Dokončiť a porovnať</button></div>`;
    if ($('#ivq')) { $('#ivq').value = q; $('#ivq').focus(); }
    rows(); if (!iv.open) iv.showModal();
  }
  const findCode = t => { const dg = String(t).replace(/\D/g, ''); return items.find(i => dg.length >= 8 && String(i.ean) === dg) || items.find(i => ak(i.model) === ak(t)); };
  const bump = (it, d) => { inv.counts[it.id] = Math.max(0, (inv.counts[it.id] ?? 0) + d); save(); };
  function onCode(t) {
    const now = Date.now(); if (t === lastC && now - lastT < 1500) return; lastC = t; lastT = now;
    const it = findCode(t); if (!it) { toast('Kód ' + esc(t) + ' nie je v zozname. Pridaj ho cez „+ Pridať produkt".'); return false; }
    bump(it, 1); navigator.vibrate && navigator.vibrate(50); toast(`${esc(it.znacka)} ${esc(it.model)}: napočítané ${inv.counts[it.id]}`); rows(); return true;
  }
  async function startCam() {
    if (typeof Html5Qrcode === 'undefined') { alert('Knižnica na čítanie kódov sa nenačítala.'); return; }
    await stopCam(); const l = $('#ivlive'); l.hidden = false; const id = localStorage.getItem('camId');
    try { cam = new Html5Qrcode('ivlive'); await cam.start(id ? { deviceId: { exact: id } } : { facingMode: 'environment' }, { fps: 10, qrbox: { width: 260, height: 150 } }, onCode, () => {}); }
    catch (e) { await stopCam(); alert('Kameru sa nepodarilo spustiť: ' + (e.message || e)); }
  }

  // ---- porovnanie a uplatnenie ----
  const diffsNow = () => items.map(i => { const c = inv.counts[i.id] !== undefined ? inv.counts[i.id] : (inv.zeroAll && sys(i, inv.loc) > 0 ? 0 : undefined); return c === undefined ? null : { it: i, s: sys(i, inv.loc), c }; }).filter(r => r && r.c !== r.s);
  function finish() {
    stopCam(); const d = diffsNow(), up = d.filter(r => r.c > r.s).reduce((a, r) => a + r.c - r.s, 0), dn = d.filter(r => r.c < r.s).reduce((a, r) => a + r.s - r.c, 0);
    iv.innerHTML = `<h2 style="margin:0">Porovnanie: ${esc(LBL[inv.loc])}</h2>
      <p>Produktov s rozdielom: <b>${d.length}</b> · <span class="up">+${up} ks</span> · <span class="dn">−${dn} ks</span></p>
      <label style="display:flex;gap:.5rem;align-items:center;font-weight:400"><input type="checkbox" id="zeroall" style="width:1.3rem;min-height:auto" ${inv.zeroAll ? 'checked' : ''}> Nespočítané produkty tohto miesta považovať za 0 ks</label>
      <div class="rows"><table><tr><th>Produkt</th><th>Systém</th><th>Napočítané</th><th>Rozdiel</th></tr>${d.slice(0, 200).map(r => `<tr><td>${esc(r.it.znacka)} ${esc(r.it.model)}</td><td>${r.s}</td><td>${r.c}</td><td class="${r.c > r.s ? 'up' : 'dn'}">${r.c > r.s ? '+' : ''}${r.c - r.s}</td></tr>`).join('') || '<tr><td colspan="4">Bez rozdielov.</td></tr>'}</table>${d.length > 200 ? `<p>… a ďalších ${d.length - 200}</p>` : ''}</div>
      <div class="row"><button data-iv="back">Späť k počítaniu</button><button class="main" data-iv="apply" ${d.length ? '' : 'disabled'}>Uplatniť opravy (${d.length})</button></div>`;
  }
  function apply() {
    const d = diffsNow(); if (!d.length) return;
    if (!confirm(`Uplatniť ${d.length} opráv počtov v mieste „${LBL[inv.loc]}"?${inv.zeroAll ? '\nNespočítané produkty sa nastavia na 0.' : ''}\nPočty sa prepíšu podľa napočítaného.`)) return;
    send({ action: 'adjmany', place: LBL[inv.loc], changes: d.map(r => ({ id: r.it.id, loc: inv.loc, delta: r.c - r.s })) });
    inv = null; save(); close(); toast(`Inventúra odoslaná: ${d.length} opráv. Zmeny sa ukážu po spracovaní.`);
  }

  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-iv]'); if (!b) return; const a = b.dataset.iv, id = b.closest('.r')?.dataset.id;
    if (a === 'open') startDlg();
    else if (a === 'begin') { inv = { loc: b.dataset.v, started: Date.now(), counts: {}, zeroAll: false }; save(); tab = 'find'; q = ''; shell(); }
    else if (a === 'resume') { tab = 'find'; q = ''; shell(); }
    else if (a === 'cancel') { if (confirm('Zrušiť rozpracovanú inventúru? Napočítané údaje sa stratia.')) { inv = null; save(); await close(); toast('Inventúra zrušená.'); } }
    else if (a === 'close') close();
    else if (a === 'tab') { tab = b.dataset.v; shell(); }
    else if (a === 'cam') startCam();
    else if (a === 'inc' && id) { bump(byId(id), 1); rows(); } else if (a === 'dec' && id) { bump(byId(id), -1); rows(); }
    else if (a === 'zero' && id) { inv.counts[id] = 0; save(); rows(); }
    else if (a === 'addnew') { await close(); $('#add').click(); }
    else if (a === 'finish') finish(); else if (a === 'back') shell(); else if (a === 'apply') apply();
  });
  document.addEventListener('change', e => {
    if (!inv || !iv.open) return;
    if (e.target.dataset.iv === 'set') { const id = e.target.closest('.r').dataset.id, v = e.target.value; if (v === '') delete inv.counts[id]; else inv.counts[id] = Math.max(0, parseInt(v, 10) || 0); save(); rows(); }
    if (e.target.id === 'zeroall') { inv.zeroAll = e.target.checked; save(); finish(); }
  });
  document.addEventListener('input', e => { if (e.target.id === 'ivq' && inv) { q = e.target.value; rows(); } });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.target.id !== 'ivq' || !inv) return;
    const v = e.target.value.trim(); if (/^\d{8,14}$/.test(v)) { e.preventDefault(); onCode(v); e.target.value = ''; q = ''; rows(); e.target.focus(); }   // čítačka kódov: EAN + Enter = +1
  });
  iv.addEventListener('close', stopCam);
})();

/* ===== nastroje10.js ===== */
/* Sklad – nástroje (dávka 10): čítačka kódov, ďalšie filtre a zoradenie. Načítať po nastroje8.js
   (potrebuje window.skladView z nastroje8; čítačka potrebuje nastroje5; filter „drahší ako Heureka" nastroje6 + import s cenami). */
(() => {
  if (!window.skladView) return;
  const view = window.skladView;
  const num = v => Number(String(v ?? '').replace(/\s/g, '').replace(',', '.')) || 0;
  const tot = i => Number(i.sklad) + Number(i.predajna);
  const dearCache = new Map(); let dearRef = null;
  const dear = i => {   // naša predajná cena (Amadeus, s DPH) je vyššia než medián z Heureky
    if (dearRef !== items) { dearRef = items; dearCache.clear(); }
    if (!dearCache.has(i.id)) { const m = Number(ceny[i.id]?.med) || 0, s = window.skladAm && m ? window.skladAm(i).sell : 0; dearCache.set(i.id, s > 0 && m > 0 && s > m); }
    return dearCache.get(i.id);
  };
  const F = [
    ['miss', 'Chýba na predajni', i => Number(i.predajna) === 0 && Number(i.sklad) > 0, true],
    ['last', 'Posledný kus', i => tot(i) === 1, true],
    ['res', 'Rezervované', i => /rezerv/i.test(String(i.poznamka || '')), true],
    ['dear', 'Drahší ako Heureka', dear, false],
    ['np', 'Bez ceny', i => !(num(i.cena) > 0), true]
  ];
  const SORTS = {
    '': ['Zoradiť: predvolené', null],
    chg: ['Naposledy zmenené', (a, b) => new Date(b.upravene || 0) - new Date(a.upravene || 0)],
    min: ['Najmenej kusov', (a, b) => tot(a) - tot(b)],
    max: ['Najviac kusov', (a, b) => tot(b) - tot(a)],
    hi: ['Cena od najvyššej', (a, b) => num(b.cena) - num(a.cena)],
    lo: ['Cena od najnižšej', (a, b) => (num(a.cena) || 1e12) - (num(b.cena) || 1e12)],
    az: ['Podľa názvu (A–Z)', (a, b) => `${a.znacka} ${a.model}`.localeCompare(`${b.znacka} ${b.model}`, 'sk')]
  };
  let fk = '', sk = '';
  $('#flts').insertAdjacentHTML('afterend', '<div class="chips" id="flts2"></div>');
  $('#brand').insertAdjacentHTML('afterend', `<select id="sortsel" aria-label="Zoradiť">${Object.entries(SORTS).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('')}</select>`);
  const apply = () => {
    const f = F.find(x => x[0] === fk); view.pred = f ? f[2] : null; view.cmp = sk ? SORTS[sk][1] : null; window.skladRerender();
  };
  const paint = () => { const act = items.filter(i => Number(i.archiv) !== 1), arch = items.length - act.length;
    $('#flts2').innerHTML = F.map(([k, t, p, c]) => `<button class="${k === fk ? 'on' : ''}" data-f2="${k}">${t}${c ? ` (${act.filter(p).length})` : ''}</button>`).join('') + (arch ? `<button class="${view.showArchive ? 'on' : ''}" data-f2="arch">Archív (${arch})</button>` : ''); };
  document.addEventListener('click', e => { const b = e.target.closest('[data-f2]'); if (!b) return;
    if (b.dataset.f2 === 'arch') { view.showArchive = !view.showArchive; paint(); window.skladRerender(); return; }
    fk = fk === b.dataset.f2 ? '' : b.dataset.f2; paint(); apply(); });
  $('#sortsel').onchange = e => { sk = e.target.value; apply(); };
  new MutationObserver(() => { clearTimeout(window.__p10); window.__p10 = setTimeout(paint, 100); }).observe($('#list'), { childList: true });
  paint();

  // ---- čítačka kódov (USB / Bluetooth): EAN + Enter v hľadaní = +1 alebo otvorí pridanie ----
  $('#q').addEventListener('keydown', e => {
    if (e.key !== 'Enter' || !window.skladOnCode) return;
    const v = $('#q').value.trim(); if (!/^\d{8,14}$/.test(v)) return;
    e.preventDefault(); window.skladOnCode(v); $('#q').value = ''; $('#q').dispatchEvent(new Event('input')); $('#q').focus();
  });
})();

/* ===== nastroje11.js ===== */
/* Sklad – nástroje (dávka 11): Rozmiestniť kusy z Amadeusu do skladov podľa názvu. Načítať ako posledný (po nastroje9.js).
   Pomôcka, nie istota: názov rozlíši rúry, dosky, digestory a malé spotrebiče; zvyšok ide do Skladu. Presné miesto doplní inventúra. */
(() => {
  const RURY = /rur[ay]|trouba/, VST = /dosk|indukc|digestor|odsavac|aspir|-dos\b|-dos$|-dig\b|\bdig\b/;
  const MALE = /vysavac|kulma|zehl|mixer|kavovar|espresso|hriankovac|konvic|fritez|robot|toaster|\bfen\b|holic|zastrihav|ohrievac|ventilator|mikrovln|sekac|mlync|zvlhcov|raclette|grill|rychlovar|tycov|nivona|krups|rowenta|ariete|zelmer|sencor|moulinex|delonghi/;
  const LBL = { sklad: 'Sklad', male: 'Malé spotrebiče – sklad', vstavane: 'Vstavané spotrebiče – sklad (dosky, digestory)', rury: 'Vstavané rúry – sklad' };
  const target = i => { const n = norm(i.znacka + ' ' + i.model); return RURY.test(n) ? 'rury' : VST.test(n) ? 'vstavane' : MALE.test(n) ? 'male' : 'sklad'; };
  const gap = i => (Number(i.amadeus) || 0) - Number(i.sklad) - Number(i.predajna);
  const todo = () => items.filter(i => i.amcislo && Number(i.archiv) !== 1 && gap(i) > 0);
  document.body.insertAdjacentHTML('beforeend', '<dialog id="rz"></dialog>');
  const btn = '<button id="rzbtn" data-rz="open" hidden>Rozmiestniť</button>';
  if ($('#hbtn')) $('#hbtn').insertAdjacentHTML('beforebegin', btn); else ($('#acct') || $('header .bar')).insertAdjacentHTML('beforeend', btn);
  const upd = () => { const n = todo().length, b = $('#rzbtn'); b.hidden = !n; b.textContent = `Rozmiestniť (${n})`; };
  const g11 = got; got = function () { const r = g11.apply(this, arguments); upd(); return r; };
  upd();

  function dlg() {
    const g = {}; todo().forEach(i => { const t = target(i); (g[t] = g[t] || []).push(i); });
    $('#rz').innerHTML = `<h2 style="margin:0">Rozmiestniť podľa názvu</h2><p>Kusy, ktoré sú v Amadeuse, ale nie v žiadnom mieste v appke. Navrhnuté miesto podľa názvu; nie je istota, presné rozloženie (aj predajňu) doplníš inventúrou.</p>
      ${Object.keys(LBL).filter(k => g[k]).map(k => `<label style="display:flex;gap:.5rem;align-items:flex-start;font-weight:400"><input type="checkbox" data-rz-k="${k}" checked style="width:1.3rem;min-height:auto;margin-top:.2rem"><span><b>${esc(LBL[k])}</b>: ${g[k].length} produktov, ${g[k].reduce((a, i) => a + gap(i), 0)} ks<br><small>${g[k].slice(0, 5).map(i => esc(i.znacka + ' ' + i.model)).join(' · ')}</small></span></label>`).join('') || '<p>Nič na rozmiestnenie.</p>'}
      <div class="row"><button data-rz="close">Zavrieť</button><button class="main" data-rz="apply" ${Object.keys(g).length ? '' : 'disabled'}>Uplatniť</button></div>`;
    if (!$('#rz').open) $('#rz').showModal();
  }
  function apply() {
    const on = [...document.querySelectorAll('#rz [data-rz-k]:checked')].map(x => x.dataset.rzK), changes = [];
    todo().forEach(i => { const t = target(i); if (on.includes(t)) changes.push({ id: i.id, loc: t, delta: gap(i) }); });
    if (!changes.length) return; if (!confirm(`Rozmiestniť ${changes.length} produktov?`)) return;
    send({ action: 'adjmany', place: 'rozmiestnenie podľa názvov', changes }); $('#rz').close();
    if (window.skladToast) window.skladToast(`Rozmiestnenie odoslané: ${changes.length} produktov.`);
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-rz]'); if (!b) return; const a = b.dataset.rz; if (a === 'open') dlg(); else if (a === 'close') $('#rz').close(); else if (a === 'apply') apply(); });
})();

/* ===== nastroje12.js ===== */
/* Sklad – nástroje (dávka 12): parametre produktu (úprava, AI doplnenie), filtre podľa parametrov, ceny a parametre na karte.
   Načítať po nastroje10.js. Vyžaduje nový Code.gs. Používa: items, cat, ceny, call, send, who, opt, openEdit, edId, norm, esc, $. */
(() => {
  const P = ['energ', 'kapacita', 'rozmery', 'hlucnost', 'farba', 'typinst', 'popis', 'kody', 'eprel'];
  const L = { energ: ['Energ. trieda', 'A, B, C…'], kapacita: ['Kapacita / objem', '9 kg / 340 l'], rozmery: ['Rozmery (Š×H×V cm)', '60×59×85'], hlucnost: ['Hlučnosť', '72 dB'], farba: ['Farba', 'biela / nerez'],
    typinst: ['Typ inštalácie', 'voľne stojaci / vstavaný'], popis: ['Krátky popis pre zákazníka', ''], kody: ['Alternatívne kódy (E-Nr, PNC, 12NC, Art.No…)', ''], eprel: ['Odkaz EPREL (energetický štítok)', ''] };
  const byId = id => items.find(i => i.id === id);
  const num = s => { const m = String(s || '').replace(',', '.').match(/\d+(\.\d+)?/); return m ? Number(m[0]) : 0; };
  const eur = n => n.toLocaleString('sk-SK', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  const view = window.skladView;

  // ---- Úprava produktu: parametre ----
  const anchor = $('#ecancel').parentElement.id === 'edlg' ? $('#ecancel') : $('#ecancel').parentElement;
  anchor.insertAdjacentHTML('beforebegin', `<details id="pbox" style="margin-top:.75rem"><summary><b>Parametre pre zákazníka a ďalšie kódy</b></summary>
    <button type="button" class="sm" id="peai" style="margin:.5rem 0">Doplniť parametre cez AI</button><div id="peinfo" style="font-size:.85rem;color:var(--muted)"></div>
    ${P.map(k => `<label>${L[k][0]}<input id="pe_${k}" placeholder="${esc(L[k][1])}"></label>`).join('')}
    <label style="display:flex;gap:.5rem;align-items:center;font-weight:400"><input type="checkbox" id="peok" style="width:1.3rem;min-height:auto"> Údaje som overil</label></details>`);
  let aiUsed = false;
  const fill = id => { const i = byId(id); if (!i) return; aiUsed = /AI/.test(i.parzdroj || ''); P.forEach(k => { $('#pe_' + k).value = i[k] || ''; }); $('#peok').checked = false;
    $('#peinfo').textContent = i.parzdroj ? 'Zdroj údajov: ' + i.parzdroj : ''; $('#pbox').open = P.some(k => i[k]); };
  const oe = openEdit; openEdit = function (id) { oe.apply(this, arguments); fill(id); };
  $('#peai').onclick = async () => {
    const b = $('#peai'); b.disabled = true; $('#peinfo').textContent = 'AI hľadá údaje…';
    try { const j = await call({ action: 'aipar', who, brand: $('#eb').value.trim(), model: $('#em').value.trim(), category: $('#ec').value.trim() }); let n = 0;
      P.forEach(k => { if (j.par[k] && !$('#pe_' + k).value.trim()) { $('#pe_' + k).value = j.par[k]; n++; } }); aiUsed = aiUsed || n > 0; $('#pbox').open = true;
      $('#peinfo').textContent = n ? `AI doplnila ${n} ${n === 1 ? 'pole' : n < 5 ? 'polia' : 'polí'}. Údaje over, môžu byť nepresné.` : 'AI nenašla nič spoľahlivé (alebo je všetko vyplnené).'; }
    catch (e) { $('#peinfo').textContent = 'Chyba: ' + e.message; } finally { b.disabled = false; }
  };
  $('#esave').onclick = () => {
    const d = { brand: $('#eb').value.trim(), model: $('#em').value.trim(), category: $('#ec').value.trim(), price: $('#ep').value.trim(), note: $('#en').value.trim() };
    if (!d.brand || !d.model || !d.category) { alert('Vyplň značku, model aj druh.'); return; }
    const par = {}; P.forEach(k => { par[k] = $('#pe_' + k).value.trim(); });
    par.parzdroj = !P.some(k => par[k]) ? '' : (aiUsed && !$('#peok').checked) ? 'AI (overiť)' : 'ručne';
    $('#edlg').close(); send({ action: 'edit', id: edId, ...d, par });
  };
  const o12 = opt; opt = function (b) { if (b && b.action === 'edit' && b.par) { const it = byId(b.id); if (it) Object.assign(it, b.par); } return o12.apply(this, arguments); };

  // ---- Karta: naša cena, Heureka a parametre ----
  const decorate = () => document.querySelectorAll('#list .card').forEach(c => {
    if (c.dataset.x12) return; const i = byId(c.dataset.id); if (!i) return; c.dataset.x12 = '1';
    const head = c.querySelector('.head'); head.querySelectorAll('.meta').forEach(m => { if (/^(Heureka:|cca )/.test(m.textContent)) m.remove(); });   // nahradené riadkom nižšie
    const p = Number(i.amcena) || num(i.cena), h = ceny[i.id]; let a = '';
    if (p) a += `Naša cena <b>${eur(p)}</b>`;
    if (h) { const d = Number(h.med) ? p / Number(h.med) - 1 : null, old = Date.now() - new Date(h.at) > 30 * 864e5;
      a += `${a ? ' · ' : ''}Heureka ${eur(Number(h.min))} – ${eur(Number(h.max))} (medián ${eur(Number(h.med))})` + (d !== null && p ? ` · <span class="${d > 0.005 ? 'zero' : 'pos'}">${d > 0 ? '+' : ''}${(d * 100).toFixed(0)} % oproti mediánu</span>` : '') + (old ? ' · <span class="zero">stará cena</span>' : ''); }
    const par = [i.kapacita, i.energ && 'trieda ' + i.energ, i.rozmery && i.rozmery + ' cm', i.hlucnost, i.farba, i.typinst].filter(Boolean).join(' · ');
    head.insertAdjacentHTML('beforeend', (a ? `<div class="meta">${a}</div>` : '') + (par ? `<div class="meta">${esc(par)}${/AI/.test(i.parzdroj || '') ? ' <span class="zero">(AI, over)</span>' : ''}</div>` : ''));
  });
  new MutationObserver(decorate).observe($('#list'), { childList: true }); decorate();

  // ---- Filtre podľa parametrov (po výbere druhu) ----
  $('#flts2').insertAdjacentHTML('afterend', '<div class="chips" id="flts3" hidden></div>');
  const fsel = { kap: '', en: '', farba: '', typ: '' };
  const pred = () => (fsel.kap || fsel.en || fsel.farba || fsel.typ) ? i => (!fsel.kap || num(i.kapacita) === Number(fsel.kap)) && (!fsel.en || String(i.energ || '').trim().toUpperCase() === fsel.en) &&
    (!fsel.farba || norm(i.farba).trim() === fsel.farba) && (!fsel.typ || norm(i.typinst).trim() === fsel.typ) : null;
  const paintF = () => {
    const base = items.filter(i => Number(i.archiv) !== 1 && (!cat || i.kategoria === cat)), o = { kap: new Map(), en: new Map(), farba: new Map(), typ: new Map() };
    base.forEach(i => { const n = num(i.kapacita); if (n && !o.kap.has(n)) o.kap.set(n, String(i.kapacita).trim()); const e = String(i.energ || '').trim().toUpperCase(); if (e) o.en.set(e, e);
      if (i.farba) o.farba.set(norm(i.farba).trim(), String(i.farba).trim()); if (i.typinst) o.typ.set(norm(i.typinst).trim(), String(i.typinst).trim()); });
    const any = cat && Object.values(o).some(m => m.size); $('#flts3').hidden = !any; if (!any) return;
    const sel = (k, t, m, cmp) => m.size ? `<select data-fp="${k}"><option value="">${t}: všetko</option>${[...m].sort(cmp).map(([v, l]) => `<option value="${esc(v)}" ${String(fsel[k]) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>` : '';
    $('#flts3').innerHTML = sel('kap', 'Kapacita', o.kap, (a, b) => a[0] - b[0]) + sel('en', 'Energ. trieda', o.en, (a, b) => a[0].localeCompare(b[0])) + sel('farba', 'Farba', o.farba, (a, b) => a[1].localeCompare(b[1], 'sk')) + sel('typ', 'Inštalácia', o.typ, (a, b) => a[1].localeCompare(b[1], 'sk'));
  };
  new MutationObserver(() => { clearTimeout(window.__p12); window.__p12 = setTimeout(paintF, 120); }).observe($('#list'), { childList: true }); paintF();
  document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.fp; if (!k) return; fsel[k] = e.target.value; view.pred2 = pred(); window.skladRerender(); });
  document.addEventListener('click', e => { if (e.target.closest('[data-cat]')) { Object.keys(fsel).forEach(k => { fsel[k] = ''; }); view.pred2 = null; } }, true);   // nový druh = nové filtre
})();
