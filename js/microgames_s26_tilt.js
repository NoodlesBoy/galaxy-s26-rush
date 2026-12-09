/* =========================================================
 * S26 PANIC! × SAM — 7 Tilt & Motion Showcase Microgames (M2)
 * Stages 11–17: IP68 Water, Armor Aluminum 2, Vapor Chamber,
 * S Pen Precision, Wireless PowerShare, Knox Vault, Bixby Agentic.
 * Logical canvas space: 420 x 746 (9:16 portrait)
 * ========================================================= */
(function (global) {
  'use strict';

  const {
    INK,
    clamp,
    lerp,
    roundRect,
    drawSparkle,
    drawComicBurst,
    drawIconBubble,
    drawGalaxyPhone,
    drawTiltCue,
    drawFeaturePill,
  } = global.S26Art;

  const Assets = global.S26Assets;

  function dist(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function playSplash() {
    const a = global.S26Audio;
    if (!a) return;
    if (typeof a.splash === 'function') a.splash();
    else if (typeof a.whoosh === 'function') a.whoosh();
  }

  function playPop() {
    const a = global.S26Audio;
    if (!a) return;
    if (typeof a.pop === 'function') a.pop();
    else if (typeof a.tap === 'function') a.tap();
  }

  function playDing() {
    const a = global.S26Audio;
    if (!a) return;
    if (typeof a.ding === 'function') a.ding();
    else if (typeof a.sparkle === 'function') a.sparkle();
  }

  function playBeep(pitchRatio = 1) {
    const a = global.S26Audio;
    if (!a) return;
    if (typeof a.beep === 'function') a.beep(pitchRatio);
    else if (typeof a.tap === 'function') a.tap();
  }

  function drawMeterFallback(ctx, x, y, w, h, ratio, fillColor, icon, text) {
    if (typeof global.S26Art.drawMeterPill === 'function') {
      global.S26Art.drawMeterPill(ctx, x, y, w, h, ratio, fillColor, icon, text);
      return;
    }
    const r = clamp(ratio, 0, 1);
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    roundRect(ctx, x, y, w, h, 999);
    ctx.fill();
    ctx.stroke();

    if (r > 0.01) {
      ctx.fillStyle = fillColor;
      roundRect(ctx, x + 3, y + 3, Math.max(8, (w - 6) * r), h - 6, 999);
      ctx.fill();
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 13px "Baloo 2", "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${icon || ''} ${text || ''}`.trim(), x + w / 2, y + h / 2 + 1);
    ctx.restore();
  }

  function drawHoldRingFallback(ctx, x, y, r, progress, active, label) {
    if (typeof global.S26Art.drawHoldRing === 'function') {
      global.S26Art.drawHoldRing(ctx, x, y, r, progress, active, label);
      return;
    }
    const p = clamp(progress, 0, 1);
    ctx.save();
    ctx.strokeStyle = active ? 'rgba(56, 189, 248, 0.45)' : 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();

    if (p > 0.005) {
      ctx.strokeStyle = p >= 0.99 ? '#4ade80' : active ? '#38bdf8' : '#f59e0b';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
      ctx.stroke();
    }
    if (label) {
      ctx.font = '900 22px "Baloo 2", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, x, y);
    }
    ctx.restore();
  }

  function drawMotionCueFallback(ctx, x, y, mode, t, safe) {
    if (typeof global.S26Art.drawMotionCue === 'function') {
      global.S26Art.drawMotionCue(ctx, x, y, mode, t, safe);
      return;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = safe ? '#22c55e' : 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    roundRect(ctx, -56, -20, 112, 40, 999);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const icon =
      mode === 'shake' ? '📱〰️' :
      mode === 'tilt_fb' ? '📱⬆⬇' :
      mode === 'hold_still' ? '🤫🔒' :
      mode === 'swipe_dirs' ? '⬅⬆➡' : '🔄';
    ctx.fillText(safe ? '✓' : icon, 0, 1);
    ctx.restore();
  }

  /* =========================================================
   * 11. IP68 WATER & DUST — "LẮC KHÔ!"
   * Story: Beach wave splashes water & sand onto S26!
   * Play:  Shake (DeviceMotion shakeDelta), scrub/rub pointer,
   *        or mash arrows / Space to flick droplets off!
   * ========================================================= */
  function createIp68WaterGame() {
    let droplets = [];
    let cleanProgress = 0;
    let phoneShake = 0;
    let waveSurge = 0;
    let introSplashed = false;
    let lastScrubX = null;
    let lastScrubY = null;
    let prevKeys = { left: false, right: false, up: false, down: false, space: false };
    let popCooldown = 0;

    function spawnDroplets() {
      droplets = [];
      const emojis = ['💧', '💧', '🫧', '🏖️'];
      for (let i = 0; i < 18; i++) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const px = 148 + col * 62 + (Math.random() - 0.5) * 26;
        const py = 248 + row * 44 + (Math.random() - 0.5) * 18;
        droplets.push({
          x: px,
          y: py,
          r: 15 + Math.random() * 7,
          emoji: emojis[i % emojis.length],
          cleared: false,
          flyX: 0,
          flyY: 0,
          vx: (Math.random() - 0.5) * 240,
          vy: -120 - Math.random() * 160,
          alpha: 1,
        });
      }
    }

    function clearOne(d, ctxObj) {
      if (d.cleared) return false;
      d.cleared = true;
      ctxObj.particles.burst(d.x, d.y, 4, {
        colors: ['#38bdf8', '#bae6fd', '#fde047', '#ffffff'],
        speed: 170,
        size: 7,
        life: 0.45,
      });
      return true;
    }

    function flickDrops(count, ctxObj, useSplash) {
      const active = droplets.filter((d) => !d.cleared);
      if (active.length === 0) return;
      const n = Math.min(active.length, count);
      for (let i = 0; i < n; i++) {
        const pickIdx = Math.floor(Math.random() * active.length);
        const drop = active.splice(pickIdx, 1)[0];
        clearOne(drop, ctxObj);
      }
      phoneShake = 1;
      if (popCooldown <= 0) {
        if (useSplash) playSplash();
        else playPop();
        popCooldown = 0.08;
      }
    }

    return {
      id: 'ip68_water',
      icon: '💧',
      command: 'LẮC KHÔ!',
      featureName: 'IP68 Kháng Nước',
      featureTag: 'IP68 • Kháng Nước & Bụi',
      introDuration: 1.25,
      baseDuration: 5.0,
      minDuration: 2.9,
      winPunchlineDur: 1.9,
      losePunchlineDur: 1.75,

      init() {
        spawnDroplets();
        cleanProgress = 0;
        phoneShake = 0;
        waveSurge = 0;
        introSplashed = false;
        lastScrubX = null;
        lastScrubY = null;
        prevKeys = { left: false, right: false, up: false, down: false, space: false };
        popCooldown = 0;
      },

      onPointerDown(x, y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        lastScrubX = x;
        lastScrubY = y;
        let hitAny = false;
        for (const d of droplets) {
          if (!d.cleared && dist(x, y, d.x, d.y) < 54) {
            if (clearOne(d, ctxObj)) hitAny = true;
          }
        }
        if (hitAny) {
          phoneShake = 0.6;
          playPop();
        } else if (dist(x, y, 210, 365) < 155) {
          flickDrops(1, ctxObj, false);
        }
      },

      onPointerMove(x, y, isDown, ctxObj) {
        if (ctxObj.state !== 'playing' || !isDown) return;
        const moveD = lastScrubX !== null ? dist(x, y, lastScrubX, lastScrubY) : 0;
        lastScrubX = x;
        lastScrubY = y;
        let hitAny = false;
        for (const d of droplets) {
          if (!d.cleared && dist(x, y, d.x, d.y) < 46) {
            if (clearOne(d, ctxObj)) hitAny = true;
          }
        }
        if (moveD > 18 && dist(x, y, 210, 365) < 175) {
          phoneShake = Math.max(phoneShake, 0.55);
          if (hitAny && popCooldown <= 0) {
            playPop();
            popCooldown = 0.09;
          }
        }
      },

      onPointerUp() {
        lastScrubX = null;
        lastScrubY = null;
      },

      update(dt, ctxObj) {
        const { state, introAge, input } = ctxObj;
        popCooldown = Math.max(0, popCooldown - dt);
        phoneShake = Math.max(0, phoneShake - dt * 4.2);

        for (const d of droplets) {
          if (d.cleared && d.alpha > 0) {
            d.flyX += d.vx * dt;
            d.flyY += d.vy * dt;
            d.vy += 420 * dt;
            d.alpha = Math.max(0, d.alpha - dt * 2.5);
          }
        }

        if (state === 'intro') {
          if (introAge < 0.55) {
            waveSurge = Math.sin((introAge / 0.55) * Math.PI);
          } else {
            waveSurge = Math.max(0, 1 - (introAge - 0.55) / 0.4);
          }
          if (introAge > 0.36 && !introSplashed) {
            introSplashed = true;
            playSplash();
            ctxObj.particles.burst(210, 355, 18, {
              colors: ['#38bdf8', '#e0f2fe', '#fde047'],
              speed: 240,
              size: 10,
            });
          }
          return;
        }

        if (state === 'result') {
          return;
        }

        // Playing: DeviceMotion shake + keyboard mash/hold + shakeBoost
        const shakeAmt = (input.shakeDelta || 0) + Math.abs(input.shakeBoost || 0) * dt * 2.2;
        if (shakeAmt > 0.04) {
          const toClear = Math.max(1, Math.round(shakeAmt * 4.5));
          flickDrops(toClear, ctxObj, true);
        }

        const k = input.keys;
        const pressedNew =
          (k.left && !prevKeys.left) ||
          (k.right && !prevKeys.right) ||
          (k.up && !prevKeys.up) ||
          (k.down && !prevKeys.down) ||
          (k.space && !prevKeys.space);
        if (pressedNew) {
          flickDrops(3, ctxObj, true);
        } else if (k.left || k.right || k.up || k.down || k.space) {
          if (Math.random() < dt * 7.5) {
            flickDrops(1, ctxObj, false);
          }
        }
        prevKeys = {
          left: Boolean(k.left),
          right: Boolean(k.right),
          up: Boolean(k.up),
          down: Boolean(k.down),
          space: Boolean(k.space),
        };

        const clearedCount = droplets.filter((d) => d.cleared).length;
        cleanProgress = clamp(clearedCount / Math.ceil(droplets.length * 0.95), 0, 1);

        if (cleanProgress >= 1) {
          global.S26Audio?.sparkle?.();
          ctxObj.particles.burst(210, 355, 26, {
            colors: ['#38bdf8', '#4ade80', '#fde047', '#ffffff'],
            speed: 250,
            size: 11,
          });
          ctxObj.finish(true);
        }
      },

      onTimeout(ctxObj) {
        ctxObj.finish(cleanProgress >= 1);
      },

      draw(ctx, ctxObj) {
        const { w, h, state, introAge, elapsed, won } = ctxObj;
        const t = state === 'intro' ? introAge : elapsed;

        if (!Assets.drawBackdrop(ctx, 'bg_beach', w, h)) {
          const sky = ctx.createLinearGradient(0, 0, 0, h);
          sky.addColorStop(0, '#0284c7');
          sky.addColorStop(0.6, '#7dd3fc');
          sky.addColorStop(1, '#fde68a');
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, w, h);
        }

        // Sam reacting on beach
        const samSprite =
          state === 'result'
            ? won ? 'sam_cool' : 'sam_fail'
            : cleanProgress > 0.65 ? 'sam_happy' : 'sam_panic';
        Assets.drawSprite(ctx, samSprite, 74, 675, 210, { anchor: 'feet' });

        // Central Galaxy S26 being shaken dry
        const shakeX = phoneShake > 0 ? Math.sin(t * 58) * 11 * phoneShake : 0;
        const shakeRot = phoneShake > 0 ? Math.sin(t * 48) * 0.14 * phoneShake : 0;
        const dryGleam = (state === 'result' && won) || cleanProgress >= 1;

        drawGalaxyPhone(ctx, w / 2 + shakeX, 365, 194, 308, {
          rot: shakeRot,
          screenBg: dryGleam ? '#0c4a6e' : '#0f172a',
          borderColor: dryGleam ? '#4ade80' : '#38bdf8',
          glow: dryGleam,
          drawScreen(sctx, sw, sh) {
            const grad = sctx.createLinearGradient(0, -sh / 2, 0, sh / 2);
            grad.addColorStop(0, dryGleam ? '#0284c7' : '#1e293b');
            grad.addColorStop(1, dryGleam ? '#38bdf8' : '#0f172a');
            sctx.fillStyle = grad;
            sctx.fillRect(-sw / 2, -sh / 2, sw, sh);

            sctx.font = '56px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
            sctx.textAlign = 'center';
            sctx.textBaseline = 'middle';
            sctx.fillText(dryGleam ? '🛡️' : '🌊', 0, -24);

            sctx.fillStyle = dryGleam ? '#dcfce7' : '#bae6fd';
            sctx.font = '900 20px "Baloo 2", sans-serif';
            sctx.fillText(dryGleam ? 'IP68 DRY!' : 'SPLASH!', 0, 34);
          },
        });

        // Intro ocean splash wave overlay
        if (state === 'intro' && waveSurge > 0.04) {
          ctx.save();
          ctx.globalAlpha = clamp(waveSurge * 0.85, 0, 0.85);
          ctx.fillStyle = '#0ea5e9';
          ctx.beginPath();
          ctx.moveTo(0, h);
          ctx.lineTo(0, 390 - waveSurge * 120);
          ctx.quadraticCurveTo(w / 2, 260 - waveSurge * 140, w, 380 - waveSurge * 110);
          ctx.lineTo(w, h);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // Water & sand droplets on phone screen
        const showDrops = state !== 'intro' || introAge > 0.36;
        if (showDrops) {
          for (const d of droplets) {
            if (d.alpha <= 0.02) continue;
            ctx.save();
            ctx.globalAlpha = d.alpha;
            ctx.translate(d.x + d.flyX + shakeX * 0.5, d.y + d.flyY);
            if (!d.cleared) {
              ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
              ctx.beginPath();
              ctx.arc(0, 0, d.r, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.font = `${Math.round(d.r * 1.35)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(d.emoji, 0, 2);
            ctx.restore();
          }
        }

        if (state === 'playing') {
          drawMeterFallback(ctx, w / 2 - 104, 128, 208, 28, cleanProgress, '#38bdf8', '💧', `${Math.round(cleanProgress * 100)}%`);
          drawMotionCueFallback(ctx, 260, 582, 'shake', elapsed, cleanProgress >= 1);
        } else if (state === 'result') {
          if (won) {
            drawSparkle(ctx, w / 2 - 68, 245, 22, '#fde047', t * 5);
            drawSparkle(ctx, w / 2 + 72, 465, 18, '#4ade80', -t * 5);
            drawIconBubble(ctx, 265, 558, '✨ 💧✕', { bg: '#dcfce7', fontSize: 24, tailDir: 'none' });
          } else {
            drawIconBubble(ctx, 265, 558, '💦 🏖️', { bg: '#fee2e2', fontSize: 26, tailDir: 'none' });
          }
          drawFeaturePill(ctx, w, 650, 'IP68 • Kháng Nước & Bụi', won ? '✦ 💧' : '💡');
        }
      },
    };
  }

  /* =========================================================
   * 12. ARMOR ALUMINUM 2 — "NÉ VA ĐẬP!"
   * Story: Sidewalk hazards tumble down 4 lanes toward Sam!
   * Play:  gamma tilt (input.tiltX), drag/lane tap, ←/→ (A/D).
   *        2-hit Armor Shield: Hit 1 cracks shield + 0.5s i-frames;
   *        Hit 2 fails. Survive all waves to win!
   * ========================================================= */
  function createArmorDropGame() {
    const LANES = [66, 162, 258, 354];
    const SAM_Y = 548;
    const HAZARD_ICONS = ['☕', '🛴', '📦', '🛹'];

    let samLanePos = 1.5;
    let targetLanePos = null;
    let dragStartX = null;
    let dragBaseLane = 1.5;
    let hazards = [];
    let spawnTimer = 0;
    let hits = 0;
    let invulnTimer = 0;
    let waveIdx = 0;
    let introWarned = false;
    let resultBumpProg = 0;

    function spawnWave(speed) {
      const count = Math.random() < 0.6 ? 2 : 1;
      const laneOrder = shuffle([0, 1, 2, 3]).slice(0, count);
      for (const lane of laneOrder) {
        hazards.push({
          lane,
          x: LANES[lane],
          y: -36 - Math.random() * 24,
          vy: (265 + Math.random() * 55) * (0.9 + (speed - 1) * 0.28),
          emoji: HAZARD_ICONS[(waveIdx + lane) % HAZARD_ICONS.length],
          rot: (Math.random() - 0.5) * 0.5,
          vrot: (Math.random() - 0.5) * 4,
          bounced: false,
        });
      }
      waveIdx += 1;
    }

    return {
      id: 'armor_drop',
      icon: '🛡️',
      command: 'NÉ VA ĐẬP!',
      featureName: 'Armor Aluminum 2',
      featureTag: 'Armor Aluminum 2 • Siêu Bền',
      isSurvival: true,
      introDuration: 1.2,
      baseDuration: 5.2,
      minDuration: 2.9,
      winPunchlineDur: 1.9,
      losePunchlineDur: 1.75,

      init() {
        samLanePos = 1.5;
        targetLanePos = null;
        dragStartX = null;
        hazards = [];
        spawnTimer = 0.65;
        hits = 0;
        invulnTimer = 0;
        waveIdx = 0;
        introWarned = false;
        resultBumpProg = 0;
      },

      onPointerDown(x, y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        dragStartX = x;
        dragBaseLane = samLanePos;

        if (y > 590) {
          if (x < ctxObj.w / 2) {
            targetLanePos = clamp(Math.round(samLanePos) - 1, 0, 3);
          } else {
            targetLanePos = clamp(Math.round(samLanePos) + 1, 0, 3);
          }
          global.S26Audio?.whoosh?.();
        } else {
          // Tap directly on one of the 4 lanes
          let bestLane = 0;
          let bestD = Infinity;
          for (let i = 0; i < LANES.length; i++) {
            const d = Math.abs(x - LANES[i]);
            if (d < bestD) {
              bestD = d;
              bestLane = i;
            }
          }
          targetLanePos = bestLane;
        }
      },

      onPointerMove(x, _y, isDown, ctxObj) {
        if (ctxObj.state !== 'playing' || !isDown || dragStartX === null) return;
        const dx = x - dragStartX;
        if (Math.abs(dx) > 10) {
          targetLanePos = null;
          samLanePos = clamp(dragBaseLane + dx / 84, 0, 3);
        }
      },

      onPointerUp() {
        dragStartX = null;
      },

      update(dt, ctxObj) {
        const { state, introAge, input, won } = ctxObj;

        if (state === 'intro') {
          if (introAge > 0.45 && !introWarned) {
            introWarned = true;
            global.S26Audio?.warn?.();
          }
          return;
        }

        if (state === 'result') {
          resultBumpProg += dt;
          return;
        }

        invulnTimer = Math.max(0, invulnTimer - dt);

        // Steering: Keyboard > Drag/Tap > Gamma Tilt
        if (input.keys.left) {
          targetLanePos = null;
          samLanePos = clamp(samLanePos - 4.4 * dt, 0, 3);
        } else if (input.keys.right) {
          targetLanePos = null;
          samLanePos = clamp(samLanePos + 4.4 * dt, 0, 3);
        } else if (dragStartX === null) {
          if (targetLanePos !== null) {
            samLanePos = lerp(samLanePos, targetLanePos, Math.min(1, dt * 14));
            if (Math.abs(samLanePos - targetLanePos) < 0.04) {
              samLanePos = targetLanePos;
              targetLanePos = null;
            }
          } else if (input.tiltActive && Math.abs(input.tiltX) > 0.06) {
            const desired = clamp(1.5 + input.tiltX * 1.9, 0, 3);
            samLanePos = lerp(samLanePos, desired, Math.min(1, dt * 11));
          }
        }

        const samX = lerp(LANES[0], LANES[3], samLanePos / 3);

        // Spawn waves
        spawnTimer -= dt;
        const interval = Math.max(0.62, 1.02 / Math.pow(ctxObj.speed, 0.45));
        if (spawnTimer <= 0 && ctxObj.elapsed < ctxObj.duration - 0.85) {
          spawnWave(ctxObj.speed);
          spawnTimer = interval;
        }

        // Update hazards & collisions
        for (let i = hazards.length - 1; i >= 0; i--) {
          const hz = hazards[i];
          hz.y += hz.vy * dt;
          hz.rot += hz.vrot * dt;

          if (!hz.bounced && invulnTimer <= 0 && Math.abs(hz.x - samX) < 35 && Math.abs(hz.y - (SAM_Y - 38)) < 38) {
            hits += 1;
            hz.bounced = true;
            if (hits === 1) {
              // Hit 1: Armor Aluminum absorbs impact + 0.85s i-frames!
              invulnTimer = 0.85;
              hz.vy = -240;
              global.S26Audio?.zap?.(0.8);
              ctxObj.particles.burst(samX, SAM_Y - 46, 18, {
                colors: ['#fde047', '#38bdf8', '#ffffff'],
                speed: 250,
                size: 10,
              });
            } else {
              // Hit 2: Fail
              global.S26Audio?.badClick?.();
              ctxObj.particles.burst(samX, SAM_Y - 40, 22, {
                colors: ['#ef4444', '#f97316', '#fde047'],
                speed: 260,
                size: 11,
              });
              ctxObj.finish(false);
              return;
            }
          }

          if (hz.y > ctxObj.h + 50 || hz.y < -90) {
            hazards.splice(i, 1);
          }
        }
      },

      onTimeout(ctxObj) {
        if (hits < 2) {
          global.S26Audio?.sparkle?.();
          ctxObj.finish(true);
        } else {
          ctxObj.finish(false);
        }
      },

      draw(ctx, ctxObj) {
        const { w, h, state, introAge, elapsed, won } = ctxObj;
        const t = state === 'intro' ? introAge : elapsed;

        // Sidewalk backdrop
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#1e293b');
        bg.addColorStop(0.25, '#334155');
        bg.addColorStop(1, '#475569');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // 4 scrolling sidewalk lanes
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        for (let l = 1; l < 4; l++) {
          const lx = (LANES[l - 1] + LANES[l]) / 2;
          for (let d = -1; d < 12; d++) {
            const dy = ((d * 80 + t * 220) % (h + 80)) - 40;
            roundRect(ctx, lx - 3, dy, 6, 44, 3);
            ctx.fill();
          }
        }

        // Hazards
        for (const hz of hazards) {
          ctx.save();
          ctx.translate(hz.x, hz.y);
          ctx.rotate(hz.rot);
          ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
          ctx.beginPath();
          ctx.arc(0, 0, 27, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = '38px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(hz.emoji, 0, 2);
          ctx.restore();
        }

        // Intro falling preview
        if (state === 'intro' && introAge > 0.35) {
          const py = lerp(80, 240, clamp((introAge - 0.35) / 0.75, 0, 1));
          ctx.font = '40px "Segoe UI Emoji", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('☕', LANES[1], py);
          ctx.fillText('🛴', LANES[2], py + 32);
          drawIconBubble(ctx, w / 2, 165, '⚠️ 💨', { bg: '#fef08a', fontSize: 26 });
        }

        // Sam + Armor Aluminum Shield
        const samX = lerp(LANES[0], LANES[3], samLanePos / 3);
        const blinkOff = invulnTimer > 0 && Math.floor(invulnTimer * 24) % 2 === 0;
        if (!blinkOff) {
          const samKey =
            state === 'result'
              ? won ? 'sam_cool' : 'sam_fail'
              : hits === 1 ? 'sam_panic' : 'sam_happy';
          Assets.drawSprite(ctx, samKey, samX, SAM_Y + 34, 156, {
            anchor: 'feet',
            rot: (samLanePos - 1.5) * 0.04,
          });
        }

        // Armor Shield halo around Sam
        if (state === 'playing' || (state === 'result' && won)) {
          ctx.save();
          ctx.strokeStyle = hits === 0 ? '#38bdf8' : '#f59e0b';
          ctx.lineWidth = hits === 0 ? 4.5 : 3;
          if (hits === 1) ctx.setLineDash([10, 6]);
          ctx.beginPath();
          ctx.arc(samX, SAM_Y - 38, 46, 0, Math.PI * 2);
          ctx.stroke();

          // Shield crack graphic on 1 hit
          if (hits === 1) {
            ctx.setLineDash([]);
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(samX - 18, SAM_Y - 68);
            ctx.lineTo(samX - 6, SAM_Y - 52);
            ctx.lineTo(samX - 14, SAM_Y - 36);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Top Armor Shield pips
        if (state === 'playing') {
          ctx.save();
          ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
          roundRect(ctx, w / 2 - 72, 124, 144, 34, 999);
          ctx.fill();
          ctx.font = '20px "Segoe UI Emoji", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const s1 = hits < 2 ? '🛡️' : '💥';
          const s2 = hits === 0 ? '🛡️' : '💔';
          ctx.fillText(`${s1}  ${s2}`, w / 2, 142);
          ctx.restore();

          // Tactile L/R lane pads at bottom
          const drawPad = (bx, sym) => {
            ctx.save();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.strokeStyle = INK;
            ctx.lineWidth = 4;
            roundRect(ctx, bx, 608, 174, 58, 18);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = INK;
            ctx.font = '900 28px "Be Vietnam Pro", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(sym, bx + 87, 638);
            ctx.restore();
          };
          drawPad(22, '⬅');
          drawPad(w - 196, '➡');
        } else if (state === 'result') {
          if (won) {
            // Harmless bounce off Armor Aluminum frame!
            const bx = w / 2 + Math.min(1, resultBumpProg * 2) * 110;
            const by = 410 - Math.sin(Math.min(1, resultBumpProg * 2) * Math.PI) * 90;
            ctx.font = '34px "Segoe UI Emoji", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('📦', bx, by);
            drawIconBubble(ctx, w / 2, 340, '🛡️ ✨!', { bg: '#dcfce7', fontSize: 28 });
          } else {
            drawIconBubble(ctx, w / 2, 340, '💥 😵', { bg: '#fee2e2', fontSize: 30 });
          }
          drawFeaturePill(ctx, w, 650, 'Armor Aluminum 2 • Siêu Bền', won ? '✦ 🛡️' : '💡');
        }
      },
    };
  }

  /* =========================================================
   * 13. VAPOR CHAMBER — "QUẠT MÁT!"
   * Story: 99°C gaming overheat! Cool down to 36°C!
   * Play:  beta pitch rocking (input.tiltY delta) + shakeDelta
   *        + swipe over fan / tap ❄️ pump + ↑/↓/Space.
   * ========================================================= */
  function createVaporCoolGame() {
    let heat = 1.0; // 1.0 -> 99°C, 0.0 -> 36°C
    let fanAngle = 0;
    let fanSpeed = 2;
    let lastTiltY = null;
    let lastPointerY = null;
    let lastPointerX = null;
    let prevKeys = { up: false, down: false, space: false };
    let pumpBounce = 0;
    let introBeeped = false;

    function addCooling(amount, ctxObj) {
      if (amount <= 0) return;
      heat = Math.max(0, heat - amount);
      fanSpeed = Math.min(28, fanSpeed + amount * 42);
      if (Math.random() < 0.45) {
        ctxObj.particles.burst(210, 390, 3, {
          colors: ['#38bdf8', '#bae6fd', '#ffffff'],
          speed: 170,
          size: 8,
          life: 0.45,
        });
      }
    }

    return {
      id: 'vapor_cool',
      icon: '❄️',
      command: 'QUẠT MÁT!',
      featureName: 'Vapor Chamber',
      featureTag: 'Vapor Chamber • Tản Nhiệt',
      introDuration: 1.2,
      baseDuration: 5.0,
      minDuration: 2.9,
      winPunchlineDur: 1.9,
      losePunchlineDur: 1.75,

      init() {
        heat = 1.0;
        fanAngle = 0;
        fanSpeed = 2;
        lastTiltY = null;
        lastPointerY = null;
        lastPointerX = null;
        prevKeys = { up: false, down: false, space: false };
        pumpBounce = 0;
        introBeeped = false;
      },

      onPointerDown(x, y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        lastPointerX = x;
        lastPointerY = y;
        addCooling(0.13, ctxObj);
        pumpBounce = 1;
        playPop();
      },

      onPointerMove(x, y, isDown, ctxObj) {
        if (ctxObj.state !== 'playing' || !isDown) return;
        if (lastPointerX !== null && lastPointerY !== null) {
          const md = dist(x, y, lastPointerX, lastPointerY);
          if (md > 4) {
            addCooling(md / 520, ctxObj);
          }
        }
        lastPointerX = x;
        lastPointerY = y;
      },

      onPointerUp() {
        lastPointerX = null;
        lastPointerY = null;
      },

      update(dt, ctxObj) {
        const { state, introAge, input } = ctxObj;
        fanAngle += fanSpeed * dt;
        fanSpeed = lerp(fanSpeed, state === 'result' && ctxObj.won ? 14 : 2, Math.min(1, dt * 3));
        pumpBounce = Math.max(0, pumpBounce - dt * 6);

        if (state === 'intro') {
          if (introAge > 0.4 && !introBeeped) {
            introBeeped = true;
            global.S26Audio?.warn?.();
          }
          return;
        }

        if (state === 'result') return;

        // 1. Beta pitch rocking (tiltY change) + shakeDelta
        const curTiltY = input.tiltY || 0;
        if (lastTiltY !== null) {
          const deltaY = Math.abs(curTiltY - lastTiltY);
          if (deltaY > 0.015) {
            addCooling(deltaY * 0.52, ctxObj);
          }
        }
        lastTiltY = curTiltY;

        if ((input.shakeDelta || 0) > 0.04) {
          addCooling(input.shakeDelta * 0.38, ctxObj);
        }

        // 2. Keyboard ↑/↓ (W/S) or Space
        const k = input.keys;
        const freshPress =
          (k.up && !prevKeys.up) ||
          (k.down && !prevKeys.down) ||
          (k.space && !prevKeys.space);
        if (freshPress) {
          addCooling(0.14, ctxObj);
          pumpBounce = 1;
          playPop();
        } else if (k.up || k.down || k.space) {
          addCooling(0.45 * dt, ctxObj);
        }
        prevKeys = {
          up: Boolean(k.up),
          down: Boolean(k.down),
          space: Boolean(k.space),
        };

        // Slight thermal creep only if still hot
        heat = clamp(heat + 0.03 * dt, 0, 1);

        if (heat <= 0.005) {
          heat = 0;
          global.S26Audio?.sparkle?.();
          ctxObj.particles.burst(210, 360, 28, {
            colors: ['#38bdf8', '#7dd3fc', '#ffffff', '#4ade80'],
            speed: 260,
            size: 12,
          });
          ctxObj.finish(true);
        }
      },

      onTimeout(ctxObj) {
        ctxObj.finish(heat <= 0.05);
      },

      draw(ctx, ctxObj) {
        const { w, h, state, introAge, elapsed, won } = ctxObj;
        const t = state === 'intro' ? introAge : elapsed;
        const coolProgress = 1 - heat;
        const tempC = 36 + Math.round(heat * 63);

        // Backdrop shifts from fiery red/orange to icy cyan!
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        if ((state === 'result' && won) || coolProgress > 0.72) {
          bg.addColorStop(0, '#0c4a6e');
          bg.addColorStop(1, '#0284c7');
        } else {
          bg.addColorStop(0, '#450a0a');
          bg.addColorStop(0.55, '#7c2d12');
          bg.addColorStop(1, '#1e1b4b');
        }
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Sam reacting
        const samSprite =
          state === 'result'
            ? won ? 'sam_cool' : 'sam_fail'
            : coolProgress > 0.6 ? 'sam_happy' : 'sam_panic';
        Assets.drawSprite(ctx, samSprite, 74, 678, 200, { anchor: 'feet' });

        // Galaxy S26 with internal copper/icy Vapor Chamber & fan!
        const isCool = (state === 'result' && won) || coolProgress > 0.8;
        drawGalaxyPhone(ctx, w / 2, 355, 208, 300, {
          screenBg: isCool ? '#082f49' : '#1f0b0b',
          borderColor: isCool ? '#38bdf8' : '#f97316',
          glow: isCool,
          drawScreen(sctx, sw, sh) {
            // Copper Vapor Chamber heat pipe loop
            sctx.strokeStyle = isCool ? '#38bdf8' : '#fb923c';
            sctx.lineWidth = 14;
            sctx.lineCap = 'round';
            roundRect(sctx, -sw / 2 + 22, -sh / 2 + 28, sw - 44, sh - 56, 26);
            sctx.stroke();

            // Coolant flow glow
            sctx.strokeStyle = isCool ? '#bae6fd' : '#fde047';
            sctx.lineWidth = 4;
            sctx.setLineDash([12, 10]);
            sctx.lineDashOffset = -t * 95;
            roundRect(sctx, -sw / 2 + 22, -sh / 2 + 28, sw - 44, sh - 56, 26);
            sctx.stroke();
            sctx.setLineDash([]);

            // Spinning cooling fan in middle
            sctx.save();
            sctx.translate(0, 12);
            sctx.rotate(fanAngle);
            sctx.fillStyle = isCool ? '#7dd3fc' : '#f97316';
            for (let b = 0; b < 4; b++) {
              sctx.rotate(Math.PI / 2);
              roundRect(sctx, -7, -42, 14, 34, 7);
              sctx.fill();
            }
            sctx.fillStyle = '#ffffff';
            sctx.beginPath();
            sctx.arc(0, 0, 14, 0, Math.PI * 2);
            sctx.fill();
            sctx.restore();

            // Big temp readout
            sctx.fillStyle = isCool ? '#bae6fd' : '#fecaca';
            sctx.font = '900 26px "Baloo 2", sans-serif';
            sctx.textAlign = 'center';
            sctx.textBaseline = 'middle';
            sctx.fillText(`${tempC}°C ${isCool ? '❄️' : '🔥'}`, 0, -sh / 2 + 54);
          },
        });

        // Steam puffs when hot
        if (heat > 0.35 && !(state === 'result' && won)) {
          ctx.save();
          ctx.font = '28px sans-serif';
          ctx.textAlign = 'center';
          for (let i = 0; i < 3; i++) {
            const sy = 210 - ((t * 55 + i * 38) % 85);
            const sx = 155 + i * 55 + Math.sin(t * 4 + i) * 10;
            ctx.globalAlpha = clamp(heat * 0.8, 0, 0.8);
            ctx.fillText('♨️', sx, sy);
          }
          ctx.restore();
        }

        if (state === 'playing') {
          drawMeterFallback(
            ctx,
            w / 2 - 110,
            126,
            220,
            28,
            coolProgress,
            coolProgress > 0.65 ? '#38bdf8' : '#f97316',
            coolProgress > 0.65 ? '❄️' : '🔥',
            `${tempC}°C`
          );

          drawMotionCueFallback(ctx, 178, 594, 'tilt_fb', elapsed, coolProgress >= 0.98);

          // Tactile ❄️ Pump button
          const sc = 1 + pumpBounce * 0.1;
          ctx.save();
          ctx.translate(314, 594);
          ctx.scale(sc, sc);
          ctx.fillStyle = '#38bdf8';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 4;
          roundRect(ctx, -64, -36, 128, 72, 22);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#082f49';
          ctx.font = '900 30px "Segoe UI Emoji", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('❄️ 👆', 0, 2);
          ctx.restore();
        } else if (state === 'result') {
          drawIconBubble(ctx, 266, 560, won ? '36°C ❄️✨' : '99°C 🔥🥵', {
            bg: won ? '#dcfce7' : '#fee2e2',
            fontSize: 24,
            tailDir: 'none',
          });
          drawFeaturePill(ctx, w, 650, 'Vapor Chamber • Tản Nhiệt', won ? '✦ ❄️' : '💡');
        }
      },
    };
  }

  /* =========================================================
   * 14. S PEN PRECISION — "LÁI BÚT!"
   * Story: Pilot glowing S Pen cursor through gates 1 -> 2 -> 3!
   * Play:  2-axis tilt (tiltX, tiltY) + smooth-follow drag
   *        (NO teleport across barriers on pointerdown) + arrows.
   *        Barrier hit bounces cursor back + badClick(), non-fatal.
   * ========================================================= */
  function createSPenPrecisionGame() {
    const ARENA = { x: 28, y: 146, w: 364, h: 432 };
    const START = { x: 84, y: 520 };
    const GATES = [
      { n: '1', x: 94, y: 240, r: 30 },
      { n: '2', x: 236, y: 205, r: 30 },
      { n: '3', x: 332, y: 492, r: 30 },
    ];
    const BARRIERS = [
      { x: 162, y: 305, w: 24, h: 250 },
      { x: 206, y: 344, w: 94, h: 24 },
    ];
    const CURSOR_R = 13;

    let cursor = { x: START.x, y: START.y };
    let nextGate = 0;
    let pointerActive = false;
    let pointerPos = { x: START.x, y: START.y };
    let hitFlash = 0;
    let trail = [];
    let introTraced = 0;

    function circleRectHit(cx, cy, cr, r) {
      const closestX = clamp(cx, r.x, r.x + r.w);
      const closestY = clamp(cy, r.y, r.y + r.h);
      const dx = cx - closestX;
      const dy = cy - closestY;
      return dx * dx + dy * dy < cr * cr;
    }

    function moveCursorWithCollisions(dx, dy, ctxObj) {
      const totalD = Math.hypot(dx, dy);
      if (totalD < 0.001) return;
      const steps = Math.max(1, Math.ceil(totalD / 5));
      const sx = dx / steps;
      const sy = dy / steps;

      for (let s = 0; s < steps; s++) {
        const prevX = cursor.x;
        const prevY = cursor.y;
        cursor.x = clamp(cursor.x + sx, ARENA.x + CURSOR_R, ARENA.x + ARENA.w - CURSOR_R);
        cursor.y = clamp(cursor.y + sy, ARENA.y + CURSOR_R, ARENA.y + ARENA.h - CURSOR_R);

        for (const b of BARRIERS) {
          if (circleRectHit(cursor.x, cursor.y, CURSOR_R, b)) {
            // Bounce back away from barrier + badClick (non-fatal)
            const cx = clamp(cursor.x, b.x, b.x + b.w);
            const cy = clamp(cursor.y, b.y, b.y + b.h);
            const nx = cursor.x - cx;
            const ny = cursor.y - cy;
            const nLen = Math.hypot(nx, ny) || 1;
            cursor.x = clamp(prevX + (nx / nLen) * 14, ARENA.x + CURSOR_R, ARENA.x + ARENA.w - CURSOR_R);
            cursor.y = clamp(prevY + (ny / nLen) * 14, ARENA.y + CURSOR_R, ARENA.y + ARENA.h - CURSOR_R);
            if (hitFlash <= 0.05) {
              hitFlash = 0.3;
              global.S26Audio?.badClick?.();
              ctxObj.particles.burst(cursor.x, cursor.y, 10, {
                colors: ['#ef4444', '#fde047'],
                speed: 180,
                size: 8,
                life: 0.45,
              });
            }
            return;
          }
        }
      }
    }

    return {
      id: 'spen_precision',
      icon: '✒️',
      command: 'LÁI BÚT!',
      featureName: 'S Pen Chính Xác',
      featureTag: 'S Pen • Lái Không Chạm',
      introDuration: 1.25,
      baseDuration: 5.4,
      minDuration: 2.9,
      winPunchlineDur: 1.9,
      losePunchlineDur: 1.75,

      init() {
        cursor = { x: START.x, y: START.y };
        nextGate = 0;
        pointerActive = false;
        pointerPos = { x: START.x, y: START.y };
        hitFlash = 0;
        trail = [{ x: START.x, y: START.y }];
        introTraced = 0;
      },

      onPointerDown(x, y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        // Smooth-follow target: NEVER teleport cursor directly across barriers!
        pointerActive = true;
        pointerPos = { x, y };
      },

      onPointerMove(x, y, isDown, ctxObj) {
        if (ctxObj.state !== 'playing' || !isDown) return;
        pointerActive = true;
        pointerPos = { x, y };
      },

      onPointerUp() {
        pointerActive = false;
      },

      update(dt, ctxObj) {
        const { state, introAge, input } = ctxObj;
        hitFlash = Math.max(0, hitFlash - dt);

        if (state === 'intro') {
          introTraced = clamp((introAge - 0.2) / 0.9, 0, 1);
          return;
        }
        if (state === 'result') return;

        // 1. Keyboard steering
        const k = input.keys;
        let vx = 0;
        let vy = 0;
        if (k.left) vx -= 275;
        if (k.right) vx += 275;
        if (k.up) vy -= 275;
        if (k.down) vy += 275;

        // 2. Smooth-follow drag (if pointer is down & no keys pressed)
        if (vx === 0 && vy === 0 && pointerActive) {
          const dx = pointerPos.x - cursor.x;
          const dy = pointerPos.y - cursor.y;
          const d = Math.hypot(dx, dy);
          if (d > 4) {
            const followSpeed = Math.min(370, d * 10);
            vx = (dx / d) * followSpeed;
            vy = (dy / d) * followSpeed;
          }
        }

        // 3. 2-Axis Tilt (gamma + beta)
        if (vx === 0 && vy === 0 && input.tiltActive) {
          if (Math.abs(input.tiltX || 0) > 0.08) vx = input.tiltX * 320;
          if (Math.abs(input.tiltY || 0) > 0.08) vy = input.tiltY * 320;
        }

        moveCursorWithCollisions(vx * dt, vy * dt, ctxObj);

        const lastT = trail[trail.length - 1];
        if (!lastT || dist(cursor.x, cursor.y, lastT.x, lastT.y) > 7) {
          trail.push({ x: cursor.x, y: cursor.y });
          if (trail.length > 42) trail.shift();
        }

        // Sequential Gate Check (1 -> 2 -> 3)
        if (nextGate < GATES.length) {
          const g = GATES[nextGate];
          if (dist(cursor.x, cursor.y, g.x, g.y) <= g.r + CURSOR_R * 0.65) {
            nextGate += 1;
            playDing();
            ctxObj.particles.burst(g.x, g.y, 16, {
              colors: ['#4ade80', '#38bdf8', '#fde047'],
              speed: 220,
              size: 10,
            });
            if (nextGate >= GATES.length) {
              global.S26Audio?.sparkle?.();
              ctxObj.finish(true);
            }
          }
        }
      },

      onTimeout(ctxObj) {
        ctxObj.finish(nextGate >= GATES.length);
      },

      draw(ctx, ctxObj) {
        const { w, h, state, introAge, elapsed, won } = ctxObj;
        const t = state === 'intro' ? introAge : elapsed;

        // Sleek dark studio blueprint backdrop
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#0f172a');
        bg.addColorStop(1, '#1e1b4b');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Arena board
        ctx.fillStyle = '#090e21';
        ctx.strokeStyle = hitFlash > 0 ? '#ef4444' : '#38bdf8';
        ctx.lineWidth = 4;
        roundRect(ctx, ARENA.x, ARENA.y, ARENA.w, ARENA.h, 22);
        ctx.fill();
        ctx.stroke();

        // Subtle grid
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.1)';
        ctx.lineWidth = 1.5;
        for (let gx = ARENA.x + 36; gx < ARENA.x + ARENA.w; gx += 36) {
          ctx.beginPath();
          ctx.moveTo(gx, ARENA.y);
          ctx.lineTo(gx, ARENA.y + ARENA.h);
          ctx.stroke();
        }
        for (let gy = ARENA.y + 36; gy < ARENA.y + ARENA.h; gy += 36) {
          ctx.beginPath();
          ctx.moveTo(ARENA.x, gy);
          ctx.lineTo(ARENA.x + ARENA.w, gy);
          ctx.stroke();
        }

        // Dashed guide curve (highlighted in intro!)
        ctx.save();
        ctx.strokeStyle = state === 'intro' ? 'rgba(56, 189, 248, 0.6)' : 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(START.x, START.y);
        ctx.lineTo(GATES[0].x, GATES[0].y);
        ctx.lineTo(GATES[1].x, GATES[1].y);
        ctx.lineTo(340, 230);
        ctx.lineTo(GATES[2].x, GATES[2].y);
        ctx.stroke();
        ctx.restore();

        // Red hazard barriers
        for (const b of BARRIERS) {
          ctx.save();
          ctx.fillStyle = hitFlash > 0 ? '#f87171' : '#dc2626';
          ctx.strokeStyle = '#fecaca';
          ctx.lineWidth = 3;
          roundRect(ctx, b.x, b.y, b.w, b.h, 10);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Sequential Gates 1 -> 2 -> 3
        for (let i = 0; i < GATES.length; i++) {
          const g = GATES[i];
          const passed = i < nextGate;
          const isCurrent = i === nextGate;
          const pulse = isCurrent ? Math.sin(t * 10) * 4 : 0;

          ctx.save();
          ctx.fillStyle = passed
            ? 'rgba(74, 222, 128, 0.3)'
            : isCurrent ? 'rgba(56, 189, 248, 0.35)' : 'rgba(100, 116, 139, 0.25)';
          ctx.strokeStyle = passed ? '#4ade80' : isCurrent ? '#38bdf8' : '#64748b';
          ctx.lineWidth = isCurrent ? 4.5 : 3;
          ctx.beginPath();
          ctx.arc(g.x, g.y, g.r + pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = passed ? '#4ade80' : '#ffffff';
          ctx.font = '900 22px "Baloo 2", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(passed ? '✓' : g.n, g.x, g.y + 1);
          ctx.restore();
        }

        // S Pen trail
        if (trail.length > 1) {
          ctx.save();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 5;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(trail[0].x, trail[0].y);
          for (let i = 1; i < trail.length; i++) ctx.lineTo(trail[i].x, trail[i].y);
          ctx.stroke();
          ctx.restore();
        }

        // S Pen Cursor
        ctx.save();
        ctx.translate(cursor.x, cursor.y);
        ctx.fillStyle = hitFlash > 0 ? '#ef4444' : '#fde047';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, CURSOR_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = '24px "Segoe UI Emoji", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✒️', 6, -12);
        ctx.restore();

        // Sam at bottom left
        const samKey =
          state === 'result'
            ? won ? 'sam_cool' : 'sam_fail'
            : hitFlash > 0 ? 'sam_panic' : 'sam_happy';
        Assets.drawSprite(ctx, samKey, 74, 704, 170, { anchor: 'feet' });

        if (state === 'playing') {
          drawMeterFallback(ctx, 180, 616, 200, 32, nextGate / 3, '#38bdf8', '✒️', `${nextGate} / 3`);
        } else if (state === 'intro' && introTraced > 0.1) {
          drawIconBubble(ctx, 265, 622, '1 ➔ 2 ➔ 3', { bg: '#bae6fd', fontSize: 22, tailDir: 'none' });
        } else if (state === 'result') {
          drawFeaturePill(ctx, w, 650, 'S Pen • Lái Không Chạm', won ? '✦ ✒️' : '💡');
        }
      },
    };
  }

  /* =========================================================
   * 15. WIRELESS POWERSHARE — "ÚP SẠC!"
   * Story: Friend's Galaxy Buds (1%) slide on S26 glass back!
   * Play:  2-axis tilt (tiltX, tiltY), drag, or ←/→/↑/↓ to align
   *        Buds onto center coil ring and hold ~1.05s cumulative!
   * ========================================================= */
  function createPowerShareGame() {
    const COIL_X = 210;
    const COIL_Y = 365;
    const COIL_R = 54;
    const BACK_BOUNDS = { minX: 112, maxX: 308, minY: 220, maxY: 510 };

    let buds = { x: 130, y: 245, vx: 0, vy: 0 };
    let chargeTime = 0;
    let dragging = false;
    let dragOff = { x: 0, y: 0 };
    let aligned = false;
    let slipPhase = 0;
    let tickSoundTimer = 0;
    let introPinged = false;

    return {
      id: 'powershare',
      icon: '🔋',
      command: 'ÚP SẠC!',
      featureName: 'PowerShare',
      featureTag: 'Wireless PowerShare • Chia Sẻ Pin',
      introDuration: 1.25,
      baseDuration: 5.0,
      minDuration: 2.9,
      winPunchlineDur: 1.9,
      losePunchlineDur: 1.75,

      init() {
        const ang = Math.random() * Math.PI * 2;
        buds = {
          x: clamp(COIL_X + Math.cos(ang) * 95, BACK_BOUNDS.minX, BACK_BOUNDS.maxX),
          y: clamp(COIL_Y + Math.sin(ang) * 110, BACK_BOUNDS.minY, BACK_BOUNDS.maxY),
          vx: 0,
          vy: 0,
        };
        chargeTime = 0;
        dragging = false;
        aligned = false;
        slipPhase = Math.random() * 6;
        tickSoundTimer = 0;
        introPinged = false;
      },

      onPointerDown(x, y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        if (dist(x, y, buds.x, buds.y) < 72 || dist(x, y, COIL_X, COIL_Y) < 165) {
          dragging = true;
          if (dist(x, y, buds.x, buds.y) < 58) {
            dragOff = { x: buds.x - x, y: buds.y - y };
          } else {
            dragOff = { x: 0, y: 0 };
            buds.x = clamp(x, BACK_BOUNDS.minX, BACK_BOUNDS.maxX);
            buds.y = clamp(y, BACK_BOUNDS.minY, BACK_BOUNDS.maxY);
          }
          buds.vx = 0;
          buds.vy = 0;
        }
      },

      onPointerMove(x, y, isDown, ctxObj) {
        if (ctxObj.state !== 'playing' || !isDown || !dragging) return;
        buds.x = clamp(x + dragOff.x, BACK_BOUNDS.minX, BACK_BOUNDS.maxX);
        buds.y = clamp(y + dragOff.y, BACK_BOUNDS.minY, BACK_BOUNDS.maxY);
        buds.vx = 0;
        buds.vy = 0;
      },

      onPointerUp() {
        dragging = false;
      },

      update(dt, ctxObj) {
        const { state, introAge, elapsed, input } = ctxObj;

        if (state === 'intro') {
          if (introAge > 0.35 && !introPinged) {
            introPinged = true;
            global.S26Audio?.warn?.();
          }
          return;
        }
        if (state === 'result') return;

        // Movement: Drag > Keyboard > 2-Axis Tilt + gentle glass-back slip
        const k = input.keys;
        if (!dragging) {
          let movedByKey = false;
          if (k.left) { buds.x -= 240 * dt; movedByKey = true; }
          if (k.right) { buds.x += 240 * dt; movedByKey = true; }
          if (k.up) { buds.y -= 240 * dt; movedByKey = true; }
          if (k.down) { buds.y += 240 * dt; movedByKey = true; }

          if (movedByKey) {
            buds.vx = 0;
            buds.vy = 0;
          } else if (input.tiltActive && (Math.abs(input.tiltX || 0) > 0.06 || Math.abs(input.tiltY || 0) > 0.06)) {
            buds.vx += (input.tiltX || 0) * 580 * dt;
            buds.vy += (input.tiltY || 0) * 580 * dt;
          } else {
            // Very gentle glass slip when unheld
            buds.vx += Math.cos(elapsed * 2.2 + slipPhase) * 70 * dt;
            buds.vy += Math.sin(elapsed * 2.7 + slipPhase) * 70 * dt;
          }

          buds.x = clamp(buds.x + buds.vx * dt, BACK_BOUNDS.minX, BACK_BOUNDS.maxX);
          buds.y = clamp(buds.y + buds.vy * dt, BACK_BOUNDS.minY, BACK_BOUNDS.maxY);
          const damp = Math.pow(0.06, dt);
          buds.vx *= damp;
          buds.vy *= damp;
        }

        aligned = dist(buds.x, buds.y, COIL_X, COIL_Y) <= COIL_R;

        if (aligned) {
          chargeTime += dt;
          tickSoundTimer += dt;
          if (tickSoundTimer >= 0.26) {
            tickSoundTimer = 0;
            const prog = clamp(chargeTime / 1.05, 0, 1);
            global.S26Audio?.zap?.(prog);
            ctxObj.particles.burst(COIL_X, COIL_Y, 5, {
              colors: ['#4ade80', '#38bdf8', '#fde047'],
              speed: 140,
              size: 7,
              life: 0.4,
            });
          }
          if (chargeTime >= 1.05) {
            global.S26Audio?.sparkle?.();
            ctxObj.particles.burst(COIL_X, COIL_Y, 26, {
              colors: ['#4ade80', '#38bdf8', '#fde047', '#ffffff'],
              speed: 250,
              size: 11,
            });
            ctxObj.finish(true);
          }
        } else {
          tickSoundTimer = 0.15;
        }
      },

      onTimeout(ctxObj) {
        ctxObj.finish(chargeTime >= 1.0);
      },

      draw(ctx, ctxObj) {
        const { w, h, state, introAge, elapsed, won } = ctxObj;
        const t = state === 'intro' ? introAge : elapsed;
        const progress = clamp(chargeTime / 1.05, 0, 1);

        // Backdrop
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#0f172a');
        bg.addColorStop(0.55, '#1e293b');
        bg.addColorStop(1, '#090e21');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // S26 Back Face (face-down for Wireless PowerShare!)
        ctx.save();
        ctx.translate(COIL_X, COIL_Y);
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = aligned || (state === 'result' && won) ? '#4ade80' : '#38bdf8';
        ctx.lineWidth = 4.5;
        roundRect(ctx, -124, -186, 248, 372, 28);
        ctx.fill();
        ctx.stroke();

        // Triple camera bump top-left
        ctx.fillStyle = '#0f172a';
        roundRect(ctx, -104, -166, 56, 118, 16);
        ctx.fill();
        for (let c = 0; c < 3; c++) {
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(-76, -142 + c * 35, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Center wireless coil ring
        ctx.strokeStyle = aligned ? 'rgba(74, 222, 128, 0.85)' : 'rgba(56, 189, 248, 0.5)';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, COIL_R, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Hold progress ring around coil
        drawHoldRingFallback(ctx, COIL_X, COIL_Y, COIL_R + 12, progress, aligned, '');

        // Galaxy Buds case
        const bx = state === 'result' && won ? COIL_X : buds.x;
        const by = state === 'result' && won ? COIL_Y : buds.y;
        ctx.save();
        ctx.translate(bx, by);
        ctx.fillStyle = aligned || (state === 'result' && won) ? '#dcfce7' : '#f8fafc';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4;
        roundRect(ctx, -38, -34, 76, 68, 20);
        ctx.fill();
        ctx.stroke();
        ctx.font = '28px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText((state === 'result' && won) || progress >= 1 ? '🎧🔋' : '🎧🪫', 0, -2);
        ctx.fillStyle = aligned ? '#15803d' : '#dc2626';
        ctx.font = '900 13px "Baloo 2", sans-serif';
        ctx.fillText(`${Math.max(1, Math.round(progress * 100))}%`, 0, 20);
        ctx.restore();

        // Sam at bottom left
        const samKey =
          state === 'result'
            ? won ? 'sam_cool' : 'sam_fail'
            : aligned ? 'sam_happy' : 'sam_panic';
        Assets.drawSprite(ctx, samKey, 74, 688, 176, { anchor: 'feet' });

        if (state === 'playing') {
          drawMeterFallback(ctx, 180, 608, 204, 30, progress, '#4ade80', '⚡', `${Math.round(progress * 100)}%`);
        } else if (state === 'intro') {
          drawIconBubble(ctx, 265, 595, '🎧 🪫 1%!', { bg: '#fee2e2', fontSize: 22, tailDir: 'none' });
        } else if (state === 'result') {
          drawIconBubble(ctx, 265, 588, won ? '🎧 100% ⚡' : '🪫 1% 😢', {
            bg: won ? '#dcfce7' : '#fee2e2',
            fontSize: 22,
            tailDir: 'none',
          });
          drawFeaturePill(ctx, w, 650, 'Wireless PowerShare • Chia Sẻ Pin', won ? '✦ 🔋' : '💡');
        }
      },
    };
  }

  /* =========================================================
   * 16. KNOX VAULT — "GIỮ YÊN!"
   * Story: Malware eye (👾 👁️) snoops around S26!
   * Play:  Hold pointer inside generous calm ring (ignoring 1-2px
   *        jitter) OR hold Space, while keeping shakeEnergy < 0.35
   *        and frame-to-frame tilt delta low (no gamma ≈ 0° needed!).
   * ========================================================= */
  function createKnoxVaultGame() {
    const RING_X = 210;
    const RING_Y = 408;
    const RING_R = 88;

    let charge = 0;
    let holding = false;
    let isSteady = true;
    let pointerInside = false;
    let lastPX = null;
    let lastPY = null;
    let prevTiltX = null;
    let prevTiltY = null;
    let eyeAngle = 0;
    let introAlerted = false;
    let pointerFast = false;

    return {
      id: 'knox_vault',
      icon: '🔐',
      command: 'GIỮ YÊN!',
      featureName: 'Knox Vault',
      featureTag: 'Knox Vault • Bảo Mật Tuyệt Đối',
      introDuration: 1.2,
      baseDuration: 5.0,
      minDuration: 2.9,
      winPunchlineDur: 1.9,
      losePunchlineDur: 1.75,

      init() {
        charge = 0;
        holding = false;
        isSteady = true;
        pointerInside = false;
        lastPX = null;
        lastPY = null;
        prevTiltX = null;
        prevTiltY = null;
        eyeAngle = 0;
        introAlerted = false;
        pointerFast = false;
      },

      onPointerDown(x, y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        pointerInside = dist(x, y, RING_X, RING_Y) <= RING_R;
        lastPX = x;
        lastPY = y;
        pointerFast = false;
      },

      onPointerMove(x, y, isDown, ctxObj) {
        if (ctxObj.state !== 'playing' || !isDown) {
          pointerInside = false;
          return;
        }
        pointerInside = dist(x, y, RING_X, RING_Y) <= RING_R;
        if (lastPX !== null && lastPY !== null) {
          const d = dist(x, y, lastPX, lastPY);
          // Ignore 1-3px natural hand/mouse jitter; flag only rapid motion
          pointerFast = d > 16;
        }
        lastPX = x;
        lastPY = y;
      },

      onPointerUp() {
        pointerInside = false;
        lastPX = null;
        lastPY = null;
        pointerFast = false;
      },

      update(dt, ctxObj) {
        const { state, introAge, input } = ctxObj;
        eyeAngle += dt * 2.4;

        if (state === 'intro') {
          if (introAge > 0.42 && !introAlerted) {
            introAlerted = true;
            global.S26Audio?.warn?.();
          }
          return;
        }
        if (state === 'result') return;

        // Check pointer inside generous calm ring OR Space hold
        const pointerHolding = input.pointerDown && (pointerInside || dist(input.x, input.y, RING_X, RING_Y) <= RING_R);
        holding = Boolean(input.keys.space || pointerHolding);

        // Motion-Delta Hold-Still check (does NOT require gamma ≈ 0°)
        const curTX = input.tiltX || 0;
        const curTY = input.tiltY || 0;
        let tiltDelta = 0;
        if (prevTiltX !== null && prevTiltY !== null) {
          tiltDelta = Math.abs(curTX - prevTiltX) + Math.abs(curTY - prevTiltY);
        }
        prevTiltX = curTX;
        prevTiltY = curTY;

        const shakeEnergy = input.shakeEnergy || 0;
        isSteady = shakeEnergy < 0.35 && tiltDelta < 0.14 && !pointerFast;
        pointerFast = false;

        if (holding && isSteady) {
          charge = clamp(charge + dt / 1.48, 0, 1);
          if (Math.random() < dt * 8) {
            ctxObj.particles.burst(RING_X, RING_Y, 2, {
              colors: ['#38bdf8', '#4ade80', '#fde047'],
              speed: 120,
              size: 7,
              life: 0.4,
            });
          }
          if (charge >= 1) {
            global.S26Audio?.sparkle?.();
            ctxObj.particles.burst(210, 220, 26, {
              colors: ['#38bdf8', '#4ade80', '#fde047', '#ffffff'],
              speed: 260,
              size: 11,
            });
            ctxObj.finish(true);
          }
        } else if (holding && !isSteady) {
          charge = Math.max(0, charge - dt * 0.28);
        } else {
          charge = Math.max(0, charge - dt * 0.1);
        }
      },

      onTimeout(ctxObj) {
        ctxObj.finish(charge >= 0.96);
      },

      draw(ctx, ctxObj) {
        const { w, h, state, introAge, elapsed, won } = ctxObj;
        const t = state === 'intro' ? introAge : elapsed;

        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#090e21');
        bg.addColorStop(0.6, '#1e1b4b');
        bg.addColorStop(1, '#020617');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Snooping Malware eye sweeping around top
        const spyX = w / 2 + Math.sin(eyeAngle) * 118;
        const spyY = 195 + Math.cos(eyeAngle * 1.5) * 16;

        if (!(state === 'result' && won)) {
          ctx.save();
          ctx.fillStyle = !isSteady && holding ? 'rgba(239, 68, 68, 0.25)' : 'rgba(244, 63, 94, 0.14)';
          ctx.beginPath();
          ctx.moveTo(spyX, spyY);
          ctx.lineTo(spyX - 75, 430);
          ctx.lineTo(spyX + 75, 430);
          ctx.closePath();
          ctx.fill();

          ctx.font = '44px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('👾 👁️', spyX, spyY);
          ctx.restore();
        } else {
          drawIconBubble(ctx, w / 2, 200, '🛡️ 💥👾', { bg: '#dcfce7', fontSize: 28 });
        }

        // Calm ring + Knox Vault core
        ctx.save();
        ctx.fillStyle = holding && isSteady ? 'rgba(56, 189, 248, 0.2)' : 'rgba(15, 23, 42, 0.85)';
        ctx.beginPath();
        ctx.arc(RING_X, RING_Y, RING_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        drawHoldRingFallback(ctx, RING_X, RING_Y, RING_R, charge, holding && isSteady, '');

        // Knox Lock icon inside ring
        ctx.save();
        ctx.translate(RING_X, RING_Y);
        ctx.font = '48px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(charge >= 1 || (state === 'result' && won) ? '🛡️' : '🔐', 0, -10);
        ctx.fillStyle = holding && !isSteady ? '#f87171' : '#bae6fd';
        ctx.font = '900 16px "Baloo 2", sans-serif';
        ctx.fillText(`${Math.round(charge * 100)}%`, 0, 32);
        ctx.restore();

        // Sam peeking quietly
        const samKey =
          state === 'result'
            ? won ? 'sam_cool' : 'sam_fail'
            : holding && !isSteady ? 'sam_panic' : 'sam_happy';
        Assets.drawSprite(ctx, samKey, 74, 695, 180, { anchor: 'feet' });

        if (state === 'playing') {
          drawMotionCueFallback(ctx, 272, 575, 'hold_still', elapsed, holding && isSteady);
          if (holding && !isSteady) {
            drawIconBubble(ctx, w / 2, 290, '🤫 ❗', { bg: '#fee2e2', fontSize: 24, tailDir: 'none' });
          }
        } else if (state === 'intro' && introAge > 0.42) {
          drawIconBubble(ctx, w / 2, 282, '👾 👀!', { bg: '#fef08a', fontSize: 24 });
        } else if (state === 'result') {
          drawFeaturePill(ctx, w, 650, 'Knox Vault • Bảo Mật Tuyệt Đối', won ? '✦ 🔐' : '💡');
        }
      },
    };
  }

  /* =========================================================
   * 17. BIXBY AGENTIC — "CHIA VIỆC!"
   * Story: 3 chaotic request cards (☕, 🚕, 📅) flicked to matching
   *        docks (⬅, ⬆, ➡)!
   * Play:  Tilt flicks with neutral hysteresis, edge-triggered
   *        ←/→/↑ keys, multi-direction swipe, or dock tap.
   *        Wrong dock -> badClick() + immediate finish(false).
   * ========================================================= */
  function createBixbyAgenticGame() {
    const DOCKS = {
      left: { dir: 'left', arrow: '⬅', icon: '☕', x: 64, y: 405, color: '#f59e0b' },
      up: { dir: 'up', arrow: '⬆', icon: '🚕', x: 210, y: 205, color: '#eab308' },
      right: { dir: 'right', arrow: '➡', icon: '📅', x: 356, y: 405, color: '#38bdf8' },
    };

    let cards = [];
    let cardIdx = 0;
    let flyingCards = [];
    let tiltArmed = false;
    let prevKeys = { left: false, right: false, up: false };
    let swipeStart = null;
    let wrongDir = null;
    let introPopped = false;

    function dispatch(dir, ctxObj) {
      if (ctxObj.state !== 'playing' || cardIdx >= cards.length) return;
      const card = cards[cardIdx];
      const dock = DOCKS[dir];
      if (!dock) return;

      if (dir === card.dir) {
        flyingCards.push({
          icon: card.icon,
          x: 210,
          y: 412,
          tx: dock.x,
          ty: dock.y,
          age: 0,
        });
        cardIdx += 1;
        playDing();
        ctxObj.particles.burst(dock.x, dock.y, 14, {
          colors: ['#4ade80', '#38bdf8', '#fde047'],
          speed: 200,
          size: 9,
        });
        if (cardIdx >= cards.length) {
          global.S26Audio?.sparkle?.();
          ctxObj.finish(true);
        }
      } else {
        wrongDir = dir;
        global.S26Audio?.badClick?.();
        ctxObj.particles.burst(dock.x, dock.y, 14, {
          colors: ['#ef4444', '#f97316'],
          speed: 200,
          size: 9,
        });
        ctxObj.finish(false);
      }
    }

    return {
      id: 'bixby_agentic',
      icon: '🤖',
      command: 'CHIA VIỆC!',
      featureName: 'Bixby Agentic',
      featureTag: 'Bixby Agentic • Đa Tác Vụ',
      introDuration: 1.2,
      baseDuration: 5.2,
      minDuration: 2.9,
      winPunchlineDur: 1.9,
      losePunchlineDur: 1.75,

      init() {
        cards = shuffle([
          { dir: 'left', icon: '☕' },
          { dir: 'up', icon: '🚕' },
          { dir: 'right', icon: '📅' },
        ]);
        cardIdx = 0;
        flyingCards = [];
        tiltArmed = false;
        prevKeys = { left: false, right: false, up: false };
        swipeStart = null;
        wrongDir = null;
        introPopped = false;
      },

      onPointerDown(x, y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        // Direct dock tap?
        for (const key of ['left', 'up', 'right']) {
          const d = DOCKS[key];
          if (dist(x, y, d.x, d.y) <= 56) {
            dispatch(key, ctxObj);
            return;
          }
        }
        swipeStart = { x, y };
      },

      onPointerMove(x, y, isDown, ctxObj) {
        if (ctxObj.state !== 'playing' || !isDown || !swipeStart) return;
        const dx = x - swipeStart.x;
        const dy = y - swipeStart.y;
        if (Math.hypot(dx, dy) >= 42) {
          swipeStart = null;
          if (dy < -24 && Math.abs(dy) >= Math.abs(dx)) dispatch('up', ctxObj);
          else if (dx < -24 && Math.abs(dx) > Math.abs(dy)) dispatch('left', ctxObj);
          else if (dx > 24 && Math.abs(dx) > Math.abs(dy)) dispatch('right', ctxObj);
        }
      },

      onPointerUp(x, y, ctxObj) {
        if (ctxObj.state === 'playing' && swipeStart) {
          const dx = x - swipeStart.x;
          const dy = y - swipeStart.y;
          if (Math.hypot(dx, dy) >= 34) {
            if (dy < -20 && Math.abs(dy) >= Math.abs(dx)) dispatch('up', ctxObj);
            else if (dx < -20 && Math.abs(dx) > Math.abs(dy)) dispatch('left', ctxObj);
            else if (dx > 20 && Math.abs(dx) > Math.abs(dy)) dispatch('right', ctxObj);
          }
        }
        swipeStart = null;
      },

      update(dt, ctxObj) {
        const { state, introAge, input } = ctxObj;

        for (let i = flyingCards.length - 1; i >= 0; i--) {
          flyingCards[i].age += dt * 4.5;
          if (flyingCards[i].age >= 1) flyingCards.splice(i, 1);
        }

        if (state === 'intro') {
          if (introAge > 0.35 && !introPopped) {
            introPopped = true;
            global.S26Audio?.warn?.();
          }
          // Arm only if neutral
          tiltArmed = Math.abs(input.tiltX || 0) < 0.25 && (input.tiltY || 0) > -0.2;
          return;
        }
        if (state === 'result') return;

        // 1. Edge-triggered keys ← / → / ↑
        const k = input.keys;
        if (k.left && !prevKeys.left) dispatch('left', ctxObj);
        else if (k.right && !prevKeys.right) dispatch('right', ctxObj);
        else if (k.up && !prevKeys.up) dispatch('up', ctxObj);

        prevKeys = {
          left: Boolean(k.left),
          right: Boolean(k.right),
          up: Boolean(k.up),
        };

        if (ctxObj.state !== 'playing') return;

        // 2. Multi-Axis Tilt Flicks with Neutral Hysteresis
        const tx = input.tiltX || 0;
        const ty = input.tiltY || 0;
        if (!tiltArmed) {
          if (Math.abs(tx) < 0.25 && ty > -0.2) {
            tiltArmed = true;
          }
        } else {
          if (tx < -0.55) {
            tiltArmed = false;
            dispatch('left', ctxObj);
          } else if (tx > 0.55) {
            tiltArmed = false;
            dispatch('right', ctxObj);
          } else if (ty < -0.45) {
            tiltArmed = false;
            dispatch('up', ctxObj);
          }
        }
      },

      onTimeout(ctxObj) {
        ctxObj.finish(cardIdx >= cards.length);
      },

      draw(ctx, ctxObj) {
        const { w, h, state, introAge, elapsed, won } = ctxObj;
        const t = state === 'intro' ? introAge : elapsed;

        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#1e1b4b');
        bg.addColorStop(0.55, '#312e81');
        bg.addColorStop(1, '#0f172a');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // 3 Matching Docks (⬅ ☕, ⬆ 🚕, ➡ 📅)
        for (const key of ['left', 'up', 'right']) {
          const d = DOCKS[key];
          const isWrong = state === 'result' && !won && wrongDir === key;
          const isDone = cards.some((c, idx) => idx < cardIdx && c.dir === key);

          ctx.save();
          ctx.translate(d.x, d.y);
          ctx.fillStyle = isWrong
            ? '#ef4444'
            : isDone ? '#22c55e' : 'rgba(15, 23, 42, 0.9)';
          ctx.strokeStyle = isWrong ? '#fecaca' : isDone ? '#86efac' : d.color;
          ctx.lineWidth = 4;
          roundRect(ctx, -44, -44, 88, 88, 22);
          ctx.fill();
          ctx.stroke();

          ctx.font = '28px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(d.icon, 0, -10);

          ctx.fillStyle = '#ffffff';
          ctx.font = '900 18px "Baloo 2", sans-serif';
          ctx.fillText(isDone ? '✓' : d.arrow, 0, 22);
          ctx.restore();
        }

        // Flying card animation
        for (const fc of flyingCards) {
          const fx = lerp(fc.x, fc.tx, fc.age);
          const fy = lerp(fc.y, fc.ty, fc.age);
          ctx.save();
          ctx.translate(fx, fy);
          ctx.scale(1 - fc.age * 0.3, 1 - fc.age * 0.3);
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 3.5;
          roundRect(ctx, -38, -38, 76, 76, 18);
          ctx.fill();
          ctx.stroke();
          ctx.font = '34px "Segoe UI Emoji", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(fc.icon, 0, 2);
          ctx.restore();
        }

        // Active center card stack
        if (cardIdx < cards.length && !(state === 'result' && !won)) {
          const remaining = cards.length - cardIdx;
          if (remaining > 1) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
            roundRect(ctx, 210 - 50, 412 - 46, 100, 100, 22);
            ctx.fill();
          }

          const activeCard = cards[cardIdx];
          const bounce = Math.sin(t * 9) * 4;
          ctx.save();
          ctx.translate(210, 412 + bounce);
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 4.5;
          roundRect(ctx, -56, -56, 112, 112, 24);
          ctx.fill();
          ctx.stroke();

          ctx.font = '50px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(activeCard.icon, 0, -4);

          ctx.fillStyle = '#6366f1';
          ctx.font = '900 13px "Baloo 2", sans-serif';
          ctx.fillText(`🤖 ${cardIdx + 1}/3`, 0, 38);
          ctx.restore();
        }

        // Sam at bottom left
        const samKey =
          state === 'result'
            ? won ? 'sam_cool' : 'sam_fail'
            : cardIdx >= 2 ? 'sam_happy' : 'sam_panic';
        Assets.drawSprite(ctx, samKey, 74, 695, 178, { anchor: 'feet' });

        if (state === 'playing') {
          drawMotionCueFallback(ctx, 268, 575, 'swipe_dirs', elapsed, cardIdx >= 3);
        } else if (state === 'intro' && introAge > 0.35) {
          drawIconBubble(ctx, 265, 575, '☕🚕📅!', { bg: '#fef08a', fontSize: 22, tailDir: 'none' });
        } else if (state === 'result') {
          drawIconBubble(ctx, 265, 575, won ? '🤖 ✓✓✓' : '💥 ✕', {
            bg: won ? '#dcfce7' : '#fee2e2',
            fontSize: 24,
            tailDir: 'none',
          });
          drawFeaturePill(ctx, w, 650, 'Bixby Agentic • Đa Tác Vụ', won ? '✦ 🤖' : '💡');
        }
      },
    };
  }

  global.S26Microgames = global.S26Microgames || [];
  global.S26Microgames.push(
    createIp68WaterGame,
    createArmorDropGame,
    createVaporCoolGame,
    createSPenPrecisionGame,
    createPowerShareGame,
    createKnoxVaultGame,
    createBixbyAgenticGame
  );
})(window);
