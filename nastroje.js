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
  const shown = () => [...document.querySelectorAll('#list .card')].map(c => byId(c.dataset.id)).filter(Boolean);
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
    else if (a === 'tools') open(`<h2 style="margin:0">Nástroje</h2><div class="stack"><button data-n="tags">Cenovky zobrazených produktov</button><button data-n="order">Zoznam na objednanie</button><button data-n="dups">Možné duplicity</button><button data-n="inv">Tlač inventúry (zobrazené)</button></div>`);
    else if (a === 'tags') tagsDialog(shown().map(i => i.id));
    else if (a === 'tag1') tagsDialog([id]);
    else if (a === 'tagprint') { const d = Math.min(99, Math.max(0, Number(String($('#ndisc').value).replace(',', '.')) || 0)); printHtml(`<div class="tags">${tagIds.map(x => tagHtml(byId(x), d)).join('')}</div>`); }
    else if (a === 'order') orderDialog();
    else if (a === 'ocopy') navigator.clipboard?.writeText(orderRows(orderT()).map(orderLine).join('\n'));
    else if (a === 'oprint') printHtml('<h2>Na objednanie – ' + new Date().toLocaleDateString('sk-SK') + '</h2><table><tbody>' + orderRows(orderT()).map(i => `<tr><td>${esc(i.znacka)}</td><td>${esc(i.model)}</td><td>${esc(i.kategoria)}</td><td>${qty(i)} ks</td></tr>`).join('') + '</tbody></table>');
    else if (a === 'dups') dupDialog();
    else if (a === 'inv') inventoryPrint();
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
