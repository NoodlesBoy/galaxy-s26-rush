/* =========================================================
 * S26 PANIC! — Visual-First Cartoon Art, UI & Juice Helpers
 * ========================================================= */
(function (global) {
  'use strict';

  const INK = '#111827';

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawSparkle(ctx, x, y, r, color = '#38bdf8', rot = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const aMid = a + Math.PI / 4;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      const mx = Math.cos(aMid) * (r * 0.28);
      const my = Math.sin(aMid) * (r * 0.28);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
      ctx.lineTo(mx, my);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawComicBurst(ctx, x, y, outerR, innerR, points, fill, stroke = INK, rot = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / points;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Compact pictorial/emoji comic bubble (zero long paragraphs!)
   */
  function drawIconBubble(ctx, x, y, content, opts = {}) {
    const {
      bg = '#ffffff',
      color = INK,
      fontSize = 24,
      padX = 18,
      padY = 10,
      tailDir = 'down',
      scale = 1,
    } = opts;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.font = `900 ${fontSize}px "Baloo 2", "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
    const tw = Math.max(36, ctx.measureText(content).width);
    const bw = tw + padX * 2;
    const bh = fontSize + padY * 2;

    // Shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
    roundRect(ctx, -bw / 2 + 2, -bh / 2 + 4, bw, bh, 16);
    ctx.fill();

    // Bubble
    ctx.fillStyle = bg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    roundRect(ctx, -bw / 2, -bh / 2, bw, bh, 16);
    ctx.fill();
    ctx.stroke();

    if (tailDir === 'down') {
      ctx.beginPath();
      ctx.moveTo(-8, bh / 2 - 2);
      ctx.lineTo(0, bh / 2 + 11);
      ctx.lineTo(8, bh / 2 - 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = bg;
      ctx.fillRect(-7, bh / 2 - 4, 14, 5);
    }

    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(content, 0, 2);
    ctx.restore();
  }

  /**
   * Draw sleek Galaxy S26 phone mockup
   */
  function drawGalaxyPhone(ctx, cx, cy, w, h, opts = {}) {
    const {
      rot = 0,
      screenBg = '#0f172a',
      borderColor = '#334155',
      glow = false,
      drawScreen = null,
    } = opts;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    if (glow) {
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 24;
    }

    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    roundRect(ctx, -w / 2, -h / 2, w, h, 18);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2;
    roundRect(ctx, -w / 2 + 3, -h / 2 + 3, w - 6, h - 6, 15);
    ctx.stroke();

    const pad = 7;
    const sw = w - pad * 2;
    const sh = h - pad * 2;
    ctx.save();
    roundRect(ctx, -sw / 2, -sh / 2, sw, sh, 12);
    ctx.fillStyle = screenBg;
    ctx.fill();
    ctx.clip();

    if (drawScreen) drawScreen(ctx, sw, sh);

    // Punch-hole camera
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.arc(0, -sh / 2 + 9, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    ctx.restore();
  }

  /**
   * Animated visual tilt-phone cue icon (zero words needed!)
   * dir: -1 (tilt left) | +1 (tilt right) | 0 (balance)
   */
  function drawTiltCue(ctx, x, y, dir, t, safe = false) {
    ctx.save();
    ctx.translate(x, y);

    const pillBg = safe ? '#22c55e' : '#ef4444';
    ctx.fillStyle = pillBg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    roundRect(ctx, -78, -24, 156, 48, 999);
    ctx.fill();
    ctx.stroke();

    if (safe) {
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 26px "Baloo 2", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✓', 0, 2);
      ctx.restore();
      return;
    }

    const pulse = Math.sin(t * 14) * 7;
    const tiltAngle = dir * (0.35 + Math.sin(t * 14) * 0.14);

    // Mini animated phone tilting in target direction
    ctx.save();
    ctx.translate(-dir * 18, 0);
    ctx.rotate(tiltAngle);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    roundRect(ctx, -10, -15, 20, 30, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    roundRect(ctx, -7, -11, 14, 22, 2);
    ctx.fill();
    ctx.restore();

    // Big bold arrow pointing where to tilt!
    ctx.fillStyle = '#fde047';
    ctx.font = '900 28px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(dir > 0 ? '➡' : '⬅', dir * 24 + dir * pulse, 2);

    ctx.restore();
  }

  /**
   * Compact 1-line Galaxy S26 feature pill shown on Result punchlines
   */
  function drawFeaturePill(ctx, w, y, label, icon = '✦') {
    ctx.save();
    ctx.font = '800 13.5px "Be Vietnam Pro", sans-serif';
    const full = `${icon} ${label}`;
    const bw = Math.min(w - 36, Math.max(190, ctx.measureText(full).width + 36));
    const bh = 38;
    const x = w / 2 - bw / 2;

    const grad = ctx.createLinearGradient(x, y, x + bw, y);
    grad.addColorStop(0, '#0284c7');
    grad.addColorStop(0.55, '#6366f1');
    grad.addColorStop(1, '#c026d3');
    ctx.fillStyle = grad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    roundRect(ctx, x, y - bh / 2, bw, bh, 999);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(full, w / 2, y + 1);
    ctx.restore();
  }

  /**
   * Intro Command + Control Hint Card (shown during intro BEFORE the timer starts!)
   * Gives the player calm clarity on what to do before the burning fuse begins.
   */
  function drawIntroHintBanner(ctx, w, h, title, controlHint, introAge, introDur) {
    if (!title) return;
    // Let the first 0.55s of the silent story gag breathe unobstructed, then pop in cleanly!
    const revealStart = Math.min(0.55, introDur * 0.25);
    if (introAge < revealStart) return;

    const age = introAge - revealStart;
    const popT = clamp(age / 0.22, 0, 1);
    const scale = lerp(0.55, 1, 1 - Math.pow(1 - popT, 3));

    ctx.save();
    ctx.translate(w / 2, 102);
    ctx.scale(scale, scale);

    // Command yellow pill
    const maxTextW = w - 88;
    let fontSize = 28;
    ctx.font = `900 ${fontSize}px "Baloo 2", "Be Vietnam Pro", sans-serif`;
    let tw = ctx.measureText(title).width;
    if (tw > maxTextW) {
      fontSize = Math.max(19, Math.floor(fontSize * (maxTextW / tw)));
      ctx.font = `900 ${fontSize}px "Baloo 2", "Be Vietnam Pro", sans-serif`;
      tw = ctx.measureText(title).width;
    }
    const bw = Math.min(w - 32, Math.max(150, tw + 44));
    const bh = 46;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
    roundRect(ctx, -bw / 2 + 2, -bh / 2 + 4, bw, bh, 16);
    ctx.fill();

    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    roundRect(ctx, -bw / 2, -bh / 2, bw, bh, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 0, 2);

    // Compact dark control-method pill directly underneath!
    if (controlHint) {
      ctx.font = '800 13.5px "Be Vietnam Pro", "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      const hw = Math.min(w - 28, Math.max(170, ctx.measureText(controlHint).width + 30));
      const hh = 32;
      const hy = bh / 2 + 18;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      roundRect(ctx, -hw / 2, hy - hh / 2, hw, hh, 999);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.fillText(controlHint, 0, hy + 1, hw - 18);
    }
    ctx.restore();

    // Calm "CHUẨN BỊ..." countdown bar at bottom (cyan/indigo, before red bomb fuse!)
    const readyProg = clamp((introAge - revealStart) / Math.max(0.25, introDur - revealStart), 0, 1);
    const barW = w - 64;
    const barX = 32;
    const barY = h - 30;
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.7)';
    ctx.lineWidth = 2.5;
    roundRect(ctx, barX, barY, barW, 14, 999);
    ctx.fill();
    ctx.stroke();

    const fw = Math.max(6, (barW - 4) * readyProg);
    const g = ctx.createLinearGradient(barX, barY, barX + barW, barY);
    g.addColorStop(0, '#38bdf8');
    g.addColorStop(1, '#a78bfa');
    ctx.fillStyle = g;
    roundRect(ctx, barX + 2, barY + 2, fw, 10, 999);
    ctx.fill();

    ctx.fillStyle = '#e0f2fe';
    ctx.font = '800 11px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('CHUẨN BỊ...', w / 2, barY - 4);
    ctx.restore();
  }

  /**
   * WarioWare punchy 1-2 WORD command blast (zero subtitle clutter!)
   */
  function drawCommandBanner(ctx, w, h, title, elapsed, opts = {}) {
    if (!title) return;
    const { topOnly = false } = opts;
    ctx.save();
    const introDur = 0.65;
    let scale = 1;
    let y = 86;

    if (topOnly) {
      if (elapsed < 0.22) {
        const t = elapsed / 0.22;
        const ease = 1 - Math.pow(1 - t, 3);
        scale = lerp(0.84, 0.64, ease);
      } else {
        scale = 0.64;
      }
      y = 86;
    } else if (elapsed < 0.18) {
      const t = elapsed / 0.18;
      scale = lerp(0.25, 1.24, 1 - Math.pow(1 - t, 3));
      y = h * 0.36;
    } else if (elapsed < introDur) {
      scale = 1.08;
      y = h * 0.36;
    } else if (elapsed < introDur + 0.24) {
      const t = (elapsed - introDur) / 0.24;
      const ease = 1 - Math.pow(1 - t, 3);
      scale = lerp(1.08, 0.62, ease);
      y = lerp(h * 0.36, 86, ease);
    } else {
      scale = 0.62;
      y = 86;
    }

    ctx.translate(w / 2, y);
    ctx.scale(scale, scale);

    const maxTextW = w - 80;
    let fontSize = 38;
    ctx.font = `900 ${fontSize}px "Baloo 2", "Be Vietnam Pro", sans-serif`;
    let tw = ctx.measureText(title).width;
    if (tw > maxTextW) {
      fontSize = Math.max(22, Math.floor(fontSize * (maxTextW / tw)));
      ctx.font = `900 ${fontSize}px "Baloo 2", "Be Vietnam Pro", sans-serif`;
      tw = ctx.measureText(title).width;
    }
    const bw = Math.min(w - 28, tw + 52);
    const bh = 56;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
    roundRect(ctx, -bw / 2 + 3, -bh / 2 + 5, bw, bh, 18);
    ctx.fill();

    ctx.fillStyle = topOnly ? '#fef08a' : '#fde047';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    roundRect(ctx, -bw / 2, -bh / 2, bw, bh, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 0, 2);
    ctx.restore();
  }

  /**
   * Bottom Bomb / Burning Fuse Timer Bar
   */
  function drawTimerBar(ctx, w, h, ratio, time) {
    const r = clamp(ratio, 0, 1);
    const margin = 18;
    const barW = w - margin * 2 - 34;
    const barH = 14;
    const x = margin + 34;
    const y = h - 28;
    const urgent = r < 0.32;

    ctx.save();
    const bx = margin + 12;
    const by = y + barH / 2;
    const shake = urgent ? Math.sin(time * 45) * 2.5 : 0;
    ctx.fillStyle = urgent ? '#ef4444' : '#1e293b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bx + shake, by, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 11px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(urgent ? '!' : '⏱', bx + shake, by + 1);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    roundRect(ctx, x, y, barW, barH, 999);
    ctx.fill();
    ctx.stroke();

    const fw = Math.max(0, (barW - 4) * r);
    if (fw > 2) {
      const grad = ctx.createLinearGradient(x, y, x + barW, y);
      if (urgent) {
        grad.addColorStop(0, '#ef4444');
        grad.addColorStop(1, '#fb923c');
      } else {
        grad.addColorStop(0, '#38bdf8');
        grad.addColorStop(0.55, '#818cf8');
        grad.addColorStop(1, '#4ade80');
      }
      ctx.fillStyle = grad;
      roundRect(ctx, x + 2, y + 2, fw, barH - 4, 999);
      ctx.fill();

      drawSparkle(ctx, x + 2 + fw, y + barH / 2, urgent ? 11 + Math.sin(time * 35) * 3 : 8, urgent ? '#fde047' : '#ffffff', time * 8);
    }
    ctx.restore();
  }

  /**
   * Lightweight Particle System for comic juice
   */
  class Particles {
    constructor() {
      this.items = [];
    }
    clear() {
      this.items.length = 0;
    }
    burst(x, y, count = 16, opts = {}) {
      const {
        colors = ['#38bdf8', '#fde047', '#f472b6', '#a78bfa', '#4ade80'],
        speed = 210,
        size = 8,
        shape = 'sparkle',
        text = '',
        gravity = 260,
        life = 0.75,
      } = opts;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = speed * (0.35 + Math.random() * 0.85);
        this.items.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 40,
          size: size * (0.65 + Math.random() * 0.65),
          color: colors[i % colors.length],
          shape,
          text,
          gravity,
          life,
          age: 0,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 10,
        });
      }
    }
    update(dt) {
      for (let i = this.items.length - 1; i >= 0; i--) {
        const p = this.items[i];
        p.age += dt;
        if (p.age >= p.life) {
          this.items.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
      }
    }
    draw(ctx) {
      for (const p of this.items) {
        const t = 1 - p.age / p.life;
        ctx.save();
        ctx.globalAlpha = clamp(t * 1.4, 0, 1);
        if (p.shape === 'sparkle') {
          drawSparkle(ctx, p.x, p.y, p.size * t, p.color, p.rot);
        } else if (p.shape === 'text') {
          ctx.font = `900 ${Math.round(p.size)}px "Segoe UI Emoji", "Baloo 2", sans-serif`;
          ctx.fillStyle = p.color;
          ctx.textAlign = 'center';
          ctx.fillText(p.text, p.x, p.y);
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.5 * t, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  /**
   * Animated visual motion cue pill for tilt_fb, shake, hold_still, spin, swipe_dirs
   */
  function drawMotionCue(ctx, x, y, mode, t, safe = false) {
    ctx.save();
    ctx.translate(x, y);

    const pillBg = safe
      ? '#22c55e'
      : mode === 'spin' || mode === 'swipe_dirs' || mode === 'hold_still'
        ? '#1e293b'
        : '#ef4444';
    ctx.fillStyle = pillBg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    roundRect(ctx, -84, -24, 168, 48, 999);
    ctx.fill();
    ctx.stroke();

    if (safe) {
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 24px "Baloo 2", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✓', 0, 2);
      ctx.restore();
      return;
    }

    if (mode === 'tilt_fb') {
      const pitch = Math.sin(t * 9);
      ctx.save();
      ctx.translate(-22, pitch * 3);
      ctx.scale(1, 0.72 + Math.abs(pitch) * 0.28);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      roundRect(ctx, -10, -15, 20, 30, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      roundRect(ctx, -7, -11, 14, 22, 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#fde047';
      ctx.font = '900 22px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⬆⬇', 24, 2 + pitch * 4);
    } else if (mode === 'shake') {
      const sx = Math.sin(t * 36) * 5;
      const rot = Math.sin(t * 36) * 0.24;
      ctx.save();
      ctx.translate(-20 + sx, 0);
      ctx.rotate(rot);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      roundRect(ctx, -10, -15, 20, 30, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      roundRect(ctx, -7, -11, 14, 22, 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#fde047';
      ctx.font = '900 24px "Segoe UI Emoji", "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('〰️', 24, 2);
    } else if (mode === 'hold_still') {
      const pulse = 1 + Math.sin(t * 6) * 0.08;
      ctx.save();
      ctx.translate(-26, 0);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      roundRect(ctx, -9, -14, 18, 28, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      roundRect(ctx, -6, -10, 12, 20, 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#fde047';
      ctx.font = '900 22px "Segoe UI Emoji", "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🤫🔒', 24, 2);
    } else if (mode === 'spin') {
      ctx.save();
      ctx.rotate(t * 3.2);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0.3, Math.PI * 1.75);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#fde047';
      ctx.font = '900 24px "Segoe UI Emoji", "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🔄', 0, 2);
    } else if (mode === 'swipe_dirs') {
      const pulse = Math.sin(t * 10) * 3;
      ctx.fillStyle = '#fde047';
      ctx.font = '900 22px "Segoe UI Emoji", "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⬅', -42 - pulse, 2);
      ctx.fillText('⬆', 0, -pulse);
      ctx.fillText('➡', 42 + pulse, 2);
    } else {
      ctx.fillStyle = '#fde047';
      ctx.font = '900 22px "Baloo 2", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✦', 0, 2);
    }

    ctx.restore();
  }

  /**
   * Circular progress ring for hold-and-release / hold-still / wireless coil mechanics
   */
  function drawHoldRing(ctx, x, y, r, progress, active, label) {
    const p = clamp(progress, 0, 1);
    const ringW = Math.max(6, r * 0.16);
    ctx.save();
    ctx.translate(x, y);

    if (active) {
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.35)';
      ctx.lineWidth = ringW + 6;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.lineWidth = ringW;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    if (p > 0.005) {
      ctx.strokeStyle = active ? '#4ade80' : '#38bdf8';
      ctx.lineCap = 'round';
      ctx.lineWidth = ringW;
      ctx.beginPath();
      ctx.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
      ctx.stroke();
    }

    if (label) {
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.max(12, Math.round(r * 0.34))}px "Baloo 2", "Be Vietnam Pro", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.strokeText(label, 0, 1);
      ctx.fillText(label, 0, 1);
    }

    ctx.restore();
  }

  /**
   * Standardized compact gauge bar
   */
  function drawMeterPill(ctx, x, y, w, h, ratio, fillColor, icon, text) {
    const r = clamp(ratio, 0, 1);
    ctx.save();

    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    roundRect(ctx, x, y, w, h, h / 2);
    ctx.fill();
    ctx.stroke();

    const innerW = Math.max(0, w - 6);
    const fillW = innerW * r;
    if (fillW > 2) {
      ctx.fillStyle = fillColor || '#38bdf8';
      roundRect(ctx, x + 3, y + 3, fillW, Math.max(2, h - 6), Math.max(1, (h - 6) / 2));
      ctx.fill();
    }

    const label = [icon, text].filter(Boolean).join(' ');
    if (label) {
      const fontSize = Math.max(11, Math.min(18, Math.round(h * 0.54)));
      ctx.font = `900 ${fontSize}px "Baloo 2", "Be Vietnam Pro", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.strokeText(label, x + w / 2, y + h / 2 + 1, Math.max(20, w - 16));
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, x + w / 2, y + h / 2 + 1, Math.max(20, w - 16));
    }

    ctx.restore();
  }

  global.S26Art = {
    INK,
    clamp,
    lerp,
    roundRect,
    drawSparkle,
    drawComicBurst,
    drawIconBubble,
    drawGalaxyPhone,
    drawTiltCue,
    drawMotionCue,
    drawHoldRing,
    drawMeterPill,
    drawFeaturePill,
    drawIntroHintBanner,
    drawCommandBanner,
    drawTimerBar,
    Particles,
  };
})(window);
