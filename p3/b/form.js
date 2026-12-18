/* Optimus Estate — форма для новых партнёров («Бряг»).
   Адрес вебхука и имена полей НЕ менять: на них настроен сценарий Make
   (name, company, email, phone, comment, language, source). */
(function () {
  var CFG = window.OE_CFG;            /* язык, тексты и ссылки задаются в самой странице */
  var T = CFG.t;
  var WEBHOOK_URL = 'https://hook.eu1.make.com/vf7uazlhhd35js8xf3p72676dhhsjnzo';
  var TIMEOUT_MS = 15000;
  /* Реальная отправка только на рабочих адресах presentation-forma.*. На тестовой странице — демонстрация
     без сети (?demo=error показывает ошибку связи). */
  var LIVE = /\/presentation-forma\./.test(location.pathname);
  var DEMO_ERR = /[?&]demo=error/.test(location.search);
  var $ = function (id) { return document.getElementById(id); };
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { return null; } }

  /* ── Источник заявки (?src=…), запоминается на время визита ── */
  function getSource() {
    var src = '';
    try { src = (new URLSearchParams(location.search).get('src') || '').replace(/[^A-Za-z0-9_\-]/g, '').slice(0, 60); } catch (e) {}
    if (src) ss('optimus_src', src); else src = ss('optimus_src') || '';
    return src || 'direct';
  }
  getSource();

  /* ── Выбранный проект (ключ не зависит от порядка карточек) ── */
  var project = '';
  function setLangLink() {
    var other = $('langOther'); if (!other) return;
    var q = new URLSearchParams(location.search);
    if (project) q.set('project', project); else q.delete('project');
    q.delete('demo');
    var qs = q.toString();
    other.href = CFG.otherLangUrl + (qs ? '?' + qs : '') + (location.hash || '');
  }
  function setProject(k) {
    project = (k && CFG.projects[k]) ? k : '';
    var box = $('f-pick');
    box.hidden = !project;
    $('f-pick-t').textContent = project ? T.pickPre + CFG.projects[project] : '';
    setLangLink();
  }
  window.addEventListener('hashchange', setLangLink);

  /* ── Политика конфиденциальности ── */
  if (CFG.privacyUrl) $('privacyWrap').innerHTML = ' <a href="' + CFG.privacyUrl + '" target="_blank" rel="noopener">' + T.privacy + '</a>';

  /* ── Пиксель Meta: только на боевом адресе и только после согласия ── */
  var PIXEL_ID = '2969365016771253';
  var PIXEL_ON = /\/presentation-forma\.bg\//.test(location.pathname);   /* пиксель только на рабочей BG-форме, как было */
  function loadPixel() {
    if (window.fbq || !PIXEL_ON) return;
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', PIXEL_ID); fbq('track', 'PageView');
  }
  function consent(v) { try { if (v) localStorage.setItem('optimus_consent', v); return localStorage.getItem('optimus_consent') || ''; } catch (e) { return ''; } }
  var bar = $('cookieBar');
  if (PIXEL_ON) {
    var c = consent();
    if (c === 'yes') loadPixel(); else if (c !== 'no') bar.hidden = false;
  }
  bar.querySelectorAll('button').forEach(function (b) {
    b.addEventListener('click', function () { consent(b.dataset.v); bar.hidden = true; if (b.dataset.v === 'yes') loadPixel(); });
  });

  /* ── Каналы связи ── */
  var CH = T.ch;
  var form = $('pf'), nameI = $('f-name'), cI = $('f-contact'), hint = $('f-hint');
  var ch = 'email', busy = false;

  function setErr(inp, msg) {
    var box = $(inp.id + '-err');
    if (msg) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid');
    box.textContent = msg || '';
    inp.closest('.fld').classList.toggle('bad', !!msg);
  }
  function applyChannel(keepValue) {
    var c = CH[ch];
    $('f-contact-label').textContent = c.label;
    cI.type = c.type; cI.inputMode = c.mode; cI.autocomplete = c.ac; cI.placeholder = c.ph;
    hint.textContent = c.hint;
    if (!keepValue) cI.value = '';
    setErr(cI, '');
  }
  document.querySelectorAll('[name=ch]').forEach(function (r) {
    r.addEventListener('change', function () { ch = r.value; applyChannel(false); saveDraft(); });
  });

  /* ── Черновик: введённое не теряется при обновлении страницы и ошибке сети ── */
  var FIELDS = ['f-name', 'f-contact', 'f-company', 'f-comment'];
  function saveDraft() {
    var d = { ch: ch, extra: !$('f-extra').hidden, project: project };
    FIELDS.forEach(function (id) { d[id] = $(id).value; });
    ss('oe_brag_draft', JSON.stringify(d));
  }
  (function restore() {
    var raw = ss('oe_brag_draft'); if (!raw) return;
    try {
      var d = JSON.parse(raw);
      if (d.ch && CH[d.ch]) { ch = d.ch; var r = form.querySelector('[name=ch][value=' + d.ch + ']'); if (r) r.checked = true; applyChannel(true); }
      FIELDS.forEach(function (id) { if (typeof d[id] === 'string') $(id).value = d[id]; });
      if (d.extra || d['f-company'] || d['f-comment']) toggleExtra(true);
      if (d.project) setProject(d.project);
    } catch (e) {}
  })();
  form.addEventListener('input', saveDraft);
  (function fromUrl() {
    var k = ''; try { k = new URLSearchParams(location.search).get('project') || ''; } catch (e) {}
    if (k && CFG.projects[k]) setProject(k); else setLangLink();
  })();
  document.querySelectorAll('.ask').forEach(function (b) {
    b.addEventListener('click', function () {
      setProject(b.dataset.project); saveDraft();
      if (location.hash !== '#partner-form') history.pushState(null, '', '#partner-form');
      setLangLink();
      $('partner-form').scrollIntoView({ block: 'start' });
      nameI.focus({ preventScroll: true });
    });
  });
  $('f-pick-x').addEventListener('click', function () { setProject(''); saveDraft(); nameI.focus(); });

  /* ── Проверка ── */
  function vName() { var m = nameI.value.trim() ? '' : T.errName; setErr(nameI, m); return !m; }
  function vContact() {
    var v = cI.value.trim(), m = '';
    if (!v) m = ch === 'email' ? T.errEmailEmpty : T.errContactEmpty;
    else if (ch === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) m = T.errEmail;
    else if ((ch === 'whatsapp' || ch === 'viber') && !/^\+?[\d\s\-()]{8,20}$/.test(v)) m = T.errPhone;
    else if (ch === 'telegram' && !/^(@?[A-Za-z][A-Za-z0-9_]{4,31}|\+?[\d\s\-()]{8,20})$/.test(v)) m = T.errTg;
    setErr(cI, m); return !m;
  }
  /* после ошибки поле перепроверяется при вводе — без прыжков разметки под курсором */
  nameI.addEventListener('input', function () { if (nameI.hasAttribute('aria-invalid')) vName(); });
  cI.addEventListener('input', function () { if (cI.hasAttribute('aria-invalid')) vContact(); });

  /* ── Доп. поля ── */
  function toggleExtra(open) {
    var x = $('f-extra'), b = $('f-more');
    x.hidden = !open; b.setAttribute('aria-expanded', String(open));
  }
  $('f-more').addEventListener('click', function () { var open = $('f-extra').hidden; toggleExtra(open); if (open) $('f-company').focus(); saveDraft(); });

  /* ── Отправка ── */
  function setBusy(on) {
    busy = on; var b = $('f-btn');
    b.disabled = on; b.classList.toggle('wait', on);
    b.querySelector('span').textContent = on ? T.sending : T.send;
  }
  function payload() {
    var v = cI.value.trim(), c = CH[ch];
    var isPhone = /^\+?[\d\s\-()]{8,20}$/.test(v);
    var note = T.channelNote + ' ' + c.name + (project ? '\n' + T.project + ' ' + CFG.projects[project] : '');
    var extra = $('f-comment').value.trim();
    return {
      name: nameI.value.trim(),
      company: $('f-company').value.trim(),
      email: ch === 'email' ? v : '',
      phone: ch === 'email' ? '' : (isPhone ? v.replace(/[\s\-()]/g, '') : v),
      comment: extra ? note + '\n' + extra : note,
      language: CFG.lang,
      source: getSource()
    };
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    $('f-net').hidden = true;
    var a = vName(), b = vContact();
    if (!a) { nameI.focus(); return; }
    if (!b) { cI.focus(); return; }
    if ($('f-hp').value) { showOk(); return; }          /* ловушка для роботов: не отправляем */

    var data = payload();
    setBusy(true);
    if (!LIVE) {                                          /* тестовая страница: никуда не отправляем */
      setTimeout(function () {
        setBusy(false);
        if (DEMO_ERR) { var n0 = $('f-net'); n0.hidden = false; n0.focus(); return; }
        $('ok-demo').hidden = false; showOk();
      }, 900);
      return;
    }
    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, TIMEOUT_MS);
    fetch(WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) {
        clearTimeout(timer);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        setBusy(false); showOk();
        try { if (window.fbq) fbq('track', 'Lead', { content_name: 'partner_form_' + CFG.lang }); } catch (e) {}
      })
      .catch(function () {
        clearTimeout(timer); setBusy(false);
        var n = $('f-net'); n.hidden = false; n.focus();
      });
  });

  function showOk() {
    $('ok-name').textContent = nameI.value.trim().split(/\s+/)[0];
    var c = CH[ch];
    $('ok-where').textContent = c.where + (ch === 'email' ? ' ' + cI.value.trim() : '');
    ss('oe_brag_draft', null);
    form.hidden = true; var ok = $('f-ok'); ok.hidden = false; ok.focus();
  }

  /* ── Мобильная закреплённая кнопка ── */
  var stick = document.querySelector('.stick');
  if (stick && 'IntersectionObserver' in window) {
    var seen = [];
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (x) { var i = seen.indexOf(x.target); if (x.isIntersecting && i < 0) seen.push(x.target); if (!x.isIntersecting && i >= 0) seen.splice(i, 1); });
      stick.classList.toggle('on', seen.length === 0);
    });
    document.querySelectorAll('[data-hide-stick]').forEach(function (el) { io.observe(el); });
  }

  /* ── Логотип: наверх ── */
  $('toTop').addEventListener('click', function (e) { e.preventDefault(); window.scrollTo(0, 0); });

  /* ── Карусель проектов на телефоне ── */
  var cards = $('cards');
  function go(d) { var c = cards.querySelector('.card'); if (c) cards.scrollBy({ left: d * (c.offsetWidth + 14), behavior: 'smooth' }); }
  $('prev').addEventListener('click', function () { go(-1); });
  $('next').addEventListener('click', function () { go(1); });
  cards.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); });
})();
