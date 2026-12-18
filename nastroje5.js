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
  #sd .help{font-size:.85rem;color:var(--muted);margin:.75rem 0}
  #sd .foot2{display:flex;justify-content:space-between;align-items:center;gap:.5rem;border-top:1px solid var(--edge);padding-top:.75rem}
  #sd .foot2 a{color:#9db7ff;font-weight:700;text-decoration:underline;cursor:pointer}
  </style>`);
  document.body.insertAdjacentHTML('beforeend', `<dialog id="sd"><h2 style="margin:0">Skenovať alebo nájsť podľa fotky</h2>
    <div class="seg"><span>Cieľ:</span><button type="button" data-s="loc" data-v="sklad">Sklad</button><button type="button" data-s="loc" data-v="predajna">Predajňa</button><button type="button" data-s="loc" data-v="male">Malé spotrebiče</button><button type="button" data-s="loc" data-v="vstavane">Vstavané spotrebiče</button><button type="button" data-s="loc" data-v="rury">Vstavané rúry</button>
    <label><input type="checkbox" id="bt"> Dávkový príjem (+1 bez zatvárania)</label></div>
    <div class="big"><button class="main" data-s="cam">Živá kamera</button><button data-s="photo">Odfoť / nahraj fotku</button></div>
    <div id="live" hidden></div>
    <p class="help">Živá kamera číta čiarové kódy (EAN-13/8, UPC, ITF, Code 128/39), QR a DataMatrix. Výrobný štítok odfoť, prečíta ho AI (ako pri pridávaní z fotky).</p>
    <div class="foot2"><a data-s="manual">Zadať produkt ručne</a><button data-s="close">Zavrieť</button></div></dialog>`);
  $('#q').insertAdjacentHTML('afterend', '<button id="scanbtn" data-s="open">Skenovať</button>');
  const sd = $('#sd');
  let cam = null, last = '', lastT = 0;
  const loc = () => ['predajna', 'male', 'vstavane', 'rury'].includes(localStorage.getItem('loc')) ? localStorage.getItem('loc') : 'sklad';
  const LB = { sklad: 'sklad', predajna: 'predajňa', male: 'malé spotrebiče', vstavane: 'vstavané spotrebiče', rury: 'vstavané rúry' };
  const paintLoc = () => sd.querySelectorAll('[data-s=loc]').forEach(b => b.classList.toggle('on', b.dataset.v === loc()));

  async function stopCam() { if (cam) { const c = cam; cam = null; try { await c.stop(); } catch (e) {} try { c.clear(); } catch (e) {} } $('#live').hidden = true; }
  const closeAll = async () => { await stopCam(); if (sd.open) sd.close(); };
  sd.addEventListener('close', stopCam);

  function manual(ean, msg) {   // formulár pridania existujúceho okna #dlg
    $('#fl').value = loc(); $('#add').click();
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

  async function startCam() {
    if (typeof Html5Qrcode === 'undefined') { alert('Knižnica na čítanie kódov sa nenačítala. Skontroluj internet.'); return; }
    await stopCam(); $('#live').hidden = false;
    try {
      const f = window.Html5QrcodeSupportedFormats, fm = f ? [f.EAN_13, f.EAN_8, f.UPC_A, f.UPC_E, f.ITF, f.CODE_128, f.CODE_39, f.QR_CODE, f.DATA_MATRIX] : undefined;
      cam = new Html5Qrcode('live', fm ? { formatsToSupport: fm } : undefined);
      await cam.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 280, height: 160 } }, onCode, () => {});
    } catch (e) { await stopCam(); alert('Kameru sa nepodarilo spustiť: ' + (e.message || e) + '. Povoľ kameru pre túto stránku alebo použi „Odfoť / nahraj fotku".'); }
  }

  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-s]'); if (!b) return; const a = b.dataset.s;
    if (a === 'open') { paintLoc(); sd.showModal(); }
    else if (a === 'loc') { localStorage.setItem('loc', b.dataset.v); paintLoc(); }
    else if (a === 'cam') startCam();
    else if (a === 'photo') { stopCam(); sd.close(); $('#fl').value = loc(); $('#add').click(); $('#file').click(); }   // bez await: výber súboru potrebuje priamy klik
    else if (a === 'manual') { await closeAll(); manual('', ''); }
    else if (a === 'close') closeAll();
  });
})();
