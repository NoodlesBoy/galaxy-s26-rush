/* =========================================================
 * S26 PANIC! × SAM — 8 Touch, Gesture & Timing Microgames
 * Galaxy S26 Features: Audio Eraser, Space Zoom 100x,
 * Live Translate, Sketch to Image, Call Screening,
 * Best Face, Smart Switch, 7 Years OS Updates.
 * Logical canvas space: 420 x 746 (9:16 portrait)
 * ========================================================= */
(function (global) {
  'use strict';

  const Art = global.S26Art;
  const {
    INK,
    clamp,
    lerp,
    roundRect,
    drawSparkle,
    drawComicBurst,
    drawIconBubble,
    drawGalaxyPhone,
    drawFeaturePill,
  } = Art;

  const Assets = global.S26Assets;

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function dist(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
  }

  function wrapAngle(a) {
    let r = (a + Math.PI) % (Math.PI * 2);
    if (r < 0) r += Math.PI * 2;
    return r - Math.PI;
  }

  function playDing() {
    if (global.S26Audio.ding) global.S26Audio.ding();
    else global.S26Audio.sparkle();
  }

  function playBeep(ratio = 1) {
    if (global.S26Audio.beep) global.S26Audio.beep(ratio);
    else global.S26Audio.tick(false);
  }

  function safeDrawMotionCue(ctx, x, y, mode, t, safe = false) {
    if (Art.drawMotionCue) {
      Art.drawMotionCue(ctx, x, y, mode, t, safe);
      return;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = safe ? '#22c55e' : '#0f172a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    roundRect(ctx, -56, -20, 112, 40, 999);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 18px "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = mode === 'spin' ? '🔄' : mode === 'tilt_fb' ? '⬆⬇' : '👆';
    ctx.fillText(safe ? '✓' : label, 0, 1);
    ctx.restore();
  }

  function safeDrawHoldRing(ctx, x, y, r, progress, active, label) {
    if (Art.drawHoldRing) {
      Art.drawHoldRing(ctx, x, y, r, progress, active, label);
      return;
    }
    const p = clamp(progress, 0, 1);
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    if (p > 0) {
      ctx.strokeStyle = active ? '#4ade80' : '#38bdf8';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
      ctx.stroke();
    }
    if (label) {
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 15px "Baloo 2", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 1);
    }
    ctx.restore();
  }

  function safeDrawMeterPill(ctx, x, y, w, h, ratio, fillColor, icon, text) {
    if (Art.drawMeterPill) {
      Art.drawMeterPill(ctx, x, y, w, h, ratio, fillColor, icon, text);
      return;
    }
    const r = clamp(ratio, 0, 1);
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    roundRect(ctx, x, y, w, h, h / 2);
    ctx.fill();
    ctx.stroke();

    const fw = Math.max(0, (w - 6) * r);
    if (fw > 2) {
      ctx.fillStyle = fillColor || '#38bdf8';
      roundRect(ctx, x + 3, y + 3, fw, h - 6, (h - 6) / 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 13px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${icon || ''} ${text || ''}`.trim(), x + w / 2, y + h / 2 + 1);
    ctx.restore();
  }

  /* =========================================================
   * 18. AUDIO ERASER — "TẮT ỒN!"
   * Intro: Sam sings into 🎤 happily -> Wind/Traffic/Crowd noise
   *        waveforms spike red & drown Sam out -> Sam panics!
   * Play:  Drag the 3 noise sliders (< 12%) down! Sam's 🎤 stays
   *        locked & auto-rebounds with 🎤🔒 warning if touched.
   * Fallbacks: Tap noise icons or press ← / ↑ / → / Space.
   * ========================================================= */
  function createAudioEraserGame() {
    const TRACK_TOP = 304;
    const TRACK_BOT = 526;
    const TRACK_H = TRACK_BOT - TRACK_TOP;

    let channels = [];
    let draggingIdx = -1;
    let dragMoved = false;
    let lockWarnTimer = 0;
    let prevKeys = { left: false, up: false, right: false, space: false };
    let introWarned = false;

    function allMuted() {
      return channels.filter((c) => !c.locked).every((c) => c.val < 0.12);
    }

    function setSliderFromY(idx, y) {
      const ch = channels[idx];
      if (!ch) return;
      if (ch.locked) {
        lockWarnTimer = 0.75;
        ch.val = 0.85;
        global.S26Audio.tap();
        return;
      }
      const nextVal = clamp((TRACK_BOT - y) / TRACK_H, 0, 1);
      ch.val = nextVal;
    }

    function checkWin(ctxObj) {
      if (allMuted()) {
        for (const ch of channels) {
          if (!ch.locked) ch.val = 0;
        }
        global.S26Audio.sparkle();
        playDing();
        ctxObj.particles.burst(210, 380, 26, {
          colors: ['#38bdf8', '#4ade80', '#fde047', '#f472b6'],
          speed: 250,
        });
        ctxObj.finish(true);
      }
    }

    function nudgeChannel(idx, delta, ctxObj) {
      const ch = channels[idx];
      if (!ch || ch.locked) return;
      ch.val = clamp(ch.val + delta, 0, 1);
      if (ch.val < 0.12) {
        ch.val = 0;
        global.S26Audio.erase();
        ctxObj.particles.burst(ch.x, TRACK_BOT, 12, {
          colors: ['#38bdf8', '#4ade80'],
          speed: 170,
        });
      } else {
        global.S26Audio.tap();
      }
      checkWin(ctxObj);
    }

    return {
      id: 'audio_eraser',
      icon: '🎙️',
      command: 'TẮT ỒN!',
      featureName: 'Audio Eraser',
      featureTag: 'Audio Eraser • Lọc Ồn AI',
      introDuration: 1.25,
      baseDuration: 5.0,
      minDuration: 2.9,
      winPunchlineDur: 1.9,
      losePunchlineDur: 1.75,

      init() {
        channels = [
          { id: 'sam', icon: '🎤', x: 74, val: 0.85, locked: true, color: '#38bdf8', phase: 0.2 },
          { id: 'wind', icon: '🌬️', x: 165, val: 0.86, locked: false, color: '#f97316', phase: 1.4 },
          { id: 'car', icon: '🚗', x: 256, val: 0.90, locked: false, color: '#ef4444', phase: 2.7 },
          { id: 'crowd', icon: '📢', x: 346, val: 0.82, locked: false, color: '#ec4899', phase: 4.0 },
        ];
        draggingIdx = -1;
        dragMoved = false;
        lockWarnTimer = 0;
        prevKeys = { left: false, up: false, right: false, space: false };
        introWarned = false;
      },

      onPointerDown(x, y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        let bestIdx = -1;
        let bestDx = Infinity;
        for (let i = 0; i < channels.length; i++) {
          const dx = Math.abs(x - channels[i].x);
          if (dx < 44 && y >= 250 && y <= 615 && dx < bestDx) {
            bestDx = dx;
            bestIdx = i;
          }
        }
        if (bestIdx === -1) return;
        draggingIdx = bestIdx;
        dragMoved = false;
        const ch = channels[bestIdx];
        if (ch.locked) {
          lockWarnTimer = 0.75;
          ch.val = 0.85;
          global.S26Audio.tap();
          return;
        }
        if (y >= TRACK_TOP - 14 && y <= TRACK_BOT + 18) {
          setSliderFromY(bestIdx, y);
          if (ch.val < 0.12) {
            ch.val = 0;
            global.S26Audio.erase();
          }
          checkWin(ctxObj);
        }
      },

      onPointerMove(x, y, isDown, ctxObj) {
        if (ctxObj.state !== 'playing' || !isDown || draggingIdx === -1) return;
        dragMoved = true;
        setSliderFromY(draggingIdx, y);
        checkWin(ctxObj);
      },

      onPointerUp(_x, y, ctxObj) {
        if (ctxObj.state !== 'playing' || draggingIdx === -1) {
          draggingIdx = -1;
          return;
        }
        const ch = channels[draggingIdx];
        if (!dragMoved && !ch.locked && y > TRACK_BOT - 8) {
          nudgeChannel(draggingIdx, -0.5, ctxObj);
        } else if (!dragMoved && !ch.locked && y >= 250 && y < TRACK_TOP) {
          nudgeChannel(draggingIdx, -0.5, ctxObj);
        }
        draggingIdx = -1;
      },

      update(dt, ctxObj) {
        const { state, introAge, input } = ctxObj;
        lockWarnTimer = Math.max(0, lockWarnTimer - dt);

        if (state === 'intro') {
          if (introAge > 0.5 && !introWarned) {
            introWarned = true;
            global.S26Audio.warn();
          }
          return;
        }

        if (state === 'result') return;

        // Keep Sam's channel locked cleanly
        channels[0].val = lerp(channels[0].val, 0.85, Math.min(1, dt * 10));

        // Keyboard fallback: <- (Wind), ↑ (Car), -> (Crowd), Space (loudest)
        const leftEdge = input.keys.left && !prevKeys.left;
        const upEdge = input.keys.up && !prevKeys.up;
        const rightEdge = input.keys.right && !prevKeys.right;
        const spaceEdge = input.keys.space && !prevKeys.space;

        if (leftEdge) nudgeChannel(1, -0.5, ctxObj);
        if (upEdge) nudgeChannel(2, -0.5, ctxObj);
        if (rightEdge) nudgeChannel(3, -0.5, ctxObj);
        if (spaceEdge) {
          let maxIdx = -1;
          let maxVal = 0.11;
          for (let i = 1; i < channels.length; i++) {
            if (channels[i].val > maxVal) {
              maxVal = channels[i].val;
              maxIdx = i;
            }
          }
          if (maxIdx !== -1) nudgeChannel(maxIdx, -0.52, ctxObj);
        }

        // Smooth hold support for arrow keys as well
        if (input.keys.left) channels[1].val = Math.max(0, channels[1].val - dt * 1.45);
        if (input.keys.up) channels[2].val = Math.max(0, channels[2].val - dt * 1.45);
        if (input.keys.right) channels[3].val = Math.max(0, channels[3].val - dt * 1.45);

        // Optional shake nudges all noise down slightly
        if (input.shakeDelta > 0.4) {
          for (let i = 1; i < channels.length; i++) {
            channels[i].val = Math.max(0, channels[i].val - input.shakeDelta * 0.16);
          }
        }

        prevKeys = {
          left: input.keys.left,
          up: input.keys.up,
          right: input.keys.right,
          space: input.keys.space,
        };

        checkWin(ctxObj);
      },

      onTimeout(ctxObj) {
        ctxObj.finish(allMuted());
      },

      draw(ctx, ctxObj) {
        const { w, h, state, introAge, elapsed, won } = ctxObj;
        const t = state === 'intro' ? introAge : elapsed;

        // Studio gradient background
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#0f172a');
        bg.addColorStop(0.5, '#1e1b4b');
        bg.addColorStop(1, '#090d1f');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Animated studio soundwave halo behind Sam
        const noiseLevel = (channels[1].val + channels[2].val + channels[3].val) / 3;
        ctx.save();
        ctx.strokeStyle = noiseLevel > 0.25 ? 'rgba(239, 68, 68, 0.28)' : 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = 4;
        for (let r = 0; r < 3; r++) {
          ctx.beginPath();
          ctx.arc(105, 200, 48 + r * 22 + Math.sin(t * 9 + r) * 5, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        // Sam singing at top-left!
        const samKey =
          state === 'intro'
            ? introAge > 0.55 ? 'sam_panic' : 'sam_happy'
            : state === 'result'
              ? won ? 'sam_cool' : 'sam_fail'
              : noiseLevel > 0.25 ? 'sam_panic' : 'sam_happy';
        Assets.drawSprite(ctx, samKey, 108, 286, 175, { anchor: 'feet' });

        // Speech / musical notes bubble
        const bubbleText =
          state === 'result'
            ? won ? '🎙️ 🎵 ✨' : '📢 😵 💢'
            : state === 'intro' && introAge < 0.5
              ? '🎤 🎵 🎶'
              : noiseLevel < 0.14
                ? '🎤 🎵 ✨'
                : '🌬️🚗📢 😵';
        drawIconBubble(ctx, 276, 198, bubbleText, {
          bg: won ? '#dcfce7' : noiseLevel < 0.14 ? '#e0f2fe' : '#fee2e2',
          fontSize: 23,
          tailDir: 'none',
        });

        // Galaxy AI Mixer Panel
        ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.strokeStyle = state === 'result' && won ? '#4ade80' : '#38bdf8';
        ctx.lineWidth = 4;
        roundRect(ctx, 24, 276, w - 48, 344, 24);
        ctx.fill();
        ctx.stroke();

        // Draw 4 equalizer channels
        for (let i = 0; i < channels.length; i++) {
          const ch = channels[i];
          const muted = !ch.locked && ch.val < 0.12;
          const activeVal = state === 'intro' && !ch.locked
            ? lerp(0.15, ch.val, clamp((introAge - 0.35) / 0.45, 0, 1))
            : ch.val;

          // Animated waveform bars behind track
          const bars = 6;
          for (let b = 0; b < bars; b++) {
            const by = TRACK_BOT - (b + 0.5) * (TRACK_H / bars);
            const lit = (b + 0.4) / bars <= activeVal;
            const pulse = lit ? (0.5 + 0.5 * Math.sin(t * 16 + b + ch.phase)) : 0.15;
            const bw = lit ? 18 + pulse * 14 : 14;
            ctx.fillStyle = ch.locked
              ? 'rgba(56, 189, 248, 0.42)'
              : lit
                ? ch.color
                : 'rgba(148, 163, 184, 0.18)';
            roundRect(ctx, ch.x - bw / 2, by - 5, bw, 10, 5);
            ctx.fill();
          }

          // Slider rail
          ctx.fillStyle = '#020617';
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2.5;
          roundRect(ctx, ch.x - 7, TRACK_TOP, 14, TRACK_H, 7);
          ctx.fill();
          ctx.stroke();

          // Filled portion
          const fillH = Math.max(0, activeVal * TRACK_H);
          if (fillH > 2) {
            ctx.fillStyle = ch.locked ? '#38bdf8' : muted ? '#4ade80' : ch.color;
            roundRect(ctx, ch.x - 5, TRACK_BOT - fillH, 10, fillH, 5);
            ctx.fill();
          }

          // Target mute threshold line (<12%) on noise channels
          if (!ch.locked) {
            const threshY = TRACK_BOT - 0.12 * TRACK_H;
            ctx.strokeStyle = '#4ade80';
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(ch.x - 24, threshY);
            ctx.lineTo(ch.x + 24, threshY);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          // Slider thumb knob
          const knobY = TRACK_BOT - activeVal * TRACK_H;
          ctx.fillStyle = ch.locked ? '#bae6fd' : muted ? '#4ade80' : '#ffffff';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 3.5;
          roundRect(ctx, ch.x - 21, knobY - 12, 42, 24, 12);
          ctx.fill();
          ctx.stroke();

          if (ch.locked) {
            ctx.fillStyle = INK;
            ctx.font = '900 12px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('🔒', ch.x, knobY + 1);
          } else if (state === 'playing' && !muted && i === 1 && elapsed < 1.3) {
            const handY = lerp(knobY, TRACK_BOT - 12, (elapsed % 0.75) / 0.75);
            ctx.font = '20px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('👇', ch.x + 18, handY);
          }

          // Channel icon button at bottom
          ctx.fillStyle = ch.locked ? '#0284c7' : muted ? '#16a34a' : '#1e293b';
          ctx.strokeStyle = ch.locked ? '#7dd3fc' : muted ? '#4ade80' : ch.color;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(ch.x, 574, 27, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.font = '26px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(muted ? '🔇' : ch.icon, ch.x, 575);
        }

        // Sam's 🎤🔒 lock warning pill if player touched Sam's channel
        if (lockWarnTimer > 0) {
          drawIconBubble(ctx, 110, 294, '🎤🔒', {
            bg: '#fef08a',
            fontSize: 22,
            padX: 12,
            padY: 6,
            tailDir: 'none',
          });
        }

        if (state === 'result') {
          drawFeaturePill(ctx, w, 662, 'Audio Eraser • Lọc Ồn AI', won ? '✦ 🎙️' : '💡');
        }
      },
    };
  }

  /* =========================================================
   * 19. SPACE ZOOM 100X — "ZOOM 100X!"
   * Intro: Distant moon & concert idol stage tiny at 1x -> Sam squints!
   * Play:  Drag Zoom slider (1x -> 100x) into green 88x-100x zone and
   *        hold 0.35s OR tap 📸 / press Space inside zone!
   * Fallbacks: onWheel, ↑/↓/←/→, tiltY/tiltX.
   * ========================================================= */
  function createSpaceZoomGame() {
    const SLIDER_X = 54;
    const SLIDER_W = 228;
    const SLIDER_Y = 588;
    const SNAP_CX = 338;
    const SNAP_CY = 588;
    const SNAP_R = 36;

    let zoom = 1; // 1 .. 100
    let draggingSlider = false;
    let lockHold = 0;
    let prevSpace = false;
    let subject = null;
    let introBeeped = false;

    const subjects = [
      { emoji: '🌙', sub: '✨', label: '100X' },
      { emoji: '🎤', sub: '⭐', label: '100X' },
      { emoji: '🪐', sub: '✨', label: '100X' },
    ];

    function setZoomFromX(px) {
      const ratio = clamp((px - SLIDER_X) / SLIDER_W, 0, 1);
      zoom = 1 + ratio * 99;
    }

    function inZone() {
      return zoom >= 88 && zoom <= 100;
    }

    function snapWin(ctxObj) {
      global.S26Audio.shutter();
      global.S26Audio.sparkle();
      ctxObj.particles.burst(210, 340, 28, {
        colors: ['#fde047', '#38bdf8', '#c084fc', '#ffffff'],
        speed: 260,
      });
      ctxObj.finish(true);
    }

    return {
      id: 'space_zoom',
      icon: '🔭',
      command: 'ZOOM 100X!',
      featureName: 'Space Zoom 100x',
      featureTag: 'Space Zoom 100x • Bắt Trọn Khoảnh Khắc',
      introDuration: 1.2,
      baseDuration: 5.0,
      minDuration: 2.9,
      winPunchlineDur: 1.9,
      losePunchlineDur: 1.75,

      init() {
        zoom = 1;
        draggingSlider = false;
        lockHold = 0;
        prevSpace = false;
        subject = pick(subjects);
        introBeeped = false;
      },

      onPointerDown(x, y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        if (dist(x, y, SNAP_CX, SNAP_CY) <= SNAP_R + 12) {
          if (inZone()) {
            snapWin(ctxObj);
          } else {
            global.S26Audio.badClick();
            zoom = Math.min(100, zoom + 10);
          }
          return;
        }
        if (y >= 520 && y <= 650 && x >= SLIDER_X - 24 && x <= SLIDER_X + SLIDER_W + 24) {
          draggingSlider = true;
          setZoomFromX(x);
          global.S26Audio.tap();
        }
      },

      onPointerMove(x, _y, isDown, ctxObj) {
        if (ctxObj.state !== 'playing' || !isDown || !draggingSlider) return;
        setZoomFromX(x);
      },

      onPointerUp() {
        draggingSlider = false;
      },

      onWheel(deltaY, _x, _y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        zoom = clamp(zoom - deltaY * 0.14, 1, 100);
      },

      update(dt, ctxObj) {
        const { state, introAge, input } = ctxObj;
        if (state === 'intro') {
          if (introAge > 0.4 && !introBeeped) {
            introBeeped = true;
            playBeep(1.1);
          }
          return;
        }
        if (state === 'result') return;

        // Keyboard zoom controls
        if (input.keys.up || input.keys.right) zoom = clamp(zoom + 92 * dt, 1, 100);
        if (input.keys.down || input.keys.left) zoom = clamp(zoom - 92 * dt, 1, 100);

        // Tilt fine-tuning when active and not dragging
        if (input.tiltActive && !draggingSlider) {
          if (Math.abs(input.tiltY) > 0.14 || Math.abs(input.tiltX) > 0.14) {
            zoom = clamp(zoom + (-input.tiltY * 72 + input.tiltX * 48) * dt, 1, 100);
          }
        }

        const spaceEdge = input.keys.space && !prevSpace;
        prevSpace = input.keys.space;
        if (spaceEdge) {
          if (inZone()) {
            snapWin(ctxObj);
            return;
          }
          zoom = clamp(zoom + 14, 1, 100);
          global.S26Audio.tap();
        }

        if (inZone()) {
          lockHold += dt;
          if (lockHold >= 0.35) {
            snapWin(ctxObj);
          }
        } else {
          lockHold = Math.max(0, lockHold - dt * 2.2);
        }
      },

      onTimeout(ctxObj) {
        ctxObj.finish(inZone());
      },

      draw(ctx, ctxObj) {
        const { w, h, state, introAge, elapsed, won } = ctxObj;
        const t = state === 'intro' ? introAge : elapsed;
        const locked = inZone();
        const zoomNorm = (zoom - 1) / 99;

        // Starry night sky gradient
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#020617');
        bg.addColorStop(0.6, '#0f172a');
        bg.addColorStop(1, '#1e1b4b');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Twinkling stars
        for (let i = 0; i < 16; i++) {
          const sx = (i * 97 + 31) % w;
          const sy = 100 + ((i * 73) % 410);
          const alpha = 0.25 + 0.65 * Math.abs(Math.sin(t * 2.5 + i));
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, (i % 3) + 1.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Camera Viewfinder Frame
        const vx = 26;
        const vy = 128;
        const vw = w - 52;
        const vh = 390;

        ctx.save();
        roundRect(ctx, vx, vy, vw, vh, 24);
        ctx.fillStyle = '#070b1a';
        ctx.fill();
        ctx.clip();

        // Zooming distant target!
        const cx = vx + vw / 2;
        const cy = vy + vh / 2 - 10;
        const targetScale = lerp(0.28, 2.35, Math.pow(zoomNorm, 1.15));
        const swayX = Math.sin(t * 2.2) * (1 - zoomNorm * 0.75) * 14;
        const swayY = Math.cos(t * 1.9) * (1 - zoomNorm * 0.75) * 10;

        ctx.save();
        ctx.translate(cx + swayX, cy + swayY);
        ctx.scale(targetScale, targetScale);

        // Soft moon halo
        const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, 68);
        glow.addColorStop(0, 'rgba(253, 224, 71, 0.42)');
        glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 68, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '68px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(subject.emoji, 0, 2);
        drawSparkle(ctx, 36, -30, 14, '#fde047', t * 3);
        drawSparkle(ctx, -38, 24, 10, '#38bdf8', -t * 2.5);
        ctx.restore();

        // Viewfinder reticle corners
        const retColor = locked ? '#4ade80' : '#38bdf8';
        ctx.strokeStyle = retColor;
        ctx.lineWidth = 4;
        const rx = cx - 88;
        const ry = cy - 88;
        const rw = 176;
        const rh = 176;
        const cLen = 26;
        const corners = [
          [rx, ry, 1, 1],
          [rx + rw, ry, -1, 1],
          [rx, ry + rh, 1, -1],
          [rx + rw, ry + rh, -1, -1],
        ];
        for (const [px, py, dx, dy] of corners) {
          ctx.beginPath();
          ctx.moveTo(px + dx * cLen, py);
          ctx.lineTo(px, py);
          ctx.lineTo(px, py + dy * cLen);
          ctx.stroke();
        }

        // Lock-on hold ring in center
        if (state === 'playing' && locked) {
          safeDrawHoldRing(ctx, cx, cy, 56, lockHold / 0.35, true, 'LOCK');
        }

        // Top-right Zoom readout pill
        ctx.fillStyle = locked ? '#16a34a' : 'rgba(15, 23, 42, 0.85)';
        ctx.strokeStyle = retColor;
        ctx.lineWidth = 2.5;
        roundRect(ctx, vx + vw - 112, vy + 14, 96, 36, 999);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 18px "Baloo 2", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${Math.round(zoom)}x`, vx + vw - 64, vy + 33);

        ctx.restore();

        // Viewfinder frame stroke
        ctx.strokeStyle = locked || (state === 'result' && won) ? '#4ade80' : '#38bdf8';
        ctx.lineWidth = 4;
        roundRect(ctx, vx, vy, vw, vh, 24);
        ctx.stroke();

        // Zoom Slider bar (1x -> 100x) + 📸 Shutter button
        if (state === 'playing' || state === 'intro') {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 3;
          roundRect(ctx, SLIDER_X - 10, SLIDER_Y - 22, SLIDER_W + 20, 44, 22);
          ctx.fill();
          ctx.stroke();

          // Green 88x-100x zone highlight
          const zoneStart = SLIDER_X + ((88 - 1) / 99) * SLIDER_W;
          const zoneW = SLIDER_X + SLIDER_W - zoneStart;
          ctx.fillStyle = 'rgba(74, 222, 128, 0.45)';
          roundRect(ctx, zoneStart, SLIDER_Y - 16, zoneW + 4, 32, 14);
          ctx.fill();

          // Track line
          ctx.fillStyle = '#334155';
          roundRect(ctx, SLIDER_X, SLIDER_Y - 5, SLIDER_W, 10, 5);
          ctx.fill();
          ctx.fillStyle = locked ? '#4ade80' : '#38bdf8';
          roundRect(ctx, SLIDER_X, SLIDER_Y - 5, zoomNorm * SLIDER_W, 10, 5);
          ctx.fill();

          // Thumb
          const knobX = SLIDER_X + zoomNorm * SLIDER_W;
          ctx.fillStyle = locked ? '#4ade80' : '#fde047';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(knobX, SLIDER_Y, 19, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = INK;
          ctx.font = '900 11px "Baloo 2", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🔭', knobX, SLIDER_Y + 1);

          // Animated drag cue during early play
          if (state === 'playing' && zoom < 25 && elapsed < 1.3) {
            const cueX = lerp(SLIDER_X + 20, SLIDER_X + SLIDER_W - 12, (elapsed % 0.85) / 0.85);
            ctx.font = '24px sans-serif';
            ctx.fillText('👉', cueX, SLIDER_Y - 34);
          }

          // 📸 Snap Shutter Button
          ctx.fillStyle = locked ? '#22c55e' : '#1e293b';
          ctx.strokeStyle = locked ? '#fde047' : '#64748b';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(SNAP_CX, SNAP_CY, SNAP_R, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.font = '28px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('📸', SNAP_CX, SNAP_CY + 1);
        }

        // Sam peeking in bottom-left
        const samKey =
          state === 'intro'
            ? introAge > 0.55 ? 'sam_panic' : 'sam_happy'
            : state === 'result'
              ? won ? 'sam_cool' : 'sam_fail'
              : locked ? 'sam_cool' : 'sam_happy';
        Assets.drawSprite(ctx, samKey, 66, 704, 150, { anchor: 'feet' });

        if (state === 'result') {
          drawIconBubble(ctx, 250, 602, won ? `📸 100x ${subject.emoji}✨` : `🔭 ${Math.round(zoom)}x 😅`, {
            bg: won ? '#dcfce7' : '#fee2e2',
            fontSize: 22,
            tailDir: 'none',
          });
          drawFeaturePill(ctx, w, 666, 'Space Zoom 100x • Galaxy S26', won ? '✦ 🔭' : '💡');
        }
      },
    };
  }

  /* =========================================================
   * 20. LIVE TRANSLATE — "DỊCH NGAY!"
   * Intro: bg_airport -> Foreign traveler pops in asking (🗼🥐❓ / 🗾🍣❓)
   *        Sam panics!
   * Play:  Spin circular Galaxy AI Interpreter dial to align matching
   *        greeting icon within ±0.28 rad of top ✦ slot & hold 0.25s
   *        (or tap target wedge / press Space).
   * Fallbacks: Tap wedge, ←/→, onWheel, tiltX.
   * ========================================================= */
  function createLiveTranslateGame() {
    const DIAL_CX = 210;
    const DIAL_CY = 472;
    const DIAL_R = 114;

    const wedges = [
      { id: 'paris', icon: '🗼🥐', ask: '🗼🥐❓', reply: '🥐✓', color: '#38bdf8' },
      { id: 'tokyo', icon: '🗾🍣', ask: '🗾🍣❓', reply: '🍣✓', color: '#f472b6' },
      { id: 'ny', icon: '🗽🍔', ask: '🗽🍔❓', reply: '🍔✓', color: '#fbbf24' },
      { id: 'seoul', icon: '🇰🇷🍜', ask: '🇰🇷🍜❓', reply: '🍜✓', color: '#4ade80' },
    ];

    let targetIdx = 0;
    let dialAngle = 0;
    let targetAngle = null;
    let dragging = false;
    let prevPointerAng = 0;
    let draggedRad = 0;
    let dragMoved = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let holdAligned = 0;
    let peekerKey = 'peeker_orange';
    let prevSpace = false;
    let introAsked = false;

    function wedgeTopAngle(idx) {
      // Wedge center angle is dialAngle + idx * PI/2. Aligning to top (-PI/2):
      return -Math.PI / 2 - idx * (Math.PI / 2);
    }

    function angularDiffToTarget() {
      const currTop = dialAngle + targetIdx * (Math.PI / 2);
      return wrapAngle(currTop - (-Math.PI / 2));
    }

    function isAligned() {
      return Math.abs(angularDiffToTarget()) <= 0.28;
    }

    function winNow(ctxObj) {
      playDing();
      ctxObj.particles.burst(DIAL_CX, DIAL_CY - DIAL_R, 24, {
        colors: ['#38bdf8', '#4ade80', '#fde047', '#f472b6'],
        speed: 240,
      });
      ctxObj.finish(true);
    }

    return {
      id: 'live_translate',
      icon: '🌐',
      command: 'DỊCH NGAY!',
      featureName: 'Live Translate',
      featureTag: 'Live Translate • Phiên Dịch Trực Tiếp',
      introDuration: 1.25,
      baseDuration: 5.2,
      minDuration: 2.9,
      winPunchlineDur: 1.9,
      losePunchlineDur: 1.75,

      init() {
        targetIdx = Math.floor(Math.random() * wedges.length);
        // Start opposite or 90-180 deg away so player must spin
        const offsetSteps = Math.random() < 0.5 ? 1 : 2;
        dialAngle = wedgeTopAngle(targetIdx) + (Math.random() < 0.5 ? 1 : -1) * offsetSteps * (Math.PI / 2) + 0.35;
        targetAngle = null;
        dragging = false;
        draggedRad = 0;
        dragMoved = false;
        holdAligned = 0;
        peekerKey = Math.random() < 0.5 ? 'peeker_orange' : 'peeker_pink';
        prevSpace = false;
        introAsked = false;
      },

      onPointerDown(x, y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        const d = dist(x, y, DIAL_CX, DIAL_CY);
        if (d <= DIAL_R + 28) {
          // Check if tapping near center or top slot while aligned
          if (d < 42 && isAligned()) {
            winNow(ctxObj);
            return;
          }
          dragging = true;
          targetAngle = null;
          draggedRad = 0;
          dragMoved = false;
          dragStartX = x;
          dragStartY = y;
          prevPointerAng = Math.atan2(y - DIAL_CY, x - DIAL_CX);
        }
      },

      onPointerMove(x, y, isDown, ctxObj) {
        if (ctxObj.state !== 'playing' || !isDown || !dragging) return;
        const ang = Math.atan2(y - DIAL_CY, x - DIAL_CX);
        const delta = wrapAngle(ang - prevPointerAng);
        dialAngle += delta;
        draggedRad += Math.abs(delta);
        if (draggedRad >= 0.14 || dist(x, y, dragStartX, dragStartY) >= 10) {
          dragMoved = true;
        }
        prevPointerAng = ang;
      },

      onPointerUp(x, y, ctxObj) {
        if (ctxObj.state !== 'playing') {
          dragging = false;
          dragMoved = false;
          return;
        }
        const d = dist(x, y, DIAL_CX, DIAL_CY);
        const totalDist = dist(x, y, dragStartX, dragStartY);
        if (dragging && !dragMoved && totalDist < 10 && d >= 34 && d <= DIAL_R + 24) {
          const clickAng = Math.atan2(y - DIAL_CY, x - DIAL_CX);
          // Determine which wedge was tapped (closest center angle)
          let bestIdx = 0;
          let bestDiff = Infinity;
          for (let i = 0; i < wedges.length; i++) {
            const wAng = dialAngle + i * (Math.PI / 2);
            const diff = Math.abs(wrapAngle(clickAng - wAng));
            if (diff < bestDiff) {
              bestDiff = diff;
              bestIdx = i;
            }
          }
          const desired = wedgeTopAngle(bestIdx);
          targetAngle = dialAngle + wrapAngle(desired - dialAngle);
          global.S26Audio.tap();
        }
        dragging = false;
        dragMoved = false;
      },

      onWheel(deltaY, _x, _y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        targetAngle = null;
        dialAngle += deltaY * 0.0055;
      },

      update(dt, ctxObj) {
        const { state, introAge, input } = ctxObj;
        if (state === 'intro') {
          if (introAge > 0.48 && !introAsked) {
            introAsked = true;
            global.S26Audio.warn();
          }
          return;
        }
        if (state === 'result') return;

        // Smooth auto-rotation if a wedge was tapped
        if (targetAngle !== null && !dragging) {
          dialAngle = lerp(dialAngle, targetAngle, Math.min(1, dt * 14));
          if (Math.abs(targetAngle - dialAngle) < 0.02) {
            dialAngle = targetAngle;
            targetAngle = null;
          }
        }

        // Keyboard / Tilt rotation
        if (input.keys.left) {
          targetAngle = null;
          dialAngle -= 3.1 * dt;
        }
        if (input.keys.right) {
          targetAngle = null;
          dialAngle += 3.1 * dt;
        }
        if (input.tiltActive && !dragging && Math.abs(input.tiltX) > 0.15) {
          targetAngle = null;
          dialAngle += input.tiltX * 2.8 * dt;
        }

        const spaceEdge = input.keys.space && !prevSpace;
        prevSpace = input.keys.space;
        if (spaceEdge) {
          if (isAligned()) {
            winNow(ctxObj);
            return;
          }
          // Step rotate toward target by 90 deg if pressing Space
          targetAngle = dialAngle + wrapAngle(wedgeTopAngle(targetIdx) - dialAngle);
          global.S26Audio.tap();
        }

        if (isAligned()) {
          holdAligned += dt;
          if (holdAligned >= 0.25) {
            winNow(ctxObj);
          }
        } else {
          holdAligned = Math.max(0, holdAligned - dt * 2.5);
        }
      },

      onTimeout(ctxObj) {
        ctxObj.finish(isAligned());
      },

      draw(ctx, ctxObj) {
        const { w, h, state, introAge, elapsed, won } = ctxObj;
        const t = state === 'intro' ? introAge : elapsed;
        const target = wedges[targetIdx];
        const aligned = isAligned();

        if (!Assets.drawBackdrop(ctx, 'bg_airport', w, h, { dim: 0.18 })) {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(0, 0, w, h);
        }

        // Traveler peeking in from right during intro/play!
        const peekProg = state === 'intro' ? clamp((introAge - 0.3) / 0.4, 0, 1) : 1;
        const travelerX = lerp(w + 90, 326, peekProg);
        Assets.drawSprite(ctx, peekerKey, travelerX, 340, 195, { anchor: 'feet', flipX: true });

        // Traveler question/reply bubble
        if (peekProg > 0.35) {
          const msg = state === 'result' ? (won ? target.reply : '😵❓') : target.ask;
          drawIconBubble(ctx, 294, 178, msg, {
            bg: won ? '#dcfce7' : '#ffffff',
            fontSize: 26,
            tailDir: 'down',
          });
        }

        // Sam on left reacting
        const samKey =
          state === 'intro'
            ? introAge > 0.5 ? 'sam_panic' : 'sam_happy'
            : state === 'result'
              ? won ? 'sam_cool' : 'sam_fail'
              : aligned ? 'sam_cool' : 'sam_happy';
        Assets.drawSprite(ctx, samKey, 94, 344, 188, { anchor: 'feet' });

        // Top target ✦ slot above circular dial
        ctx.save();
        ctx.translate(DIAL_CX, DIAL_CY - DIAL_R - 18);
        ctx.fillStyle = aligned ? '#22c55e' : '#0f172a';
        ctx.strokeStyle = aligned ? '#fde047' : '#38bdf8';
        ctx.lineWidth = 3.5;
        roundRect(ctx, -44, -22, 88, 44, 14);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 18px "Baloo 2", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`✦ ${target.icon}`, 0, 1);
        ctx.restore();

        // Circular Interpreter Dial
        ctx.save();
        ctx.translate(DIAL_CX, DIAL_CY);

        // Outer ring shadow
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.strokeStyle = aligned ? '#4ade80' : '#38bdf8';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, DIAL_R + 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 4 Rotating Wedges
        for (let i = 0; i < wedges.length; i++) {
          const wObj = wedges[i];
          const aCenter = dialAngle + i * (Math.PI / 2);
          const a0 = aCenter - Math.PI / 4 + 0.04;
          const a1 = aCenter + Math.PI / 4 - 0.04;
          const isTarget = i === targetIdx;

          ctx.fillStyle = isTarget ? 'rgba(56, 189, 248, 0.28)' : 'rgba(30, 41, 59, 0.92)';
          ctx.strokeStyle = isTarget ? '#fde047' : '#475569';
          ctx.lineWidth = isTarget ? 3.5 : 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, DIAL_R - 4, a0, a1);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          const ix = Math.cos(aCenter) * (DIAL_R * 0.64);
          const iy = Math.sin(aCenter) * (DIAL_R * 0.64);
          ctx.font = '24px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(wObj.icon, ix, iy);
        }

        // Center Galaxy AI Hub + hold progress ring
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#818cf8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        safeDrawHoldRing(ctx, 0, 0, 38, aligned ? holdAligned / 0.25 : 0, aligned, '🌐');
        ctx.restore();

        if (state === 'playing' && !aligned && elapsed < 1.2) {
          safeDrawMotionCue(ctx, 210, 628, 'spin', t, false);
        } else if (state === 'result') {
          drawFeaturePill(ctx, w, 658, 'Live Translate • Galaxy AI', won ? '✦ 🌐' : '💡');
        }
      },
    };
  }

  /* =========================================================
   * 21. SKETCH TO IMAGE — "VẼ PHÉP!"
   * Intro: Sam holds S Pen over rough dotted doodle (🚗/🎸/🚀)
   * Play:  Trace continuously through checkpoints 1 -> 2 -> 3 -> 4 -> 5
   *        OR tap checkpoints in order OR press Space/→!
   * Win:   Doodle morphs into gleaming 3D-rendered artwork!
   * ========================================================= */
  function createSketchImageGame() {
    const blueprints = [
      {
        emoji: '🚗',
        color: '#ef4444',
        glow: '#fde047',
        nodes: [
          { x: 96, y: 470 },
          { x: 140, y: 345 },
          { x: 258, y: 340 },
          { x: 326, y: 410 },
          { x: 292, y: 486 },
        ],
      },
      {
        emoji: '🎸',
        color: '#8b5cf6',
        glow: '#38bdf8',
        nodes: [
          { x: 296, y: 274 },
          { x: 240, y: 344 },
          { x: 168, y: 408 },
          { x: 112, y: 488 },
          { x: 204, y: 508 },
        ],
      },
      {
        emoji: '🚀',
        color: '#38bdf8',
        glow: '#f472b6',
        nodes: [
          { x: 210, y: 266 },
          { x: 276, y: 346 },
          { x: 266, y: 468 },
          { x: 154, y: 468 },
          { x: 144, y: 346 },
        ],
      },
    ];

    let bp = blueprints[0];
    let nextIdx = 0;
    let strokePts = [];
    let drawing = false;
    let prevSpace = false;
    let prevRight = false;
    let keyHoldTimer = 0;

    function advanceCheckpoint(ctxObj) {
      const node = bp.nodes[nextIdx];
      strokePts.push({ x: node.x, y: node.y });
      nextIdx += 1;
      playBeep(0.85 + nextIdx * 0.14);
      ctxObj.particles.burst(node.x, node.y, 12, {
        colors: ['#38bdf8', '#fde047', '#f472b6'],
        speed: 180,
      });

      if (nextIdx >= bp.nodes.length) {
        global.S26Audio.sparkle();
        playDing();
        ctxObj.particles.burst(210, 395, 32, {
          colors: ['#38bdf8', '#818cf8', '#fde047', '#4ade80'],
          speed: 280,
          size: 12,
        });
        ctxObj.finish(true);
      }
    }

    function checkProximity(x, y, ctxObj, radius) {
      if (nextIdx >= bp.nodes.length) return;
      const target = bp.nodes[nextIdx];
      if (dist(x, y, target.x, target.y) <= radius) {
        advanceCheckpoint(ctxObj);
      }
    }

    return {
      id: 'sketch_image',
      icon: '🎨',
      command: 'VẼ PHÉP!',
      featureName: 'Sketch to Image',
      featureTag: 'Sketch to Image • Phác Thảo AI',
      introDuration: 1.2,
      baseDuration: 5.2,
      minDuration: 2.9,
      winPunchlineDur: 2.0,
      losePunchlineDur: 1.75,

      init() {
        bp = pick(blueprints);
        nextIdx = 0;
        strokePts = [];
        drawing = false;
        prevSpace = false;
        prevRight = false;
        keyHoldTimer = 0;
      },

      onPointerDown(x, y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        drawing = true;
        strokePts.push({ x, y });
        checkProximity(x, y, ctxObj, 52);
      },

      onPointerMove(x, y, isDown, ctxObj) {
        if (ctxObj.state !== 'playing' || !isDown || !drawing) return;
        const last = strokePts[strokePts.length - 1];
        if (!last || dist(x, y, last.x, last.y) > 8) {
          strokePts.push({ x, y });
        }
        checkProximity(x, y, ctxObj, 48);
      },

      onPointerUp() {
        drawing = false;
      },

      update(dt, ctxObj) {
        const { state, input } = ctxObj;
        if (state !== 'playing') return;

        const spaceEdge = input.keys.space && !prevSpace;
        const rightEdge = input.keys.right && !prevRight;
        prevSpace = input.keys.space;
        prevRight = input.keys.right;

        if (spaceEdge || rightEdge) {
          keyHoldTimer = 0;
          advanceCheckpoint(ctxObj);
          return;
        }

        if (input.keys.space || input.keys.right) {
          keyHoldTimer += dt;
          if (keyHoldTimer >= 0.24) {
            keyHoldTimer = 0;
            advanceCheckpoint(ctxObj);
          }
        } else {
          keyHoldTimer = 0;
        }
      },

      onTimeout(ctxObj) {
        ctxObj.finish(nextIdx >= bp.nodes.length);
      },

      draw(ctx, ctxObj) {
        const { w, h, state, introAge, elapsed, won } = ctxObj;
        const t = state === 'intro' ? introAge : elapsed;

        // Clean Galaxy Note / Sketchpad background
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#0f172a');
        bg.addColorStop(1, '#1e293b');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Sketchpad Card
        const px = 28;
        const py = 148;
        const pw = w - 56;
        const ph = 420;

        ctx.fillStyle = won && state === 'result' ? '#0b132b' : '#fffbeb';
        ctx.strokeStyle = won && state === 'result' ? '#38bdf8' : INK;
        ctx.lineWidth = 4;
        roundRect(ctx, px, py, pw, ph, 26);
        ctx.fill();
        ctx.stroke();

        // Dotted grid inside sketchpad
        ctx.fillStyle = won && state === 'result' ? 'rgba(56, 189, 248, 0.18)' : 'rgba(148, 163, 184, 0.35)';
        for (let gx = px + 28; gx < px + pw - 16; gx += 32) {
          for (let gy = py + 28; gy < py + ph - 16; gy += 32) {
            ctx.beginPath();
            ctx.arc(gx, gy, 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Win 3D AI Render transformation!
        if (state === 'result' && won) {
          const pop = clamp(ctxObj.resultAge / 0.25, 0, 1);
          const s = lerp(0.5, 1.15, 1 - Math.pow(1 - pop, 3));
          ctx.save();
          ctx.translate(w / 2, 368);
          ctx.scale(s, s);

          const halo = ctx.createRadialGradient(0, 0, 12, 0, 0, 130);
          halo.addColorStop(0, 'rgba(56, 189, 248, 0.65)');
          halo.addColorStop(0.55, 'rgba(192, 132, 252, 0.3)');
          halo.addColorStop(1, 'rgba(15, 23, 42, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(0, 0, 130, 0, Math.PI * 2);
          ctx.fill();

          drawComicBurst(ctx, 0, 0, 108, 86, 14, bp.glow, '#38bdf8', t * 0.6);
          ctx.font = '104px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(bp.emoji, 0, 6);
          drawSparkle(ctx, -78, -68, 18, '#ffffff', t * 4);
          drawSparkle(ctx, 84, 58, 16, '#fde047', -t * 3);
          ctx.restore();
        } else {
          // Rough faint doodle watermark + dashed guide connecting checkpoints 1..5
          ctx.save();
          ctx.globalAlpha = 0.22;
          ctx.font = '130px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(bp.emoji, w / 2, 386);
          ctx.restore();

          // Dashed path between checkpoints
          ctx.save();
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 4;
          ctx.setLineDash([8, 8]);
          ctx.beginPath();
          ctx.moveTo(bp.nodes[0].x, bp.nodes[0].y);
          for (let i = 1; i < bp.nodes.length; i++) {
            ctx.lineTo(bp.nodes[i].x, bp.nodes[i].y);
          }
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          // Traced rainbow S Pen stroke
          if (strokePts.length > 1) {
            ctx.save();
            const grad = ctx.createLinearGradient(60, 250, 360, 520);
            grad.addColorStop(0, '#38bdf8');
            grad.addColorStop(0.5, '#818cf8');
            grad.addColorStop(1, '#ec4899');
            ctx.strokeStyle = grad;
            ctx.lineWidth = 8;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(strokePts[0].x, strokePts[0].y);
            for (let i = 1; i < strokePts.length; i++) {
              ctx.lineTo(strokePts[i].x, strokePts[i].y);
            }
            ctx.stroke();
            ctx.restore();
          }

          // Numbered checkpoints 1..5
          for (let i = 0; i < bp.nodes.length; i++) {
            const n = bp.nodes[i];
            const done = i < nextIdx;
            const current = i === nextIdx;
            const r = current ? 24 + Math.sin(t * 10) * 3 : 20;

            ctx.save();
            ctx.translate(n.x, n.y);
            ctx.fillStyle = done ? '#22c55e' : current ? '#fde047' : '#e2e8f0';
            ctx.strokeStyle = current ? '#38bdf8' : INK;
            ctx.lineWidth = current ? 4.5 : 3;
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = done ? '#ffffff' : INK;
            ctx.font = '900 18px "Baloo 2", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(done ? '✓' : String(i + 1), 0, 1);
            ctx.restore();
          }

          // Animated pencil hand cue during intro / start
          if (state === 'intro' || (state === 'playing' && nextIdx === 0 && elapsed < 1.1)) {
            const n0 = bp.nodes[0];
            const n1 = bp.nodes[1];
            const prog = ((t * 1.4) % 1);
            ctx.font = '26px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('✒️', lerp(n0.x, n1.x, prog), lerp(n0.y, n1.y, prog) - 10);
          }
        }

        // Sam at bottom-left
        const samKey =
          state === 'result'
            ? won ? 'sam_cool' : 'sam_fail'
            : 'sam_happy';
        Assets.drawSprite(ctx, samKey, 86, 704, 172, { anchor: 'feet' });

        // Progress badge / Result pill
        if (state === 'playing') {
          safeDrawMeterPill(ctx, 180, 608, 200, 38, nextIdx / bp.nodes.length, '#818cf8', '🎨', `${nextIdx} / ${bp.nodes.length}`);
        } else if (state === 'result') {
          drawFeaturePill(ctx, w, 660, 'Sketch to Image • Galaxy AI', won ? '✦ 🎨' : '💡');
        }
      },
    };
  }

  /* =========================================================
   * 22. CALL SCREENING / SCAM SHIELD — "CHẶN LỪA!"
   * Intro: Sam's phone rings -> Red scammer bubbles (🤡💸) and a
   *        green VIP bubble (👩❤️) drift toward Sam!
   * Play:  Tap vs Slingshot disambiguation:
   *        - pointerup with < 10px drag auto-flings tapped bubble to 🛡️🗑️
   *        - pointerup with >= 10px drag slingshots with vector velocity
   *        - ←/→ aim + Space fires shield pulse at nearest scammer
   *        Do NOT fling VIP or let scammers hit Sam's phone!
   * ========================================================= */
  function createScamShieldGame() {
    const PHONE_X = 210;
    const PHONE_Y = 588;
    const TRASH_X = 352;
    const TRASH_Y = 178;

    let bubbles = [];
    let pulses = [];
    let grabbed = null;
    let dragStart = null;
    let dragCurr = null;
    let aimX = PHONE_X;
    let prevSpace = false;
    let vipFlung = false;
    let hitSam = false;
    let introRang = false;

    function autoFlingToTrash(b) {
      b.flung = true;
      const dx = TRASH_X - b.x;
      const dy = TRASH_Y - b.y;
      const len = Math.hypot(dx, dy) || 1;
      b.vx = (dx / len) * 920;
      b.vy = (dy / len) * 920;
      global.S26Audio.whoosh();
    }

    function checkAllScamsCleared(ctxObj) {
      if (bubbles.every((b) => !b.isScam || b.cleared)) {
        global.S26Audio.sparkle();
        ctxObj.particles.burst(PHONE_X, PHONE_Y - 40, 26, {
          colors: ['#38bdf8', '#4ade80', '#fde047'],
          speed: 250,
        });
        ctxObj.finish(true);
      }
    }

    return {
      id: 'scam_shield',
      icon: '🚫',
      command: 'CHẶN LỪA!',
      featureName: 'Call Screening',
      featureTag: 'Call Screening • Chặn Cuộc Gọi Lừa Đảo',
      introDuration: 1.25,
      baseDuration: 5.2,
      minDuration: 2.9,
      winPunchlineDur: 1.9,
      losePunchlineDur: 1.75,

      init(ctxObj) {
        const spd = 1 + (ctxObj.speed - 1) * 0.35;
        bubbles = [
          { id: 0, isScam: true, emoji: '🤡💸', x: 96, y: 205, vx: 0, vy: 58 * spd, r: 38, flung: false, cleared: false },
          { id: 1, isScam: true, emoji: '🤡💸', x: 224, y: 158, vx: 0, vy: 62 * spd, r: 38, flung: false, cleared: false },
          { id: 2, isScam: true, emoji: '🤡💸', x: 320, y: 235, vx: 0, vy: 56 * spd, r: 38, flung: false, cleared: false },
          { id: 3, isScam: false, emoji: '👩❤️', x: 162, y: 265, vx: 0, vy: 52 * spd, r: 36, flung: false, cleared: false },
        ];
        pulses = [];
        grabbed = null;
        dragStart = null;
        dragCurr = null;
        aimX = PHONE_X;
        prevSpace = false;
        vipFlung = false;
        hitSam = false;
        introRang = false;
      },

      onPointerDown(x, y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        for (let i = bubbles.length - 1; i >= 0; i--) {
          const b = bubbles[i];
          if (b.cleared || b.flung) continue;
          if (dist(x, y, b.x, b.y) <= b.r + 16) {
            grabbed = b;
            dragStart = { x, y };
            dragCurr = { x, y };
            return;
          }
        }
      },

      onPointerMove(x, y, isDown) {
        if (!grabbed || !isDown) return;
        dragCurr = { x, y };
      },

      onPointerUp(x, y, ctxObj) {
        if (ctxObj.state !== 'playing' || !grabbed || !dragStart) {
          grabbed = null;
          dragStart = null;
          dragCurr = null;
          return;
        }
        const b = grabbed;
        const dx = x - dragStart.x;
        const dy = y - dragStart.y;
        const dragDist = Math.hypot(dx, dy);

        grabbed = null;
        dragStart = null;
        dragCurr = null;

        if (!b.isScam) {
          // Oops: player tapped or slingshotted VIP!
          vipFlung = true;
          autoFlingToTrash(b);
          global.S26Audio.badClick();
          ctxObj.particles.burst(b.x, b.y, 16, { colors: ['#ef4444', '#fde047'] });
          ctxObj.finish(false);
          return;
        }

        if (dragDist < 10) {
          // Tap (<10px drag): auto-fling scammer toward 🛡️🗑️!
          autoFlingToTrash(b);
        } else {
          // Slingshot (>=10px drag): release vector velocity!
          b.flung = true;
          const speed = clamp(dragDist * 9, 420, 1080);
          b.vx = (dx / dragDist) * speed;
          b.vy = (dy / dragDist) * speed;
          global.S26Audio.whoosh();
        }
      },

      update(dt, ctxObj) {
        const { state, introAge, input, w, h } = ctxObj;
        if (state === 'intro') {
          if (introAge > 0.35 && !introRang) {
            introRang = true;
            global.S26Audio.warn();
          }
          return;
        }
        if (state === 'result') return;

        // Keyboard aim + Space shield pulse fallback
        if (input.keys.left) aimX = clamp(aimX - 310 * dt, 50, w - 50);
        if (input.keys.right) aimX = clamp(aimX + 310 * dt, 50, w - 50);

        const spaceEdge = input.keys.space && !prevSpace;
        prevSpace = input.keys.space;
        if (spaceEdge) {
          const targetedIds = new Set(pulses.map((p) => p.targetId));
          let target = null;
          let bestScore = Infinity;
          for (const b of bubbles) {
            if (!b.isScam || b.cleared || b.flung || targetedIds.has(b.id)) continue;
            const sc = Math.abs(b.x - aimX) * 0.6 + (PHONE_Y - b.y);
            if (sc < bestScore) {
              bestScore = sc;
              target = b;
            }
          }
          if (!target) {
            for (const b of bubbles) {
              if (!b.isScam || b.cleared || b.flung) continue;
              const sc = Math.abs(b.x - aimX) * 0.6 + (PHONE_Y - b.y);
              if (sc < bestScore) {
                bestScore = sc;
                target = b;
              }
            }
          }
          if (target) {
            const dx = target.x - aimX;
            const dy = target.y - (PHONE_Y - 40);
            const len = Math.hypot(dx, dy) || 1;
            pulses.push({
              targetId: target.id,
              x: aimX,
              y: PHONE_Y - 40,
              vx: (dx / len) * 980,
              vy: (dy / len) * 980,
              r: 16,
            });
            global.S26Audio.zap(0.75);
          }
        }

        // Update pulses
        for (let i = pulses.length - 1; i >= 0; i--) {
          const p = pulses[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          let removed = false;
          for (const b of bubbles) {
            if (b.isScam && !b.cleared && !b.flung && dist(p.x, p.y, b.x, b.y) <= b.r + p.r) {
              autoFlingToTrash(b);
              ctxObj.particles.burst(b.x, b.y, 12, { colors: ['#38bdf8', '#fde047'] });
              removed = true;
              break;
            }
          }
          if (removed || p.x < -30 || p.x > w + 30 || p.y < -30 || p.y > h + 30) {
            pulses.splice(i, 1);
          }
        }

        // Move bubbles
        for (const b of bubbles) {
          if (b.cleared) continue;

          if (b.flung) {
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            if (dist(b.x, b.y, TRASH_X, TRASH_Y) <= 52 || b.y < -40 || b.y > h + 40 || b.x < -40 || b.x > w + 40) {
              b.cleared = true;
              global.S26Audio.erase();
              ctxObj.particles.burst(clamp(b.x, 30, w - 30), clamp(b.y, 80, h - 80), 14, {
                colors: ['#38bdf8', '#4ade80', '#fde047'],
              });
              checkAllScamsCleared(ctxObj);
              if (ctxObj.state === 'result') return;
            } else if (dist(b.x, b.y, PHONE_X, PHONE_Y) <= 52 && b.isScam) {
              hitSam = true;
              global.S26Audio.badClick();
              ctxObj.finish(false);
              return;
            }
            continue;
          }

          if (b === grabbed) continue;

          // Drift gently toward Sam's phone
          const dx = PHONE_X - b.x;
          const dy = PHONE_Y - b.y;
          const d = Math.hypot(dx, dy) || 1;
          const driftSpd = b.isScam ? (56 + (ctxObj.speed - 1) * 20) : 52;
          b.x += (dx / d) * driftSpd * dt;
          b.y += (dy / d) * driftSpd * dt;

          if (d <= 56) {
            if (b.isScam) {
              hitSam = true;
              global.S26Audio.badClick();
              ctxObj.particles.burst(PHONE_X, PHONE_Y - 20, 20, { colors: ['#ef4444', '#fde047'] });
              ctxObj.finish(false);
              return;
            } else {
              // VIP arrived safely!
              b.cleared = true;
              playDing();
              ctxObj.particles.burst(PHONE_X, PHONE_Y - 30, 14, { colors: ['#4ade80', '#f472b6'] });
            }
          }
        }
      },

      onTimeout(ctxObj) {
        ctxObj.finish(bubbles.every((b) => !b.isScam || b.cleared || b.flung));
      },

      draw(ctx, ctxObj) {
        const { w, h, state, introAge, elapsed, won } = ctxObj;
        const t = state === 'intro' ? introAge : elapsed;

        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#0f172a');
        bg.addColorStop(1, '#1e293b');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // 🛡️🗑️ Block Trash Zone at top-right
        ctx.save();
        ctx.translate(TRASH_X, TRASH_Y);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3.5;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, 42 + Math.sin(t * 6) * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '26px "Segoe UI Emoji", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🛡️🗑️', 0, 2);
        ctx.restore();

        // Sam holding S26 at bottom
        const samKey =
          state === 'intro'
            ? introAge > 0.4 ? 'sam_panic' : 'sam_happy'
            : state === 'result'
              ? won ? 'sam_cool' : 'sam_fail'
              : 'sam_panic';
        Assets.drawSprite(ctx, samKey, 92, 704, 182, { anchor: 'feet' });

        drawGalaxyPhone(ctx, PHONE_X, PHONE_Y, 84, 114, {
          screenBg: '#0f172a',
          borderColor: state === 'result' && !won ? '#ef4444' : '#38bdf8',
          glow: true,
          drawScreen(sctx) {
            sctx.font = '26px sans-serif';
            sctx.textAlign = 'center';
            sctx.textBaseline = 'middle';
            sctx.fillText(state === 'result' && !won ? '😱' : '🛡️', 0, -4);
          },
        });

        // Keyboard shield reticle
        if (state === 'playing') {
          ctx.save();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
          ctx.lineWidth = 3;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(aimX, PHONE_Y - 56);
          ctx.lineTo(aimX, PHONE_Y - 120);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#38bdf8';
          ctx.font = '18px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🛡️', aimX, PHONE_Y - 124);
          ctx.restore();
        }

        // Pulses
        for (const p of pulses) {
          ctx.fillStyle = '#38bdf8';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.font = '16px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🛡️', p.x, p.y + 1);
        }

        // Slingshot aim line
        if (grabbed && dragStart && dragCurr) {
          ctx.save();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 4;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(grabbed.x, grabbed.y);
          ctx.lineTo(dragCurr.x, dragCurr.y);
          ctx.stroke();
          ctx.restore();
        }

        // Call bubbles
        for (const b of bubbles) {
          if (b.cleared) continue;
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.fillStyle = b.isScam ? '#fee2e2' : '#dcfce7';
          ctx.strokeStyle = b.isScam ? '#ef4444' : '#22c55e';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, b.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.font = '25px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(b.emoji, 0, 2);
          ctx.restore();
        }

        if (state === 'result') {
          drawIconBubble(
            ctx,
            274,
            516,
            won ? '🛡️ CHẶN SẠCH!' : vipFlung ? '✕ VIP 👩❤️😭' : hitSam ? '🤡💸 💥' : '⏱ 😵',
            { bg: won ? '#dcfce7' : '#fee2e2', fontSize: 20, tailDir: 'none' }
          );
          drawFeaturePill(ctx, w, 666, 'Call Screening • Chặn Lừa Đảo', won ? '✦ 🚫' : '💡');
        }
      },
    };
  }

  /* =========================================================
   * 23. BEST FACE — "BẤM NHỊP!"
   * Intro: Group selfie with Sam + peeker_orange + peeker_pink
   *        all blinking/winking out of sync -> Sam panics!
   * Play:  Scale beat cycle period relative to ctxObj.duration so >= 3
   *        sync windows always fit even at minDuration: 2.9s!
   *        Tap shutter / Space / shakeDelta on beat (2 hits normal,
   *        1 hit at speed >= 1.45); off-beat triggers 0.3s cooldown + badClick().
   * ========================================================= */
  function createBestFaceGame() {
    const SHUTTER_X = 210;
    const SHUTTER_Y = 616;
    const SHUTTER_R = 40;

    let cyclePeriod = 1.1;
    let firstBeat = 0.65;
    let halfWin = 0.24;
    let targetHits = 2;
    let hits = 0;
    let capturedBeats = new Set();
    let missCooldown = 0;
    let flashAlpha = 0;
    let prevSpace = false;
    let lastBeepBeat = -1;
    let introShutter = false;

    function getBeatInfo(elapsed) {
      const rel = elapsed - firstBeat;
      const nearestIdx = Math.max(0, Math.round(rel / cyclePeriod));
      const beatCenter = firstBeat + nearestIdx * cyclePeriod;
      const delta = Math.abs(elapsed - beatCenter);
      return {
        idx: nearestIdx,
        center: beatCenter,
        delta,
        inWindow: delta <= halfWin,
        ringProgress: clamp(1 - (beatCenter - elapsed) / cyclePeriod, 0, 1.4),
      };
    }

    function trySnap(ctxObj) {
      if (ctxObj.state !== 'playing' || missCooldown > 0) return;
      const beat = getBeatInfo(ctxObj.elapsed);
      if (beat.inWindow && !capturedBeats.has(beat.idx)) {
        capturedBeats.add(beat.idx);
        hits += 1;
        flashAlpha = 0.85;
        global.S26Audio.shutter();
        playDing();
        ctxObj.particles.burst(210, 340, 20, {
          colors: ['#4ade80', '#38bdf8', '#fde047'],
          speed: 230,
        });
        if (hits >= targetHits) {
          global.S26Audio.sparkle();
          ctxObj.finish(true);
        }
      } else {
        missCooldown = 0.3;
        global.S26Audio.badClick();
        ctxObj.particles.burst(SHUTTER_X, SHUTTER_Y, 8, {
          shape: 'text',
          text: '😑',
          size: 22,
          speed: 130,
        });
      }
    }

    return {
      id: 'best_face',
      icon: '😄',
      command: 'BẤM NHỊP!',
      featureName: 'Best Face',
      featureTag: 'Best Face • Chọn Khoảnh Khắc Đẹp',
      introDuration: 1.2,
      baseDuration: 5.0,
      minDuration: 2.9,
      winPunchlineDur: 1.9,
      losePunchlineDur: 1.75,

      init(ctxObj) {
        // Ensure >= 3 sync windows fit comfortably even at minDuration: 2.9s
        cyclePeriod = clamp((ctxObj.duration - 0.35) / 3.25, 0.72, 1.25);
        firstBeat = cyclePeriod * 0.65;
        halfWin = Math.max(0.21, cyclePeriod * 0.25);
        targetHits = ctxObj.speed >= 1.45 ? 1 : 2;
        hits = 0;
        capturedBeats = new Set();
        missCooldown = 0;
        flashAlpha = 0;
        prevSpace = false;
        lastBeepBeat = -1;
        introShutter = false;
      },

      onPointerDown(_x, _y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        trySnap(ctxObj);
      },

      update(dt, ctxObj) {
        const { state, introAge, elapsed, input } = ctxObj;
        flashAlpha = Math.max(0, flashAlpha - dt * 3.5);

        if (state === 'intro') {
          if (introAge > 0.42 && !introShutter) {
            introShutter = true;
            global.S26Audio.shutter();
          }
          return;
        }
        if (state === 'result') return;

        missCooldown = Math.max(0, missCooldown - dt);

        const beat = getBeatInfo(elapsed);
        if (beat.inWindow && beat.idx !== lastBeepBeat) {
          lastBeepBeat = beat.idx;
          playBeep(1.25);
        }

        const spaceEdge = input.keys.space && !prevSpace;
        prevSpace = input.keys.space;
        if (spaceEdge || input.shakeDelta > 0.45) {
          trySnap(ctxObj);
        }
      },

      onTimeout(ctxObj) {
        ctxObj.finish(hits >= targetHits);
      },

      draw(ctx, ctxObj) {
        const { w, h, state, introAge, elapsed, won } = ctxObj;
        const t = state === 'intro' ? introAge : elapsed;
        const beat = state === 'playing' ? getBeatInfo(elapsed) : { inWindow: false, delta: 1, ringProgress: 0 };
        const synced = (state === 'playing' && beat.inWindow) || (state === 'result' && won);

        // Bright selfie frame backdrop
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#0284c7');
        bg.addColorStop(0.5, '#38bdf8');
        bg.addColorStop(1, '#1e1b4b');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Photo Frame
        const fx = 24;
        const fy = 136;
        const fw = w - 48;
        const fh = 398;

        ctx.save();
        roundRect(ctx, fx, fy, fw, fh, 26);
        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.clip();

        if (!Assets.drawBackdrop(ctx, 'bg_beach', fw, fh, { x: fx, y: fy })) {
          ctx.fillStyle = '#bae6fd';
          ctx.fillRect(fx, fy, fw, fh);
        }

        // Draw 3 group selfie friends!
        const blinkOrange = !synced && Math.sin(t * 9.5) > 0.2;
        const blinkPink = !synced && Math.sin(t * 11.2 + 2.1) > 0.2;
        const blinkSam = !synced && Math.sin(t * 8.1 + 4.0) > 0.35;

        Assets.drawSprite(ctx, 'peeker_orange', 98, 502, 200, { anchor: 'feet' });
        Assets.drawSprite(ctx, 'peeker_pink', 322, 502, 200, { anchor: 'feet', flipX: true });
        const samKey =
          state === 'result'
            ? won ? 'sam_cool' : 'sam_fail'
            : synced ? 'sam_cool' : 'sam_happy';
        Assets.drawSprite(ctx, samKey, 210, 520, 232, { anchor: 'feet' });

        // Funny expression bubbles above each head showing sync vs blink!
        drawIconBubble(ctx, 96, 218, synced ? '😄' : (blinkOrange ? '😑' : '😜'), {
          bg: synced ? '#dcfce7' : '#fef2f2',
          fontSize: 22,
          padX: 12,
          padY: 5,
        });
        drawIconBubble(ctx, 210, 198, synced ? '😄' : (blinkSam ? '😑' : '😬'), {
          bg: synced ? '#dcfce7' : '#fef2f2',
          fontSize: 24,
          padX: 12,
          padY: 5,
        });
        drawIconBubble(ctx, 324, 218, synced ? '😄' : (blinkPink ? '😉' : '😵'), {
          bg: synced ? '#dcfce7' : '#fef2f2',
          fontSize: 22,
          padX: 12,
          padY: 5,
        });

        // Camera flash
        if (flashAlpha > 0) {
          ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha.toFixed(2)})`;
          ctx.fillRect(fx, fy, fw, fh);
        }

        ctx.restore();

        // Crisp photo frame border pulsing green on beat!
        ctx.strokeStyle = synced ? '#4ade80' : '#ffffff';
        ctx.lineWidth = synced ? 6 : 4;
        roundRect(ctx, fx, fy, fw, fh, 26);
        ctx.stroke();

        // Hit counter dots
        for (let i = 0; i < targetHits; i++) {
          const dx = w / 2 + (i - (targetHits - 1) / 2) * 34;
          ctx.fillStyle = i < hits ? '#4ade80' : '#1e293b';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(dx, 554, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Rhythm Beat Ring + Shutter Button!
        if (state === 'playing' || state === 'intro') {
          if (state === 'playing') {
            const outerR = SHUTTER_R + clamp(1 - beat.ringProgress, 0, 1) * 44;
            ctx.strokeStyle = synced ? '#4ade80' : 'rgba(56, 189, 248, 0.65)';
            ctx.lineWidth = synced ? 5 : 3;
            ctx.beginPath();
            ctx.arc(SHUTTER_X, SHUTTER_Y, outerR, 0, Math.PI * 2);
            ctx.stroke();
          }

          ctx.fillStyle = missCooldown > 0 ? '#ef4444' : synced ? '#22c55e' : '#ffffff';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.arc(SHUTTER_X, SHUTTER_Y, SHUTTER_R, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.font = '32px "Segoe UI Emoji", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(missCooldown > 0 ? '😑' : synced ? '😄' : '📸', SHUTTER_X, SHUTTER_Y + 2);
        } else if (state === 'result') {
          drawFeaturePill(ctx, w, 658, 'Best Face • Galaxy AI', won ? '✦ 😄' : '💡');
        }
      },
    };
  }

  /* =========================================================
   * 24. SMART SWITCH — "CHUYỂN NHÀ!"
   * Intro: Old cracked phone sparks 💔; data orbs float toward S26!
   * Play:  Hold-and-release inside 78%-100% zone (overcharge >106%
   *        resets beam to 15% with badClick!).
   * CRITICAL: Track chargeSource ('pointer' | 'space' | 'tilt' | null)
   *           so stationary phone (tiltY ≈ 0) NEVER triggers release
   *           while pointer or Space is actively holding!
   * ========================================================= */
  function createSmartSwitchGame() {
    let charge = 0; // 0 .. 1.12
    let chargeSource = null; // 'pointer' | 'space' | 'tilt' | null
    let prevSpace = false;
    let spillTimer = 0;
    let introSparked = false;

    function inZone() {
      return charge >= 0.78 && charge <= 1.0;
    }

    function attemptRelease(ctxObj) {
      chargeSource = null;
      if (inZone()) {
        charge = 1.0;
        global.S26Audio.sparkle();
        playDing();
        ctxObj.particles.burst(318, 370, 28, {
          colors: ['#4ade80', '#38bdf8', '#fde047'],
          speed: 250,
        });
        ctxObj.finish(true);
      } else {
        global.S26Audio.badClick();
        spillTimer = 0.45;
        charge = Math.max(0.1, charge * 0.52);
      }
    }

    return {
      id: 'smart_switch',
      icon: '📲',
      command: 'CHUYỂN NHÀ!',
      featureName: 'Smart Switch',
      featureTag: 'Smart Switch • Chuyển Dữ Liệu Siêu Tốc',
      introDuration: 1.2,
      baseDuration: 5.0,
      minDuration: 2.9,
      winPunchlineDur: 1.9,
      losePunchlineDur: 1.75,

      init() {
        charge = 0;
        chargeSource = null;
        prevSpace = false;
        spillTimer = 0;
        introSparked = false;
      },

      onPointerDown(_x, _y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        if (chargeSource === null) {
          chargeSource = 'pointer';
          global.S26Audio.tap();
        }
      },

      onPointerUp(_x, _y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        if (chargeSource === 'pointer') {
          attemptRelease(ctxObj);
        }
      },

      update(dt, ctxObj) {
        const { state, introAge, input, speed } = ctxObj;
        spillTimer = Math.max(0, spillTimer - dt);

        if (state === 'intro') {
          if (introAge > 0.45 && !introSparked) {
            introSparked = true;
            global.S26Audio.warn();
          }
          return;
        }
        if (state === 'result') return;

        const spaceDown = input.keys.space;
        const spaceEdge = spaceDown && !prevSpace;
        prevSpace = spaceDown;

        // Acquire chargeSource only when idle (null)
        if (chargeSource === null) {
          if (spaceEdge) {
            chargeSource = 'space';
            global.S26Audio.tap();
          } else if (input.tiltActive && input.tiltY < -0.4) {
            chargeSource = 'tilt';
            global.S26Audio.tap();
          }
        }

        // Release ONLY based on the active chargeSource!
        if (chargeSource === 'pointer' && !input.pointerDown) {
          attemptRelease(ctxObj);
          return;
        }
        if (chargeSource === 'space' && !spaceDown) {
          attemptRelease(ctxObj);
          return;
        }
        if (chargeSource === 'tilt' && input.tiltY > -0.18) {
          attemptRelease(ctxObj);
          return;
        }

        // Charge up while holding
        if (chargeSource !== null) {
          const rate = 0.64 * (1 + (speed - 1) * 0.25);
          charge += rate * dt;
          if (charge > 1.06) {
            // Overcharge spill -> reset to 15% with badClick!
            charge = 0.15;
            chargeSource = null;
            spillTimer = 0.55;
            global.S26Audio.badClick();
            ctxObj.particles.burst(318, 360, 16, {
              colors: ['#ef4444', '#f97316', '#fde047'],
              speed: 200,
            });
          }
        }
      },

      onTimeout(ctxObj) {
        ctxObj.finish(inZone());
      },

      draw(ctx, ctxObj) {
        const { w, h, state, introAge, elapsed, won } = ctxObj;
        const t = state === 'intro' ? introAge : elapsed;
        const inTarget = inZone();
        const over = charge > 1.0;

        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#0f172a');
        bg.addColorStop(1, '#1e1b4b');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Old cracked phone (left) -> Galaxy S26 (right)
        const oldX = 96;
        const newX = 324;
        const phoneY = 340;

        drawGalaxyPhone(ctx, oldX, phoneY, 90, 152, {
          rot: -0.08 + (state === 'intro' ? Math.sin(t * 30) * 0.04 : 0),
          screenBg: '#334155',
          borderColor: '#64748b',
          drawScreen(sctx) {
            sctx.font = '24px sans-serif';
            sctx.textAlign = 'center';
            sctx.textBaseline = 'middle';
            sctx.fillText('💔', 0, -18);
            sctx.font = '14px sans-serif';
            sctx.fillText('📸🎵💬', 0, 22);
          },
        });

        // Transfer energy beam between phones
        const beamProg = clamp(charge, 0, 1.06);
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(oldX + 46, phoneY);
        ctx.lineTo(newX - 46, phoneY);
        ctx.stroke();

        if (beamProg > 0.02) {
          ctx.strokeStyle = over ? '#ef4444' : inTarget ? '#4ade80' : '#38bdf8';
          ctx.lineWidth = 10 + (chargeSource ? Math.sin(t * 24) * 2 : 0);
          ctx.beginPath();
          ctx.moveTo(oldX + 46, phoneY);
          ctx.lineTo(lerp(oldX + 46, newX - 46, Math.min(1, beamProg)), phoneY);
          ctx.stroke();

          // Flying data icons along beam
          const icons = ['📸', '🎵', '💬'];
          for (let i = 0; i < icons.length; i++) {
            const p = ((t * 1.8 + i * 0.33) % 1) * Math.min(1, beamProg);
            const ix = lerp(oldX + 48, newX - 48, p);
            ctx.font = '20px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(icons[i], ix, phoneY - 18 + Math.sin(t * 10 + i) * 5);
          }
        }
        ctx.restore();

        drawGalaxyPhone(ctx, newX, phoneY, 96, 164, {
          rot: 0.04,
          screenBg: '#0f172a',
          borderColor: won || inTarget ? '#4ade80' : '#38bdf8',
          glow: Boolean(chargeSource || won),
          drawScreen(sctx) {
            sctx.fillStyle = '#38bdf8';
            sctx.font = '900 11px "Be Vietnam Pro", sans-serif';
            sctx.textAlign = 'center';
            sctx.textBaseline = 'middle';
            sctx.fillText('S26 ULTRA', 0, -36);
            sctx.font = '24px sans-serif';
            sctx.fillText(won ? '✅' : over ? '💥' : '📲', 0, 0);
            sctx.fillStyle = inTarget ? '#4ade80' : '#fde047';
            sctx.font = '900 15px "Baloo 2", sans-serif';
            sctx.fillText(`${Math.round(charge * 100)}%`, 0, 36);
          },
        });

        // Precision Gauge Bar (78% - 100% green target zone!)
        const gx = 42;
        const gy = 472;
        const gw = w - 84;
        const gh = 36;

        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.5;
        roundRect(ctx, gx, gy, gw, gh, 18);
        ctx.fill();
        ctx.stroke();

        // Target zone 78%..100% (scaled out of 108% max display)
        const maxScale = 1.08;
        const zStart = gx + (0.78 / maxScale) * gw;
        const zEnd = gx + (1.0 / maxScale) * gw;
        ctx.fillStyle = 'rgba(74, 222, 128, 0.45)';
        roundRect(ctx, zStart, gy + 3, zEnd - zStart, gh - 6, 8);
        ctx.fill();

        // Overflow danger >100%
        ctx.fillStyle = 'rgba(239, 68, 68, 0.45)';
        roundRect(ctx, zEnd, gy + 3, gx + gw - zEnd - 3, gh - 6, 8);
        ctx.fill();

        // Current charge fill
        const fillW = clamp(charge / maxScale, 0, 1) * (gw - 6);
        if (fillW > 2) {
          ctx.fillStyle = over ? '#ef4444' : inTarget ? '#4ade80' : '#38bdf8';
          roundRect(ctx, gx + 3, gy + 5, fillW, gh - 10, 12);
          ctx.fill();
        }

        ctx.fillStyle = '#ffffff';
        ctx.font = '900 14px "Baloo 2", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${Math.round(charge * 100)}%  (78–100%)`, w / 2, gy + gh / 2 + 1);

        // Hold button cue & Sam reaction
        const samKey =
          state === 'intro'
            ? introAge > 0.45 ? 'sam_panic' : 'sam_happy'
            : state === 'result'
              ? won ? 'sam_cool' : 'sam_fail'
              : spillTimer > 0 ? 'sam_panic' : inTarget ? 'sam_cool' : 'sam_happy';
        Assets.drawSprite(ctx, samKey, 88, 704, 178, { anchor: 'feet' });

        if (state === 'playing') {
          const btnCol = chargeSource ? (inTarget ? '#22c55e' : '#38bdf8') : '#fde047';
          ctx.fillStyle = btnCol;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 4;
          roundRect(ctx, 172, 558, 198, 64, 20);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = INK;
          ctx.font = '900 22px "Baloo 2", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(chargeSource ? (inTarget ? '✓ THẢ RA!' : '⏳ GIỮ...') : '👆 GIỮ & THẢ', 271, 591);
        } else if (state === 'result') {
          drawIconBubble(ctx, 274, 578, won ? '✓ 📸🎵💬 100%' : '💔 CHƯA XONG!', {
            bg: won ? '#dcfce7' : '#fee2e2',
            fontSize: 20,
            tailDir: 'none',
          });
          drawFeaturePill(ctx, w, 666, 'Smart Switch • Siêu Tốc', won ? '✦ 📲' : '💡');
        }
      },
    };
  }

  /* =========================================================
   * 25. 7 YEARS OS UPDATES — "NÂNG CẤP!"
   * Intro: 🛡️ OS orbs (+1..7 Năm) & 🐛 bug orbs appear above Sam!
   * Play:  Drag Sam L/R, or ←/→/A/D, or tiltX to catch 5 🛡️ OS orbs
   *        (or tap 🛡️ OS orbs directly!). Hitting 🐛 stuns/drops 1
   *        progress on Hit 1, and Hit 2 fails.
   * ========================================================= */
  function createOsUpdatesGame() {
    const SAM_Y = 668;
    const TARGET_CAUGHT = 5;
    const MILESTONES = ['1 Năm', '2 Năm', '3 Năm', '5 Năm', '7 Năm'];

    let samX = 210;
    let orbs = [];
    let spawnTimer = 0;
    let caught = 0;
    let bugHits = 0;
    let stunTimer = 0;
    let dragging = false;
    let introWarned = false;

    function spawnOrb(forceShield = false) {
      const isBug = !forceShield && Math.random() < 0.30;
      orbs.push({
        isBug,
        x: 56 + Math.random() * 308,
        y: 12,
        vy: isBug ? (260 + Math.random() * 60) : (275 + Math.random() * 55),
        r: isBug ? 25 : 30,
        wobble: Math.random() * Math.PI * 2,
        collected: false,
      });
    }

    function collectShield(orb, ctxObj) {
      orb.collected = true;
      caught += 1;
      playBeep(0.85 + caught * 0.14);
      ctxObj.particles.burst(orb.x, orb.y, 14, {
        colors: ['#38bdf8', '#4ade80', '#fde047'],
        speed: 200,
      });
      if (caught >= TARGET_CAUGHT) {
        global.S26Audio.sparkle();
        playDing();
        ctxObj.finish(true);
      }
    }

    return {
      id: 'os_updates',
      icon: '🔄',
      command: 'NÂNG CẤP!',
      featureName: '7 Năm OS',
      featureTag: '7 Năm Cập Nhật OS & Bảo Mật',
      introDuration: 1.2,
      baseDuration: 5.2,
      minDuration: 2.9,
      winPunchlineDur: 1.9,
      losePunchlineDur: 1.75,

      init() {
        samX = 210;
        caught = 0;
        bugHits = 0;
        stunTimer = 0;
        dragging = false;
        spawnTimer = 0.35;
        introWarned = false;
        orbs = [
          { isBug: false, x: 112, y: 290, vy: 280, r: 30, wobble: 0.4, collected: false },
          { isBug: false, x: 306, y: 230, vy: 290, r: 30, wobble: 1.7, collected: false },
          { isBug: false, x: 168, y: 155, vy: 285, r: 30, wobble: 2.3, collected: false },
          { isBug: false, x: 262, y: 95, vy: 295, r: 30, wobble: 0.9, collected: false },
          { isBug: false, x: 96, y: 40, vy: 285, r: 30, wobble: 3.1, collected: false },
          { isBug: true, x: 210, y: 195, vy: 265, r: 25, wobble: 2.6, collected: false },
        ];
      },

      onPointerDown(x, y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        // Direct tap on falling 🛡️ OS orb collects it immediately!
        for (let i = orbs.length - 1; i >= 0; i--) {
          const o = orbs[i];
          if (!o.collected && !o.isBug && dist(x, y, o.x, o.y) <= o.r + 18) {
            collectShield(o, ctxObj);
            return;
          }
        }
        dragging = true;
        samX = clamp(x, 48, ctxObj.w - 48);
      },

      onPointerMove(x, _y, isDown, ctxObj) {
        if (ctxObj.state !== 'playing' || !isDown || !dragging) return;
        samX = clamp(x, 48, ctxObj.w - 48);
      },

      onPointerUp() {
        dragging = false;
      },

      update(dt, ctxObj) {
        const { state, introAge, input, speed, h } = ctxObj;
        if (state === 'intro') {
          if (introAge > 0.4 && !introWarned) {
            introWarned = true;
            global.S26Audio.tap();
          }
          return;
        }
        if (state === 'result') return;

        stunTimer = Math.max(0, stunTimer - dt);

        // Move Sam via keyboard or tiltX
        const moveSpd = stunTimer > 0 ? 190 : 380;
        if (input.keys.left) samX -= moveSpd * dt;
        if (input.keys.right) samX += moveSpd * dt;
        if (input.tiltActive && !dragging && Math.abs(input.tiltX) > 0.1) {
          samX += input.tiltX * moveSpd * 1.15 * dt;
        }
        samX = clamp(samX, 48, ctxObj.w - 48);

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          const activeShields = orbs.filter((o) => !o.collected && !o.isBug).length;
          spawnOrb(activeShields < 2);
          spawnTimer = Math.max(0.28, 0.48 / Math.pow(speed, 0.45));
        }

        const catchY = SAM_Y - 82;
        const speedMul = 1 + (speed - 1) * 0.35;

        for (let i = orbs.length - 1; i >= 0; i--) {
          const o = orbs[i];
          if (o.collected) {
            orbs.splice(i, 1);
            continue;
          }
          o.y += o.vy * speedMul * dt;
          o.x = clamp(o.x + Math.sin(ctxObj.elapsed * 3.5 + o.wobble) * 28 * dt, 34, 386);

          if (dist(o.x, o.y, samX, catchY) <= o.r + 42) {
            if (!o.isBug) {
              collectShield(o, ctxObj);
              if (ctxObj.state === 'result') return;
            } else if (stunTimer <= 0) {
              o.collected = true;
              bugHits += 1;
              stunTimer = 0.5;
              caught = Math.max(0, caught - 1);
              global.S26Audio.badClick();
              ctxObj.particles.burst(samX, catchY, 16, {
                colors: ['#ef4444', '#f97316', '#fde047'],
              });
              if (bugHits >= 2) {
                ctxObj.finish(false);
                return;
              }
            }
          }

          if (o.y > h + 40) {
            orbs.splice(i, 1);
          }
        }
      },

      onTimeout(ctxObj) {
        ctxObj.finish(caught >= TARGET_CAUGHT);
      },

      draw(ctx, ctxObj) {
        const { w, h, state, introAge, elapsed, won } = ctxObj;
        const t = state === 'intro' ? introAge : elapsed;

        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#090d1f');
        bg.addColorStop(0.6, '#0c4a6e');
        bg.addColorStop(1, '#1e1b4b');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Progress Meter Pill at top
        const milestoneText = caught > 0 ? `${MILESTONES[Math.min(caught - 1, 4)]} (${caught}/${TARGET_CAUGHT})` : `0 / ${TARGET_CAUGHT} • 7 Năm`;
        safeDrawMeterPill(ctx, 52, 128, w - 104, 38, caught / TARGET_CAUGHT, '#4ade80', '🛡️', milestoneText);

        // Falling Orbs
        for (const o of orbs) {
          if (o.collected) continue;
          ctx.save();
          ctx.translate(o.x, o.y);

          ctx.fillStyle = o.isBug ? '#fee2e2' : '#e0f2fe';
          ctx.strokeStyle = o.isBug ? '#ef4444' : '#38bdf8';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(0, 0, o.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.font = o.isBug ? '28px sans-serif' : '24px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(o.isBug ? '🐛' : '🛡️', 0, o.isBug ? 2 : -4);

          if (!o.isBug) {
            ctx.fillStyle = INK;
            ctx.font = '900 10px "Baloo 2", sans-serif';
            ctx.fillText('OS', 0, 15);
          }
          ctx.restore();
        }

        // Sam at bottom catching orbs
        const samKey =
          state === 'result'
            ? won ? 'sam_cool' : 'sam_fail'
            : stunTimer > 0 ? 'sam_panic' : 'sam_happy';
        const alpha = stunTimer > 0 && Math.floor(t * 20) % 2 === 0 ? 0.5 : 1;
        Assets.drawSprite(ctx, samKey, samX, SAM_Y, 178, { anchor: 'feet', alpha });

        if (state === 'result') {
          drawIconBubble(ctx, samX, 468, won ? '🛡️ 7 NĂM OS!' : '🐛 BUG TẤN CÔNG!', {
            bg: won ? '#dcfce7' : '#fee2e2',
            fontSize: 22,
            tailDir: 'down',
          });
          drawFeaturePill(ctx, w, 690, '7 Năm Cập Nhật OS & Bảo Mật', won ? '✦ 🔄' : '💡');
        }
      },
    };
  }

  global.S26Microgames = global.S26Microgames || [];
  global.S26Microgames.push(
    createAudioEraserGame,
    createSpaceZoomGame,
    createLiveTranslateGame,
    createSketchImageGame,
    createScamShieldGame,
    createBestFaceGame,
    createSmartSwitchGame,
    createOsUpdatesGame
  );
})(window);
