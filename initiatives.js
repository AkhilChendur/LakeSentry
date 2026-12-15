/* =====================================================================
   App page — Initiative network (public side)
   ---------------------------------------------------------------------
   Visitors submit a lake clean-up or conservation initiative. It is
   NOT published straight away: it waits for the Lake Sentry team to
   approve it in the Admin panel (admin.html):

       Submit  ->  Review (admin)  ->  Approve / Reject  ->  Published

   This page shows the form and the list of published initiatives.
   Data is saved through store.js; cards are drawn by cards.js.
   ===================================================================== */
(function () {
  'use strict';

  const store = window.LakeSentryStore;
  const cards = window.LakeSentryCards;
  const lakes = window.LAKE_SENTRY_LAKES || [];
  const ACTIVITY_TYPES = ['Clean-up drive', 'Awareness event', 'Restoration / planting', 'Monitoring / research', 'Other'];

  // Used by lake-map.js to list a lake's published initiatives.
  window.LakeSentryInitiatives = {
    approvedFor: function (lakeId) {
      return store.read('initiatives').filter(function (it) { return it.status === 'approved' && it.lake === lakeId; });
    },
  };

  const $ = function (id) { return document.getElementById(id); };
  const form = $('initiative-form');
  if (!form) return;
  const errorSummary = $('init-errors');
  const successMsg = $('init-success');
  const publishedList = $('published-list');
  const publishedEmpty = $('published-empty');
  const filterSelect = $('published-filter');

  // Fill the lake drop-downs from lakes-data.js.
  function fillLakeOptions(select, firstLabel) {
    const first = document.createElement('option');
    first.value = ''; first.textContent = firstLabel;
    select.appendChild(first);
    lakes.forEach(function (l) {
      const o = document.createElement('option');
      o.value = l.id; o.textContent = l.name;
      select.appendChild(o);
    });
    const other = document.createElement('option');
    other.value = 'other'; other.textContent = 'Other / not listed';
    select.appendChild(other);
  }
  fillLakeOptions($('init-lake'), 'Choose a lake…');
  fillLakeOptions(filterSelect, 'All lakes');
  ACTIVITY_TYPES.forEach(function (t) {
    const o = document.createElement('option');
    o.value = t; o.textContent = t;
    $('init-type').appendChild(o);
  });

  /* ---------- Form validation ---------- */
  // Each rule returns an error message, or '' if the field is fine.
  const RULES = {
    'init-name': function (v) {
      if (!v) return 'Enter the name of the initiative.';
      return v.length < 3 ? 'The name must be at least 3 characters.' : '';
    },
    'init-lake': function (v) { return v ? '' : 'Choose the lake where the initiative takes place.'; },
    'init-type': function (v) { return v ? '' : 'Choose the type of activity.'; },
    'init-description': function (v) {
      if (!v) return 'Describe what the initiative does.';
      return v.length < 20 ? 'The description must be at least 20 characters (you have ' + v.length + ').' : '';
    },
    'init-link': function (v) {
      if (!v) return '';
      try {
        const u = new URL(v);
        return (u.protocol === 'http:' || u.protocol === 'https:') ? '' : 'The link must start with http:// or https://';
      } catch (e) {
        return 'Enter a full web address, for example https://instagram.com/yourgroup';
      }
    },
  };

  function setFieldError(id, message) {
    const input = $(id);
    const errorEl = $(id + '-error');
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      errorEl.textContent = message;
      errorEl.hidden = false;
    } else {
      input.removeAttribute('aria-invalid');
      errorEl.textContent = '';
      errorEl.hidden = true;
    }
  }

  // Clear an error as the visitor fixes it. (Checking on "blur" instead
  // would shift the layout just as they click Submit.)
  Object.keys(RULES).forEach(function (id) {
    $(id).addEventListener('input', function (e) {
      if (e.target.getAttribute('aria-invalid') === 'true') setFieldError(id, RULES[id](e.target.value.trim()));
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    successMsg.hidden = true;

    const problems = [];
    Object.keys(RULES).forEach(function (id) {
      const msg = RULES[id]($(id).value.trim());
      setFieldError(id, msg);
      if (msg) problems.push({ id: id, msg: msg });
    });

    if (problems.length) {
      // Error summary with links to each problem; focus moves to it so
      // screen-reader users hear what needs fixing.
      const list = errorSummary.querySelector('ul');
      list.textContent = '';
      problems.forEach(function (p) {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = '#' + p.id;
        a.textContent = p.msg;
        a.className = 'text-coral underline underline-offset-4';
        a.addEventListener('click', function (ev) { ev.preventDefault(); $(p.id).focus(); });
        li.appendChild(a);
        list.appendChild(li);
      });
      if (window.LakeSentryWizard) window.LakeSentryWizard.goToField($(problems[0].id));
      errorSummary.hidden = false;
      errorSummary.focus();
      return;
    }
    errorSummary.hidden = true;

    const v = function (id) { return $(id).value.trim(); };
    const list = store.read('initiatives');
    list.push({
      id: 'init-' + Date.now(), sample: false, status: 'pending',
      name: v('init-name'), lake: v('init-lake'), organization: v('init-org'), date: v('init-date'),
      type: v('init-type'), description: v('init-description'), participate: v('init-participate'), link: v('init-link'),
      submittedAt: Date.now(), reviewedAt: null,
    });
    store.write('initiatives', list);
    form.reset();
    if (window.LakeSentryWizard) window.LakeSentryWizard.done($('init-dialog'));
    successMsg.hidden = false;
    successMsg.focus();
  });

  /* ---------- Published initiatives ----------
     Timing comes from the date: no date = ongoing, today or later =
     upcoming, earlier = past. */
  const nextBox = $('init-next');
  let when = 'upcoming', chosen = false;
  const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function today() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function timing(it) { return !it.date ? 'ongoing' : (it.date >= today() ? 'upcoming' : 'past'); }
  function parts(ymd) { const d = new Date(ymd + 'T00:00:00'); return { day: String(d.getDate()), mon: MONTHS[d.getMonth()], dow: DAYS[d.getDay()], month: d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) }; }

  // A small .ics file so people can add a dated event to their calendar.
  function calendarLink(it) {
    const d = it.date.replace(/-/g, '');
    const end = new Date(it.date + 'T00:00:00'); end.setDate(end.getDate() + 1);
    const e = end.getFullYear() + String(end.getMonth() + 1).padStart(2, '0') + String(end.getDate()).padStart(2, '0');
    const esc = function (t) { return String(t || '').replace(/[\\,;]/g, function (c) { return '\\' + c; }).replace(/\n/g, ' '); };
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lake Sentry//EN', 'BEGIN:VEVENT', 'UID:' + it.id + '@lakesentry.in',
      'DTSTART;VALUE=DATE:' + d, 'DTEND;VALUE=DATE:' + e, 'SUMMARY:' + esc(it.name), 'LOCATION:' + esc(store.lakeName(it.lake) + ', Hyderabad'),
      'DESCRIPTION:' + esc(it.description), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = el('a', 'rounded-md border border-line px-3 py-2 text-sm font-semibold text-txt-1 hover:border-aqua', '📅 Add to calendar');
    a.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
    a.download = it.name.replace(/[^\w\- ]+/g, '').trim().slice(0, 40) + '.ics';
    return a;
  }

  function dateBadge(it, big) {
    const b = el('div', big ? 'init-badge init-badge-big' : 'init-badge');
    if (it.date) { const p = parts(it.date); b.append(el('span', 'init-badge-day', p.day), el('span', 'init-badge-mon', p.mon + (big ? ' · ' + p.dow : ''))); }
    else { b.append(el('span', 'init-badge-day', '↻'), el('span', 'init-badge-mon', 'ONGOING')); }
    return b;
  }

  function meta(it) { return '📍 ' + [store.lakeName(it.lake), it.organization].filter(Boolean).join(' · '); }

  function nextUp(it) {
    const box = el('article', 'init-next');
    box.setAttribute('aria-labelledby', 'init-next-title');
    const left = el('div', 'init-next-date');
    left.append(el('span', 'init-next-label', 'Next up'), dateBadge(it, true));
    const mid = el('div', 'p-5');
    const h = el('h3', 'font-display text-2xl font-bold text-txt-1', it.name); h.id = 'init-next-title';
    mid.append(el('p', 'text-xs font-semibold text-aqua', meta(it) + ' · ' + it.type), h, el('p', 'mt-1 text-sm', it.description));
    if (it.participate) { const p = el('p', 'mt-2 text-sm'); p.append(el('strong', 'text-txt-1', 'How to take part: '), document.createTextNode(it.participate)); mid.appendChild(p); }
    const act = el('div', 'flex flex-wrap items-center gap-2 p-5 pt-0 md:pt-5');
    if (it.link) { const a = el('a', 'rounded-md bg-aqua px-4 py-2 text-sm font-semibold text-onaccent', 'How to join ↗'); a.href = it.link; a.target = '_blank'; a.rel = 'noopener noreferrer'; act.appendChild(a); }
    act.appendChild(calendarLink(it));
    box.append(left, mid, act);
    return box;
  }

  function item(it) {
    const li = el('li', 'init-item');
    const det = el('details', 'group');
    const sum = el('summary', 'init-sum');
    const mid = el('div', 'min-w-0 flex-1');
    const h = el('p', 'font-display text-lg font-bold text-txt-1', it.name);
    if (it.sample) h.append(' ', el('span', 'ml-1 rounded-full border border-sun/50 px-2 py-0.5 align-middle font-mono text-[11px] font-normal text-sun', 'Sample'));
    mid.append(h, el('p', 'text-sm text-txt-3', meta(it)), el('p', 'mt-1 text-xs font-semibold text-aqua', it.type));
    sum.append(dateBadge(it), mid, el('span', 'init-more', 'Details'));
    const body = el('div', 'border-t border-line px-4 pb-4 pt-3 text-sm sm:pl-[5.25rem]');
    body.appendChild(el('p', '', it.description));
    if (it.participate) { const p = el('p', 'mt-2'); p.append(el('strong', 'text-txt-1', 'How to take part: '), document.createTextNode(it.participate)); body.appendChild(p); }
    const row = el('div', 'mt-3 flex flex-wrap gap-2');
    if (it.link) { const a = el('a', 'rounded-md border border-aqua/60 px-3 py-2 text-sm font-semibold text-aqua', 'Website ↗'); a.href = it.link; a.target = '_blank'; a.rel = 'noopener noreferrer'; row.appendChild(a); }
    if (timing(it) === 'upcoming') row.appendChild(calendarLink(it));
    if (row.children.length) body.appendChild(row);
    body.appendChild(el('p', 'mt-3 font-mono text-xs text-txt-3', 'Added ' + store.formatDate(it.submittedAt) + (it.reviewedAt ? ' · reviewed by Lake Sentry' : '')));
    det.append(sum, body);
    li.appendChild(det);
    return li;
  }

  function render() {
    const filter = filterSelect.value;
    const approved = store.read('initiatives').filter(function (it) { return it.status === 'approved' && (!filter || it.lake === filter); });
    const groups = { upcoming: [], ongoing: [], past: [] };
    approved.forEach(function (it) { groups[timing(it)].push(it); });
    groups.upcoming.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    groups.past.sort(function (a, b) { return a.date > b.date ? -1 : 1; });
    groups.ongoing.sort(function (a, b) { return b.submittedAt - a.submittedAt; });
    document.querySelectorAll('[data-when-count]').forEach(function (n) { n.textContent = '(' + groups[n.dataset.whenCount].length + ')'; });
    // First visit: open the first group that has something in it.
    if (!chosen && !groups[when].length) when = ['upcoming', 'ongoing', 'past'].find(function (k) { return groups[k].length; }) || 'upcoming';
    document.querySelectorAll('[data-when]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.when === when)); });

    nextBox.textContent = '';
    if (groups.upcoming.length) nextBox.appendChild(nextUp(groups.upcoming[0]));

    publishedList.textContent = '';
    const list = groups[when];
    let lastHead = null, ol = null;
    list.forEach(function (it) {
      const head = when === 'ongoing' ? 'Happening regularly' : parts(it.date).month;
      if (head !== lastHead) {
        publishedList.appendChild(el('h3', 'init-month', head));
        ol = el('ol', 'init-timeline');
        publishedList.appendChild(ol);
        lastHead = head;
      }
      ol.appendChild(item(it));
    });
    publishedEmpty.hidden = list.length > 0;
  }

  document.querySelectorAll('[data-when]').forEach(function (b) {
    b.addEventListener('click', function () { when = b.dataset.when; chosen = true; render(); });
  });
  filterSelect.addEventListener('change', render);
  document.addEventListener('lakesentry:initiatives-changed', render);

  /* ---------- Step-by-step form hooks (wizard.js) ---------- */
  if (window.LakeSentryWizard) {
    window.LakeSentryWizard.register('init-dialog', {
      validate: function (fs) {
        let first = null;
        Object.keys(RULES).forEach(function (id) {
          const f = $(id);
          if (!fs.contains(f)) return;
          const msg = RULES[id](f.value.trim());
          setFieldError(id, msg);
          if (msg && !first) first = f;
        });
        if (first) first.focus();
        return !first;
      },
      summary: function (box) {
        const v = function (id) { return $(id).value.trim(); };
        box.textContent = '';
        box.append(el('p', 'text-xs font-semibold uppercase tracking-wider text-txt-3', 'Your initiative'),
          el('p', 'mt-1 font-display text-lg font-bold text-txt-1', v('init-name')),
          el('p', 'text-sm text-aqua', '📍 ' + store.lakeName(v('init-lake')) + ' · ' + v('init-type') + ' · ' + (v('init-date') ? store.formatDate(new Date(v('init-date') + 'T00:00:00').getTime()) : 'Ongoing')),
          el('p', 'mt-2 line-clamp-4 text-sm', v('init-description')));
        if (v('init-org')) box.appendChild(el('p', 'mt-2 text-sm text-txt-3', 'By ' + v('init-org')));
      },
    });
  }
  render();
})();
