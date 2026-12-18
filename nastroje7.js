/* Sklad – nástroje (dávka 7): „stará appka" → Amadeus a rýchle prihlásenie.
   Načítať v index.html ako POSLEDNÝ skript (zabalí got a call z predošlých).
   Používa: got, call, flush, banner, pw, who, items, $. Pre plný efekt treba aj nový Code.gs (Amadeus sa posiela len pri zmene). */
(() => {
  // ---- 1) Text: stará appka → Amadeus (v celej stránke, aj v dynamicky kreslených kartách) ----
  const MAP = [[/zo starej appky/gi, 'z Amadeusu'], [/oproti starej appke/gi, 'oproti Amadeusu'], [/starej appk[ey]/gi, 'Amadeusu'], [/star[áa] appka/gi, 'Amadeus']];
  const fix = t => MAP.reduce((s, [r, x]) => s.replace(r, x), t);
  const text = n => { const f = fix(n.nodeValue); if (f !== n.nodeValue) n.nodeValue = f; };
  const walk = root => { if (!root) return; if (root.nodeType === 3) { text(root); return; } const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) text(n); };
  new MutationObserver(ms => ms.forEach(m => { if (m.type === 'characterData') text(m.target); else m.addedNodes.forEach(walk); }))
    .observe(document.body, { childList: true, subtree: true, characterData: true });
  walk(document.body);

  // ---- 2) Rýchle prihlásenie: vyrovnávacia pamäť + jedna požiadavka namiesto dvoch ----
  let cacheStr = '', t1 = 0, t2 = 0, am = null;
  try { am = JSON.parse(localStorage.getItem('cacheA') || 'null'); } catch (e) {}
  const g1 = got;
  got = function (j) {
    if (!j._cache) { try { cacheStr = JSON.stringify({ products: j.products, importAt: j.importAt, ceny: j.ceny }); } catch (e) {}   // pred úpravami z iných skriptov
      clearTimeout(t1); t1 = setTimeout(() => { try { localStorage.setItem('cacheP', cacheStr); } catch (e) {} }, 1500); }
    if (j.amadeus == null) j.amadeus = am ? am.rows : [];                                   // server: Amadeus sa nezmenil
    else if (!am || am.rows !== j.amadeus) { am = { at: j.importAt || '', rows: j.amadeus };
      clearTimeout(t2); t2 = setTimeout(() => { try { localStorage.setItem('cacheA', JSON.stringify(am)); } catch (e) {} }, 1500); }
    return g1.apply(this, arguments);
  };
  const c1 = call;
  call = function (body) { if (body && body.action !== 'ai' && am) body.amAt = am.at; return c1.apply(this, arguments); };

  const cached = () => { try { const c = JSON.parse(localStorage.getItem('cacheP') || 'null'); if (c) c._cache = 1; return c; } catch (e) { return null; } };
  if (pw && who && !$('#app').hidden && !items.length) { const c = cached(); if (c) got(c); }   // obnovenie stránky: hneď ukáž poslednú známu tabuľku

  $('#go').onclick = async () => {
    who = $('#who').value.trim(); pw = $('#pw').value;
    if (!who || !pw) { $('#lerr').textContent = 'Vyplň meno aj heslo.'; return; }
    localStorage.setItem('who', who); sessionStorage.setItem('pw', pw);
    $('#lerr').textContent = ''; $('#go').disabled = true;
    const c = cached(); if (c) { $('#login').hidden = true; $('#app').hidden = false; got(c); }   // ukáž hneď, overí sa na pozadí
    try { const j = await call({ action: 'list' }); $('#login').hidden = true; $('#app').hidden = false; got(j); banner(); flush(); }
    catch (e) {
      if (e instanceof TypeError && c) { banner(); }                                         // bez internetu: ostane posledná známa tabuľka
      else { pw = ''; sessionStorage.removeItem('pw'); $('#app').hidden = true; $('#login').hidden = false; $('#lerr').textContent = e.message; items = []; }
    } finally { $('#go').disabled = false; }
  };
})();
