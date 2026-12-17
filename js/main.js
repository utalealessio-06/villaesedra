(function () {
  'use strict';
  document.documentElement.classList.add('js');

  /* ---- Configurazione: da compilare quando ci sono i dati reali ---- */
  var CONFIG = {
    // URL che riceve la richiesta (Formspree, Make, Netlify Forms, endpoint del gestionale...).
    // Se vuoto il modulo funziona in modalità demo e non invia nulla.
    endpoint: ''
  };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---- menu mobile ---- */
  var burger = $('#burger'), nav = $('#nav');
  function setNav(open) {
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Chiudi il menu' : 'Apri il menu');
  }
  burger.addEventListener('click', function () { setNav(!nav.classList.contains('open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setNav(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setNav(false); });

  /* ---- voce attiva nel menu durante lo scroll ---- */
  var spyLinks = $$('[data-spy]');
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        spyLinks.forEach(function (a) { a.classList.toggle('is-active', a.dataset.spy === en.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['menu', 'ambienti', 'recensioni', 'prenota'].forEach(function (id) {
      var el = document.getElementById(id); if (el) spy.observe(el);
    });

    /* ---- comparsa morbida ---- */
    var targets = $$('.section-head, .dish, .room, .events, .review, .chips, .book-copy, .book-card, .map');
    targets.forEach(function (el) { el.classList.add('reveal'); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    targets.forEach(function (el, i) {
      el.style.transitionDelay = (el.matches('.dish,.room,.review') ? (i % 4) * 70 : 0) + 'ms';
      io.observe(el);
    });
  }

  /* ---- modulo prenotazione ---- */
  var form = $('#book-form'), daySel = $('#f-day');

  function fillDays() {
    var fmt = new Intl.DateTimeFormat('it-IT', { weekday: 'short', day: 'numeric', month: 'short' });
    var now = new Date(), html = '', firstSat = '';
    for (var i = 0; i < 60; i++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      var label = fmt.format(d).replace('.', '').replace(/^\w/, function (c) { return c.toUpperCase(); });
      if (i === 0) label = 'Oggi · ' + label;
      if (i === 1) label = 'Domani · ' + label;
      var iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      if (!firstSat && d.getDay() === 6) firstSat = iso;
      html += '<option value="' + iso + '">' + label + '</option>';
    }
    daySel.innerHTML = html;
    daySel.value = firstSat || daySel.options[0].value; // di default il prossimo sabato, come nel mockup
  }
  fillDays();

  var noteWrap = $('#note-wrap'), noteBtn = $('#add-note'), note = $('#f-note');
  function showNote(prefill) {
    noteWrap.hidden = false; noteBtn.hidden = true;
    if (prefill && !note.value) note.value = prefill;
  }
  noteBtn.addEventListener('click', function () { showNote(); note.focus(); });

  // "Chiedi un preventivo" apre il modulo con la nota già compilata
  var ev = $('[data-evento]');
  if (ev) ev.addEventListener('click', function () {
    showNote('Richiesta di preventivo per evento privato. Numero di ospiti: ');
  });

  var err = $('#form-error');
  function fail(msg, el) { err.textContent = msg; err.hidden = false; if (el) el.focus(); }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    err.hidden = true;
    var name = $('#f-name'), tel = $('#f-tel');
    if (!name.value.trim()) return fail('Scrivi il tuo nome.', name);
    if (tel.value.replace(/\D/g, '').length < 7) return fail('Controlla il numero di telefono: ci serve per confermare il tavolo.', tel);

    var data = {
      giorno: daySel.value,
      persone: $('#f-people').value,
      orario: (form.querySelector('input[name=orario]:checked') || {}).value,
      nome: name.value.trim(),
      telefono: tel.value.trim(),
      note: note.value.trim()
    };

    var btn = form.querySelector('[type=submit]');
    btn.disabled = true; btn.textContent = 'Invio in corso…';

    var send = CONFIG.endpoint
      ? fetch(CONFIG.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(data) })
          .then(function (r) { if (!r.ok) throw new Error(r.status); })
      : Promise.resolve(console.info('[demo] Richiesta non inviata: nessun endpoint configurato.', data));

    send.then(function () {
      var when = daySel.options[daySel.selectedIndex].text.replace(/^(Oggi|Domani) · /, '');
      $('#done-text').textContent = 'Grazie ' + data.nome + ': ' + data.persone + (data.persone === '1' ? ' persona' : ' persone') + ', ' + when + ' alle ' + data.orario + '. Vi richiamiamo per confermare il tavolo.';
      form.hidden = true;
      var done = $('#book-done'); done.hidden = false; done.focus();
    }).catch(function () {
      btn.disabled = false; btn.textContent = 'Invia la richiesta';
      fail('Non siamo riusciti a inviare la richiesta. Riprova o chiamaci al 0774 534913.');
    });
  });
})();
