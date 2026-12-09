/* =========================================================
 * S26 PANIC! — Approved Forge 2D Sprite & Scene Plate Loader
 * All Sam sprites share the exact same 1:1 normalized framing
 * (subject top=13.5%, bottom=90.4%) for zero-jitter swapping!
 * ========================================================= */
(function (global) {
  'use strict';

  const MANIFEST = {
    sam_happy: 'assets/sam_happy.png',
    sam_panic: 'assets/sam_panic.png',
    sam_cool: 'assets/sam_cool.png',
    sam_fail: 'assets/sam_fail.png',
    peeker_orange: 'assets/peeker_orange.png',
    peeker_pink: 'assets/peeker_pink.png',
    bg_elevator: 'assets/bg_elevator.jpg',
    bg_beach: 'assets/bg_beach.jpg',
    bg_airport: 'assets/bg_airport.jpg',
  };

  const cache = {};
  let loadedCount = 0;
  const totalCount = Object.keys(MANIFEST).length;

  for (const [key, src] of Object.entries(MANIFEST)) {
    const img = new Image();
    img.onload = () => { loadedCount += 1; };
    img.src = src;
    cache[key] = img;
  }

  function isReady(key) {
    const img = cache[key];
    return Boolean(img && img.complete && img.naturalWidth > 0);
  }

  /**
   * Draw an approved character sprite grounded cleanly by feet or center.
   * Because master_still.py places feet at y = 0.9043 of the square frame,
   * anchor='feet' aligns feet precisely onto (x, y)!
   */
  function drawSprite(ctx, key, x, y, drawSize, opts = {}) {
    const img = cache[key];
    if (!isReady(key)) return false;

    const {
      rot = 0,
      scaleX = 1,
      scaleY = 1,
      flipX = false,
      anchor = 'feet', // 'feet' | 'center'
      alpha = 1,
      shadow = true,
    } = opts;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);

    if (shadow && anchor === 'feet') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 2, drawSize * 0.21, drawSize * 0.04, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.rotate(rot);
    ctx.scale((flipX ? -1 : 1) * scaleX, scaleY);

    const w = drawSize;
    const h = drawSize;
    const dy = anchor === 'feet' ? -h * 0.904 : -h / 2;
    ctx.drawImage(img, -w / 2, dy, w, h);
    ctx.restore();
    return true;
  }

  /**
   * Draw a 9:16 painted 2D scene backdrop plate cleanly covering the stage.
   */
  function drawBackdrop(ctx, key, w, h, opts = {}) {
    const img = cache[key];
    if (!isReady(key)) return false;
    const { dim = 0, x = 0, y = 0 } = opts;
    ctx.save();
    ctx.drawImage(img, x, y, w, h);
    if (dim > 0) {
      ctx.fillStyle = `rgba(9, 14, 33, ${dim})`;
      ctx.fillRect(x, y, w, h);
    }
    ctx.restore();
    return true;
  }

  global.S26Assets = {
    cache,
    isReady,
    drawSprite,
    drawBackdrop,
    progress: () => loadedCount / totalCount,
  };
})(window);
