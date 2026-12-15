/* =====================================================================
   Step-by-step forms (app.html: "Share a lake story", "Submit an initiative")
   ---------------------------------------------------------------------
   Each form lives in a <dialog class="wizard"> and is split into
   <fieldset data-step="1|2|3">. Back / Next move between steps; the last
   step shows a summary and the real Submit button.

   posts.js and initiatives.js plug in their own checks:
     LakeSentryWizard.register('story-dialog', { validate(fieldset) → true|false,
                                                 summary(box) → fills the step-3 summary })
   Open a form from anywhere with a button: data-open-wizard="story-dialog".
   ===================================================================== */
(function () {
  'use strict';
  const hooks = {};

  function steps(d) { return Array.prototype.slice.call(d.querySelectorAll('fieldset[data-step]')); }
  function q(d, sel) { return d.querySelector(sel); }

  function show(d, n, focus) {
    const all = steps(d), last = all.length;
    d._step = n;
    all.forEach(function (f) { f.hidden = +f.dataset.step !== n; });
    d.querySelectorAll('[data-step-pill]').forEach(function (p) {
      const k = +p.dataset.stepPill;
      p.classList.toggle('is-on', k === n); p.classList.toggle('is-done', k < n);
    });
    q(d, '[data-wz-back]').hidden = n === 1;
    q(d, '[data-wz-next]').hidden = n === last;
    q(d, '[data-wz-submit]').hidden = n !== last;
    if (n === last && hooks[d.id] && hooks[d.id].summary) hooks[d.id].summary(q(d, '[data-summary]'));
    const body = q(d, '.wz-body'); if (body) body.scrollTop = 0;
    if (focus !== false) {
      const first = all[n - 1].querySelector('input:not([type=hidden]):not(.sr-only), select, textarea');
      if (first) first.focus({ preventScroll: true });
    }
  }

  function open(d) {
    if (!d) return;
    // fresh start: steps visible, success hidden
    q(d, '.wz-foot').hidden = false;
    const pills = q(d, '.wz-steps'); if (pills) pills.hidden = false;
    d.querySelectorAll('[id$="-success"]').forEach(function (n) { n.hidden = true; });
    d.querySelectorAll('[id$="-errors"]').forEach(function (n) { n.hidden = true; });
    if (!d.open) {
      d._opener = document.activeElement;
      d.showModal();
      document.documentElement.classList.add('wz-lock');
    }
    show(d, 1);
  }

  function close(d) { if (d.open) d.close(); }

  function done(d) {
    steps(d).forEach(function (f) { f.hidden = true; });
    q(d, '.wz-foot').hidden = true;
    const pills = q(d, '.wz-steps'); if (pills) pills.hidden = true;
  }

  // Show the step that contains a field (used when a check fails on submit).
  function goToField(el) {
    const d = el && el.closest('dialog.wizard'); const f = el && el.closest('fieldset[data-step]');
    if (d && f) show(d, +f.dataset.step, false);
  }

  document.querySelectorAll('dialog.wizard').forEach(function (d) {
    q(d, '[data-wz-next]').addEventListener('click', function () {
      const f = steps(d)[d._step - 1];
      const ok = !hooks[d.id] || !hooks[d.id].validate || hooks[d.id].validate(f);
      if (ok) show(d, d._step + 1);
    });
    q(d, '[data-wz-back]').addEventListener('click', function () { show(d, d._step - 1); });
    d.querySelectorAll('[data-close-wizard]').forEach(function (b) { b.addEventListener('click', function () { close(d); }); });
    d.addEventListener('click', function (e) { if (e.target === d) close(d); }); // click outside the box
    d.addEventListener('close', function () {
      document.documentElement.classList.remove('wz-lock');
      if (d._opener && d._opener.focus) d._opener.focus();
    });
  });

  document.addEventListener('click', function (e) {
    const b = e.target.closest('[data-open-wizard]');
    if (!b) return;
    e.preventDefault();
    open(document.getElementById(b.dataset.openWizard));
  });

  window.LakeSentryWizard = {
    register: function (id, h) { hooks[id] = h; },
    open: open, close: close, done: done, goToField: goToField,
    openById: function (id) { open(document.getElementById(id)); },
  };
})();
