// Builds a collection page: one square box per article in that collection.
// The page says which collection it is with <main class="grid" data-collection="...">.
// Needs js/catalog.js loaded first.

(function () {
  const grid = document.querySelector('[data-collection]');
  if (!grid) return;

  const ROOT = '../';
  const name = grid.dataset.collection;

  // Anonymous articles show no author picture. Their box uses one of the 26 sky
  // pictures instead, picked from the slug (so it stays the same on every visit).
  const SKY_COUNT = 26;
  function skyPicture(slug) {
    let h = 0;
    for (const c of slug) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return 'assets/splash/ff' + (h % SKY_COUNT + 1) + '.jpg';
  }

  ARTICLES.filter(a => a.collection === name).forEach(a => {
    const link = document.createElement('a');
    link.className = 'box';
    link.href = a.slug + '/';
    link.title = a.title;

    const img = document.createElement('img');
    if (a.image) {
      img.src = ROOT + a.image;
    } else if (a.collection === 'anonymous') {
      img.src = ROOT + skyPicture(a.slug);
    } else {
      img.src = a.slug + '/author.png';
    }
    img.alt = a.title;
    img.loading = 'lazy';

    link.appendChild(img);
    grid.appendChild(link);
  });
})();

