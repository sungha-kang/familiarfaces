// Shared script for every article page (<collection>/<slug>/index.html).
//
// 1. Scales .essay-title so the word fills the article width on one line.
// 2. Loads <article data-md="file.md"> with marked (needs a web server, not file://).
// 3. Turns images / videos in the markdown into floats the text wraps around.
// 4. On desktop, images can be dragged anywhere up or down the left or right side;
//    the text reflows around them as they move. Videos stay where the markdown puts them.
//
// Media syntax in the markdown (the "title" part sets options, words in any order):
//   ![alt](path.jpg)                 float, alternating left / right, draggable
//   ![alt](path.jpg "left")          float left  ("right" for right)
//   ![alt](path.jpg "right fixed")   float right, not draggable
//   ![alt](path.jpg "full")          full width, no wrapping, not draggable
//   ![alt](path.mp4 "right")         looping muted video; videos are always fixed
// Put media on its own line or mid-paragraph: text after it wraps from that line on.

(function () {
  const MOBILE = window.matchMedia('(max-width: 640px)');
  const VIDEO = /\.(mp4|webm|mov)(\?.*)?$/i;
  const EASE = 'cubic-bezier(.2, .8, .2, 1)';

  /* ---------------- Title: fit to the article width ---------------- */

  const title = document.querySelector('.essay-title');

  function fitTitle() {
    if (!title) return;
    let text = title.querySelector('.essay-title-text');
    if (!text) {
      text = document.createElement('span');
      text.className = 'essay-title-text';
      text.textContent = title.textContent.trim();
      title.replaceChildren(text);
    }
    title.style.fontSize = '100px';
    const w = text.getBoundingClientRect().width;
    if (w) title.style.fontSize = (100 * title.clientWidth / w).toFixed(2) + 'px';
  }

  if (title) {
    fitTitle();
    document.fonts && document.fonts.ready.then(fitTitle);
    let lastW = 0;
    new ResizeObserver(() => {
      if (title.clientWidth !== lastW) { lastW = title.clientWidth; fitTitle(); }
    }).observe(title);
  }

  /* ---------------- Markdown ---------------- */

  const article = document.querySelector('article[data-md]');
  if (!article) return;

  (async function () {
    const src = article.dataset.md;
    try {
      const res = await fetch(src);
      if (!res.ok) throw new Error(res.status + ' ' + res.statusText);
      // breaks: single line breaks inside a paragraph/quote become <br>
      article.innerHTML = marked.parse(await res.text(), { breaks: true });
    } catch (err) {
      article.innerHTML =
        '<p>Could not load <code>' + src + '</code> (' + err.message + '). ' +
        'Open this page through a local server such as Live Server, not as a file.</p>';
      console.error(err);
      return;
    }

    article.querySelectorAll('blockquote').forEach(q => q.classList.add('quote'));

    const items = buildMedia();
    await Promise.all(items.map(it => loaded(it.media)));
    setupDragging(items);
  })();

  function buildMedia() {
    const items = [];
    let next = 'left';

    article.querySelectorAll('img').forEach(img => {
      const words = (img.getAttribute('title') || '').toLowerCase().split(/\s+/);
      img.removeAttribute('title');

      const asked = ['left', 'right', 'full'].find(w => words.includes(w));
      const side = asked || next;
      if (side !== 'full') next = side === 'left' ? 'right' : 'left';

      let media = img;
      const isVideo = VIDEO.test(img.getAttribute('src'));
      if (isVideo) {
        media = document.createElement('video');
        media.src = img.getAttribute('src');
        media.autoplay = media.muted = media.loop = media.playsInline = true;
        media.setAttribute('aria-label', img.alt);
      } else {
        img.draggable = false;
      }

      // On its own line: replace the paragraph. Mid-paragraph: float inside the text.
      const p = img.parentElement;
      const alone = p.tagName === 'P' && p.children.length === 1 && p.textContent.trim() === '';
      const el = document.createElement(alone ? 'figure' : 'span');
      el.className = 'media media-' + side;
      img.replaceWith(el);
      el.appendChild(media);
      if (alone) p.replaceWith(el);

      if (side === 'full') return;

      const fixed = isVideo || words.includes('fixed');
      if (!fixed) el.classList.add('media-draggable');

      items.push({ el, media, fixed, side, side0: side, y: 0, top: 0, w: 0, h: 0 });
    });

    return items;
  }

  function loaded(m) {
    return new Promise(done => {
      if (m.tagName === 'VIDEO' ? m.readyState >= 1 : m.complete) return done();
      m.addEventListener(m.tagName === 'VIDEO' ? 'loadedmetadata' : 'load', done, { once: true });
      m.addEventListener('error', done, { once: true });
      setTimeout(done, 5000);
    });
  }

  /* ---------------- Dragging (desktop only) ---------------- */
  //
  // On desktop the media are absolutely positioned inside the article, so they can
  // sit anywhere. Text wrap comes from one invisible float per side (.media-rail)
  // whose shape-outside polygon traces exactly the slots the media occupy.

  function setupDragging(items) {
    if (!items.length) return;

    const GAP_X = 24, GAP_TOP = 6, GAP_BOTTOM = 18; // space kept around each media
    const rails = {};
    ['left', 'right'].forEach(side => {
      const rail = document.createElement('div');
      rail.className = 'media-rail media-rail-' + side;
      rail.setAttribute('aria-hidden', 'true');
      rails[side] = rail;
    });

    let on = false;
    let drag = null;

    function setSide(it, side) {
      it.el.classList.toggle('media-left', side === 'left');
      it.el.classList.toggle('media-right', side === 'right');
    }

    function enter() {
      if (on) return;
      const base = article.getBoundingClientRect().top;
      items.forEach(it => {
        it.side = it.side0;
        it.y = it.el.getBoundingClientRect().top - base;
      });
      on = true;
      article.prepend(rails.left, rails.right);
      article.classList.add('is-rail');
      layout(null);
    }

    function exit() {
      if (!on) return;
      on = false;
      drop();
      article.classList.remove('is-rail');
      rails.left.remove();
      rails.right.remove();
      items.forEach(it => {
        it.el.style.left = it.el.style.top = '';
        setSide(it, it.side0);
      });
    }

    // Nearest start >= 0 where [start, start + size) is free in `taken`
    function nearestFree(taken, want, size) {
      const tries = [Math.max(0, want)];
      taken.forEach(([a, b]) => tries.push(b, a - size));
      let best = null;
      for (const t of tries) {
        if (t < 0 || taken.some(([a, b]) => t < b && t + size > a)) continue;
        if (best === null || Math.abs(t - want) < Math.abs(best - want)) best = t;
      }
      return best ?? Math.max(0, want);
    }

    // Give every media a slot (`active`, the dragged one, gets first pick after
    // fixed media), position them, and redraw the text-wrap shapes.
    function layout(active) {
      const W = article.clientWidth;
      items.forEach(it => { it.w = it.el.offsetWidth; it.h = it.el.offsetHeight; });

      const order = [
        ...items.filter(it => it.fixed),
        ...(active ? [active] : []),
        ...items.filter(it => !it.fixed && it !== active).sort((a, b) => a.y - b.y),
      ];
      const taken = { left: [], right: [] };
      order.forEach(it => {
        const size = GAP_TOP + it.h + GAP_BOTTOM;
        const start = it.fixed ? it.y - GAP_TOP : nearestFree(taken[it.side], it.y - GAP_TOP, size);
        it.top = start + GAP_TOP;
        taken[it.side].push([start, start + size, it.w + GAP_X]);
        if (it === active) return; // the dragged one follows the pointer instead
        setSide(it, it.side);
        it.el.style.top = it.top + 'px';
        it.el.style.left = (it.side === 'left' ? 0 : W - it.w) + 'px';
      });

      setRail('left', taken.left);
      setRail('right', taken.right);
    }

    // The float is as tall as its lowest slot; its shape is the slots, joined by
    // zero-width segments along the outer edge so the text in between stays full width.
    function setRail(side, slots) {
      const rail = rails[side];
      const H = slots.length ? Math.max(...slots.map(s => s[1])) : 0;
      const R = slots.length ? Math.max(...slots.map(s => s[2])) : 0;
      rail.style.width = R + 'px';
      rail.style.height = H + 'px';
      if (!slots.length) { rail.style.shapeOutside = 'none'; return; }
      const x = v => (side === 'left' ? v : R - v) + 'px';
      const pts = [`${x(0)} 0px`];
      slots.slice().sort((a, b) => a[0] - b[0]).forEach(([a, b, w]) => {
        pts.push(`${x(0)} ${a}px`, `${x(w)} ${a}px`, `${x(w)} ${b}px`, `${x(0)} ${b}px`);
      });
      pts.push(`${x(0)} ${H}px`);
      rail.style.shapeOutside = `polygon(${pts.join(', ')})`;
    }

    // Bottom of the text, so media can't be dragged past the end of the article
    function textBottom() {
      const flow = [...article.children].filter(c =>
        !c.classList.contains('media-rail') &&
        !(c.classList.contains('media') && !c.classList.contains('media-full')));
      const last = flow[flow.length - 1];
      return last ? last.offsetTop + last.offsetHeight : article.offsetHeight;
    }

    function follow() {
      const it = drag.it;
      const a = article.getBoundingClientRect();
      const W = article.clientWidth;
      const left = Math.min(Math.max(drag.x - drag.gx - a.left, -it.w / 2), W - it.w / 2);
      const top = Math.min(Math.max(drag.y - drag.gy - a.top, 0), Math.max(0, drag.maxY - it.h));

      it.side = left + it.w / 2 < W / 2 ? 'left' : 'right';
      it.y = top;
      layout(it);
      it.el.style.left = left + 'px';
      it.el.style.top = top + 'px';
    }

    function drop() {
      if (!drag) return;
      const it = drag.it;
      drag = null;
      it.el.classList.remove('is-dragging');
      document.body.classList.remove('is-dragging-media');
      items.forEach(m => { if (!m.fixed) m.y = m.top; });
      setSide(it, it.side);
      layout(null);
    }

    items.forEach(it => {
      if (it.fixed) return;
      const el = it.el;

      el.addEventListener('pointerdown', e => {
        if (!on || e.button !== 0) return;
        e.preventDefault();
        el.setPointerCapture(e.pointerId);
        const r = el.getBoundingClientRect();
        drag = { it, x: e.clientX, y: e.clientY, gx: e.clientX - r.left, gy: e.clientY - r.top, maxY: textBottom() };
        el.classList.add('is-dragging');
        document.body.classList.add('is-dragging-media');
      });

      el.addEventListener('pointermove', e => {
        if (!drag || drag.it !== it) return;
        drag.x = e.clientX;
        drag.y = e.clientY;
        follow();
      });

      el.addEventListener('pointerup', drop);
      el.addEventListener('pointercancel', drop);
      el.addEventListener('lostpointercapture', drop);
    });

    // Scrolling with the wheel mid-drag keeps the image under the pointer
    window.addEventListener('scroll', () => { if (drag) follow(); }, { passive: true });

    let lastW = article.clientWidth;
    new ResizeObserver(() => {
      if (article.clientWidth === lastW) return;
      lastW = article.clientWidth;
      if (on) layout(null);
    }).observe(article);

    MOBILE.addEventListener('change', () => (MOBILE.matches ? exit() : enter()));
    if (!MOBILE.matches) enter();
  }
})();
