// Floating clouds made of the blurred splash photos (ready-made pictures in assets/clouds).
// They drift left to right across the whole page (.sky), in stacked horizontal lanes.
// Each lane is its own line of clouds with its own speed, so the lanes layer like parallax.

(function () {
  // ---------- settings ----------
  const IMAGE_PATH = '../assets/clouds/cloud';
  const IMAGES = 8;        // cloud1.webp ... cloud8.webp
  const FULL_SIZE = 560;   // the pictures were drawn for a cloud box this wide (in px)
  const SPEED = 1.5;       // overall speed multiplier (0.5 = half speed)
  const CLOUD_WIDTH = 280; // width in px of a full cloud box; fixed, does not grow with the screen
  const LANE_HEIGHT = 300; // rough height in px of one lane; the page is split into as many lanes as fit

  const sky = document.querySelector('.sky');
  if (!sky) return;

  const rnd = (a, b) => a + Math.random() * (b - a);

  function makeCloud(picture, scale) {
    const el = new Image();
    el.src = picture.src;
    el.alt = '';
    const w = picture.naturalWidth * scale, h = picture.naturalHeight * scale;
    el.style.width = w + 'px';
    el.style.height = h + 'px';
    return { el, w, h };
  }

  let lanes = [];
  let images = [];

  const gap = () => sky.clientWidth * rnd(0.35, 0.8);

  function placeY(c, lane) {
    const room = lane.h - c.h;
    c.y = lane.top + (room > 0 ? rnd(0, room) : room / 2);
  }

  function build() {
    sky.innerHTML = '';
    const vw = sky.clientWidth, vh = sky.clientHeight;
    const count = Math.max(1, Math.round(vh / LANE_HEIGHT));
    const laneH = vh / count;

    lanes = Array.from({ length: count }, (_, i) => {
      const depth = rnd(0.6, 1);                // 1 = closest: bigger, faster, in front
      const lane = { top: i * laneH, h: laneH, speed: (12 + 14 * depth) * SPEED, clouds: [] };
      const scale = (CLOUD_WIDTH * depth) / FULL_SIZE;

      // first cloud somewhere on the right; the rest queue up to the left until the lane is
      // covered plus one screen of spare clouds waiting off screen
      let cursor = vw * rnd(0.6, 1.05);
      const list = images.slice().sort(() => Math.random() - 0.5);
      let k = 0;
      while (cursor > -vw || lane.clouds.length < 2) {
        const r = makeCloud(list[k++ % list.length], scale);
        r.el.style.zIndex = Math.round(depth * 100);
        sky.appendChild(r.el);
        const c = {
          el: r.el, w: r.w, h: r.h,
          phase: Math.random() * Math.PI * 2,
          bob: rnd(3, 8),
          x: cursor - r.w,
        };
        cursor = c.x - gap();
        placeY(c, lane);
        c.el.style.transform = `translate3d(${c.x}px, ${c.y}px, 0)`;
        lane.clouds.push(c);
      }
      return lane;
    });
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    const vw = sky.clientWidth;
    lanes.forEach(lane => {
      lane.clouds.forEach(c => {
        c.x += lane.speed * dt;
        if (c.x > vw) {
          const back = Math.min(0, ...lane.clouds.filter(o => o !== c).map(o => o.x));
          c.x = back - gap() - c.w;
          placeY(c, lane);
        }
        const y = c.y + Math.sin(now / 2600 + c.phase) * c.bob;
        c.el.style.transform = `translate3d(${c.x}px, ${y}px, 0)`;
      });
    });
    requestAnimationFrame(frame);
  }

  Promise.all(Array.from({ length: IMAGES }, (_, i) => new Promise(res => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = `${IMAGE_PATH}${i + 1}.webp`;
  }))).then(imgs => {
    images = imgs.filter(Boolean);
    if (!images.length) return;
    build();
    requestAnimationFrame(frame);
    let t;
    window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(build, 200); });
  });
})();
