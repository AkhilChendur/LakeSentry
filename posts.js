/* =====================================================================
   App page — Tool 4: Lake stories (community posts with photos)
   ---------------------------------------------------------------------
   Visitors can write a post about a lake and attach up to 3 photos.

   Like the initiative network, posts are reviewed before they appear.
   The Lake Sentry team approves them in the Admin panel (admin.html):

       Post  ->  Review (admin)  ->  Approve / Reject  ->  Published

   How photos work:
     - The visitor picks photos from their device.
     - Each photo is shrunk in the browser (to at most 1000 px wide/tall)
       so it loads quickly and doesn't use much storage.
     - Every photo needs a short description (alt text) so people who
       use screen readers know what it shows.

   Where is the data stored?
   This site has no server yet, so posts and photos are saved in the
   visitor's own browser (see store.js). They survive a page refresh,
   but only that browser sees them. To share posts with everyone, only
   store.js needs to change; nothing else on the page does.

   Security: everything visitors type is inserted with `textContent`
   (never `innerHTML`), and photos are re-drawn through a <canvas>, so
   nobody can sneak code into the page.
   ===================================================================== */
(function () {
  'use strict';

  const MAX_PHOTOS = 3;
  const MAX_SIDE = 1000;       // longest side of a resized photo, in pixels
  const JPEG_QUALITY = 0.78;
  const lakes = window.LAKE_SENTRY_LAKES || [];
  const store = window.LakeSentryStore;
  const cards = window.LakeSentryCards;

  // Used by lake-map.js to show a lake's posts on its lake page.
  window.LakeSentryPosts = {
    approvedFor: function (lakeId) {
      return store.read('posts').filter(function (p) { return p.status === 'approved' && p.lake === lakeId; });
    },
  };

  /* ---------- Page elements ---------- */
  const $ = function (id) { return document.getElementById(id); };
  const form = $('post-form');
  if (!form) return;
  const fileInput = $('post-photos');
  const previews = $('post-previews');
  const errorSummary = $('post-errors');
  const successMsg = $('post-success');
  const announcer = $('post-status');
  const feed = $('post-feed');
  const feedEmpty = $('post-feed-empty');
  const filterSelect = $('post-filter');

  // Fill the lake drop-downs.
  function fillLakes(select, firstLabel) {
    const first = document.createElement('option');
    first.value = ''; first.textContent = firstLabel;
    select.appendChild(first);
    lakes.forEach(function (l) {
      const o = document.createElement('option');
      o.value = l.id; o.textContent = l.name;
      select.appendChild(o);
    });
    const other = document.createElement('option');
    other.value = 'other'; other.textContent = 'Other lake';
    select.appendChild(other);
  }
  fillLakes($('post-lake'), 'Choose a lake…');
  fillLakes(filterSelect, 'All lakes');

  /* ---------- Choosing and resizing photos ---------- */
  // Photos waiting to be posted: { dataUrl, alt }
  let pending = [];

  function resizePhoto(file) {
    return new Promise(function (resolve, reject) {
      if (!/^image\//.test(file.type)) { reject(new Error(file.name + ' is not an image.')); return; }
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = function () {
        const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF'; // (transparent PNGs get a white background)
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/jpeg', JPEG_QUALITY));
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error(file.name + ' could not be opened.')); };
      img.src = url;
    });
  }

  fileInput.addEventListener('change', async function () {
    const files = Array.prototype.slice.call(fileInput.files || []);
    fileInput.value = ''; // so the same file can be picked again later
    const room = MAX_PHOTOS - pending.length;
    if (files.length > room) {
      announce('You can add up to ' + MAX_PHOTOS + ' photos. Only the first ' + Math.max(room, 0) + ' were added.');
    }
    for (const file of files.slice(0, Math.max(room, 0))) {
      try {
        pending.push({ dataUrl: await resizePhoto(file), alt: '' });
      } catch (err) {
        announce(err.message);
      }
    }
    renderPreviews();
  });

  // Thumbnails of chosen photos, each with a description box and a Remove button.
  function renderPreviews() {
    previews.textContent = '';
    pending.forEach(function (ph, i) {
      const li = document.createElement('li');
      li.className = 'flex gap-3 rounded-lg border border-line bg-deep p-3';
      const img = document.createElement('img');
      img.src = ph.dataUrl;
      img.alt = ''; // the description box next to it describes the photo
      img.className = 'h-20 w-20 flex-none rounded-md object-cover';
      const box = document.createElement('div');
      box.className = 'min-w-0 flex-1';
      const id = 'post-photo-alt-' + i;
      const label = document.createElement('label');
      label.htmlFor = id;
      label.className = 'block text-sm font-semibold text-txt-1';
      label.textContent = 'Describe photo ' + (i + 1) + ' (required)';
      const input = document.createElement('input');
      input.id = id; input.type = 'text'; input.value = ph.alt;
      input.placeholder = 'e.g. Plastic bottles caught in reeds near the shore';
      input.setAttribute('aria-describedby', id + '-error');
      input.className = 'mt-1 w-full rounded-md border border-txt-3/80 bg-ink px-3 py-2 text-sm text-txt-1 aria-[invalid=true]:border-2 aria-[invalid=true]:border-coral';
      input.addEventListener('input', function () {
        ph.alt = input.value;
        if (input.value.trim()) { input.removeAttribute('aria-invalid'); err.hidden = true; }
      });
      const err = document.createElement('p');
      err.id = id + '-error'; err.hidden = true;
      err.className = 'mt-1 text-sm font-medium text-coral';
      err.textContent = 'Describe what this photo shows.';
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'mt-2 text-sm font-semibold text-coral underline underline-offset-4';
      remove.textContent = 'Remove photo ' + (i + 1);
      remove.addEventListener('click', function () {
        pending.splice(i, 1);
        renderPreviews();
        announce('Photo removed.');
        fileInput.focus();
      });
      box.append(label, input, err, remove);
      li.append(img, box);
      previews.appendChild(li);
    });
    $('post-photo-count').textContent = pending.length + ' of ' + MAX_PHOTOS + ' photos added';
  }

  /* ---------- Validation + submitting ---------- */
  const RULES = {
    'post-lake': function (v) { return v ? '' : 'Choose the lake your post is about.'; },
    'post-title': function (v) { return v.length >= 3 ? '' : 'Give your post a title (at least 3 characters).'; },
    'post-text': function (v) {
      if (!v) return 'Write something about the lake.';
      return v.length >= 10 ? '' : 'Your post must be at least 10 characters (you have ' + v.length + ').';
    },
    'post-consent': function (v, el) { return el.checked ? '' : 'Confirm that you can share these photos and that they follow the guidelines.'; },
  };

  function setFieldError(id, msg) {
    const el = $(id);
    const err = $(id + '-error');
    if (msg) { el.setAttribute('aria-invalid', 'true'); err.textContent = msg; err.hidden = false; }
    else { el.removeAttribute('aria-invalid'); err.textContent = ''; err.hidden = true; }
  }
  // Clear an error as soon as the visitor fixes it.
  Object.keys(RULES).forEach(function (id) {
    $(id).addEventListener(id === 'post-consent' ? 'change' : 'input', function (e) {
      if (e.target.getAttribute('aria-invalid') === 'true') setFieldError(id, RULES[id](e.target.value.trim(), e.target));
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    successMsg.hidden = true;
    const problems = [];
    Object.keys(RULES).forEach(function (id) {
      const msg = RULES[id]($(id).value.trim(), $(id));
      setFieldError(id, msg);
      if (msg) problems.push({ id: id, msg: msg });
    });
    // Every photo needs a description.
    pending.forEach(function (ph, i) {
      const input = $('post-photo-alt-' + i);
      if (!ph.alt.trim()) {
        input.setAttribute('aria-invalid', 'true');
        $('post-photo-alt-' + i + '-error').hidden = false;
        problems.push({ id: 'post-photo-alt-' + i, msg: 'Describe photo ' + (i + 1) + '.' });
      }
    });

    if (problems.length) {
      const list = errorSummary.querySelector('ul');
      list.textContent = '';
      problems.forEach(function (p) {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = '#' + p.id;
        a.className = 'text-coral underline underline-offset-4';
        a.textContent = p.msg;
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

    const post = {
      id: 'post-' + Date.now(),
      sample: false, status: 'pending',
      author: $('post-author').value.trim() || 'Anonymous',
      lake: $('post-lake').value,
      title: $('post-title').value.trim(),
      text: $('post-text').value.trim(),
      photos: pending.map(function (p) { return { src: p.dataUrl, alt: p.alt.trim() }; }),
      likes: 0, liked: false,
      postedAt: Date.now(), reviewedAt: null,
    };
    const list = store.read('posts');
    list.push(post);
    if (!store.write('posts', list)) {
      // Not enough browser storage: tell the visitor (nothing was saved).
      const list = errorSummary.querySelector('ul');
      list.textContent = '';
      const li = document.createElement('li');
      li.textContent = 'Your browser ran out of space to store photos. Try fewer photos, or remove some older posts.';
      list.appendChild(li);
      errorSummary.hidden = false;
      errorSummary.focus();
      return;
    }
    form.reset();
    pending = [];
    renderPreviews();
    if (window.LakeSentryWizard) window.LakeSentryWizard.done($('story-dialog'));
    successMsg.hidden = false;
    successMsg.focus();
  });

  /* ---------- Showing published posts ---------- */
  function announce(msg) { announcer.textContent = msg; }
  const sortSelect = $('post-sort');
  const featuredBox = $('post-featured');
  const countEl = $('post-count');

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function ago(ts) {
    const d = Math.floor((Date.now() - ts) / 86400000);
    if (d < 1) return 'today';
    if (d === 1) return 'yesterday';
    if (d < 7) return d + ' days ago';
    if (d < 14) return '1 week ago';
    if (d < 60) return Math.floor(d / 7) + ' weeks ago';
    return store.formatDate(ts);
  }

  function toggleLike(id) {
    const list = store.read('posts');
    const p = list.find(function (x) { return x.id === id; });
    if (!p) return;
    p.liked = !p.liked;
    p.likes += p.liked ? 1 : -1;
    store.write('posts', list); // redraws the feed via the change event
    const again = document.querySelector('[data-like="' + id + '"]');
    if (again) again.focus();
  }

  function likeButton(p) {
    const b = el('button', 'like-btn', (p.liked ? '💙 ' : '🤍 ') + p.likes);
    b.type = 'button';
    b.dataset.like = p.id;
    b.setAttribute('aria-pressed', String(!!p.liked));
    b.setAttribute('aria-label', 'Helpful: ' + p.likes + (p.likes === 1 ? ' person' : ' people') + ' found “' + p.title + '” helpful');
    b.addEventListener('click', function () { toggleLike(p.id); });
    return b;
  }

  // The picture area: the first photo, or a calm water-coloured block.
  function cover(p, cls) {
    const box = el('div', 'story-cover ' + (cls || ''));
    if (p.photos && p.photos.length) {
      const img = el('img', 'h-full w-full object-cover');
      img.src = p.photos[0].src; img.alt = p.photos[0].alt; img.loading = 'lazy';
      box.appendChild(img);
      if (p.photos.length > 1) box.appendChild(el('span', 'story-count', '📷 ' + p.photos.length));
    } else {
      box.classList.add('story-cover-empty');
      box.setAttribute('aria-hidden', 'true');
    }
    box.appendChild(el('span', 'story-lake', '📍 ' + store.lakeName(p.lake)));
    return box;
  }

  function byline(p) {
    const row = el('div', 'mt-4 flex items-center justify-between gap-3 text-sm text-txt-3');
    const who = el('span', 'flex min-w-0 items-center gap-2');
    who.append(el('span', 'story-avatar', (p.author || 'A').trim().charAt(0).toUpperCase()), el('span', 'truncate', p.author + ' · ' + ago(p.postedAt)));
    row.append(who, likeButton(p));
    return row;
  }

  // Long stories are cut short with a "Read more" button that also shows every photo.
  function textBlock(p, clampCls) {
    const wrap = el('div');
    const t = el('p', 'mt-2 whitespace-pre-line ' + clampCls, p.text);
    wrap.appendChild(t);
    if (p.text.length > 140 || (p.photos && p.photos.length > 1)) {
      const more = el('button', 'mt-2 text-sm font-semibold text-aqua hover:underline', 'Read more');
      more.type = 'button';
      more.setAttribute('aria-expanded', 'false');
      more.addEventListener('click', function () {
        const open = more.getAttribute('aria-expanded') !== 'true';
        more.setAttribute('aria-expanded', String(open));
        more.textContent = open ? 'Show less' : 'Read more';
        t.classList.toggle(clampCls, !open);
        let g = wrap.querySelector('.story-gallery');
        if (open && p.photos && p.photos.length > 1 && !g) {
          g = el('div', 'story-gallery mt-3 grid grid-cols-3 gap-2');
          p.photos.forEach(function (ph) { const i = el('img', 'aspect-square w-full rounded-lg object-cover'); i.src = ph.src; i.alt = ph.alt; g.appendChild(i); });
          wrap.appendChild(g);
        } else if (g) g.hidden = !open;
      });
      wrap.appendChild(more);
    }
    return wrap;
  }

  function storyCard(p) {
    const li = el('li', 'story-card');
    li.dataset.id = p.id;
    const body = el('div', 'flex flex-1 flex-col p-4');
    const h = el('h3', 'font-display text-lg font-bold text-txt-1', p.title);
    if (p.sample) h.append(' ', el('span', 'ml-1 rounded-full border border-sun/50 px-2 py-0.5 align-middle font-mono text-[11px] font-normal text-sun', 'Sample'));
    body.append(h, textBlock(p, 'line-clamp-3'), el('div', 'flex-1'), byline(p));
    li.append(cover(p, 'aspect-[4/3]'), body);
    return li;
  }

  function featuredCard(p) {
    const art = el('article', 'story-card mt-5 md:grid md:grid-cols-[1.3fr_1fr]');
    art.setAttribute('aria-labelledby', 'featured-' + p.id);
    const c = cover(p, 'min-h-[13rem] md:h-full');
    c.appendChild(el('span', 'story-featured', '★ Featured'));
    const body = el('div', 'flex flex-col p-5');
    const h = el('h3', 'font-display text-2xl font-bold text-txt-1', p.title); h.id = 'featured-' + p.id;
    body.append(el('p', 'text-xs font-semibold uppercase tracking-wider text-sun', 'Most helpful story'), h, textBlock(p, 'line-clamp-4'), el('div', 'flex-1'), byline(p));
    art.append(c, body);
    return art;
  }

  function render() {
    const filter = filterSelect.value;
    const sort = sortSelect ? sortSelect.value : 'new';
    const published = store.read('posts')
      .filter(function (p) { return p.status === 'approved' && (!filter || p.lake === filter); })
      .sort(function (a, b) { return sort === 'helpful' ? (b.likes - a.likes) || (b.postedAt - a.postedAt) : b.postedAt - a.postedAt; });
    // With three or more stories, the most helpful one is featured at the top.
    let featured = null;
    if (published.length >= 3) featured = published.slice().sort(function (a, b) { return b.likes - a.likes; })[0];
    featuredBox.textContent = '';
    if (featured) featuredBox.appendChild(featuredCard(featured));
    feed.textContent = '';
    published.filter(function (p) { return p !== featured; }).forEach(function (p) { feed.appendChild(storyCard(p)); });
    feedEmpty.hidden = published.length > 0;
    if (countEl) countEl.textContent = String(published.length);
  }

  filterSelect.addEventListener('change', render);
  if (sortSelect) sortSelect.addEventListener('change', render);
  document.addEventListener('lakesentry:posts-changed', render);

  // The lake page's buttons pre-select that lake here and in the form.
  document.addEventListener('lakesentry:show-posts', function (e) {
    filterSelect.value = e.detail.lake;
    $('post-lake').value = e.detail.lake;
    render();
  });

  /* ---------- Step-by-step form hooks (wizard.js) ---------- */
  if (window.LakeSentryWizard) {
    window.LakeSentryWizard.register('story-dialog', {
      validate: function (fs) {
        let first = null;
        Object.keys(RULES).forEach(function (id) {
          const f = $(id);
          if (!fs.contains(f)) return;
          const msg = RULES[id](f.value.trim(), f);
          setFieldError(id, msg);
          if (msg && !first) first = f;
        });
        if (fs.contains(previews)) {
          pending.forEach(function (ph, i) {
            if (!ph.alt.trim()) {
              const input = $('post-photo-alt-' + i);
              input.setAttribute('aria-invalid', 'true');
              $('post-photo-alt-' + i + '-error').hidden = false;
              if (!first) first = input;
            }
          });
        }
        if (first) first.focus();
        return !first;
      },
      summary: function (box) {
        box.textContent = '';
        const lake = $('post-lake').value;
        box.append(el('p', 'text-xs font-semibold uppercase tracking-wider text-txt-3', 'Your story'),
          el('p', 'mt-1 font-display text-lg font-bold text-txt-1', $('post-title').value.trim()),
          el('p', 'text-sm text-aqua', '📍 ' + store.lakeName(lake) + ' · by ' + ($('post-author').value.trim() || 'Anonymous')),
          el('p', 'mt-2 line-clamp-4 whitespace-pre-line text-sm', $('post-text').value.trim()));
        if (pending.length) {
          const g = el('div', 'mt-3 flex gap-2');
          pending.forEach(function (ph) { const i = el('img', 'h-16 w-16 rounded-md object-cover'); i.src = ph.dataUrl; i.alt = ''; g.appendChild(i); });
          box.appendChild(g);
        } else box.appendChild(el('p', 'mt-2 text-xs text-txt-3', 'No photos added.'));
      },
    });
  }

  renderPreviews();
  render();
})();
