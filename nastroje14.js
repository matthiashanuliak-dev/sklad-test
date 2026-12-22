/* ===== Rýchla kamera + jednoduché ovládanie ===== */
(() => {
  if (typeof Html5Qrcode === 'undefined') return;
  $('[data-s="cam"]') && ($('[data-s="cam"]').textContent = 'Naskenovať kód');
  $('[data-s="photo"]') && ($('[data-s="photo"]').textContent = 'Odfotiť štítok');

  const gs1 = t => { const m = String(t).match(/01(\d{14})/); return m ? m[1].replace(/^0(?=\d{13}$)/, '') : t; };
  const findAll = t => {
    const c = gs1(t), dg = String(c).replace(/\D/g, ''), k = ak(c);
    return items.find(i => (dg.length >= 8 && (String(i.ean) === dg || String(i.amcislo) === dg)) || ak(i.model) === k || ak(i.amcislo) === k ||
      (k.length >= 5 && [i.kody, i.poznamka].some(v => v && ak(v).includes(k))));
  };
  const H0 = Html5Qrcode, S0 = H0.prototype.start;
  window.Html5Qrcode = function (id, cfg) { const o = new H0(id, cfg); o._xid = id; return o; };
  Object.assign(window.Html5Qrcode, H0); window.Html5Qrcode.prototype = H0.prototype;

  H0.prototype.start = async function (cam, cfg, ok, err) {
    const pass = t => { const h = findAll(t); return ok(h ? (String(h.ean || '').replace(/\D/g, '').length >= 8 ? h.ean : h.model) : gs1(t)); };
    if (!('BarcodeDetector' in window) || !this._xid) return S0.call(this, cam, cfg, pass, err);
    const sup = await BarcodeDetector.getSupportedFormats().catch(() => []);
    const fm = ['ean_13','ean_8','upc_a','upc_e','code_128','code_39','itf','qr_code','data_matrix'].filter(f => sup.includes(f));
    const det = new BarcodeDetector(fm.length ? { formats: fm } : undefined);
    const vc = typeof cam === 'string' ? { deviceId: { exact: cam } } : (cam || { facingMode: 'environment' });
    const stream = await navigator.mediaDevices.getUserMedia({ video: { ...vc, width: { ideal: 1280 }, height: { ideal: 720 } } });
    const track = stream.getVideoTracks()[0], el = document.getElementById(this._xid), cap = track.getCapabilities?.() || {};
    try { await track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }); } catch (e) {}
    const v = Object.assign(document.createElement('video'), { playsInline: true, muted: true, autoplay: true, srcObject: stream });
    v.style.cssText = 'width:100%;border-radius:14px;display:block';
    el.replaceChildren(v); await v.play();

    let run = 1;
    (async () => {
      while (run) {
        if (v.readyState >= 2) try {
          const r = await det.detect(v), p = r.find(x => x.rawValue && findAll(x.rawValue)) || r.find(x => /ean|upc/.test(x.format) || /01\d{14}/.test(x.rawValue)) || r[0];
          if (p?.rawValue && run) pass(p.rawValue);
        } catch (e) {}
        await new Promise(r => setTimeout(r, 80));
      }
    })();

    const zf = cap.zoom ? { isSupported: () => true, min: () => cap.zoom.min, max: () => cap.zoom.max, step: () => cap.zoom.step || .1,
      value: () => track.getSettings?.().zoom || cap.zoom.min, apply: z => track.applyConstraints({ advanced: [{ zoom: z }] }) } : { isSupported: () => false };
    Object.assign(this, {
      applyVideoConstraints: c => track.applyConstraints(c),
      getRunningTrackCameraCapabilities: () => ({ zoomFeature: () => zf }),
      stop: async () => { if (run) { run = 0; stream.getTracks().forEach(t => t.stop()); v.remove(); } },
      clear: () => { el.innerHTML = ''; }
    });

    const box = document.querySelector('dialog[open]');
    if (cap.torch && box) {
      box.querySelector('.xtorch')?.remove();
      let on = false; const b = Object.assign(document.createElement('button'), { type: 'button', className: 'xtorch', textContent: 'Zapnúť svetlo' });
      b.style.cssText = 'width:100%;margin-top:.5rem';
      b.onclick = () => { on = !on; track.applyConstraints({ advanced: [{ torch: on }] }); b.classList.toggle('on', on); b.textContent = on ? 'Vypnúť svetlo' : 'Zapnúť svetlo'; };
      el.insertAdjacentElement('beforebegin', b);
    }
  };

  let keepEan = '';
  const L14 = { sklad: 'Sklad', predajna: 'Predajňa', male: 'Malé spotrebiče', vstavane: 'Vstavané spotrebiče', rury: 'Vstavané rúry' };
  const beep = () => { try { const a = new (window.AudioContext || webkitAudioContext)(), o = a.createOscillator(); o.frequency.value = 1200; o.connect(a.destination); o.start(); setTimeout(() => { o.stop(); a.close(); }, 90); } catch (e) {} };
  const s14 = send;
  send = function (b) {
    if (b?.action === 'add' && !b.ean && keepEan) { b.ean = keepEan; keepEan = ''; }
    const r = s14.apply(this, arguments);
    if (b && !b._undo && (b.action === 'add' || (b.action === 'adjust' && b.delta > 0))) {
      beep();
      const it = b.id && items.find(i => i.id === b.id), name = it ? `${it.znacka} ${it.model}` : `${b.brand || ''} ${b.model || ''}`.trim();
      const txt = `✓ Pridané do ${L14[b.loc] || b.loc}: ${name} (+${b.qty || b.delta || 1} ks)`;
      if ($('#sd')?.open) {
        if (!$('#sdok')) $('#live').insertAdjacentHTML('beforebegin', '<div id="sdok" class="tip pos" style="font-weight:700;border-color:var(--ok)"></div>');
        $('#sdok').textContent = txt; $('#sdok').hidden = false;
      } else if (b.action === 'add' && window.skladToast) window.skladToast(esc(txt));
    }
    return r;
  };
  $('#sd')?.addEventListener('close', () => { if ($('#sdok')) $('#sdok').hidden = true; });
  $('#dlg').addEventListener('close', () => { keepEan = ''; $('#file').hidden = false; });

  new MutationObserver(() => {
    const tip = $('#tips .tip'), m = tip && !$('#xkq') && tip.textContent.match(/^Neznámy kód (.+?)\./); if (!m) return;
    const code = gs1(m[1].trim()), dg = code.replace(/\D/g, '');
    $('#form').hidden = $('#save').hidden = $('#file').hidden = true;
    tip.innerHTML = `<b style="font-size:1.1rem">Tento kód ešte nepoznám (${esc(code)})</b>
      <div id="xkfind" style="margin:.5rem 0;color:var(--muted)">${dg.length >= 8 ? 'Hľadám názov produktu… chvíľku počkaj.' : ''}</div>
      <div class="row"><button type="button" class="main" id="xkai">Odfotiť štítok (doplní sa samo)</button><button type="button" id="xkman">Napísať ručne</button></div>
      <label style="margin-top:1rem">Alebo tento tovar už v zozname máme? Vyhľadaj ho:<input id="xkq" placeholder="Napíš značku alebo model…"></label><div id="xkl"></div>`;
    const assign = it => {
      send({ action: 'edit', id: it.id, brand: it.znacka, model: it.model, category: it.kategoria, price: it.cena, note: it.poznamka, par: { kody: [it.kody, code].filter(Boolean).join(', ') } });
      send({ action: 'adjust', id: it.id, loc: $('#fl').value, delta: 1 });
      $('#dlg').close(); window.skladToast?.(`Kód uložený k: ${esc(it.znacka)} ${esc(it.model)} (+1 ks)`);
    };
    $('#xkai').onclick = () => { keepEan = dg.length >= 8 ? dg : ''; $('#file').click(); };
    $('#xkman').onclick = () => { $('#form').hidden = $('#save').hidden = false; $('#fb').focus(); };
    $('#xkq').oninput = () => {
      const tk = norm($('#xkq').value).split(/\s+/).filter(Boolean);
      $('#xkl').innerHTML = tk.length ? items.filter(i => Number(i.archiv) !== 1 && tk.every(w => norm(`${i.znacka} ${i.model}`).includes(w))).slice(0, 6)
        .map(i => `<button type="button" data-xk="${esc(i.id)}" style="width:100%;text-align:left;margin-top:.4rem">+1 ks → <b>${esc(i.znacka)} ${esc(i.model)}</b></button>`).join('') : '';
    };
    $('#xkl').onclick = e => { const b = e.target.closest('[data-xk]'), it = b && items.find(x => x.id === b.dataset.xk); if (it) assign(it); };
    if (dg.length >= 8) call({ action: 'ean', ean: dg, cats: [...new Set(items.map(i => i.kategoria).filter(Boolean))].slice(0, 40) }).then(j => {
      if (!$('#dlg').open || !$('#xkfind')) return;
      if (!j.found) { $('#xkfind').textContent = 'Nenašiel som ho automaticky – ťukni na „Odfotiť štítok“ alebo ho nájdi dole v zozname.'; return; }
      $('#fb').value = j.brand || ''; $('#fm').value = j.model || ''; $('#fc').value = j.category || ''; $('#fq').value = 1;
      check(); $('#form').hidden = $('#save').hidden = false;
      const hit = j.model && items.find(i => Number(i.archiv) !== 1 && ak(i.model) === ak(j.model));
      $('#xkfind').innerHTML = `<span class="pos">Nájdené: <b>${esc(j.title || (j.brand + ' ' + j.model))}</b> (skontroluj údaje dole a ulož)</span>` +
        (hit ? `<button type="button" class="main" id="xkhit" style="width:100%;margin-top:.5rem">Už ho máme v sklade! Pridať +1 k: ${esc(hit.znacka)} ${esc(hit.model)}</button>` : '');
      if (hit) $('#xkhit').onclick = () => assign(hit);
    }).catch(() => { if ($('#xkfind')) $('#xkfind').textContent = ''; });
  }).observe($('#tips'), { childList: true });
})();
