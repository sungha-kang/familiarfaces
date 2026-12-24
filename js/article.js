// Article pages (<collection>/<slug>/index.html). Needs js/catalog.js loaded first.
// The page names itself with <body data-slug="...">.

(function () {
  const slug = document.body.dataset.slug;
  const info = ARTICLES.find(a => a.slug === slug);
  if (!info) return;

  if (info.collection === 'anonymous' || !info.author) return;

  const article = document.getElementById('essay-content');
  if (!article) return;

  const block = document.createElement('footer');
  block.className = 'author';
  block.setAttribute('data-to-top-end', '');

  const img = document.createElement('img');
  img.src = 'author.png';
  img.alt = '';

  const name = document.createElement('p');
  name.className = 'author-name';
  name.textContent = info.author;

  if (info.collection === 'pen-named' && info.realName) {
    new Image().src = 'author-real.png';
    const reveal = () => { img.src = 'author-real.png'; name.textContent = info.realName; };
    const disguise = () => { img.src = 'author.png'; name.textContent = info.author; };
    // On the whole block (picture, gap and name), so crossing the gap doesn't flicker
    block.addEventListener('mouseenter', reveal);
    block.addEventListener('mouseleave', disguise);
  }

  block.append(img, name);
  // At the end of the page, so anything placed after the text (like a photo) comes first
  article.parentElement.append(block);
})();
