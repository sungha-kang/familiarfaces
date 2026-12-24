// Splash page: flickers through the 26 blurred pictures, one at a time.
// (The tab icon has its own script: js/tab-icon.js.)

(function () {
  const COUNT = 26;
  const MIN_MS = 120;
  const MAX_MS = 300;

  const pictures = Array.from({ length: COUNT }, (_, i) => {
    const img = new Image();
    img.src = `assets/splash/ff${i + 1}.jpg`;
    return img;
  });

  const box = document.querySelector('.box img');
  let index = 0;

  function next() {
    index = (index + 1) % COUNT;
    const picture = pictures[index];
    if (picture.complete && picture.naturalWidth) {   // skip any not loaded yet
      box.src = picture.src;
    }
    setTimeout(next, MIN_MS + Math.random() * (MAX_MS - MIN_MS));
  }

  setTimeout(next, MIN_MS);
})();
