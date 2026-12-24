// Tab icon on every page: flickers through the 26 blurred faces.
// All faces are in one strip, assets/icons/tab-flicker.png (26 squares side by side).
// Safari generally doesn't redraw tab icons, so it shows the still one (assets/icons/favicon.png).

(function () {
  const COUNT = 26;
  const SIZE = 32;
  const MIN_MS = 120;
  const MAX_MS = 300;

  const icon = document.querySelector('link[rel="icon"]');
  if (!icon) return;

  const strip = new Image();
  strip.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const ctx = canvas.getContext('2d');
    let frames;
    try {
      frames = Array.from({ length: COUNT }, (_, i) => {
        ctx.drawImage(strip, i * SIZE, 0, SIZE, SIZE, 0, 0, SIZE, SIZE);
        return canvas.toDataURL('image/png');
      });
    } catch (e) { return; }   // opened as a file: the icon stays still

    // A browser that can't draw them gives back empty pictures: keep the still icon
    if (!frames.every(f => f.startsWith('data:image/png'))) return;

    let index = 0;
    (function next() {
      icon.href = frames[index];
      index = (index + 1) % COUNT;
      setTimeout(next, MIN_MS + Math.random() * (MAX_MS - MIN_MS));
    })();
  };
  strip.src = new URL('../assets/icons/tab-flicker.png', document.currentScript.src).href;
})();
