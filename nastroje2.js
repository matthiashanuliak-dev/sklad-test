/* Sklad – nástroje (dávka 2): hlasové hľadanie, porovnanie, „Späť" pri − a +.
   Načítať v index.html po hlavnom skripte (nezávisí od nastroje.js). Používa: items, ceny, send, esc, $, render. */
(() => {
  document.head.insertAdjacentHTML('beforeend', `<style>
  #mic.on{background:var(--blue-hi);color:#0a1030;border-color:var(--blue-hi)}
  #cd table{width:100%;border-collapse:collapse;font-size:.9rem}
  #cd th,#cd td{padding:.4rem .5rem;border-bottom:1px solid rgba(255,255,255,.14);text-align:left;vertical-align:top}
  #cd th{color:var(--muted);font-weight:700;white-space:nowrap}
  #cd .wide{overflow-x:auto;margin:.5rem 0}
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
  const hk = id => { const c = ceny[id]; return c ? `${esc(c.min)} – ${esc(c.max)} €, medián ${esc(c.med)} € (${esc(c.n)} ponúk, ${new Date(c.at).toLocaleDateString('sk-SK')})` : '—'; };
  function compare() {
    const r = [...sel].map(byId).filter(Boolean);
    const row = (l, f) => `<tr><th>${l}</th>${r.map(i => `<td>${f(i)}</td>`).join('')}</tr>`;
    cd.innerHTML = `<h2 style="margin:0">Porovnanie</h2><div class="wide"><table>
      ${row('Značka', i => esc(i.znacka))}${row('Model', i => '<b>' + esc(i.model) + '</b>')}${row('Druh', i => esc(i.kategoria))}
      ${row('Sklad', i => esc(i.sklad))}${row('Predajňa', i => esc(i.predajna))}${row('Spolu', i => qty(i))}
      ${row('Cena', i => i.cena ? esc(i.cena) + ' €' : '—')}${row('Heureka', i => hk(i.id))}${row('Poznámka', i => esc(i.poznamka || '—'))}
      </table></div><div class="row"><button data-c="clear">Zrušiť výber</button><button class="main" data-c="close">Zavrieť</button></div>`;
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
