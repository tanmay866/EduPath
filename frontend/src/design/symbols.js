/**
 * A symbol per career, drawn on a 300px stencil. CareerSymbol samples the
 * stencil into particles, so each of these only has to be a clear silhouette.
 */
export const STENCIL = 300;
const SAMPLE_STEP = 6;
const FULL_CIRCLE = Math.PI * 2;

const polygon = (ctx, points) => {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
};
const disc = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, FULL_CIRCLE); ctx.fill(); };
const block = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  // Older browsers have no roundRect; square corners still read as the symbol.
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
  ctx.fill();
};
const cut = (ctx, draw) => {
  ctx.globalCompositeOperation = 'destination-out';
  draw();
  ctx.globalCompositeOperation = 'source-over';
};

/** The stack: database, server and screen as three layers. */
const mern = (ctx) => [214, 150, 86].forEach((y) => {
  cut(ctx, () => polygon(ctx, [[150, y - 80], [290, y - 4], [290, y + 4], [150, y + 80], [10, y + 4], [10, y - 4]]));
  polygon(ctx, [[150, y - 56], [270, y], [150, y + 56], [30, y]]);
});

/** A small neural network. */
const ai = (ctx) => {
  const nodes = [[60, 80], [60, 220], [150, 46], [150, 150], [150, 254], [240, 100], [240, 200]];
  const links = [[0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 5], [3, 5], [3, 6], [4, 6], [2, 6], [4, 5]];
  ctx.lineWidth = 8;
  links.forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(...nodes[a]); ctx.lineTo(...nodes[b]); ctx.stroke(); });
  nodes.forEach(([x, y]) => disc(ctx, x, y, 25));
};

/** A bar chart. */
const data = (ctx) => [70, 112, 96, 160, 214].forEach((height, i) => ctx.fillRect(34 + i * 48, 262 - height, 38, height));

/** A container. */
const devops = (ctx) => [
  [[150, 28], [258, 86], [150, 144], [42, 86]],
  [[36, 98], [143, 156], [143, 274], [36, 216]],
  [[264, 98], [157, 156], [157, 274], [264, 216]],
].forEach((face) => polygon(ctx, face));

/** A phone with a home screen. */
const mobile = (ctx) => {
  block(ctx, 82, 22, 136, 256, 28);
  cut(ctx, () => block(ctx, 96, 50, 108, 186, 6));
  [0, 1, 2].forEach((row) => [0, 1].forEach((column) => ctx.fillRect(106 + column * 48, 62 + row * 56, 40, 44)));
};

/** A padlock. */
const security = (ctx) => {
  ctx.lineWidth = 30;
  ctx.beginPath();
  ctx.arc(150, 118, 62, Math.PI, 0);
  ctx.stroke();
  ctx.fillRect(73, 116, 30, 34);
  ctx.fillRect(197, 116, 30, 34);
  block(ctx, 50, 144, 200, 130, 18);
  cut(ctx, () => { disc(ctx, 150, 196, 18); ctx.fillRect(143, 200, 14, 40); });
};

export const SYMBOLS = { mern, ai, data, devops, mobile, security };

/** The filled points of a symbol as fractions of its size, or [] without a canvas. */
const sampled = {};
export const symbolPoints = (id) => {
  const draw = SYMBOLS[id] || mern;
  if (sampled[id]) return sampled[id];

  const canvas = document.createElement('canvas');
  canvas.width = STENCIL;
  canvas.height = STENCIL;
  const ctx = canvas.getContext?.('2d', { willReadFrequently: true });
  if (!ctx) return [];
  draw(ctx);

  const { data: pixels } = ctx.getImageData(0, 0, STENCIL, STENCIL);
  const points = [];
  for (let y = SAMPLE_STEP / 2; y < STENCIL; y += SAMPLE_STEP) {
    for (let x = SAMPLE_STEP / 2; x < STENCIL; x += SAMPLE_STEP) {
      if (pixels[(y * STENCIL + x) * 4 + 3] > 120) points.push([x / STENCIL, y / STENCIL]);
    }
  }
  sampled[id] = points;
  return points;
};

/** A place for each particle, in shuffled order so shapes dissolve into each other. */
export const assignTargets = (points, count, random = Math.random) => {
  if (!points.length) return [];
  const order = points.map((point) => [random(), point]).sort((a, b) => a[0] - b[0]).map(([, point]) => point);
  return Array.from({ length: count }, (_, i) => order[i % order.length]);
};
