// "↑ Top" button, bottom-right. Shared by collection and article pages (styles in css/nav.css).
//
// It appears once you reach the end of the page. If an element has the attribute
// data-to-top-end (for example the end of an article), it appears as soon as the
// last such element is fully on screen, so long blank space below it doesn't hide it.

(function () {
  const btn = document.createElement('button');
  btn.className = 'to-top';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Back to top');
  btn.textContent = '↑ Top';
  document.body.appendChild(btn);

  const NEAR_BOTTOM = 80;

  function update() {
    const doc = document.documentElement;
    const scrollable = doc.scrollHeight > window.innerHeight + 1;
    const ends = document.querySelectorAll('[data-to-top-end]');
    const end = ends[ends.length - 1];
    const reached = end
      ? end.getBoundingClientRect().bottom <= window.innerHeight
      : window.scrollY + window.innerHeight >= doc.scrollHeight - NEAR_BOTTOM;
    btn.classList.toggle('show', scrollable && window.scrollY > 0 && reached);
  }

  btn.addEventListener('click', () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  });

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  window.addEventListener('load', update); // images loaded, page height is final
  update();
})();
