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
  body.light{--ink:#10163a;--muted:#46507a;--edge:rgba(16,22,58,.16);--glass:rgba(255,255,255,.55);--blue-hi:#2f56d8;--red:#c4210f;--ok:#137a3a;--glass-bg:rgba(255,255,255,.55);background:#e9eefb;color:var(--ink)}
  body.light::before{background:radial-gradient(620px 440px at 85% 8%,rgba(58,95,208,.5),transparent 70%),radial-gradient(540px 400px at 8% 88%,rgba(251,240,0,.55),transparent 70%),radial-gradient(440px 340px at 55% 58%,rgba(206,38,17,.2),transparent 70%)}
  body.light input,body.light select,body.light button{background:rgba(255,255,255,.62);color:var(--ink);border-color:rgba(16,22,58,.2);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
  body.light button:hover{background:rgba(255,255,255,.92);border-color:rgba(16,22,58,.4)}
  body.light #q{background:rgba(255,255,255,.75)}
  body.light .chips button,body.light #sum div,body.light .tip{background:rgba(255,255,255,.6);border-color:rgba(16,22,58,.14);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
  body.light button.main,body.light .step.plus,body.light #toast button{background:var(--yellow);color:#14150a;border-color:var(--yellow);box-shadow:0 10px 26px -10px rgba(190,176,0,.85)}
  body.light .chips .on,body.light .logo-pick .on,body.light button.sm.cmp.on,body.light #mic.on{background:var(--blue-hi);color:#fff;border-color:var(--blue-hi)}
  body.light .card{background:linear-gradient(180deg,rgba(255,255,255,.85),rgba(255,255,255,.42)),rgba(255,255,255,.3);border:1px solid rgba(255,255,255,.85);-webkit-backdrop-filter:blur(18px) saturate(160%);backdrop-filter:blur(18px) saturate(160%);box-shadow:inset 0 1px 0 #fff,0 0 0 1px rgba(16,22,58,.07),0 22px 44px -26px rgba(36,64,142,.55)}
  @media (hover:hover){body.light .card:hover{border-color:rgba(47,86,216,.5);box-shadow:inset 0 1px 0 #fff,0 0 0 1px rgba(47,86,216,.35),0 26px 50px -24px rgba(36,64,142,.7)}}
  body.light .card::after{background:radial-gradient(260px circle at var(--mx,50%) var(--my,0%),rgba(47,86,216,.16),transparent 70%)}
  body.light .head{background:rgba(255,255,255,.5);border-bottom:1px solid rgba(16,22,58,.1)}
  body.light .loc+.loc{border-top-color:rgba(16,22,58,.08)}body.light .foot{border-top:1px solid rgba(16,22,58,.1)}
  body.light .n{background:rgba(255,255,255,.85)}body.light .n.zero{background:rgba(206,38,17,.12);border-color:#ce2611}
  body.light .meter{background:rgba(16,22,58,.08)}
  body.light dialog,body.light #login{background:rgba(255,255,255,.8);border:1px solid rgba(255,255,255,.9);-webkit-backdrop-filter:blur(22px) saturate(160%);backdrop-filter:blur(22px) saturate(160%);box-shadow:0 30px 70px -30px rgba(16,22,58,.5)}
  body.light dialog::backdrop{background:rgba(16,22,58,.35)}
  body.light select option{background:#fff;color:var(--ink)}
  body.light.scrolled header{background:rgba(233,238,251,.72);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);box-shadow:0 1px 0 rgba(16,22,58,.12)}
  body.light #toast{background:rgba(255,255,255,.88);color:var(--ink);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
  body.light #top{background:rgba(255,255,255,.88)}
  body.light .lnk{color:#2f56d8}
  body.light .logo{background:#0b1029;border-radius:12px;padding:.2rem .5rem}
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
