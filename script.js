// 理念経営研究会 — interactions: header state, mobile nav, FAQ accordion, scroll reveal
// Schedule cards are rendered from schedule.json (synced from Salesforce via the schedule sheet).
// If the JSON cannot be loaded, the static cards in the HTML remain as fallback.
(function () {
  var list = document.getElementById('scheduleList');
  if (!list) return;
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var render = function (items) {
    if (!items) return;
    var today = new Date(); today.setHours(0, 0, 0, 0);
    // 過去のイベントは表示しない（当日は表示し、翌日から外す）
    items = items.filter(function (ev) {
      return new Date(ev.date + 'T00:00:00+09:00') >= today;
    });
    if (!items.length) {
      list.innerHTML = '<p class="event-empty">次回の開催日程は決まり次第お知らせします。</p>';
      return;
    }
    var nextMarked = false;
    var html = items.map(function (ev) {
      var badge = '';
      if (!nextMarked) { badge = '<span class="event-badge next">次回開催</span>'; nextMarked = true; }
      var round = ev.kai ? esc(ev.kai) + ' 理念経営研究会' : '理念経営研究会';
      var body = '<p class="event-round">' + round + '</p>';
      body += '<p class="event-time">' + esc(ev.dateLabel || '') + ' ' + esc(ev.start || '') + '〜' + esc(ev.end || '') + (ev.place ? '／' + esc(ev.place) : '') + '</p>';
      if (ev.speaker && ev.speaker.company) {
        body += '<p class="event-speaker-label">ゲストスピーカー</p>';
        body += '<h3 class="event-speaker">' + esc(ev.speaker.company) + '　' + esc(ev.speaker.name) + ' ' + esc(ev.speaker.title) + '</h3>';
        if (ev.speaker.photo) body += '<img class="event-photo" src="' + esc(ev.speaker.photo) + '" alt="' + esc(ev.speaker.name) + '">';
        if (ev.speaker.profile && ev.speaker.profile.length) {
          body += '<dl class="event-facts">' + ev.speaker.profile.map(function (line) {
            var i = line.indexOf('：');
            if (i < 0) return '<div><dd>' + esc(line) + '</dd></div>';
            return '<div><dt>' + esc(line.slice(0, i)) + '</dt><dd>' + esc(line.slice(i + 1)) + '</dd></div>';
          }).join('') + '</dl>';
        }
      }
      if (ev.fee) body += '<p class="event-fee">参加費 ' + Number(ev.fee).toLocaleString('ja-JP') + '円</p>';
      return '<article class="event-card reveal visible"><div class="event-date"><span class="event-date-y">' +
        esc(ev.date.slice(0, 4)) + '</span><span class="event-date-md">' + esc(ev.date.slice(5, 7) + '.' + ev.date.slice(8, 10)) +
        '</span>' + badge + '</div><div class="event-body">' + body + '</div></article>';
    }).join('');
    list.innerHTML = html;
  };
  var load = function (url) { return fetch(url, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); };
  load('schedule.json').then(render).catch(function () {
    load('https://frontier-hd.github.io/rinen/schedule.json').then(render).catch(function () { /* keep static fallback */ });
  });
})();

(function () {
  var header = document.getElementById('siteHeader');
  var onScroll = function () {
    if (window.scrollY > 40) header.classList.add('scrolled');
    else header.classList.remove('scrolled');
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var toggle = document.getElementById('navToggle');
  var nav = document.getElementById('siteNav');
  toggle.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    toggle.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  nav.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') {
      nav.classList.remove('open');
      toggle.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }
  });

  document.querySelectorAll('.faq-item').forEach(function (item) {
    var btn = item.querySelector('.faq-q');
    var panel = item.querySelector('.faq-a');
    btn.addEventListener('click', function () {
      var isOpen = item.classList.toggle('open');
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      panel.style.maxHeight = isOpen ? panel.scrollHeight + 'px' : '0px';
    });
  });

  var targets = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    targets.forEach(function (t) { io.observe(t); });
  } else {
    targets.forEach(function (t) { t.classList.add('visible'); });
  }
})();
