// Every article on the site. The collection pages build their boxes from this list.
//
// To add an article:
//   1. Make the folder <collection>/<slug>/ (index.html, article.md, media/, author.png;
//      pen-named articles also author-real.png; anonymous articles no pictures)
//   2. Add one line below. Newest first: the order here is the order of the boxes.
//
//   slug        folder name inside its collection folder; also the web address:
//               familiarfaces.cc/<collection>/<slug>/
//   title       shown when hovering the box
//   collection  one of the keys in COLLECTIONS (also the name of its folder)
//   author      name shown at the end of the article, with <collection>/<slug>/author.png
//               (real name or pen name; not shown for the 'anonymous' collection)
//   realName    (pen-named collection only) real name, shown while hovering the pen name;
//               the real photo is <collection>/<slug>/author-real.png, shown while hovering the picture
//   image       (optional) box picture, default <collection>/<slug>/author.png.
//               Anonymous articles need no author.png: their box is one of the 26 sky
//               pictures (assets/splash), picked by the slug.

const ARTICLES = [
  { slug: 'idols',    title: 'Idols',    collection: 'anonymous', image: 'assets/splash/ff16.jpg' },
  { slug: 'gross',    title: 'Gross',    collection: 'confidential', author: 'Miguel Suazo' },
  { slug: 'older-days', title: 'Older Days', collection: 'named', author: 'Ian Jacksina' },
  { slug: 'party',    title: 'Party',    collection: 'pen-named', author: 'DC Mini', realName: 'Christian Castillo' },
];

// The four collections, by how much of the author's identity is revealed.
const COLLECTIONS = {
  'named':        'Real name, attached and credited',
  'pen-named':    'Pen name; real name attached and credited',
  'confidential': 'Pen name; only your email is known to the editor',
  'anonymous':    'Anonymous to everyone, Familiar Faces included',
};
