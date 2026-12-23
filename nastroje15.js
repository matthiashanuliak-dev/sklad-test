/* Sklad – dávka 15: Roztriedenie produktov s druhom „ostatné“ (pravidlá + AI, s kontrolou pred uložením).
   Vyžaduje Doplnok.gs (aicat_, catmany_). Ukladajú sa len riadky, ktoré si videl v zozname. */
(() => {
  const KW = [['umývačka', /mycka|umyvack/], ['práčka', /pracka|prack/], ['sušička', /susick|susic/], ['rúra', /\brur[ay]\b|-rura|trouba/], ['digestor', /digestor|odsavac/], ['varná doska', /-dos\b|dosk[ay]\b|indukcn/],
    ['chladnička', /chladnic|mraznic|\bchlad/], ['kanvica', /kanvic|konvic/], ['fritéza', /fritez|airfry/], ['hriankovač', /hriankov|toaster/], ['gril', /\bgril|sendvic|raclette/],
    ['kávovar', /kavovar|presso|kapsul/], ['kuchynský robot', /robot|mlync|odstav|mixer|tycov/], ['fén', /\bfen\b|-fen\b|kulm|lokn/], ['holiaci strojček', /holic|zastrihav/],
    ['ohrievač', /ohrievac|ventilat|zvlhcov|radiat|teplomet|konvektor/], ['reproduktor', /reprod|\brepro\b/], ['slúchadlá', /sluchad/], ['rádio', /radio/],
    ['vysávač', /vysavac|vysav/], ['žehlička', /zehlick|zehlen|parn/], ['mikrovlnka', /mikrovln/], ['televízor', /\btv\b|televiz/],
    ['príslušenstvo', /vreck|sacok|sacky|filter|odvapn|kabel|predlzov|bater|poistk|hadic|puzdro|kefa|adapter|nabijac|stojan|drziak/]];
  const PAGE = 100;
  document.body.insertAdjacentHTML('beforeend', '<dialog id="ctd" style="width:min(46rem,98vw)"></dialog>');
  $('#acct').insertAdjacentHTML('beforeend', '<button data-ct="open">Roztriediť „ostatné“</button>');
  const d = $('#ctd'); let list = [], draft = {}, shown = PAGE, rW = '', rK = '', rAll = false, note = '';
  const ready = () => list.slice(0, shown).filter(i => draft[i.id]);
  const paint = () => {
    const n = ready().length, left = list.filter(i => !draft[i.id]).length;
    d.innerHTML = `<h2 style="margin:0">Roztriediť „ostatné“ (${list.length})</h2>
      <p style="margin:.4rem 0">Pripravené na uloženie: <b>${n}</b> · bez návrhu: <b>${left}</b><br><small>Ukladajú sa len riadky, ktoré vidíš v zozname. Návrh môžeš prepísať alebo zmazať.</small></p>
      <details style="margin:.5rem 0"${note ? ' open' : ''}><summary><b>Vlastné pravidlo: slovo → druh</b></summary>
        <div class="row" style="align-items:center"><input id="ctw" value="${esc(rW)}" placeholder="slovo v názve (kmeň, napr. hadic)"><input id="ctk" list="catlist" value="${esc(rK)}" placeholder="druh (napr. hadica)"><button type="button" data-ct="rule">Použiť</button></div>
        <label style="display:flex;gap:.5rem;align-items:center;font-weight:400"><input type="checkbox" id="cta" style="width:1.3rem;min-height:auto" ${rAll ? 'checked' : ''}> Aj produkty, ktoré už majú iný druh</label>
        ${note ? `<div class="pos">${esc(note)}</div>` : ''}</details>
      <div class="row"><button type="button" data-ct="ai" ${left ? '' : 'disabled'}>AI navrhne ďalších 50</button><button type="button" class="main" data-ct="save" ${n ? '' : 'disabled'}>Uložiť (${n})</button><button type="button" data-ct="x">Zavrieť</button></div>
      <div style="max-height:48vh;overflow:auto;margin-top:.5rem">${list.slice(0, shown).map(i => `<div style="display:flex;gap:.5rem;align-items:center;padding:.3rem 0;border-bottom:1px solid var(--edge)"><span style="flex:1"><b>${esc(i.znacka)}</b> ${esc(i.model)}</span><input list="catlist" data-ci="${esc(i.id)}" value="${esc(draft[i.id] || '')}" placeholder="druh…" style="width:10rem;min-height:2.4rem"></div>`).join('') || '<p class="pos">Všetko má druh.</p>'}
        ${list.length > shown ? `<div style="text-align:center;padding:.6rem"><button type="button" data-ct="more">Zobraziť ďalších ${Math.min(PAGE, list.length - shown)}</button></div>` : ''}</div>`;
  };
  d.oninput = e => {
    if (e.target.id === 'ctw') { rW = e.target.value; return; } if (e.target.id === 'ctk') { rK = e.target.value; return; }
    const id = e.target.dataset.ci; if (!id) return; draft[id] = e.target.value.trim().toLowerCase();
    const n = ready().length, b = d.querySelector('[data-ct="save"]'); b.textContent = `Uložiť (${n})`; b.disabled = !n;
  };
  d.onchange = e => { if (e.target.id === 'cta') rAll = e.target.checked; };
  d.onclick = async e => {
    const b = e.target.closest('[data-ct]'), a = b?.dataset.ct; if (!a) return;
    if (a === 'x') d.close();
    else if (a === 'more') { shown += PAGE; paint(); }
    else if (a === 'rule') {
      const w = norm(rW).trim(), k = rK.trim().toLowerCase();
      if (w.length < 3 || !k) return alert('Zadaj slovo (aspoň 3 znaky) a druh.');
      const hit = items.filter(i => Number(i.archiv) !== 1 && (rAll || !i.kategoria || i.kategoria === 'ostatné') && norm(`${i.znacka} ${i.model}`).includes(w));
      if (!hit.length) { note = `Slovo „${rW}“ sa nenašlo v žiadnom produkte.`; return paint(); }
      const have = new Set(list); hit.forEach(i => { draft[i.id] = k; if (!have.has(i)) list.push(i); });
      list.sort((a, b) => !!draft[b.id] - !!draft[a.id]); shown = Math.max(shown, hit.length);   // všetko, čo pravidlo zmenilo, musí byť vidieť
      note = `Pravidlo „${rW}“ → ${k}: ${hit.length} produktov. Skontroluj a ulož.`; rW = ''; paint();
    }
    else if (a === 'save') {
      const map = Object.fromEntries(ready().filter(i => draft[i.id] !== 'ostatné').map(i => [i.id, draft[i.id]]));
      b.disabled = true; b.textContent = 'Ukladám…';
      try { const j = await call({ action: 'catmany', map, who }); d.close(); load(); window.skladToast?.(`✓ Roztriedených ${j.changed} produktov`); }
      catch (err) { alert(err.message); b.disabled = false; b.textContent = 'Uložiť'; }
    } else if (a === 'ai') {
      b.disabled = true; b.textContent = 'AI…';
      const batch = list.filter(i => !draft[i.id]).slice(0, 50);
      try {
        const j = await call({ action: 'aicat', rows: batch.map(i => ({ id: i.id, n: `${i.znacka} ${i.model}` })), cats: [...new Set(items.map(i => i.kategoria).filter(c => c && c !== 'ostatné'))] });
        Object.entries(j.map || {}).forEach(([k, v]) => { if (v && v !== 'ostatné') draft[k] = v; });
        shown = Math.max(shown, Math.max(...batch.map(i => list.indexOf(i))) + 1);   // všetko, čo AI navrhla, musí byť vidieť
        paint();
      } catch (err) { alert(err.message); paint(); }
    }
  };
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-ct="open"]')) return;
    const todo = items.filter(i => Number(i.archiv) !== 1 && (!i.kategoria || i.kategoria === 'ostatné')); draft = {};
    todo.forEach(i => { const h = KW.find(([, r]) => r.test(norm(`${i.znacka} ${i.model}`))); if (h) draft[i.id] = h[0]; });
    list = todo.slice().sort((a, b) => !!draft[b.id] - !!draft[a.id]); shown = PAGE; paint(); d.showModal();
  });
})();
