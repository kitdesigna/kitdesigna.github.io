/* =========================================================
   KIT DESIGNA — live.js
   weekly vote, club requests and kit ratings via Supabase REST.
   Without a filled-in js/config.js everything shows "opens soon".
   ========================================================= */
(function () {
  'use strict';
  var d = document;
  var cfg = window.KD_LIVE || {};
  var live = !!(cfg.url && cfg.key);
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function api(path, opts) {
    opts = opts || {};
    var h = { apikey: cfg.key, Authorization: 'Bearer ' + cfg.key, 'Content-Type': 'application/json' };
    if (opts.body) h.Prefer = 'return=minimal';
    return fetch(cfg.url.replace(/\/$/, '') + '/rest/v1/' + path, { method: opts.body ? 'POST' : 'GET', headers: h, body: opts.body ? JSON.stringify(opts.body) : undefined })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return opts.body ? null : r.json(); });
  }
  function note(el, txt) { if (el) el.textContent = txt; }
  function clean(s) { return String(s || '').replace(/\s+/g, ' ').trim().slice(0, 40); }

  /* ---------------- weekly vote ---------------- */
  var poll = $('#poll');
  if (poll) {
    var pid = poll.getAttribute('data-poll'), pNote = $('#pollNote'), key = 'kd-vote-' + pid;
    var opts = $$('.kd-opt', poll);
    var showResults = function (rows) {
      var total = 0, map = {};
      (rows || []).forEach(function (r) { map[r.option] = +r.votes; total += +r.votes; });
      opts.forEach(function (b) {
        var n = map[b.getAttribute('data-option')] || 0, pct = total ? Math.round(n * 100 / total) : 0;
        $('.kd-opt__bar', b).style.width = pct + '%';
        $('.kd-opt__pct', b).textContent = pct + '%';
      });
      poll.classList.add('is-done');
      note(pNote, total + (total === 1 ? ' vote' : ' votes') + ' so far.');
    };
    var load = function () { return api('vote_counts?poll=eq.' + encodeURIComponent(pid) + '&select=option,votes').then(showResults); };
    var mine = store(key);
    if (!live) { poll.classList.add('is-off'); note(pNote, 'voting opens soon.'); }
    else if (mine) {
      opts.forEach(function (b) { b.classList.toggle('is-mine', b.getAttribute('data-option') === mine); });
      load().catch(function () { note(pNote, 'could not load the results.'); });
    }
    opts.forEach(function (b) {
      b.addEventListener('click', function () {
        if (!live || store(key) || poll.classList.contains('is-busy')) return;
        var o = b.getAttribute('data-option');
        poll.classList.add('is-busy');
        api('votes', { body: { poll: pid, option: o } })
          .then(function () { store(key, o); b.classList.add('is-mine'); return load(); })
          .catch(function () { note(pNote, 'that did not work. try again in a sec.'); })
          .then(function () { poll.classList.remove('is-busy'); });
      });
    });
  }

  /* ---------------- club requests ---------------- */
  var form = $('#reqForm');
  function loadTop() {
    var ol = $('#reqTop'); if (!ol || !live) return;
    api('request_top?select=club,requests&limit=10').then(function (rows) {
      if (!rows || !rows.length) return;
      ol.innerHTML = '';
      rows.forEach(function (r) {
        var li = d.createElement('li'), n = d.createElement('span');
        li.textContent = r.club; n.textContent = r.requests + 'x'; li.appendChild(n); ol.appendChild(li);
      });
    }).catch(function () {});
  }
  if (form) {
    var rNote = $('#reqNote');
    if (!live) { form.classList.add('is-off'); note(rNote, 'opens soon. until then, comment your club under any post.'); }
    loadTop();
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!live) return;
      var club = clean($('#reqClub').value);
      if (club.length < 2) return;
      var sent = Number(store('kd-req-count') || 0);
      if (sent >= 3) { note(rNote, 'that is 3 requests from you already. thanks!'); return; }
      form.classList.add('is-busy');
      api('requests', { body: { club: club } })
        .then(function () { store('kd-req-count', String(sent + 1)); form.reset(); note(rNote, club + ' is on the list. thanks!'); loadTop(); })
        .catch(function () { note(rNote, 'that did not work. try again in a sec.'); })
        .then(function () { form.classList.remove('is-busy'); });
    });
  }

  /* ---------------- kit rating (kit pages) ---------------- */
  var rate = $('.kd-rate');
  if (rate) {
    var kit = rate.getAttribute('data-kit'), avgEl = $('#rateAvg'), rNote2 = $('#rateNote'), rkey = 'kd-rate-' + kit;
    var btns = $$('#rateBtns button');
    var mark = function (v) { btns.forEach(function (b) { b.classList.toggle('is-on', +b.getAttribute('data-v') <= v); }); };
    var showAvg = function () {
      return api('rating_stats?kit=eq.' + encodeURIComponent(kit) + '&select=avg_score,ratings').then(function (rows) {
        var r = rows && rows[0];
        if (r && +r.ratings) avgEl.textContent = (+r.avg_score).toFixed(1) + ' / 10 from ' + r.ratings + (+r.ratings === 1 ? ' rating' : ' ratings');
      });
    };
    var given = +store(rkey) || 0;
    if (!live) { rate.classList.add('is-off'); note(rNote2, 'ratings open soon.'); }
    else { showAvg().catch(function () {}); if (given) { mark(given); rate.classList.add('is-done'); note(rNote2, 'you gave it a ' + given + '.'); } }
    btns.forEach(function (b) {
      b.addEventListener('mouseenter', function () { if (live && !store(rkey)) mark(+b.getAttribute('data-v')); });
      b.addEventListener('mouseleave', function () { if (live && !store(rkey)) mark(0); });
      b.addEventListener('click', function () {
        if (!live || store(rkey)) return;
        var v = +b.getAttribute('data-v');
        api('ratings', { body: { kit: kit, score: v } })
          .then(function () { store(rkey, String(v)); mark(v); rate.classList.add('is-done'); note(rNote2, 'you gave it a ' + v + '. thanks!'); return showAvg(); })
          .catch(function () { note(rNote2, 'that did not work. try again in a sec.'); });
      });
    });
  }

  /* ---------------- average score on the kit wall ---------------- */
  var scores = $$('[data-score]');
  if (scores.length && live) {
    api('rating_stats?select=kit,avg_score,ratings').then(function (rows) {
      var map = {}; (rows || []).forEach(function (r) { map[r.kit] = r; });
      scores.forEach(function (s) { var r = map[s.getAttribute('data-score')]; if (r && +r.ratings) s.textContent = (+r.avg_score).toFixed(1); });
    }).catch(function () {});
  }
})();
