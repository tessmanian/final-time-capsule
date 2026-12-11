// Curtain masks and the mug anchor use half-size artwork coordinates.
const ART_WIDTH = 1360;
const ART_HEIGHT = 765;
const SCALE = 2;
const TURN = 2 * Math.PI;

const curtains = [
  {
    selector: '.curtain-left',
    bounds: [339, 68, 107, 429],
    fabric: [
      [352, 81], [423, 74], [426, 173], [424, 264], [426, 360], [430, 432],
      [430, 484], [416, 484], [414, 431], [397, 412], [356, 419], [350, 369],
      [354, 282], [350, 194],
    ],
    period: 8.9,
    phase: .65,
    amplitude: 10,
  },
  {
    selector: '.curtain-right',
    bounds: [992, 215, 151, 265],
    fabric: [
      [1005, 229], [1032, 232], [1044, 262], [1062, 287], [1084, 310],
      [1103, 299], [1120, 237], [1126, 281], [1129, 340], [1122, 381],
      [1122, 429], [1130, 456], [1114, 467], [1090, 469], [1073, 458],
      [1065, 420], [1057, 387], [1043, 352], [1030, 318], [1017, 283],
    ],
    period: 10.8,
    phase: 1.9,
    amplitude: 13,
  },
];

const wisps = [
  { period: 4.7, phase: .32, offset: -1, wind: -10 },
  { period: 5.6, phase: .69, offset: 2, wind: 11 },
  { period: 6.2, phase: .05, offset: 0, wind: 4 },
];

function prepareCanvas(canvas, [left, top, width, height]) {
  canvas.width = width * SCALE;
  canvas.height = height * SCALE;
  Object.assign(canvas.style, {
    left: `${100 * left / ART_WIDTH}%`,
    top: `${100 * top / ART_HEIGHT}%`,
    width: `${100 * width / ART_WIDTH}%`,
    height: `${100 * height / ART_HEIGHT}%`,
  });
  return canvas.getContext('2d');
}

function curtainLayer(room, artwork, { selector, bounds, fabric, period, phase, amplitude }) {
  const [left, top, width, height] = bounds;
  const layer = room.querySelector(selector);
  const context = prepareCanvas(layer, bounds);
  if (!context) return undefined;

  const mask = document.createElement('canvas');
  mask.width = layer.width;
  mask.height = layer.height;
  const maskContext = mask.getContext('2d');
  if (!maskContext) return undefined;
  maskContext.scale(SCALE, SCALE);
  const path = new Path2D();
  for (const [index, [x, y]] of fabric.entries()) {
    if (index === 0) path.moveTo(x - left, y - top);
    else path.lineTo(x - left, y - top);
  }
  path.closePath();
  maskContext.filter = 'blur(10px)';
  maskContext.fill(path);

  const imageScaleX = artwork.naturalWidth / ART_WIDTH;
  const imageScaleY = artwork.naturalHeight / ART_HEIGHT;

  return seconds => {
    context.clearRect(0, 0, layer.width, layer.height);
    for (let y = 0; y < height; y += 3) {
      const strip = Math.min(3, height - y);
      const level = y / height;
      const bend = Math.sin(Math.PI * level);
      const wave = seconds * TURN / period + phase - level * 3;
      const shift = amplitude * bend * (Math.sin(wave) * .82 + Math.sin(wave * 1.6) * .18);
      context.drawImage(artwork,
        (left + shift) * imageScaleX, (top + y) * imageScaleY,
        width * imageScaleX, strip * imageScaleY,
        0, y * SCALE, layer.width, strip * SCALE,
      );
    }
    // Feather the moving folds into the static fabric and keep surrounding pixels in place.
    context.globalCompositeOperation = 'destination-in';
    context.drawImage(mask, 0, 0);
    context.globalCompositeOperation = 'source-over';
  };
}

function drawRibbon(context, points, spread, intensity, blur) {
  const gradient = context.createLinearGradient(0, points.at(-1).y, 0, points[0].y);
  for (const [stop, weight] of [[0, 0], [.26, .4], [.58, .76], [.78, 1], [1, 0]]) {
    gradient.addColorStop(stop, `rgba(255, 248, 228, ${intensity * weight})`);
  }
  context.filter = `blur(${blur}px)`;
  context.fillStyle = gradient;
  context.beginPath();
  for (const [index, point] of points.entries()) {
    if (index === 0) context.moveTo(point.x - point.width * spread, point.y);
    else context.lineTo(point.x - point.width * spread, point.y);
  }
  for (let index = points.length - 1; index >= 0; index--) {
    const point = points[index];
    context.lineTo(point.x + point.width * spread, point.y);
  }
  context.closePath();
  context.fill();
}

function steamLayer(room) {
  const layer = room.querySelector('.steam');
  const bounds = [824, 457, 73, 90];
  const context = prepareCanvas(layer, bounds);
  if (!context) return undefined;
  context.scale(SCALE, SCALE);

  return seconds => {
    context.clearRect(0, 0, bounds[2], bounds[3]);
    for (const wisp of wisps) {
      const age = (seconds / wisp.period + wisp.phase) % 1;
      const opacity = Math.sin(Math.PI * age) ** 1.15;
      const tip = 16 + age * 66;
      const tail = Math.max(0, tip - (26 + age * 32));
      const points = Array.from({ length: 23 }, (_, index) => {
        const progress = index / 22;
        const rise = tail + (tip - tail) * progress;
        const lift = rise / 82;
        const curl = Math.sin(rise * .16 - seconds * 1.5 + wisp.phase * TURN);
        return {
          x: 32 + wisp.offset + lift * (curl * 11 + wisp.wind * lift),
          y: 88 - rise,
          width: (.95 + lift * 5.2) * Math.sin(Math.PI * progress) ** .56,
        };
      });
      drawRibbon(context, points, 1.8, opacity * .37, 4.2);
      drawRibbon(context, points, .9, opacity * .67, 1.7);
    }
  };
}

export async function animateRoom(room) {
  const artwork = room.querySelector('.room-art');
  try {
    await artwork.decode();
  } catch {
    return;
  }

  const layers = [
    ...curtains.map(curtain => curtainLayer(room, artwork, curtain)),
    steamLayer(room),
  ].filter(Boolean);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let inView = true;
  let request = null;
  let lastFrame = -Infinity;

  function render(now) {
    if (now - lastFrame >= 1000 / 30) {
      for (const draw of layers) draw(now / 1000);
      lastFrame = now;
    }
    request = requestAnimationFrame(render);
  }

  function syncPlayback() {
    const play = inView && !document.hidden && !reducedMotion.matches;
    if (play && request === null) request = requestAnimationFrame(render);
    if (!play && request !== null) {
      cancelAnimationFrame(request);
      request = null;
    }
  }

  reducedMotion.addEventListener('change', syncPlayback);
  document.addEventListener('visibilitychange', syncPlayback);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncPlayback();
  }).observe(room);
  syncPlayback();
}
