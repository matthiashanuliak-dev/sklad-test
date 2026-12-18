/* Sklad – nástroje (dávka 3): import Amadeusu s dátumom posledného pohybu + upozornenie na staré karty.
   Načítať v index.html po hlavnom skripte. Používa: icsv, amadeus, items, send, esc, norm, ak, $.
   Vyžaduje aktualizovaný Code.gs (import s 3. stĺpcom). */
(() => {
  const OLD_YEARS = 3;   // karta bez pohybu dlhšie ako toto sa označí ako stará
  const imap = $('#imap');
  imap.insertAdjacentHTML('beforeend', '<label>Stĺpec s posledným pohybom (nepovinné)<select id="id3"></select></label><label>Stĺpec s nákupnou cenou bez DPH (nepovinné)<select id="id4"></select></label><label>Stĺpec s predajnou cenou s DPH (nepovinné)<select id="id5"></select></label>');

  // Po načítaní súboru doplň tretí výber a predvyber stĺpce podľa názvu hlavičky
  new MutationObserver(() => {
    const opts = [...$('#ic').options];
    const html = '<option value="">— žiadny —</option>' + opts.map(o => `<option value="${o.value}">${esc(o.textContent)}</option>`).join('');
    $('#id3').innerHTML = $('#id4').innerHTML = $('#id5').innerHTML = html;
    const pick = (sel, re) => { const o = opts.find(x => re.test(norm(x.textContent))); if (o) sel.value = o.value; };
    pick($('#ic'), /nazov/); pick($('#in'), /mnozstvo|pocet/); pick($('#id3'), /pohyb/); pick($('#id4'), /nakup/); pick($('#id5'), /predaj/);   // norm() zahodí diakritiku aj veľké písmená
  }).observe($('#ic'), { childList: true });

  const iso = s => { const m = String(s || '').trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : /^\d{4}-\d{2}-\d{2}/.test(s) ? String(s).slice(0, 10) : ''; };
  $('#igo').onclick = async () => {
    const a = +$('#ic').value, b = +$('#in').value, c = $('#id3').value === '' ? -1 : +$('#id3').value, c4 = $('#id4').value === '' ? -1 : +$('#id4').value, c5 = $('#id5').value === '' ? -1 : +$('#id5').value;
    const num = x => Number(String(x || '').replace(/\s/g, '').replace(',', '.')) || 0;
    const rows = icsv.slice(1).map(r => [String(r[a] || ''), Number(String(r[b] || '').replace(/\s/g, '').replace(',', '.')) || 0, c < 0 ? '' : iso(r[c]), c4 < 0 ? 0 : num(r[c4]), c5 < 0 ? 0 : num(r[c5])]).filter(r => r[0].trim());
    $('#igo').disabled = true;
    try { await send({ action: 'import', rows }); } finally { $('#igo').disabled = false; }
    $('#idlg').close();
  };

  // Posledný pohyb v Amadeuse pri karte (zhoda podľa modelu, rovnako ako porovnanie počtov)
  let ref = null, keys = [];
  const cache = new Map();
  const last = i => {
    if (ref !== amadeus) { ref = amadeus; keys = amadeus.map(r => ak(r[0])); cache.clear(); }
    if (cache.has(i.id)) return cache.get(i.id);
    const k = ak(i.model); let m = '';
    if (k.length >= 4) amadeus.forEach((r, n) => { if (r[2] && keys[n].includes(k) && String(r[2]) > m) m = String(r[2]); });
    cache.set(i.id, m); return m;
  };
  const decorate = () => document.querySelectorAll('#list .card').forEach(c => {
    if (c.dataset.x3 || !amadeus.length) return;
    const i = items.find(x => x.id === c.dataset.id); if (!i) return; c.dataset.x3 = '1';
    const d = last(i); if (!d) return;
    const old = (Date.now() - new Date(d)) / 31557600000 > OLD_YEARS;
    c.querySelector('.head').insertAdjacentHTML('beforeend', `<div class="meta ${old ? 'zero' : ''}">Amadeus: posledný pohyb ${new Date(d).toLocaleDateString('sk-SK')}${old ? ' · stará karta' : ''}</div>`);
  });
  new MutationObserver(decorate).observe($('#list'), { childList: true });
  decorate();
})();
