/* bhawanisingh.com — looks, the Dubai clock and dial, content filters, search. No dependencies. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  /* toast + copy */
  var toastEl = $('.toast'), toastT;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('show'); }, 1800);
  }
  function copy(text, msg) {
    var done = function () { toast(msg || 'Copied'); };
    if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(text).then(done, done); return; }
    var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(ta); done();
  }
  $$('[data-copy]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); copy(b.getAttribute('data-copy'), b.getAttribute('data-copy-msg') || 'Copied'); }); });

  /* looks: Calibre, Maison, Orbit. Colours glide from one to the next. */
  var LOOKS = ['calibre', 'maison', 'orbit'];
  var NAMES = { calibre: 'Calibre', maison: 'Maison', orbit: 'Orbit' };
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fadeT;
  function setLook(l, announce) {
    if (LOOKS.indexOf(l) < 0) l = 'calibre';
    if (announce && !still) { root.classList.add('look-fade'); clearTimeout(fadeT); fadeT = setTimeout(function () { root.classList.remove('look-fade'); }, 520); }
    root.setAttribute('data-look', l); store.set('look', l);
    $$('[data-look-btn]').forEach(function (b) { b.setAttribute('aria-checked', String(b.getAttribute('data-look-btn') === l)); });
    $$('[data-look-cycle]').forEach(function (b) { b.setAttribute('aria-label', 'Look: ' + NAMES[l] + '. Change look'); b.title = NAMES[l]; });
    var meta = $('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', l === 'maison' ? '#2a1c13' : l === 'orbit' ? '#03050b' : '#050a16');
    if (announce) { toast(NAMES[l]); requestAnimationFrame(placeInk); }
  }
  setLook(root.getAttribute('data-look') || 'calibre', false);
  $$('[data-look-btn]').forEach(function (b) { b.addEventListener('click', function () { setLook(b.getAttribute('data-look-btn'), true); }); });
  $$('[data-look-cycle]').forEach(function (b) { b.addEventListener('click', function () { var i = LOOKS.indexOf(root.getAttribute('data-look')); setLook(LOOKS[(i + 1) % LOOKS.length], true); }); });

  /* Dubai time: UTC+4 all year */
  function dubai(nowMs) { return new Date(nowMs + 4 * 3600 * 1000); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  var clockEls = $$('[data-clock]');
  function tickClock() { var d = dubai(Date.now()); clockEls.forEach(function (el) { el.textContent = pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()); }); }
  tickClock(); setInterval(tickClock, 10000);

  /* the dial: hour and minute hands, small seconds at six, the date at three */
  var hH = $('#handH'), hM = $('#handM'), hS = $('#handSub'), dateNum = $('#dateNum');
  if (hH && hM) {
    var lastDay = -1;
    var draw = function () {
      var d = dubai(Date.now());
      var s = d.getUTCSeconds() + (still ? 0 : Math.floor(d.getUTCMilliseconds() / 125) * 0.125); /* eight beats a second */
      var m = d.getUTCMinutes() + s / 60, h = (d.getUTCHours() % 12) + m / 60;
      hH.setAttribute('transform', 'rotate(' + (h * 30).toFixed(3) + ' 200 200)');
      hM.setAttribute('transform', 'rotate(' + (m * 6).toFixed(3) + ' 200 200)');
      if (hS) hS.setAttribute('transform', 'rotate(' + (s * 6).toFixed(3) + ' 200 268)');
      if (dateNum && d.getUTCDate() !== lastDay) { lastDay = d.getUTCDate(); dateNum.textContent = lastDay; }
    };
    draw();
    if (still) setInterval(draw, 1000);
    else (function loop() { draw(); setTimeout(function () { requestAnimationFrame(loop); }, 125); })();
  }

  /* clickable ledger rows */
  $$('tr.click[data-href]').forEach(function (tr) {
    tr.addEventListener('click', function (e) { if (e.target.closest('a')) return; location.href = tr.getAttribute('data-href'); });
  });

  /* content filters: tabs with a sliding rule, a quiet search, sections that fold away when empty */
  var bar = $('[data-filter]');
  var tabsEl = bar && $('.tabs', bar), ink = bar && $('.tabs-ink', bar), find = bar && $('[data-find]', bar);
  function placeInk() {
    if (!tabsEl || !ink) return;
    var sel = $('[aria-selected="true"]', tabsEl); if (!sel) return;
    ink.style.width = sel.offsetWidth + 'px';
    ink.style.transform = 'translateX(' + sel.offsetLeft + 'px)';
  }
  if (bar) {
    var main = $('main'), items = $$('[data-cat]', main), secs = $$('[data-sec]', main), empty = $('.empty-state', main);
    items.forEach(function (it) { it.setAttribute('data-text', it.textContent.replace(/\s+/g, ' ').toLowerCase()); });
    var current = 'all';
    var apply = function (push) {
      var q = (find && find.value || '').trim().toLowerCase(), shown = 0;
      main.classList.add('filtering');
      items.forEach(function (it) {
        var ok = (current === 'all' || it.getAttribute('data-cat') === current) && (!q || it.getAttribute('data-text').indexOf(q) > -1);
        it.hidden = !ok; if (ok) shown++;
      });
      secs.forEach(function (sec) { sec.hidden = !$$('[data-cat]', sec).some(function (it) { return !it.hidden; }); });
      if (empty) empty.hidden = shown > 0;
      if (push && history.replaceState) {
        var u = new URL(location.href);
        if (current === 'all') u.searchParams.delete('f'); else u.searchParams.set('f', current);
        if (q) u.searchParams.set('q', q); else u.searchParams.delete('q');
        history.replaceState(null, '', u.pathname + u.search + u.hash);
      }
    };
    var select = function (btn, push) {
      $$('[role="tab"]', tabsEl).forEach(function (b) { var on = b === btn; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
      current = btn.getAttribute('data-f'); placeInk(); apply(push);
    };
    var tabs = $$('[role="tab"]', tabsEl);
    tabs.forEach(function (b, i) {
      b.tabIndex = i === 0 ? 0 : -1;
      b.addEventListener('click', function () { select(b, true); });
      b.addEventListener('keydown', function (e) {
        var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null;
        if (j === null) return;
        e.preventDefault(); var t = tabs[(j + tabs.length) % tabs.length]; t.focus(); select(t, true);
      });
    });
    if (find) find.addEventListener('input', function () { apply(true); });
    $$('[data-clear]', main).forEach(function (c) { c.addEventListener('click', function () { if (find) find.value = ''; select(tabs[0], true); }); });
    var params = new URLSearchParams(location.search);
    var f = params.get('f'), q = params.get('q');
    if (q && find) find.value = q;
    var start = tabs.filter(function (b) { return b.getAttribute('data-f') === f; })[0] || tabs[0];
    select(start, false);
    main.classList.remove('filtering');
    window.addEventListener('resize', placeInk);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeInk);
  }

  /* search: ⌘K or / */
  var index = (window.SITE_INDEX || []).slice();
  index.push({ l: 'Copy email address', h: 'Action', a: function () { copy('contact@bhawanisingh.com', 'Email copied'); } });
  LOOKS.forEach(function (l) { index.push({ l: 'Look: ' + NAMES[l], h: 'Action', a: function () { setLook(l, true); } }); });
  var bd = document.createElement('div');
  bd.className = 'k-backdrop';
  bd.innerHTML = '<div class="kmenu" role="dialog" aria-modal="true" aria-label="Search"><input type="text" placeholder="Search the site" aria-label="Search" autocomplete="off" spellcheck="false"><ul role="listbox"></ul><div class="k-foot"><span>↑ ↓ move</span><span>↵ open</span><span>esc close</span></div></div>';
  document.body.appendChild(bd);
  var kin = $('input', bd), kul = $('ul', bd), sel = 0, list = index, lastFocus = null;
  function render() {
    var q = kin.value.trim().toLowerCase();
    list = index.filter(function (c) { return !q || (c.l + ' ' + c.h).toLowerCase().indexOf(q) > -1; });
    sel = Math.min(sel, Math.max(0, list.length - 1));
    kul.innerHTML = list.length ? '' : '<li aria-disabled="true"><span>Nothing matches.</span></li>';
    list.forEach(function (c, i) {
      var li = document.createElement('li');
      li.setAttribute('role', 'option'); li.setAttribute('aria-selected', String(i === sel));
      var a = document.createElement('span'); a.textContent = c.l;
      var b = document.createElement('small'); b.textContent = c.h;
      li.appendChild(a); li.appendChild(b);
      li.addEventListener('mousemove', function () { if (sel !== i) { sel = i; mark(); } });
      li.addEventListener('click', function () { run(i); });
      kul.appendChild(li);
    });
  }
  function mark() { $$('li', kul).forEach(function (li, i) { li.setAttribute('aria-selected', String(i === sel)); if (i === sel) li.scrollIntoView({ block: 'nearest' }); }); }
  function open() { lastFocus = document.activeElement; bd.classList.add('open'); kin.value = ''; sel = 0; render(); setTimeout(function () { kin.focus(); }, 10); }
  function close() { bd.classList.remove('open'); if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  function run(i) { var c = list[i]; if (!c) return; close(); if (c.a) c.a(); else location.href = c.u; }
  kin.addEventListener('input', function () { sel = 0; render(); });
  bd.addEventListener('click', function (e) { if (e.target === bd) close(); });
  bd.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(1, list.length); mark(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + list.length) % Math.max(1, list.length); mark(); }
    else if (e.key === 'Enter') { e.preventDefault(); run(sel); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
  });
  document.addEventListener('keydown', function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '') || e.target.isContentEditable;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); bd.classList.contains('open') ? close() : open(); }
    else if (e.key === '/' && !typing && !bd.classList.contains('open')) { e.preventDefault(); open(); }
  });
  $$('[data-k-open]').forEach(function (b) { b.addEventListener('click', open); });
  if (!/Mac|iPhone|iPad/.test(navigator.platform || '')) $$('[data-k-open] kbd').forEach(function (k) { k.textContent = 'Ctrl K'; });

  $$('[data-year]').forEach(function (y) { y.textContent = new Date().getFullYear(); });
})();
