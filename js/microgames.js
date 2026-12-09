/* =========================================================
 * S26 PANIC! × SAM — 6 Visual-First Microgames
 * Silent "Dumb Ways to Die" animated story intros + Sam sprites!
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

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function dist(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
  }

  /* =========================================================
   * 1. PRIVACY DISPLAY — "NÉ!" (Sam in the Elevator)
   * Intro: Elevator doors close -> Sam smiles at secret icon ->
   *        Orange coworker peeks in with 👀! -> Sam panics!
   * Play:  Tilt/shake/drag OPPOSITE peeking coworker.
   * Win:   Sam clicks Privacy Display 🛡️ -> BOTH coworkers peek
   *        simultaneously and see pitch-black side cones (❓❓)!
   * ========================================================= */
  function createPrivacyGame() {
    const secretIcons = [
      { top: '🤫', main: '💰 📈', sub: '+50%' },
      { top: '🤫', main: '❤️ 💌', sub: 'VIP' },
      { top: '🤫', main: '🏖️ ✈️', sub: 'OFF' },
    ];
    let secret = secretIcons[0];
    let phoneLean = 0;
    let targetLean = 0;
    let danger = 0;
    let peeks = [];
    let activePeekSide = 0;
    let leftPeekAmt = 0;
    let rightPeekAmt = 0;
    let dragStartX = null;
    let dragBaseLean = 0;
    let pointerDownSide = 0;
    let lastWarnIndex = -1;
    let privacyTriggered = false;
    let introBellDone = false;
    let introPeekWarnDone = false;

    return {
      id: 'privacy',
      icon: '👀',
      command: 'NÉ!',
      featureName: 'Privacy Display',
      featureTag: 'Privacy Display • Galaxy S26 Ultra',
      isSurvival: true,
      introDuration: 1.35,
      baseDuration: 5.2,
      winPunchlineDur: 2.5,
      losePunchlineDur: 1.9,

      init(ctxObj) {
        secret = pick(secretIcons);
        phoneLean = 0;
        targetLean = 0;
        danger = 0;
        activePeekSide = 0;
        leftPeekAmt = 0;
        rightPeekAmt = 0;
        dragStartX = null;
        pointerDownSide = 0;
        lastWarnIndex = -1;
        privacyTriggered = false;
        introBellDone = false;
        introPeekWarnDone = false;

        const firstSide = Math.random() < 0.5 ? -1 : 1;
        const dur = ctxObj.duration;
        peeks = [
          { start: 0.72, end: dur * 0.42, side: firstSide },
          { start: dur * 0.48, end: dur * 0.72, side: -firstSide },
          { start: dur * 0.77, end: dur - 0.12, side: firstSide },
        ];
      },

      onPointerDown(x, y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        dragStartX = x;
        dragBaseLean = targetLean;
        if (y > 470) {
          pointerDownSide = x < ctxObj.w / 2 ? -1 : 1;
          targetLean = pointerDownSide;
          global.S26Audio.whoosh();
        }
      },

      onPointerMove(x, _y, isDown, ctxObj) {
        if (ctxObj.state !== 'playing' || !isDown || dragStartX === null) return;
        const dx = x - dragStartX;
        if (Math.abs(dx) > 8) {
          pointerDownSide = 0;
          targetLean = clamp(dragBaseLean + dx / 80, -1, 1);
        }
      },

      onPointerUp() {
        dragStartX = null;
        pointerDownSide = 0;
      },

      update(dt, ctxObj) {
        const { state, introAge, elapsed, input, won, resultAge } = ctxObj;

        // Silent Dumb Ways to Die Animated Story Intro!
        if (state === 'intro') {
          if (introAge > 0.15 && !introBellDone) {
            introBellDone = true;
            global.S26Audio.tap();
          }
          if (introAge > 0.58) {
            if (!introPeekWarnDone) {
              introPeekWarnDone = true;
              global.S26Audio.warn();
            }
            const firstSide = peeks[0].side;
            if (firstSide === -1) leftPeekAmt = lerp(leftPeekAmt, 0.92, Math.min(1, dt * 11));
            else rightPeekAmt = lerp(rightPeekAmt, 0.92, Math.min(1, dt * 11));
          }
          return;
        }

        // Result punchline cutscene!
        if (state === 'result') {
          if (won) {
            phoneLean = lerp(phoneLean, 0, Math.min(1, dt * 9));
            if (resultAge > 0.42 && !privacyTriggered) {
              privacyTriggered = true;
              global.S26Audio.sparkle();
              ctxObj.particles.burst(210, 445, 28, {
                colors: ['#38bdf8', '#818cf8', '#e879f9', '#ffffff'],
                speed: 260,
                size: 12,
              });
            }
            // BOTH coworkers rush in simultaneously from left & right!
            const bothIn = resultAge > 0.62 ? 1.05 : 0;
            leftPeekAmt = lerp(leftPeekAmt, bothIn, Math.min(1, dt * 10));
            rightPeekAmt = lerp(rightPeekAmt, bothIn, Math.min(1, dt * 10));
          } else {
            leftPeekAmt = lerp(leftPeekAmt, activePeekSide === -1 ? 1.15 : 0, Math.min(1, dt * 8));
            rightPeekAmt = lerp(rightPeekAmt, activePeekSide === 1 ? 1.15 : 0, Math.min(1, dt * 8));
            if (resultAge < 0.25 && Math.random() < 0.3) {
              ctxObj.particles.burst(210, 290, 2, {
                shape: 'text',
                text: Math.random() < 0.5 ? '💰' : '😂',
                size: 24,
                speed: 170,
                gravity: 110,
              });
            }
          }
          return;
        }

        // Playing controls (Gyroscope/Tilt + Keyboard + Drag/Tap)
        if (input.keys.left) targetLean = -1;
        else if (input.keys.right) targetLean = 1;
        else if (Math.abs(input.tiltX) > 0.14 && dragStartX === null && pointerDownSide === 0) {
          targetLean = clamp(input.tiltX * 1.45, -1, 1);
        } else if (dragStartX === null && pointerDownSide === 0 && !input.tiltActive) {
          targetLean = lerp(targetLean, 0, Math.min(1, dt * 2.2));
        }

        phoneLean = lerp(phoneLean, targetLean, Math.min(1, dt * 13));

        activePeekSide = 0;
        let peekIdx = -1;
        for (let i = 0; i < peeks.length; i++) {
          const p = peeks[i];
          if (elapsed >= p.start && elapsed <= p.end) {
            activePeekSide = p.side;
            peekIdx = i;
            break;
          }
        }

        if (peekIdx !== -1 && peekIdx !== lastWarnIndex) {
          lastWarnIndex = peekIdx;
          global.S26Audio.warn();
        }

        leftPeekAmt = lerp(leftPeekAmt, activePeekSide === -1 ? 1 : 0.02, Math.min(1, dt * 11));
        rightPeekAmt = lerp(rightPeekAmt, activePeekSide === 1 ? 1 : 0.02, Math.min(1, dt * 11));

        if (activePeekSide !== 0) {
          const leaningAway = activePeekSide === -1 ? phoneLean > 0.3 : phoneLean < -0.3;
          if (leaningAway) {
            danger = Math.max(0, danger - dt * 1.45);
          } else {
            const sincePeek = elapsed - peeks[peekIdx].start;
            if (sincePeek > 0.65) {
              danger += dt * (0.58 + (ctxObj.speed - 1) * 0.24);
              if (danger >= 1) {
                danger = 1;
                ctxObj.finish(false);
              }
            }
          }
        } else {
          danger = Math.max(0, danger - dt * 0.9);
        }
      },

      onTimeout(ctxObj) {
        ctxObj.finish(true);
      },

      draw(ctx, ctxObj) {
        const { w, h, state, introAge, elapsed, won, resultAge } = ctxObj;
        const t = state === 'intro' ? introAge : elapsed;
        const privacyOn = state === 'result' && won && resultAge > 0.42;

        // 1. HD 2D Painted Elevator Scene Plate!
        if (!Assets.drawBackdrop(ctx, 'bg_elevator', w, h)) {
          ctx.fillStyle = '#bfdbfe';
          ctx.fillRect(0, 0, w, h);
        }

        // Intro sliding elevator doors closing quickly (0.0s -> 0.42s)
        if (state === 'intro' && introAge < 0.42) {
          const closeProg = 1 - introAge / 0.42;
          const gap = closeProg * (w * 0.48);
          ctx.fillStyle = '#94a3b8';
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 4;
          ctx.fillRect(0, 0, gap, h);
          ctx.strokeRect(0, 0, gap, h);
          ctx.fillRect(w - gap, 0, gap, h);
          ctx.strokeRect(w - gap, 0, gap, h);
        }

        // 2. SAM standing in center of the elevator!
        const samX = w / 2 + phoneLean * 28;
        const samFeetY = 562;
        let samSprite = 'sam_happy';
        if (state === 'intro') {
          samSprite = introAge > 0.62 ? 'sam_panic' : 'sam_happy';
        } else if (state === 'result') {
          samSprite = won ? (privacyOn ? 'sam_cool' : 'sam_happy') : 'sam_fail';
        } else if (danger > 0.25 || activePeekSide !== 0) {
          samSprite = 'sam_panic';
        }
        const samBob = Math.sin(t * 7) * 3;
        Assets.drawSprite(ctx, samSprite, samX, samFeetY + samBob, 336, {
          rot: phoneLean * 0.12,
          anchor: 'feet',
        });

        // 3. Forefront Galaxy S26 swinging strongly away from peeker!
        const phoneX = w / 2 + phoneLean * 86;
        const phoneY = 468 - Math.abs(phoneLean) * 8;
        const phoneRot = phoneLean * 0.44;

        // Privacy Display dual blackout side cones on Win punchline!
        if (privacyOn) {
          ctx.save();
          const leftCone = ctx.createLinearGradient(phoneX - 42, phoneY, 0, phoneY - 70);
          leftCone.addColorStop(0, 'rgba(7, 11, 26, 0.92)');
          leftCone.addColorStop(1, 'rgba(7, 11, 26, 0.18)');
          ctx.fillStyle = leftCone;
          ctx.beginPath();
          ctx.moveTo(phoneX - 42, phoneY - 64);
          ctx.lineTo(0, 175);
          ctx.lineTo(0, 560);
          ctx.lineTo(phoneX - 42, phoneY + 64);
          ctx.closePath();
          ctx.fill();

          const rightCone = ctx.createLinearGradient(phoneX + 42, phoneY, w, phoneY - 70);
          rightCone.addColorStop(0, 'rgba(7, 11, 26, 0.92)');
          rightCone.addColorStop(1, 'rgba(7, 11, 26, 0.18)');
          ctx.fillStyle = rightCone;
          ctx.beginPath();
          ctx.moveTo(phoneX + 42, phoneY - 64);
          ctx.lineTo(w, 175);
          ctx.lineTo(w, 560);
          ctx.lineTo(phoneX + 42, phoneY + 64);
          ctx.closePath();
          ctx.fill();

          // Dark lock icons inside side-angle cones
          ctx.font = '26px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🔒', 92, 415);
          ctx.fillText('🔒', w - 92, 415);
          ctx.restore();
        }

        drawGalaxyPhone(ctx, phoneX, phoneY, 112, 166, {
          rot: phoneRot,
          screenBg: privacyOn ? '#0c1638' : '#f8fafc',
          borderColor: privacyOn ? '#38bdf8' : '#475569',
          glow: privacyOn,
          drawScreen(sctx, sw, sh) {
            // Pictorial secret screen (ZERO long sentences!)
            sctx.fillStyle = privacyOn ? '#0ea5e9' : '#2563eb';
            sctx.fillRect(-sw / 2, -sh / 2, sw, 24);
            sctx.fillStyle = '#ffffff';
            sctx.font = '900 11px sans-serif';
            sctx.textAlign = 'center';
            sctx.textBaseline = 'middle';
            sctx.fillText(privacyOn ? '🛡️ ON' : secret.top, 0, -sh / 2 + 13);

            // Big visual secret icon bubble
            sctx.fillStyle = privacyOn ? 'rgba(56,189,248,0.22)' : '#dbeafe';
            roundRect(sctx, -sw / 2 + 8, -sh / 2 + 34, sw - 16, 66, 12);
            sctx.fill();
            sctx.font = '26px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
            sctx.fillText(secret.main, 0, -sh / 2 + 58);
            sctx.fillStyle = privacyOn ? '#7dd3fc' : '#1d4ed8';
            sctx.font = '900 13px "Baloo 2", sans-serif';
            sctx.fillText(secret.sub, 0, -sh / 2 + 86);

            // Bottom Privacy Shield toggle icon
            const py = sh / 2 - 30;
            sctx.fillStyle = privacyOn ? '#38bdf8' : '#e2e8f0';
            roundRect(sctx, -sw / 2 + 12, py, sw - 24, 22, 999);
            sctx.fill();
            sctx.fillStyle = privacyOn ? '#082f49' : '#64748b';
            sctx.font = '900 11px sans-serif';
            sctx.fillText(privacyOn ? '✦ 🛡️' : '👁️', 0, py + 12);
          },
        });

        // 4. Nosy Coworkers (Approved Forge Sprites!) peeking from Left & Right!
        const lx = lerp(-105, 68, leftPeekAmt);
        if (leftPeekAmt > 0.05) {
          Assets.drawSprite(ctx, 'peeker_orange', lx, 540, 290, {
            rot: leftPeekAmt * 0.24,
            anchor: 'feet',
          });
        }
        const rx = lerp(w + 105, w - 68, rightPeekAmt);
        if (rightPeekAmt > 0.05) {
          Assets.drawSprite(ctx, 'peeker_pink', rx, 540, 286, {
            rot: -rightPeekAmt * 0.24,
            anchor: 'feet',
          });
        }

        // Intro visual peek alert!
        if (state === 'intro' && introAge > 0.6) {
          const firstSide = peeks[0].side;
          drawIconBubble(ctx, firstSide === -1 ? 94 : w - 94, 232, '👀!', {
            bg: '#fef08a',
            fontSize: 28,
            scale: 0.95 + Math.sin(introAge * 24) * 0.1,
          });
          ctx.save();
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 4;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.moveTo(firstSide === -1 ? 105 : w - 105, 345);
          ctx.lineTo(phoneX, phoneY - 12);
          ctx.stroke();
          ctx.restore();
        }

        // 5. Playing visual-only cues
        if (state === 'playing') {
          if (activePeekSide !== 0) {
            const safe = activePeekSide === -1 ? phoneLean > 0.34 : phoneLean < -0.34;
            if (!safe) {
              ctx.save();
              ctx.strokeStyle = '#ef4444';
              ctx.lineWidth = 4;
              ctx.setLineDash([8, 6]);
              ctx.beginPath();
              ctx.moveTo(activePeekSide === -1 ? lx + 35 : rx - 35, 345);
              ctx.lineTo(phoneX, phoneY - 12);
              ctx.stroke();
              ctx.restore();
            }
            // Visual phone-tilt + arrow pill (ZERO words!)
            drawTiltCue(ctx, w / 2, 578, -activePeekSide, elapsed, safe);
          }

          // Pure visual 👀 danger gauge
          if (danger > 0.04) {
            const mw = 176;
            const mx = w / 2 - mw / 2;
            const my = 128;
            ctx.fillStyle = 'rgba(15,23,42,0.88)';
            roundRect(ctx, mx, my, mw, 26, 999);
            ctx.fill();
            ctx.fillStyle = danger > 0.65 ? '#ef4444' : '#f59e0b';
            roundRect(ctx, mx + 3, my + 3, (mw - 6) * danger, 20, 999);
            ctx.fill();
            ctx.font = '15px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('👀', mx - 16, my + 14);
          }

          // Clean tactile arrow pads (no text!)
          const drawArrowPad = (bx, sym, active) => {
            ctx.save();
            ctx.fillStyle = active ? '#38bdf8' : 'rgba(255, 255, 255, 0.92)';
            ctx.strokeStyle = INK;
            ctx.lineWidth = 4;
            roundRect(ctx, bx, 622, 166, 56, 18);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = active ? '#082f49' : INK;
            ctx.font = '900 30px "Be Vietnam Pro", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(sym, bx + 83, 651);
            ctx.restore();
          };
          drawArrowPad(24, '⬅', phoneLean < -0.34);
          drawArrowPad(w - 190, '➡', phoneLean > 0.34);
        }

        // 6. Pure Visual Win / Lose Punchlines!
        if (state === 'result') {
          if (won) {
            if (!privacyOn) {
              drawIconBubble(ctx, w / 2, 232, '👆 🛡️', {
                bg: '#bae6fd',
                fontSize: 28,
                scale: 1 + Math.sin(resultAge * 25) * 0.1,
              });
            } else {
              if (resultAge > 0.72) {
                drawIconBubble(ctx, 84, 240, '❓❓', { bg: '#ffffff', fontSize: 24 });
                drawIconBubble(ctx, w - 84, 240, '❓❓', { bg: '#ffffff', fontSize: 24 });
              }
              drawFeaturePill(ctx, w, 636, 'Privacy Display • Galaxy S26 Ultra', '✦ 🛡️');
            }
          } else {
            const spX = activePeekSide === -1 ? 105 : w - 105;
            drawIconBubble(ctx, spX, 236, '📢 💰😂', {
              bg: '#fee2e2',
              fontSize: 24,
            });
            drawFeaturePill(ctx, w, 636, 'Privacy Display • Galaxy S26 Ultra', '💡');
          }
        }
      },
    };
  }

  /* =========================================================
   * 2. HORIZON LOCK — "GIỮ THẲNG!" (Sam on Rollercoaster)
   * Intro: Coaster plunges -> phone tilts wildly -> Sam panics!
   * Play:  Balance gyro dot into center 🔒 zone.
   * Win:   Outer S26 spins 360° while Sam stays flat & cool!
   * ========================================================= */
  function createHorizonGame() {
    let cursor = 0;
    let lockProgress = 0;
    let dragX = null;
    let spinAngle = 0;
    let seed = 0;

    return {
      id: 'horizon',
      icon: '⚖️',
      command: 'GIỮ THẲNG!',
      featureName: 'Horizon Lock',
      featureTag: 'Horizon Lock 360° • Super Steady',
      introDuration: 1.15,
      baseDuration: 4.9,
      winPunchlineDur: 2.05,
      losePunchlineDur: 1.75,

      init() {
        cursor = (Math.random() < 0.5 ? -1 : 1) * 0.45;
        lockProgress = 0;
        dragX = null;
        spinAngle = 0;
        seed = Math.random() * 10;
      },

      onPointerDown(x, _y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        dragX = x;
      },

      onPointerMove(x, _y, isDown, ctxObj) {
        if (ctxObj.state !== 'playing' || !isDown || dragX === null) return;
        const dx = x - dragX;
        dragX = x;
        cursor = clamp(cursor + dx / 130, -1, 1);
      },

      onPointerUp() {
        dragX = null;
      },

      update(dt, ctxObj) {
        const { state, elapsed, input, won } = ctxObj;
        if (state === 'intro') return;

        if (state === 'result') {
          spinAngle += dt * (won ? Math.PI * 2.3 : 5.0);
          return;
        }

        const push =
          Math.sin(elapsed * 3.8 + seed) * 1.12 +
          Math.cos(elapsed * 6.4 + seed * 2) * 0.52;
        cursor += push * (0.85 + (ctxObj.speed - 1) * 0.25) * dt;

        if (input.keys.left) cursor -= 2.7 * dt;
        if (input.keys.right) cursor += 2.7 * dt;
        if (Math.abs(input.tiltX) > 0.08 && dragX === null) {
          cursor += input.tiltX * 3.2 * dt;
        }
        cursor = clamp(cursor, -1, 1);

        if (Math.abs(cursor) < 0.29) {
          lockProgress += dt * 0.6;
          if (lockProgress >= 1) {
            lockProgress = 1;
            global.S26Audio.shutter();
            global.S26Audio.sparkle();
            ctxObj.particles.burst(210, 355, 24, {
              colors: ['#38bdf8', '#4ade80', '#fde047'],
              speed: 240,
            });
            ctxObj.finish(true);
          }
        } else {
          lockProgress = Math.max(0, lockProgress - dt * 0.14);
        }
      },

      onTimeout(ctxObj) {
        ctxObj.finish(lockProgress >= 0.72);
      },

      draw(ctx, ctxObj) {
        const { w, h, state, introAge, elapsed, won } = ctxObj;
        const t = state === 'intro' ? introAge : elapsed;

        // Vivid sky & rollercoaster backdrop
        const sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, '#0284c7');
        sky.addColorStop(0.55, '#7dd3fc');
        sky.addColorStop(1, '#fef08a');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        // Speed clouds
        ctx.fillStyle = 'rgba(255,255,255,0.82)';
        for (let i = 0; i < 4; i++) {
          const cx = ((t * 110 + i * 135) % (w + 120)) - 60;
          const cy = 140 + (i % 2) * 76;
          ctx.beginPath();
          ctx.arc(cx, cy, 24, 0, Math.PI * 2);
          ctx.arc(cx + 22, cy - 8, 28, 0, Math.PI * 2);
          ctx.arc(cx + 46, cy, 22, 0, Math.PI * 2);
          ctx.fill();
        }

        // Rollercoaster track waves
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 10;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 18) {
          const ry = 486 + Math.sin(x * 0.022 + t * 6.5) * 52;
          if (x === 0) ctx.moveTo(x, ry);
          else ctx.lineTo(x, ry);
        }
        ctx.stroke();

        // Intro dramatic plunge wobble!
        let outerRot = 0;
        if (state === 'intro') {
          outerRot = introAge < 0.4 ? 0 : Math.sin((introAge - 0.4) * 10) * 0.65;
        } else if (state === 'result') {
          outerRot = won ? spinAngle : Math.sin(elapsed * 14) * 0.72;
        } else {
          outerRot = cursor * 0.72 + Math.sin(elapsed * 7) * 0.11;
        }
        const innerCounterRot = state === 'result' && won ? -outerRot : 0;

        // Horizontal Galaxy S26 filming Sam!
        drawGalaxyPhone(ctx, w / 2, 355, 294, 182, {
          rot: outerRot,
          screenBg: '#0ea5e9',
          borderColor: state === 'result' && won ? '#4ade80' : '#38bdf8',
          glow: (state === 'result' && won) || (state === 'playing' && Math.abs(cursor) < 0.29),
          drawScreen(sctx, sw, sh) {
            sctx.save();
            sctx.rotate(innerCounterRot);

            sctx.fillStyle = '#7dd3fc';
            sctx.fillRect(-sw, -sh, sw * 2, sh);
            sctx.fillStyle = '#4ade80';
            sctx.fillRect(-sw, 6, sw * 2, sh);
            sctx.strokeStyle = 'rgba(255,255,255,0.8)';
            sctx.lineWidth = 2;
            sctx.setLineDash([6, 6]);
            sctx.beginPath();
            sctx.moveTo(-sw, 6);
            sctx.lineTo(sw, 6);
            sctx.stroke();
            sctx.setLineDash([]);

            const samKey =
              state === 'intro'
                ? introAge > 0.45 ? 'sam_panic' : 'sam_happy'
                : state === 'result'
                  ? won ? 'sam_cool' : 'sam_fail'
                  : Math.abs(cursor) < 0.29 ? 'sam_happy' : 'sam_panic';

            Assets.drawSprite(sctx, samKey, 0, 82, 168, { anchor: 'feet', shadow: false });
            sctx.restore();

            // Minimal REC / LOCK icon badge
            sctx.fillStyle = state === 'result' && won ? '#22c55e' : '#ef4444';
            sctx.beginPath();
            sctx.arc(-sw / 2 + 18, -sh / 2 + 18, 6, 0, Math.PI * 2);
            sctx.fill();
            sctx.fillStyle = '#ffffff';
            sctx.font = '900 12px "Be Vietnam Pro", sans-serif';
            sctx.textAlign = 'left';
            sctx.fillText(state === 'result' && won ? '🔒 360°' : '● REC', -sw / 2 + 28, -sh / 2 + 22);
          },
        });

        // Intro visual shock bubble
        if (state === 'intro' && introAge > 0.45) {
          drawIconBubble(ctx, w / 2, 200, '🎢 💫!', { bg: '#fef08a', fontSize: 26 });
        }

        // Playing visual balance rail (ZERO instruction text!)
        if (state === 'playing') {
          const inZone = Math.abs(cursor) < 0.29;
          // Lock progress bar with 🔒 icon
          ctx.fillStyle = 'rgba(15,23,42,0.88)';
          roundRect(ctx, w / 2 - 95, 510, 190, 26, 999);
          ctx.fill();
          ctx.fillStyle = inZone ? '#4ade80' : '#38bdf8';
          roundRect(ctx, w / 2 - 91, 514, 182 * lockProgress, 18, 999);
          ctx.fill();
          ctx.font = '15px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(inZone ? '🔒' : '🔓', w / 2 - 112, 523);

          // Tactile slider track
          const railX = 42;
          const railW = w - 84;
          const railY = 574;
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 4;
          roundRect(ctx, railX, railY, railW, 48, 24);
          ctx.fill();
          ctx.stroke();

          const zoneW = railW * 0.29;
          ctx.fillStyle = inZone ? 'rgba(74, 222, 128, 0.58)' : 'rgba(56, 189, 248, 0.35)';
          roundRect(ctx, w / 2 - zoneW / 2, railY + 4, zoneW, 40, 16);
          ctx.fill();

          const knobX = w / 2 + cursor * (railW / 2 - 24);
          ctx.fillStyle = inZone ? '#4ade80' : '#fde047';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(knobX, railY + 24, 21, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = INK;
          ctx.font = '900 18px sans-serif';
          ctx.fillText('⇄', knobX, railY + 25);
        } else if (state === 'result') {
          if (!won) {
            drawIconBubble(ctx, w / 2, 522, '😵‍💫 💫', { bg: '#fee2e2', fontSize: 30, tailDir: 'none' });
          } else {
            drawIconBubble(ctx, w / 2, 522, '🔄 360° ✨', { bg: '#dcfce7', fontSize: 26, tailDir: 'none' });
          }
          drawFeaturePill(ctx, w, 632, 'Horizon Lock 360° • Galaxy S26', won ? '✦ ⚖️' : '💡');
        }
      },
    };
  }

  /* =========================================================
   * 3. NOW NUDGE — "CHỌN!" (Sam's Pure Icon Chat Dilemma)
   * Intro: Chat buzzes with iconic visual prompt (🏔️📸? or
   *        🍖 19:00? + red 📅 19:00 👔!) -> AI star lights 3 pills!
   * ========================================================= */
  function createNowNudgeGame() {
    const scenarios = [
      {
        avatar: 'peeker_pink',
        askIcons: '🏔️ 📸 ❓',
        clueIcons: '🖼️ 🏔️ × 24',
        options: [
          { icon: '🏔️ 📸', good: true },
          { icon: '🤡 🤳', good: false },
          { icon: '💸 🔥', good: false },
        ],
      },
      {
        avatar: 'peeker_pink',
        askIcons: '🍖 19:00 ❓',
        clueIcons: '📅 19:00 👔❗',
        options: [
          { icon: '📅 20:15 ❤️', good: true },
          { icon: '👔 💢', good: false },
          { icon: '😴 💤', good: false },
        ],
      },
      {
        avatar: 'peeker_orange',
        askIcons: '📊 📄 ❗',
        clueIcons: '📁 📊 PDF',
        options: [
          { icon: '📊 📄', good: true },
          { icon: '🎮 🕹️', good: false },
          { icon: '🎤 🎶', good: false },
        ],
      },
    ];

    let sc = scenarios[0];
    let chosen = null;
    let boxes = [];
    let pinged = false;

    return {
      id: 'nownudge',
      icon: '💬',
      command: 'CHỌN!',
      featureName: 'Now Nudge',
      featureTag: 'Now Nudge • Galaxy AI',
      introDuration: 1.2,
      baseDuration: 5.0,
      winPunchlineDur: 1.85,
      losePunchlineDur: 1.75,

      init() {
        sc = pick(scenarios);
        chosen = null;
        pinged = false;
        const shuffled = shuffle(sc.options);
        boxes = shuffled.map((opt, idx) => ({
          x: 34,
          y: 454 + idx * 72,
          w: 352,
          h: 58,
          opt,
        }));
      },

      onPointerDown(x, y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        for (const b of boxes) {
          if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
            chosen = b.opt;
            if (b.opt.good) {
              global.S26Audio.sparkle();
              ctxObj.particles.burst(x, y, 24, {
                colors: ['#38bdf8', '#a78bfa', '#4ade80', '#fde047'],
              });
              ctxObj.finish(true);
            } else {
              global.S26Audio.badClick();
              ctxObj.finish(false);
            }
            return;
          }
        }
      },

      update(_dt, ctxObj) {
        if (ctxObj.state === 'intro' && ctxObj.introAge > 0.25 && !pinged) {
          pinged = true;
          global.S26Audio.warn();
        }
      },

      onTimeout(ctxObj) {
        ctxObj.finish(false);
      },

      draw(ctx, ctxObj) {
        const { w, h, state, introAge, elapsed, won } = ctxObj;
        const t = state === 'intro' ? introAge : elapsed;

        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#eef2ff');
        bg.addColorStop(1, '#c7d2fe');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Sender animated portrait + incoming iconic request bubble!
        const popIn = state === 'intro' ? clamp((introAge - 0.15) / 0.25, 0, 1) : 1;
        ctx.save();
        ctx.beginPath();
        ctx.arc(68, 178, 36, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.clip();
        Assets.drawSprite(ctx, sc.avatar, 68, 276, 154, { anchor: 'feet', shadow: false });
        ctx.restore();

        if (popIn > 0.05) {
          ctx.save();
          ctx.translate(245, 178);
          ctx.scale(0.85 + 0.15 * popIn, 0.85 + 0.15 * popIn);
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 4;
          roundRect(ctx, -126, -38, 252, 76, 22);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = INK;
          ctx.font = '900 32px "Baloo 2", "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(sc.askIcons, 0, 3);
          ctx.restore();
        }

        // Visual context clue card (flashes in during intro!)
        const clueIn = state === 'intro' ? clamp((introAge - 0.5) / 0.25, 0, 1) : 1;
        if (clueIn > 0.05) {
          ctx.save();
          ctx.globalAlpha = clueIn;
          ctx.fillStyle = '#fef08a';
          ctx.strokeStyle = '#ca8a04';
          ctx.lineWidth = 3.5;
          roundRect(ctx, 56, 240, w - 112, 52, 16);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#713f12';
          ctx.font = '900 24px "Baloo 2", "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(sc.clueIcons, w / 2, 267);
          ctx.restore();
        }

        // Sent reply bubble on Result
        if (chosen) {
          ctx.fillStyle = won ? '#2563eb' : '#ef4444';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 3.5;
          roundRect(ctx, 130, 314, 256, 54, 18);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 28px "Baloo 2", "Segoe UI Emoji", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(chosen.icon, 258, 342);

          drawIconBubble(ctx, 135, 412, won ? '😍 👍 ❤️' : '💢 😱 ❗', {
            bg: won ? '#dcfce7' : '#fee2e2',
            fontSize: 26,
            tailDir: 'none',
          });
        }

        // Playing / Intro Now Nudge AI Dock
        if (state === 'playing' || (state === 'intro' && introAge > 0.72)) {
          const dockAlpha = state === 'intro' ? clamp((introAge - 0.72) / 0.28, 0, 1) : 1;
          ctx.save();
          ctx.globalAlpha = dockAlpha;

          // Sam peeking enthusiastically right above dock!
          Assets.drawSprite(ctx, state === 'intro' ? 'sam_happy' : 'sam_panic', 72, 460, 146, {
            anchor: 'feet',
            shadow: false,
          });

          ctx.fillStyle = '#1e1b4b';
          roundRect(ctx, 20, 412, w - 40, 272, 24);
          ctx.fill();

          drawSparkle(ctx, 48, 434, 10, '#38bdf8', t * 4);
          ctx.fillStyle = '#bae6fd';
          ctx.font = '800 12px "Be Vietnam Pro", sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText('NOW NUDGE', 64, 435);

          for (let i = 0; i < boxes.length; i++) {
            const b = boxes[i];
            const bounce = Math.sin(t * 6 + i * 1.4) * 2.5;
            ctx.save();
            ctx.translate(0, bounce);
            const grad = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
            grad.addColorStop(0, '#ffffff');
            grad.addColorStop(1, '#e0f2fe');
            ctx.fillStyle = grad;
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 3.5;
            roundRect(ctx, b.x, b.y, b.w, b.h, 16);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = INK;
            ctx.font = '900 28px "Baloo 2", "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(b.opt.icon, b.x + b.w / 2, b.y + b.h / 2 + 2);
            ctx.restore();
          }
          ctx.restore();
        }

        if (state === 'result') {
          Assets.drawSprite(ctx, won ? 'sam_cool' : 'sam_fail', w / 2, 610, 240, { anchor: 'feet' });
          drawFeaturePill(ctx, w, 650, 'Now Nudge • Galaxy AI', won ? '✦ 💬' : '💡');
        }
      },
    };
  }

  /* =========================================================
   * 4. CIRCLE TO SEARCH — "KHOANH!" (Sam's Street Look)
   * Intro: Friend points with 🔍 [emoji], rainbow demo ring traces!
   * Play:  Freehand draw a circle around the matching item.
   * ========================================================= */
  function createCircleGame() {
    const allItems = [
      { id: 'shoe', emoji: '👟', color: '#fde047' },
      { id: 'bag', emoji: '👜', color: '#f9a8d4' },
      { id: 'shades', emoji: '🕶️', color: '#a5f3fc' },
      { id: 'dog', emoji: '🐶', color: '#fed7aa' },
      { id: 'boba', emoji: '🧋', color: '#e9d5ff' },
      { id: 'headphones', emoji: '🎧', color: '#bbf7d0' },
    ];

    let items = [];
    let target = null;
    let stroke = [];
    let drawing = false;
    let circledItem = null;

    function evaluateStroke(ctxObj) {
      if (stroke.length < 6) {
        stroke = [];
        return;
      }
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      let pathLen = 0;
      for (let i = 0; i < stroke.length; i++) {
        const p = stroke[i];
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
        if (i > 0) pathLen += dist(p.x, p.y, stroke[i - 1].x, stroke[i - 1].y);
      }

      if (pathLen < 90 || maxX - minX < 26 || maxY - minY < 26) {
        stroke = [];
        return;
      }

      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;
      let best = null;
      let bestD = Infinity;
      for (const it of items) {
        const inside =
          it.x >= minX - 24 && it.x <= maxX + 24 &&
          it.y >= minY - 24 && it.y <= maxY + 24;
        const d = dist(it.x, it.y, cx, cy);
        if (inside && d < bestD) {
          bestD = d;
          best = it;
        }
      }

      if (!best) {
        global.S26Audio.tap();
        stroke = [];
        return;
      }

      circledItem = best;
      if (best.id === target.id) {
        global.S26Audio.sparkle();
        ctxObj.particles.burst(best.x, best.y, 26, {
          colors: ['#38bdf8', '#818cf8', '#f472b6', '#fde047'],
          speed: 250,
        });
        ctxObj.finish(true);
      } else {
        global.S26Audio.badClick();
        ctxObj.finish(false);
      }
    }

    return {
      id: 'circle',
      icon: '⭕',
      command: 'KHOANH!',
      featureName: 'Circle to Search',
      featureTag: 'Circle to Search • Galaxy AI',
      introDuration: 1.15,
      baseDuration: 5.2,
      winPunchlineDur: 1.85,
      losePunchlineDur: 1.75,

      init() {
        const chosen4 = shuffle(allItems).slice(0, 4);
        const slots = [
          { x: 112, y: 315 },
          { x: 308, y: 315 },
          { x: 112, y: 500 },
          { x: 308, y: 500 },
        ];
        items = chosen4.map((it, i) => ({
          ...it,
          x: slots[i].x + (Math.random() - 0.5) * 24,
          y: slots[i].y + (Math.random() - 0.5) * 24,
          r: 48,
        }));
        target = pick(items);
        stroke = [];
        drawing = false;
        circledItem = null;
      },

      onPointerDown(x, y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        drawing = true;
        stroke = [{ x, y }];
      },

      onPointerMove(x, y, isDown, ctxObj) {
        if (!drawing || !isDown || ctxObj.state !== 'playing') return;
        const last = stroke[stroke.length - 1];
        if (!last || dist(x, y, last.x, last.y) > 6) {
          stroke.push({ x, y });
        }
      },

      onPointerUp(_x, _y, ctxObj) {
        if (!drawing || ctxObj.state !== 'playing') return;
        drawing = false;
        evaluateStroke(ctxObj);
      },

      update() {},

      onTimeout(ctxObj) {
        if (drawing && stroke.length > 6) {
          drawing = false;
          evaluateStroke(ctxObj);
          if (ctxObj.state === 'result') return;
        }
        ctxObj.finish(false);
      },

      draw(ctx, ctxObj) {
        const { w, h, state, introAge, elapsed, won } = ctxObj;
        const t = state === 'intro' ? introAge : elapsed;

        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#fff7ed');
        bg.addColorStop(1, '#fed7aa');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Pure visual 🔍 Target pill (ZERO sentences!)
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3.5;
        roundRect(ctx, w / 2 - 84, 120, 168, 58, 999);
        ctx.fill();
        ctx.stroke();

        ctx.font = '32px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`🔍  ${target.emoji}`, w / 2, 151);

        // Photo card
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4;
        roundRect(ctx, 24, 198, w - 48, 405, 24);
        ctx.fill();
        ctx.stroke();

        // 4 Street objects
        for (const it of items) {
          const bob = Math.sin(t * 3.5 + it.x) * 4;
          ctx.save();
          ctx.translate(it.x, it.y + bob);

          ctx.fillStyle = it.color;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(0, 0, it.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.font = '48px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(it.emoji, 0, 4);

          if (state === 'result' && won && it.id === target.id) {
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.arc(0, 0, it.r + 12 + Math.sin(t * 14) * 3, 0, Math.PI * 2);
            ctx.stroke();
            drawSparkle(ctx, it.r + 8, -it.r + 4, 15, '#fde047', t * 5);
          }
          if (state === 'result' && !won && circledItem && it.id === circledItem.id) {
            ctx.font = '900 44px sans-serif';
            ctx.fillStyle = '#ef4444';
            ctx.fillText('✕', 0, 4);
          }
          ctx.restore();
        }

        // Intro visual circling hand demo (explains gesture silently!)
        if (state === 'intro' || (state === 'playing' && stroke.length === 0 && elapsed < 1.2)) {
          const prog = state === 'intro' ? clamp((introAge - 0.35) / 0.75, 0, 1) : clamp(elapsed / 0.9, 0, 1);
          if (prog > 0) {
            const ang = prog * Math.PI * 2;
            ctx.save();
            ctx.strokeStyle = 'rgba(99, 102, 241, 0.5)';
            ctx.lineWidth = 5;
            ctx.setLineDash([7, 7]);
            ctx.beginPath();
            ctx.arc(target.x, target.y, 60, -Math.PI / 2, -Math.PI / 2 + ang);
            ctx.stroke();
            ctx.restore();
            ctx.font = '26px sans-serif';
            ctx.fillText('👆', target.x + Math.cos(-Math.PI / 2 + ang) * 60, target.y + Math.sin(-Math.PI / 2 + ang) * 60);
          }
        }

        // Player's glowing rainbow Galaxy AI stroke
        if (stroke.length > 1) {
          ctx.save();
          const grad = ctx.createLinearGradient(40, 200, w - 40, 600);
          grad.addColorStop(0, '#38bdf8');
          grad.addColorStop(0.5, '#818cf8');
          grad.addColorStop(1, '#ec4899');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 9;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.shadowColor = '#818cf8';
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.moveTo(stroke[0].x, stroke[0].y);
          for (let i = 1; i < stroke.length; i++) ctx.lineTo(stroke[i].x, stroke[i].y);
          ctx.stroke();
          ctx.restore();
        }

        // Sam reacting in bottom corner!
        const samKey =
          state === 'result' ? (won ? 'sam_cool' : 'sam_fail') : 'sam_happy';
        Assets.drawSprite(ctx, samKey, 76, 686, 175, { anchor: 'feet' });

        if (state === 'result') {
          drawIconBubble(ctx, 260, 622, won ? `✓ ${target.emoji} 😍` : (circledItem ? `✕ ${circledItem.emoji} 😅` : '⏱ 💔'), {
            bg: won ? '#dcfce7' : '#fee2e2',
            fontSize: 26,
            tailDir: 'none',
          });
          drawFeaturePill(ctx, w, 682, 'Circle to Search • Galaxy AI', won ? '✦ ⭕' : '💡');
        }
      },
    };
  }

  /* =========================================================
   * 5. PHOTO ASSIST — "XÓA!" (Sam's Painted 2D Beach Selfie)
   * Intro: Camera flash -> Sam poses on beach -> Photobombers
   *        suddenly leap/drop into frame -> Sam panics!
   * Play:  Tap photobombers (avoid tapping Sam!).
   * ========================================================= */
  function createEraserGame() {
    let intruders = [];
    let erasedSam = false;
    let likes = 12;
    let introFlashed = false;
    let introDropSound = false;

    return {
      id: 'eraser',
      icon: '✨',
      command: 'XÓA!',
      featureName: 'Photo Assist',
      featureTag: 'Photo Assist • Sửa Tạo Sinh',
      introDuration: 1.25,
      baseDuration: 4.8,
      winPunchlineDur: 1.9,
      losePunchlineDur: 1.85,

      init() {
        erasedSam = false;
        likes = 12;
        introFlashed = false;
        introDropSound = false;
        const pool = [
          { x: 96, y: 468, r: 52, kind: 'uncle' },
          { x: 326, y: 472, r: 46, kind: 'trash' },
          { x: 318, y: 248, r: 42, kind: 'bird' },
          { x: 100, y: 256, r: 42, kind: 'cone' },
        ];
        intruders = shuffle(pool)
          .slice(0, 3)
          .map((it) => ({ ...it, alive: true, pop: 1 }));
      },

      onPointerDown(x, y, ctxObj) {
        if (ctxObj.state !== 'playing') return;

        for (const it of intruders) {
          if (!it.alive) continue;
          if (dist(x, y, it.x, it.y) <= it.r + 14) {
            it.alive = false;
            global.S26Audio.erase();
            ctxObj.particles.burst(it.x, it.y, 22, {
              colors: ['#38bdf8', '#a78bfa', '#e879f9', '#ffffff'],
              speed: 220,
              size: 11,
            });
            if (intruders.every((k) => !k.alive)) {
              global.S26Audio.sparkle();
              ctxObj.finish(true);
            }
            return;
          }
        }

        // Did they accidentally tap Sam in the center?
        if (dist(x, y, 210, 445) < 58) {
          erasedSam = true;
          global.S26Audio.badClick();
          ctxObj.particles.burst(210, 420, 18, {
            colors: ['#ef4444', '#fde047', '#ffffff'],
          });
          ctxObj.finish(false);
        }
      },

      update(dt, ctxObj) {
        if (ctxObj.state === 'intro') {
          if (ctxObj.introAge > 0.12 && !introFlashed) {
            introFlashed = true;
            global.S26Audio.shutter();
          }
          if (ctxObj.introAge > 0.5 && !introDropSound) {
            introDropSound = true;
            global.S26Audio.warn();
          }
          return;
        }

        for (const it of intruders) {
          if (!it.alive && it.pop > 0) {
            it.pop = Math.max(0, it.pop - dt * 6.5);
          }
        }
        if (ctxObj.state === 'result' && ctxObj.won) {
          likes = Math.min(999, Math.round(likes + dt * 950));
        }
      },

      onTimeout(ctxObj) {
        ctxObj.finish(intruders.every((k) => !k.alive));
      },

      draw(ctx, ctxObj) {
        const { w, h, state, introAge, elapsed, won } = ctxObj;
        const t = state === 'intro' ? introAge : elapsed;

        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, w, h);

        // Painted 2D Beach inside crisp photo frame!
        const fx = 22;
        const fy = 122;
        const fw = w - 44;
        const fh = 478;

        ctx.save();
        roundRect(ctx, fx, fy, fw, fh, 24);
        ctx.clip();

        if (!Assets.drawBackdrop(ctx, 'bg_beach', fw, fh, { x: fx, y: fy })) {
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(fx, fy, fw, fh);
        }

        // Photobombers dropping/sliding in during intro (0.48s -> 0.95s)!
        const dropProg = state === 'intro' ? clamp((introAge - 0.48) / 0.42, 0, 1) : 1;
        if (dropProg > 0) {
          for (const it of intruders) {
            if (it.pop <= 0.02) continue;
            const dropY = lerp(it.y - 260, it.y, 1 - Math.pow(1 - dropProg, 3));
            ctx.save();
            ctx.translate(it.x, dropY);
            ctx.scale(it.pop, it.pop);

            if (state === 'playing' && it.alive) {
              ctx.strokeStyle = '#ef4444';
              ctx.lineWidth = 3.5;
              ctx.setLineDash([7, 5]);
              ctx.beginPath();
              ctx.arc(0, 0, it.r + 4 + Math.sin(t * 10) * 3, 0, Math.PI * 2);
              ctx.stroke();
              ctx.setLineDash([]);
            }

            if (it.kind === 'uncle') {
              Assets.drawSprite(ctx, 'peeker_orange', 0, 74, 175, { anchor: 'feet' });
            } else if (it.kind === 'trash') {
              ctx.font = '56px "Segoe UI Emoji", sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('🗑️', 0, 0);
            } else if (it.kind === 'bird') {
              ctx.font = '54px "Segoe UI Emoji", sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('🐦', 0, Math.sin(t * 12) * 5);
            } else {
              ctx.font = '52px "Segoe UI Emoji", sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('🚧', 0, 0);
            }
            ctx.restore();
          }
        }

        // Center SAM selfie!
        if (!erasedSam) {
          const samKey =
            state === 'intro'
              ? introAge > 0.65 ? 'sam_panic' : 'sam_happy'
              : state === 'result'
                ? won ? 'sam_cool' : 'sam_fail'
                : 'sam_happy';
          Assets.drawSprite(ctx, samKey, 210, 566, 265, { anchor: 'feet' });
        } else {
          // Hilariously erased Sam!
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 4;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.arc(210, 440, 54, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          drawIconBubble(ctx, 210, 355, '❓ 😱', { bg: '#fee2e2', fontSize: 28 });
        }

        // Camera flash during intro!
        if (state === 'intro' && introAge > 0.1 && introAge < 0.36) {
          ctx.fillStyle = `rgba(255,255,255,${1 - (introAge - 0.1) / 0.26})`;
          ctx.fillRect(fx, fy, fw, fh);
        }

        // Win likes explosion!
        if (state === 'result' && won) {
          drawComicBurst(ctx, 326, 206, 54, 38, 10, '#fde047', INK, t * 1.4);
          ctx.fillStyle = '#e11d48';
          ctx.font = '900 18px "Baloo 2", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`❤️ ${likes}+`, 326, 207);
        }

        ctx.restore();

        // Crisp photo frame border
        ctx.strokeStyle = state === 'result' && won ? '#38bdf8' : '#ffffff';
        ctx.lineWidth = 4;
        roundRect(ctx, fx, fy, fw, fh, 24);
        ctx.stroke();

        // Minimal visual indicator bar below photo
        if (state === 'playing') {
          const rem = intruders.filter((k) => k.alive).length;
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 3;
          roundRect(ctx, w / 2 - 96, 616, 192, 46, 999);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 20px "Baloo 2", "Segoe UI Emoji", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`✨ × ${rem}   👆`, w / 2, 640);
        } else if (state === 'result') {
          drawFeaturePill(ctx, w, 642, 'Photo Assist • Galaxy AI', won ? '✦ ✨' : '💡');
        }
      },
    };
  }

  /* =========================================================
   * 6. SUPER FAST CHARGING 3.0 — "SẠC 65W!" (Sam at Airport)
   * Intro: Plane revs outside -> Sam panics at flashing 🪫 1%!
   * Play:  Pick ⚡ 65W plug (not 🐢 5W!) -> Rapid tap ⚡ to 85%!
   * ========================================================= */
  function createChargeGame() {
    let phase = 'pick';
    let battery = 1;
    let cables = [];
    let pickedWrong = null;
    let planeX = 95;
    let boltPulse = 0;
    let introWarned = false;

    return {
      id: 'charge',
      icon: '⚡',
      command: 'SẠC 65W!',
      featureName: 'Sạc Siêu Nhanh 3.0',
      featureTag: 'Sạc Siêu Nhanh 3.0 (65W)',
      introDuration: 1.2,
      baseDuration: 5.4,
      winPunchlineDur: 1.9,
      losePunchlineDur: 1.85,

      init() {
        phase = 'pick';
        battery = 1;
        pickedWrong = null;
        planeX = 95;
        boltPulse = 0;
        introWarned = false;

        const opts = shuffle([
          { kind: 'fast', label: '⚡', sub: '65W', color: '#38bdf8' },
          { kind: 'slow', label: '🐢', sub: '5W', color: '#94a3b8' },
          { kind: 'aux', label: '🎧', sub: '3.5', color: '#f472b6' },
        ]);
        cables = opts.map((o, i) => ({
          ...o,
          x: 24 + i * 128,
          y: 554,
          w: 116,
          h: 108,
        }));
      },

      onPointerDown(x, y, ctxObj) {
        if (ctxObj.state !== 'playing') return;

        if (phase === 'pick') {
          for (const c of cables) {
            if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) {
              if (c.kind === 'fast') {
                phase = 'charge';
                battery = 14;
                boltPulse = 1;
                global.S26Audio.zap(0.2);
                ctxObj.particles.burst(210, 480, 14, { colors: ['#38bdf8', '#fde047'] });
              } else {
                pickedWrong = c;
                global.S26Audio.badClick();
                ctxObj.finish(false);
              }
              return;
            }
          }
        } else if (phase === 'charge') {
          battery = Math.min(100, battery + 15);
          boltPulse = 1;
          global.S26Audio.zap(battery / 100);
          ctxObj.particles.burst(210, 395, 14, {
            colors: ['#4ade80', '#38bdf8', '#fde047'],
            speed: 220,
          });
          if (battery >= 80) {
            battery = 85;
            global.S26Audio.sparkle();
            ctxObj.finish(true);
          }
        }
      },

      update(dt, ctxObj) {
        boltPulse = Math.max(0, boltPulse - dt * 4.5);
        if (ctxObj.state === 'intro') {
          planeX = 80 + ctxObj.introAge * 26;
          if (ctxObj.introAge > 0.35 && !introWarned) {
            introWarned = true;
            global.S26Audio.warn();
          }
          return;
        }
        if (ctxObj.state === 'result') {
          planeX += dt * (ctxObj.won ? 195 : 230);
        }
      },

      onTimeout(ctxObj) {
        ctxObj.finish(battery >= 80);
      },

      draw(ctx, ctxObj) {
        const { w, h, state, introAge, elapsed, won } = ctxObj;
        const t = state === 'intro' ? introAge : elapsed;

        // Painted 2D Airport Lounge backdrop!
        if (!Assets.drawBackdrop(ctx, 'bg_airport', w, h)) {
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(0, 0, w, h);
        }

        // Animated Airplane flying across the painted airport window!
        ctx.save();
        const py = state === 'result' ? 215 - (planeX - 95) * 0.28 : 216 + Math.sin(t * 5) * 4;
        ctx.font = '52px "Segoe UI Emoji", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('✈️', planeX, py);
        if (state === 'intro' || state === 'result') {
          ctx.font = '24px sans-serif';
          ctx.fillText('💨', planeX - 42, py + 4);
        }
        ctx.restore();

        // Sam standing next to the giant flashing battery phone!
        const samKey =
          state === 'result'
            ? won ? 'sam_cool' : 'sam_fail'
            : phase === 'charge' ? 'sam_happy' : 'sam_panic';
        Assets.drawSprite(ctx, samKey, 86, 540, 236, { anchor: 'feet' });

        // Central Galaxy S26 Battery Display
        const batColor = battery < 20 ? '#ef4444' : battery < 60 ? '#facc15' : '#22c55e';
        const phoneShake = battery < 20 && state !== 'result' ? Math.sin(t * 42) * 3 : 0;

        drawGalaxyPhone(ctx, 258 + phoneShake, 396, 146, 222, {
          screenBg: '#090e21',
          borderColor: phase === 'charge' || won ? '#38bdf8' : '#ef4444',
          glow: phase === 'charge' || won,
          drawScreen(sctx) {
            sctx.strokeStyle = '#ffffff';
            sctx.lineWidth = 3.5;
            roundRect(sctx, -35, -56, 70, 102, 10);
            sctx.stroke();
            sctx.fillStyle = '#ffffff';
            roundRect(sctx, -12, -64, 24, 8, 3);
            sctx.fill();

            const fillH = Math.max(5, 94 * (battery / 100));
            sctx.fillStyle = batColor;
            roundRect(sctx, -31, 42 - fillH, 62, fillH, 6);
            sctx.fill();

            sctx.fillStyle = '#ffffff';
            sctx.font = `900 ${Math.round(30 + boltPulse * 12)}px sans-serif`;
            sctx.textAlign = 'center';
            sctx.textBaseline = 'middle';
            sctx.fillText(battery < 10 ? '🪫' : '⚡', 0, -6);

            sctx.fillStyle = batColor;
            sctx.font = '900 24px "Baloo 2", sans-serif';
            sctx.fillText(`${Math.round(battery)}%`, 0, 70);
          },
        });

        // Intro pulsing red 1% panic icon!
        if (state === 'intro' && introAge > 0.32) {
          drawIconBubble(ctx, 258, 255, '🪫 1% ❗', {
            bg: '#fee2e2',
            color: '#dc2626',
            fontSize: 24,
            scale: 1 + Math.sin(introAge * 26) * 0.1,
          });
        }

        // Attached glowing USB-C cable when charging
        if (phase === 'charge' || (state === 'result' && won)) {
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.moveTo(258, 508);
          ctx.lineTo(258, 565);
          ctx.stroke();
        }

        // Playing visual controls (ZERO text instructions!)
        if (state === 'playing') {
          if (phase === 'pick') {
            // Upward animated plug arrow
            ctx.font = '24px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('⬆️', 258, 536 + Math.sin(t * 14) * 5);

            for (const c of cables) {
              ctx.fillStyle = c.color;
              ctx.strokeStyle = INK;
              ctx.lineWidth = 4;
              roundRect(ctx, c.x, c.y, c.w, c.h, 20);
              ctx.fill();
              ctx.stroke();

              ctx.font = '38px "Segoe UI Emoji", sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(c.label, c.x + c.w / 2, c.y + 42);
              ctx.fillStyle = INK;
              ctx.font = '900 20px "Baloo 2", sans-serif';
              ctx.fillText(c.sub, c.x + c.w / 2, c.y + 84);
            }
          } else {
            const sc = 1 + boltPulse * 0.1 + Math.sin(t * 20) * 0.03;
            ctx.save();
            ctx.translate(w / 2, 610);
            ctx.scale(sc, sc);
            const g = ctx.createLinearGradient(-135, -44, 135, 44);
            g.addColorStop(0, '#38bdf8');
            g.addColorStop(1, '#22c55e');
            ctx.fillStyle = g;
            ctx.strokeStyle = INK;
            ctx.lineWidth = 4.5;
            roundRect(ctx, -140, -44, 280, 88, 26);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#052e16';
            ctx.font = '900 38px "Segoe UI Emoji", "Baloo 2", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('⚡ 👆 ⚡', 0, 2);
            ctx.restore();
          }
        } else if (state === 'result') {
          drawIconBubble(
            ctx,
            258,
            566,
            won ? '⚡ 85% ✈️😎' : (pickedWrong ? `${pickedWrong.label} ${pickedWrong.sub} 😭` : '🪫 1% 😭'),
            { bg: won ? '#dcfce7' : '#fee2e2', fontSize: 24, tailDir: 'none' }
          );
          drawFeaturePill(ctx, w, 646, 'Sạc Siêu Nhanh 3.0 • 65W', won ? '✦ ⚡' : '💡');
        }
      },
    };
  }

  /* =========================================================
   * 7. NIGHTOGRAPHY 200MP f/1.4 — "BẮT NÉT!" (Midnight Street/Concert)
   * Intro: Street dims into midnight -> subject dashes into dark!
   * Play:  Aim glowing f/1.4 spotlight lens & snap (tap/Space/AF lock).
   * Win:   Crisp HDR 200MP illumination reveal!
   * ========================================================= */
  function createNightographyGame() {
    let lensX = 210;
    let lensY = 360;
    let targetX = 210;
    let targetY = 320;
    let targetStartX = 210;
    let targetStartY = 310;
    let seed = 0;
    let focusLock = 0;
    let flashAlpha = 0;
    let missShake = 0;
    let dragStart = null;
    let dragDistance = 0;
    let prevSpace = false;
    let afChimed = false;
    let introWarned = false;

    function triggerWin(ctxObj) {
      flashAlpha = 1;
      global.S26Audio.shutter();
      global.S26Audio.sparkle();
      ctxObj.particles.burst(targetX, targetY, 26, {
        colors: ['#38bdf8', '#fde047', '#ffffff', '#e879f9'],
        speed: 250,
        size: 12,
      });
      ctxObj.finish(true);
    }

    function attemptSnap(ctxObj) {
      if (ctxObj.state !== 'playing') return;
      const d = dist(lensX, lensY, targetX, targetY);
      if (d <= 72) {
        triggerWin(ctxObj);
      } else {
        missShake = 1;
        global.S26Audio.badClick();
        ctxObj.particles.burst(lensX, lensY, 8, {
          colors: ['#ef4444', '#64748b'],
          speed: 120,
          size: 7,
        });
      }
    }

    return {
      id: 'nightography',
      icon: '📸',
      command: 'BẮT NÉT!',
      featureName: 'Nightography 200MP',
      featureTag: 'Nightography 200MP f/1.4 • Galaxy S26',
      introDuration: 1.2,
      baseDuration: 5.2,
      winPunchlineDur: 2.0,
      losePunchlineDur: 1.8,

      init() {
        seed = Math.random() * Math.PI * 2;
        lensX = 210;
        lensY = 430;
        targetStartX = 210;
        targetStartY = 300;
        targetX = targetStartX;
        targetY = targetStartY;
        focusLock = 0;
        flashAlpha = 0;
        missShake = 0;
        dragStart = null;
        dragDistance = 0;
        prevSpace = false;
        afChimed = false;
        introWarned = false;
      },

      onPointerDown(x, y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        dragStart = { x, y };
        dragDistance = 0;
        lensX = clamp(x, 52, ctxObj.w - 52);
        lensY = clamp(y, 155, 590);
      },

      onPointerMove(x, y, isDown, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        if (isDown) {
          if (dragStart) {
            dragDistance += dist(x, y, lensX, lensY);
          }
          lensX = clamp(x, 52, ctxObj.w - 52);
          lensY = clamp(y, 155, 590);
        } else if (x > 20 && x < ctxObj.w - 20 && y > 130 && y < 620) {
          lensX = clamp(x, 52, ctxObj.w - 52);
          lensY = clamp(y, 155, 590);
        }
      },

      onPointerUp(x, y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        lensX = clamp(x, 52, ctxObj.w - 52);
        lensY = clamp(y, 155, 590);
        if (dragStart && dragDistance < 18) {
          attemptSnap(ctxObj);
        }
        dragStart = null;
      },

      update(dt, ctxObj) {
        const { state, introAge, elapsed, input, speed } = ctxObj;
        flashAlpha = Math.max(0, flashAlpha - dt * 2.2);
        missShake = Math.max(0, missShake - dt * 4.2);

        if (state === 'intro') {
          if (introAge > 0.42 && !introWarned) {
            introWarned = true;
            global.S26Audio.warn();
          }
          const dashT = clamp((introAge - 0.45) / 0.7, 0, 1);
          const goalX = 210 + Math.sin(seed) * 125;
          const goalY = 300 + Math.cos(seed * 1.3) * 85;
          targetX = lerp(targetStartX, goalX, dashT);
          targetY = lerp(targetStartY, goalY, dashT);
          return;
        }

        if (state === 'result') return;

        // Move target smoothly through dark scene
        const spd = 1 + (speed - 1) * 0.48;
        const tt = elapsed * spd;
        targetX = 210 + Math.sin(tt * 1.55 + seed) * 136;
        targetY = 345 + Math.cos(tt * 2.05 + seed * 1.4) * 115;

        // Keyboard / Tilt reticle control
        if (input.keys.left) lensX -= 285 * dt;
        if (input.keys.right) lensX += 285 * dt;
        if (Math.abs(input.tiltX) > 0.12 && !input.pointerDown) {
          lensX += input.tiltX * 300 * dt;
        }
        lensX = clamp(lensX, 52, ctxObj.w - 52);
        lensY = clamp(lensY, 155, 590);

        // Edge-triggered Space snap
        const spaceEdge = input.keys.space && !prevSpace;
        prevSpace = input.keys.space;
        if (spaceEdge) {
          attemptSnap(ctxObj);
          if (ctxObj.state !== 'playing') return;
        }

        // Autofocus lock build when reticle stays over target
        const d = dist(lensX, lensY, targetX, targetY);
        if (d <= 66) {
          focusLock += dt / 0.75;
          if (focusLock >= 0.35 && !afChimed) {
            afChimed = true;
            global.S26Audio.tap();
          }
          if (focusLock >= 1) {
            focusLock = 1;
            triggerWin(ctxObj);
          }
        } else {
          focusLock = Math.max(0, focusLock - dt * 0.85);
          if (focusLock < 0.2) afChimed = false;
        }
      },

      onTimeout(ctxObj) {
        ctxObj.finish(false);
      },

      draw(ctx, ctxObj) {
        const { w, h, state, introAge, elapsed, won } = ctxObj;
        const t = state === 'intro' ? introAge : elapsed;
        const hdrOn = state === 'result' && won;

        // 1. Rooftop night concert / neon street scene
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        if (hdrOn) {
          bg.addColorStop(0, '#1e1b4b');
          bg.addColorStop(0.5, '#312e81');
          bg.addColorStop(1, '#0f172a');
        } else {
          bg.addColorStop(0, '#040714');
          bg.addColorStop(0.6, '#090e21');
          bg.addColorStop(1, '#020617');
        }
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // City skyline & neon bokeh lights
        const cityBuildings = [
          [16, 250, 56], [78, 210, 48], [134, 275, 54], [244, 225, 58], [308, 265, 48], [362, 235, 46],
        ];
        ctx.fillStyle = hdrOn ? '#1e293b' : '#0b1120';
        for (const [bx, by, bw] of cityBuildings) {
          ctx.fillRect(bx, by, bw, h - by);
        }
        // Bokeh dots (bright in HDR win, faint in dark)
        for (let i = 0; i < 12; i++) {
          const lx = (i * 41 + 25) % w;
          const ly = 155 + ((i * 73) % 340);
          ctx.fillStyle = hdrOn
            ? (i % 2 === 0 ? 'rgba(56, 189, 248, 0.45)' : 'rgba(244, 114, 182, 0.4)')
            : 'rgba(56, 189, 248, 0.08)';
          ctx.beginPath();
          ctx.arc(lx, ly, hdrOn ? 14 : 8, 0, Math.PI * 2);
          ctx.fill();
        }

        // 2. Subject (Peeker Pink striking a rooftop night pose!)
        const subjBob = Math.sin(t * 7) * 4;
        const drawTarget = () => {
          Assets.drawSprite(ctx, 'peeker_pink', targetX, targetY + 75 + subjBob, 170, {
            anchor: 'feet',
            shadow: hdrOn,
          });
          if (hdrOn || state === 'intro') {
            ctx.font = '24px "Segoe UI Emoji", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('✌️✨', targetX + 36, targetY - 46 + subjBob);
          }
        };

        // Darkness veil during intro (dims down) and playing (lit only inside f/1.4 spotlight!)
        let darkAlpha = 0;
        if (state === 'intro') {
          darkAlpha = clamp((introAge - 0.15) / 0.55, 0, 0.88);
        } else if (state === 'playing') {
          darkAlpha = 0.9;
        } else if (state === 'result' && !won) {
          darkAlpha = 0.82;
        }

        if (hdrOn) {
          drawTarget();
          // Crisp 200MP HDR photo frame around target
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 4;
          roundRect(ctx, targetX - 72, targetY - 82, 144, 174, 18);
          ctx.stroke();
          drawSparkle(ctx, targetX + 64, targetY - 72, 14, '#fde047', t * 5);
        } else if (state === 'intro') {
          drawTarget();
          if (darkAlpha > 0.01) {
            ctx.fillStyle = `rgba(3, 6, 18, ${darkAlpha})`;
            ctx.fillRect(0, 0, w, h);
          }
          // Subtle glowing eye/silhouette hint in dark
          if (introAge > 0.55) {
            drawIconBubble(ctx, targetX, targetY - 62, '🌑 👀', { bg: '#1e293b', color: '#38bdf8', fontSize: 22 });
          }
        } else if (state === 'playing') {
          // Draw faint dark silhouette first, then full-bright subject clipped inside f/1.4 lens!
          ctx.save();
          ctx.globalAlpha = 0.16;
          drawTarget();
          ctx.restore();

          ctx.fillStyle = `rgba(3, 6, 18, ${darkAlpha})`;
          ctx.fillRect(0, 0, w, h);

          // Spotlight circle revealing bright HDR scene inside lens
          const sx = lensX + (missShake > 0 ? Math.sin(t * 60) * 8 * missShake : 0);
          const sy = lensY;
          ctx.save();
          ctx.beginPath();
          ctx.arc(sx, sy, 68, 0, Math.PI * 2);
          ctx.clip();

          const spotGrad = ctx.createRadialGradient(sx, sy, 8, sx, sy, 70);
          spotGrad.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
          spotGrad.addColorStop(1, 'rgba(30, 27, 75, 0.92)');
          ctx.fillStyle = spotGrad;
          ctx.fillRect(sx - 72, sy - 72, 144, 144);
          drawTarget();
          ctx.restore();
        } else {
          // Lose: dark noisy silhouette
          ctx.save();
          ctx.globalAlpha = 0.25;
          drawTarget();
          ctx.restore();
          ctx.fillStyle = `rgba(3, 6, 18, ${darkAlpha})`;
          ctx.fillRect(0, 0, w, h);
        }

        // 3. Glowing f/1.4 Aperture Reticle during playing / late intro
        if (state === 'playing' || (state === 'intro' && introAge > 0.72)) {
          const sx = state === 'playing' ? lensX + (missShake > 0 ? Math.sin(t * 60) * 8 * missShake : 0) : w / 2;
          const sy = state === 'playing' ? lensY : 430;
          const locked = dist(sx, sy, targetX, targetY) <= 68;
          const ringColor = missShake > 0.2 ? '#ef4444' : locked ? '#4ade80' : '#38bdf8';

          ctx.save();
          ctx.strokeStyle = ringColor;
          ctx.lineWidth = locked ? 5 : 3.5;
          ctx.beginPath();
          ctx.arc(sx, sy, 68, 0, Math.PI * 2);
          ctx.stroke();

          // AF brackets
          const br = locked ? 46 : 56;
          ctx.lineWidth = 3.5;
          for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
            ctx.beginPath();
            ctx.moveTo(sx + dx * br, sy + dy * (br - 14));
            ctx.lineTo(sx + dx * br, sy + dy * br);
            ctx.lineTo(sx + dx * (br - 14), sy + dy * br);
            ctx.stroke();
          }

          // Focus lock progress arc
          if (focusLock > 0.02) {
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(sx, sy, 75, -Math.PI / 2, -Math.PI / 2 + focusLock * Math.PI * 2);
            ctx.stroke();
          }

          // f/1.4 & 200MP pill badge on reticle
          ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
          roundRect(ctx, sx - 42, sy + 76, 84, 24, 999);
          ctx.fill();
          ctx.fillStyle = locked ? '#4ade80' : '#7dd3fc';
          ctx.font = '900 11px "Be Vietnam Pro", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(locked ? 'AF [200MP]' : 'f/1.4 🔍', sx, sy + 88);
          ctx.restore();
        }

        // Sam at bottom left corner
        const samKey =
          state === 'result' ? (won ? 'sam_cool' : 'sam_fail') : (state === 'intro' && introAge > 0.45 ? 'sam_panic' : 'sam_happy');
        Assets.drawSprite(ctx, samKey, 74, 684, 170, { anchor: 'feet' });

        if (state === 'playing') {
          drawIconBubble(ctx, 275, 636, '📸 👆', { bg: 'rgba(15,23,42,0.88)', color: '#fde047', fontSize: 22, tailDir: 'none' });
        } else if (state === 'result') {
          drawIconBubble(
            ctx,
            262,
            586,
            won ? '📸 ✨ 200MP!' : '🌑 ❓ 💨',
            { bg: won ? '#dcfce7' : '#fee2e2', fontSize: 22, tailDir: 'none' }
          );
          drawFeaturePill(ctx, w, 666, 'Nightography 200MP f/1.4 • Galaxy S26', won ? '✦ 📸' : '💡');
        }

        if (flashAlpha > 0.01) {
          ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha * 0.85})`;
          ctx.fillRect(0, 0, w, h);
        }
      },
    };
  }

  /* =========================================================
   * 8. GORILLA ARMOR 2 & 2600 NITS — "GẠT NẮNG!"
   * Intro: Blazing sun flares over Sam's QR payment phone -> glare!
   * Play:  Swipe/tap glare beams, tilt/shake, or press ←/→ to hit 2600 nits!
   * Win:   Crystal-clear QR scanned + boba paid!
   * ========================================================= */
  function createSunlightGame() {
    let clearProgress = 0;
    let beams = [];
    let lastPointer = null;
    let idleTime = 0;
    let prevLeft = false;
    let prevRight = false;
    let prevSpace = false;
    let lastMilestone = 0;
    let introWarned = false;
    let scanPulse = 0;

    function addClear(amount, x, y, ctxObj) {
      if (ctxObj.state !== 'playing') return;
      clearProgress = clamp(clearProgress + amount, 0, 1);
      idleTime = 0;
      const milestone = Math.floor(clearProgress * 4);
      if (milestone > lastMilestone) {
        lastMilestone = milestone;
        global.S26Audio.erase();
        ctxObj.particles.burst(x, y, 14, {
          colors: ['#fde047', '#ffffff', '#38bdf8'],
          speed: 210,
          size: 10,
        });
      }
      for (const b of beams) {
        if (!b.cleared && clearProgress >= b.threshold) {
          b.cleared = true;
        }
      }
      if (clearProgress >= 1) {
        clearProgress = 1;
        scanPulse = 1;
        global.S26Audio.shutter();
        global.S26Audio.sparkle();
        ctxObj.particles.burst(210, 390, 26, {
          colors: ['#38bdf8', '#4ade80', '#fde047', '#ffffff'],
          speed: 250,
          size: 12,
        });
        ctxObj.finish(true);
      }
    }

    return {
      id: 'sunlight',
      icon: '☀️',
      command: 'GẠT NẮNG!',
      featureName: 'Gorilla Armor 2',
      featureTag: 'Gorilla Armor 2 • 2600 nits',
      introDuration: 1.2,
      baseDuration: 5.0,
      winPunchlineDur: 1.95,
      losePunchlineDur: 1.8,

      init() {
        clearProgress = 0;
        lastPointer = null;
        idleTime = 0;
        prevLeft = false;
        prevRight = false;
        prevSpace = false;
        lastMilestone = 0;
        introWarned = false;
        scanPulse = 0;
        beams = [
          { yOff: -95, angle: -0.35, threshold: 0.25, cleared: false },
          { yOff: -30, angle: -0.32, threshold: 0.50, cleared: false },
          { yOff: 35, angle: -0.36, threshold: 0.75, cleared: false },
          { yOff: 95, angle: -0.30, threshold: 0.98, cleared: false },
        ];
      },

      onPointerDown(x, y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        lastPointer = { x, y };
        // Direct tap on glare phone area knocks away a beam
        if (x >= 70 && x <= 350 && y >= 210 && y <= 580) {
          global.S26Audio.whoosh();
          addClear(0.26, x, y, ctxObj);
        }
      },

      onPointerMove(x, y, isDown, ctxObj) {
        if (ctxObj.state !== 'playing' || !isDown) return;
        if (!lastPointer) {
          lastPointer = { x, y };
          return;
        }
        const d = dist(x, y, lastPointer.x, lastPointer.y);
        lastPointer = { x, y };
        if (d > 2 && x >= 55 && x <= 365 && y >= 190 && y <= 595) {
          addClear(d / 235, x, y, ctxObj);
        }
      },

      onPointerUp() {
        lastPointer = null;
      },

      update(dt, ctxObj) {
        const { state, introAge, input, speed } = ctxObj;
        scanPulse = Math.max(0, scanPulse - dt * 2.5);

        if (state === 'intro') {
          if (introAge > 0.42 && !introWarned) {
            introWarned = true;
            global.S26Audio.warn();
          }
          return;
        }

        if (state === 'result') return;

        idleTime += dt;

        // Keyboard controls (edge boost + hold)
        const leftEdge = input.keys.left && !prevLeft;
        const rightEdge = input.keys.right && !prevRight;
        const spaceEdge = input.keys.space && !prevSpace;
        prevLeft = input.keys.left;
        prevRight = input.keys.right;
        prevSpace = input.keys.space;

        if (leftEdge || rightEdge || spaceEdge) {
          global.S26Audio.whoosh();
          addClear(0.26, 210, 390, ctxObj);
          if (ctxObj.state !== 'playing') return;
        } else if (input.keys.left || input.keys.right) {
          addClear(0.65 * dt, 210, 390, ctxObj);
          if (ctxObj.state !== 'playing') return;
        }

        // Tilt / shake phone control
        if (Math.abs(input.tiltX) > 0.45 || Math.abs(input.shakeBoost) > 0.25) {
          addClear(0.9 * dt, 210, 390, ctxObj);
          if (ctxObj.state !== 'playing') return;
        }

        // Slight glare creep back if idle at high speed
        if (idleTime > 0.4 && speed > 1.15) {
          clearProgress = Math.max(0, clearProgress - dt * 0.12 * (speed - 1));
          lastMilestone = Math.floor(clearProgress * 4);
        }
      },

      onTimeout(ctxObj) {
        ctxObj.finish(clearProgress >= 0.96);
      },

      draw(ctx, ctxObj) {
        const { w, h, state, introAge, elapsed, won } = ctxObj;
        const t = state === 'intro' ? introAge : elapsed;
        const glareAmt =
          state === 'intro'
            ? clamp((introAge - 0.35) / 0.55, 0, 1)
            : state === 'result'
              ? (won ? 0 : 0.95)
              : 1 - clearProgress;
        const nits = Math.round(lerp(450, 2600, 1 - glareAmt));

        // 1. Blazing sunny midday cafe sky
        const sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, '#fef08a');
        sky.addColorStop(0.45, '#fde047');
        sky.addColorStop(1, '#fed7aa');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        // Blazing Sun in top-right corner
        const sunPulse = 1 + Math.sin(t * 8) * 0.07;
        ctx.save();
        ctx.translate(355, 138);
        ctx.scale(sunPulse, sunPulse);
        drawComicBurst(ctx, 0, 0, 62, 42, 12, '#f97316', INK, t * 1.2);
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(0, 0, 32, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '28px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(glareAmt > 0.3 ? '💢' : '😎', 0, 2);
        ctx.restore();

        // Café awning stripe & boba stand icons
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(0, 560, w, h - 560);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(0, 560, w, 12);

        // Sam on the left reacting to glare / celebrating with boba!
        const samKey =
          state === 'result'
            ? (won ? 'sam_cool' : 'sam_fail')
            : (glareAmt > 0.4 ? 'sam_panic' : 'sam_happy');
        Assets.drawSprite(ctx, samKey, 76, 595, 224, { anchor: 'feet' });

        // 2. Central Galaxy S26 showing QR Payment screen!
        const phoneX = 244;
        const phoneY = 392;
        const phoneW = 190;
        const phoneH = 304;

        drawGalaxyPhone(ctx, phoneX, phoneY, phoneW, phoneH, {
          screenBg: '#ffffff',
          borderColor: glareAmt < 0.15 ? '#38bdf8' : '#64748b',
          glow: glareAmt < 0.15,
          drawScreen(sctx, sw, sh) {
            // Header
            sctx.fillStyle = '#0284c7';
            sctx.fillRect(-sw / 2, -sh / 2, sw, 36);
            sctx.fillStyle = '#ffffff';
            sctx.font = '900 13px "Be Vietnam Pro", sans-serif';
            sctx.textAlign = 'center';
            sctx.textBaseline = 'middle';
            sctx.fillText('🧋 PAY QR', 0, -sh / 2 + 20);

            // Crisp QR code grid
            const qrSize = 104;
            sctx.fillStyle = '#ffffff';
            sctx.strokeStyle = INK;
            sctx.lineWidth = 3;
            roundRect(sctx, -qrSize / 2, -46, qrSize, qrSize, 10);
            sctx.fill();
            sctx.stroke();

            sctx.fillStyle = '#0f172a';
            const cells = 7;
            const cs = 11;
            const ox = -((cells * cs) / 2);
            const oy = -46 + (qrSize - cells * cs) / 2;
            const pattern = [
              1,1,1,0,1,1,1,
              1,0,1,1,1,0,1,
              1,1,1,0,1,1,1,
              0,1,0,1,0,1,0,
              1,1,1,1,0,1,1,
              1,0,1,0,1,0,1,
              1,1,1,0,1,1,1,
            ];
            for (let r = 0; r < cells; r++) {
              for (let c = 0; c < cells; c++) {
                if (pattern[r * cells + c]) {
                  sctx.fillRect(ox + c * cs, oy + r * cs, cs - 1.5, cs - 1.5);
                }
              }
            }

            // Bottom nits / scan badge
            sctx.fillStyle = glareAmt < 0.1 ? '#dcfce7' : '#f1f5f9';
            roundRect(sctx, -sw / 2 + 14, sh / 2 - 58, sw - 28, 38, 12);
            sctx.fill();
            sctx.fillStyle = glareAmt < 0.1 ? '#15803d' : '#0f172a';
            sctx.font = '900 14px "Baloo 2", sans-serif';
            sctx.fillText(glareAmt < 0.1 ? '✓ 2600 nits!' : `${nits} nits`, 0, sh / 2 - 39);

            // Blinding Sun Glare Overlay + Glare Beams inside phone screen!
            if (glareAmt > 0.02) {
              sctx.fillStyle = `rgba(255, 255, 255, ${glareAmt * 0.88})`;
              sctx.fillRect(-sw / 2, -sh / 2, sw, sh);

              for (let i = 0; i < beams.length; i++) {
                const b = beams[i];
                if (b.cleared && state === 'playing') continue;
                sctx.save();
                sctx.translate(0, b.yOff);
                sctx.rotate(b.angle);
                sctx.fillStyle = `rgba(254, 240, 138, ${0.72 * glareAmt})`;
                sctx.strokeStyle = `rgba(249, 115, 22, ${0.65 * glareAmt})`;
                sctx.lineWidth = 2;
                roundRect(sctx, -sw, -16, sw * 2, 32, 12);
                sctx.fill();
                sctx.stroke();
                sctx.restore();
              }
            } else {
              // Gorilla Armor 2 anti-reflective cyan shimmer!
              const shimmerX = ((t * 180) % (sw * 2)) - sw;
              sctx.save();
              sctx.rotate(-0.35);
              sctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
              sctx.fillRect(shimmerX, -sh, 26, sh * 2);
              sctx.restore();
            }
          },
        });

        // 3. Visual swipe/nits HUD during playing
        if (state === 'playing') {
          const handX = phoneX + Math.sin(t * 9) * 52;
          const handY = phoneY + Math.cos(t * 6) * 26;
          ctx.font = '32px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('👋', handX, handY);

          // 2600 nits meter bar
          const mw = 210;
          const mx = w / 2 - mw / 2;
          const my = 602;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
          roundRect(ctx, mx, my, mw, 28, 999);
          ctx.fill();
          ctx.fillStyle = clearProgress > 0.7 ? '#4ade80' : '#fde047';
          roundRect(ctx, mx + 4, my + 4, (mw - 8) * clearProgress, 20, 999);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 12px "Be Vietnam Pro", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`☀️ ➡ 🛡️ ${nits} nits`, w / 2, my + 14);
        } else if (state === 'intro' && introAge > 0.45) {
          drawIconBubble(ctx, 244, 215, '☀️ 😵 💢', { bg: '#fee2e2', fontSize: 24 });
        } else if (state === 'result') {
          drawIconBubble(
            ctx,
            244,
            584,
            won ? '☀️ 🛡️ 2600 nits ✓ 🧋' : '💸 😵 ☀️',
            { bg: won ? '#dcfce7' : '#fee2e2', fontSize: 21, tailDir: 'none' }
          );
          drawFeaturePill(ctx, w, 658, 'Gorilla Armor 2 • 2600 nits', won ? '✦ 🛡️' : '💡');
        }
      },
    };
  }

  /* =========================================================
   * 9. CHIP 2NM/3NM — "DẬP LAG!" (120Hz Gaming Defense)
   * Intro: Sam gaming at 120Hz -> Lag/Overheat/Loading monsters rush chip!
   * Play:  Tap monsters directly OR edge-triggered ←/→ (center-inclusive) + Space!
   * Win:   Wave cleared with Turbo 2nm 120Hz burst!
   * ========================================================= */
  function createChip2nmGame() {
    const CORE_X = 210;
    const CORE_Y = 386;
    const monsterTypes = [
      { emoji: '⏳', color: '#f59e0b' },
      { emoji: '🔥', color: '#ef4444' },
      { emoji: '🐌', color: '#fb7185' },
    ];
    let monsters = [];
    let totalToSpawn = 5;
    let spawnedCount = 0;
    let spawnTimer = 0;
    let hits = 0;
    let zaps = [];
    let stutterTimer = 0;
    let prevLeft = false;
    let prevRight = false;
    let prevSpace = false;
    let introWarned = false;

    function spawnMonster(ctxObj) {
      const slots = [
        { x: 54, y: 185 },
        { x: 210, y: 155 }, // center lane!
        { x: 366, y: 185 },
        { x: 46, y: 410 },
        { x: 374, y: 410 },
        { x: 75, y: 580 },
        { x: 345, y: 580 },
      ];
      const slot = slots[spawnedCount % slots.length];
      const kind = monsterTypes[spawnedCount % monsterTypes.length];
      const spd = 104 * Math.pow(ctxObj.speed, 0.56);
      monsters.push({
        x: slot.x + (slot.x === 210 ? 0 : (Math.random() - 0.5) * 18),
        y: slot.y,
        r: 30,
        spd,
        emoji: kind.emoji,
        color: kind.color,
        alive: true,
        wobble: Math.random() * 6,
      });
      spawnedCount += 1;
    }

    function zapMonster(m, ctxObj) {
      if (!m || !m.alive) return;
      m.alive = false;
      zaps.push({ x1: CORE_X, y1: CORE_Y, x2: m.x, y2: m.y, life: 0.22 });
      global.S26Audio.zap(0.75);
      ctxObj.particles.burst(m.x, m.y, 18, {
        colors: ['#38bdf8', '#fde047', '#4ade80', '#ffffff'],
        speed: 230,
        size: 10,
      });

      if (spawnedCount >= totalToSpawn && monsters.every((k) => !k.alive)) {
        global.S26Audio.sparkle();
        ctxObj.particles.burst(CORE_X, CORE_Y, 26, {
          colors: ['#38bdf8', '#4ade80', '#fde047'],
          speed: 270,
          size: 12,
        });
        ctxObj.finish(true);
      }
    }

    return {
      id: 'chip2nm',
      icon: '🚀',
      command: 'DẬP LAG!',
      featureName: 'Chip 2nm/3nm',
      featureTag: 'Chip 2nm/3nm • 120Hz Siêu Mượt',
      introDuration: 1.2,
      baseDuration: 5.2,
      winPunchlineDur: 1.95,
      losePunchlineDur: 1.8,

      init(ctxObj) {
        monsters = [];
        zaps = [];
        totalToSpawn = 5 + Math.floor((ctxObj.speed - 1) * 3);
        spawnedCount = 0;
        spawnTimer = 0;
        hits = 0;
        stutterTimer = 0;
        prevLeft = false;
        prevRight = false;
        prevSpace = false;
        introWarned = false;
        // Spawn initial 2 monsters right away for instant action
        spawnMonster(ctxObj);
        spawnMonster(ctxObj);
      },

      onPointerDown(x, y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        let best = null;
        let bestD = Infinity;
        for (const m of monsters) {
          if (!m.alive) continue;
          const d = dist(x, y, m.x, m.y);
          if (d <= m.r + 22 && d < bestD) {
            bestD = d;
            best = m;
          }
        }
        if (best) {
          zapMonster(best, ctxObj);
        }
      },

      update(dt, ctxObj) {
        const { state, introAge, input, w, speed } = ctxObj;
        stutterTimer = Math.max(0, stutterTimer - dt);

        for (let i = zaps.length - 1; i >= 0; i--) {
          zaps[i].life -= dt;
          if (zaps[i].life <= 0) zaps.splice(i, 1);
        }

        if (state === 'intro') {
          if (introAge > 0.42 && !introWarned) {
            introWarned = true;
            global.S26Audio.warn();
          }
          return;
        }

        if (state === 'result') return;

        // Spawn remaining monsters over wave
        spawnTimer += dt;
        const spawnInterval = Math.max(0.45, 0.76 / Math.pow(speed, 0.45));
        if (spawnedCount < totalToSpawn && spawnTimer >= spawnInterval) {
          spawnTimer = 0;
          spawnMonster(ctxObj);
        }

        // Edge-triggered keyboard controls (center-lane inclusive!)
        const leftEdge = input.keys.left && !prevLeft;
        const rightEdge = input.keys.right && !prevRight;
        const spaceEdge = input.keys.space && !prevSpace;
        prevLeft = input.keys.left;
        prevRight = input.keys.right;
        prevSpace = input.keys.space;

        const pickClosest = (pred) => {
          let best = null;
          let bestD = Infinity;
          for (const m of monsters) {
            if (!m.alive || !pred(m)) continue;
            const d = dist(m.x, m.y, CORE_X, CORE_Y);
            if (d < bestD) {
              bestD = d;
              best = m;
            }
          }
          return best;
        };

        if (leftEdge) {
          const m = pickClosest((it) => it.x <= w / 2);
          if (m) zapMonster(m, ctxObj);
        }
        if (rightEdge && ctxObj.state === 'playing') {
          const m = pickClosest((it) => it.x >= w / 2);
          if (m) zapMonster(m, ctxObj);
        }
        if (spaceEdge && ctxObj.state === 'playing') {
          const m = pickClosest(() => true);
          if (m) zapMonster(m, ctxObj);
        }

        if (ctxObj.state !== 'playing') return;

        // Move alive monsters toward central 2nm chip core
        for (const m of monsters) {
          if (!m.alive) continue;
          const dx = CORE_X - m.x;
          const dy = CORE_Y - m.y;
          const d = Math.hypot(dx, dy);
          if (d <= 44) {
            m.alive = false;
            hits += 1;
            stutterTimer = 0.48;
            global.S26Audio.badClick();
            ctxObj.particles.burst(CORE_X, CORE_Y, 16, {
              colors: ['#ef4444', '#f97316', '#fde047'],
              speed: 200,
              size: 10,
            });
            if (hits >= 3) {
              ctxObj.finish(false);
              return;
            }
          } else {
            m.x += (dx / d) * m.spd * 0.78 * dt;
            m.y += (dy / d) * m.spd * 0.78 * dt;
          }
        }

        if (spawnedCount >= totalToSpawn && monsters.every((k) => !k.alive)) {
          global.S26Audio.sparkle();
          ctxObj.finish(true);
        }
      },

      onTimeout(ctxObj) {
        ctxObj.finish(hits < 3 && monsters.every((k) => !k.alive));
      },

      draw(ctx, ctxObj) {
        const { w, h, state, introAge, elapsed, won } = ctxObj;
        const t = state === 'intro' ? introAge : elapsed;
        const lagShake = stutterTimer > 0 ? Math.sin(t * 70) * 6 : 0;

        // 1. Cyber circuit gaming arena backdrop
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#090d22');
        bg.addColorStop(0.55, '#17153b');
        bg.addColorStop(1, '#070b18');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Circuit traces radiating from core
        ctx.strokeStyle = stutterTimer > 0 ? 'rgba(239, 68, 68, 0.45)' : 'rgba(56, 189, 248, 0.22)';
        ctx.lineWidth = 3;
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(CORE_X + Math.cos(a) * 52, CORE_Y + Math.sin(a) * 52);
          ctx.lineTo(CORE_X + Math.cos(a) * 260, CORE_Y + Math.sin(a) * 260);
          ctx.stroke();
        }

        // 2. Central 2nm Silicon Core
        ctx.save();
        ctx.translate(CORE_X + lagShake, CORE_Y);
        const coreGlow = state === 'result' && won ? '#4ade80' : stutterTimer > 0 || (state === 'result' && !won) ? '#ef4444' : '#38bdf8';
        ctx.shadowColor = coreGlow;
        ctx.shadowBlur = 24;
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = coreGlow;
        ctx.lineWidth = 4.5;
        roundRect(ctx, -46, -46, 92, 92, 18);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.fillStyle = '#ffffff';
        ctx.font = '900 24px "Baloo 2", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('2nm', 0, -8);
        ctx.fillStyle = coreGlow;
        ctx.font = '900 13px "Be Vietnam Pro", sans-serif';
        ctx.fillText(stutterTimer > 0 || (state === 'result' && !won) ? '15Hz 🔥' : '120Hz ❄️', 0, 18);
        ctx.restore();

        // 3. Approaching Lag Monsters (with intro burst peek!)
        if (state === 'intro') {
          const pop = clamp((introAge - 0.35) / 0.5, 0, 1);
          if (pop > 0) {
            for (const m of monsters) {
              ctx.save();
              ctx.translate(m.x, m.y);
              ctx.scale(pop, pop);
              ctx.fillStyle = m.color;
              ctx.strokeStyle = INK;
              ctx.lineWidth = 3.5;
              ctx.beginPath();
              ctx.arc(0, 0, m.r, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.font = '32px "Segoe UI Emoji", sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(m.emoji, 0, 2);
              ctx.restore();
            }
          }
        } else if (state === 'playing') {
          for (const m of monsters) {
            if (!m.alive) continue;
            const pulse = 1 + Math.sin(t * 14 + m.wobble) * 0.08;
            ctx.save();
            ctx.translate(m.x, m.y);
            ctx.scale(pulse, pulse);
            ctx.fillStyle = m.color;
            ctx.strokeStyle = INK;
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.arc(0, 0, m.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.font = '32px "Segoe UI Emoji", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(m.emoji, 0, 2);
            ctx.restore();
          }
        }

        // Lightning zap arcs
        for (const z of zaps) {
          ctx.save();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(z.x1, z.y1);
          ctx.lineTo((z.x1 + z.x2) / 2 + (Math.random() - 0.5) * 26, (z.y1 + z.y2) / 2 + (Math.random() - 0.5) * 26);
          ctx.lineTo(z.x2, z.y2);
          ctx.stroke();
          ctx.restore();
        }

        // Sam at bottom left corner
        const samKey =
          state === 'result' ? (won ? 'sam_cool' : 'sam_fail') : (hits > 0 || (state === 'intro' && introAge > 0.45) ? 'sam_panic' : 'sam_happy');
        Assets.drawSprite(ctx, samKey, 76, 686, 174, { anchor: 'feet' });

        // Top FPS / Cool heat gauge
        if (state === 'playing') {
          const remaining = (totalToSpawn - spawnedCount) + monsters.filter((m) => m.alive).length;
          const heatRatio = hits / 3;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
          roundRect(ctx, w / 2 - 115, 118, 230, 30, 999);
          ctx.fill();
          ctx.fillStyle = heatRatio > 0.5 ? '#ef4444' : '#38bdf8';
          roundRect(ctx, w / 2 - 110, 122, 220 * (1 - heatRatio), 22, 999);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 12px "Be Vietnam Pro", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`❄️ ${stutterTimer > 0 ? '15Hz' : '120Hz'}  •  👾 × ${remaining}`, w / 2, 133);

          drawIconBubble(ctx, 272, 636, '👆 / ⬅ ➡ ⚡', { bg: 'rgba(15,23,42,0.88)', color: '#7dd3fc', fontSize: 20, tailDir: 'none' });
        } else if (state === 'result') {
          drawIconBubble(
            ctx,
            262,
            586,
            won ? '2nm ⚡ 120Hz 🏆 🎮' : '🔥 ⏳ 1% FPS',
            { bg: won ? '#dcfce7' : '#fee2e2', fontSize: 21, tailDir: 'none' }
          );
          drawFeaturePill(ctx, w, 666, 'Chip 2nm/3nm • 120Hz Siêu Mượt', won ? '✦ 🚀' : '💡');
        }
      },
    };
  }

  /* =========================================================
   * 10. QUICK SHARE XUYÊN HỆ — "BẮN FILE!" (Android & iPhone)
   * Intro: Sam holds 500 RAW photos; Android & iPhone friends wave; strangers cross!
   * Play:  Flick upward OR tap friend OR aim ←/→/tilt + Space to send packets!
   * Win:   All friends receive 📸×250 without hitting strangers!
   * ========================================================= */
  function createQuickShareGame() {
    const LAUNCH_X = 210;
    const LAUNCH_Y = 560;
    let friends = [];
    let strangers = [];
    let packets = [];
    let aimAngle = 0; // radians from straight up (-PI/2)
    let swipeStart = null;
    let shootCooldown = 0;
    let prevSpace = false;
    let stolenBy = null;
    let introWarned = false;

    function firePacket(vx, vy) {
      if (shootCooldown > 0) return;
      const len = Math.hypot(vx, vy) || 1;
      const spd = 920;
      packets.push({
        x: LAUNCH_X,
        y: LAUNCH_Y,
        vx: (vx / len) * spd,
        vy: (vy / len) * spd,
        r: 18,
      });
      shootCooldown = 0.14;
      global.S26Audio.whoosh();
    }

    function fireAtPoint(tx, ty) {
      const dx = tx - LAUNCH_X;
      const dy = Math.min(-60, ty - LAUNCH_Y);
      firePacket(dx, dy);
    }

    return {
      id: 'quickshare',
      icon: '📤',
      command: 'BẮN FILE!',
      featureName: 'Quick Share',
      featureTag: 'Quick Share • Xuyên Hệ iPhone & Android',
      introDuration: 1.2,
      baseDuration: 5.2,
      winPunchlineDur: 2.0,
      losePunchlineDur: 1.8,

      init(ctxObj) {
        aimAngle = 0;
        swipeStart = null;
        packets = [];
        shootCooldown = 0;
        prevSpace = false;
        stolenBy = null;
        introWarned = false;

        const threeFriends = ctxObj.speed >= 1.4;
        friends = threeFriends
          ? [
              { baseX: 84, y: 215, x: 84, r: 38, os: '🤖', label: 'Android', phase: 0.4, delivered: false },
              { baseX: 210, y: 196, x: 210, r: 38, os: '🍏', label: 'iPhone', phase: 1.8, delivered: false },
              { baseX: 336, y: 215, x: 336, r: 38, os: '🤖', label: 'Android', phase: 3.1, delivered: false },
            ]
          : [
              { baseX: 112, y: 212, x: 112, r: 42, os: '🤖', label: 'Android', phase: 0.3, delivered: false },
              { baseX: 308, y: 212, x: 308, r: 42, os: '🍏', label: 'iPhone', phase: 2.2, delivered: false },
            ];

        strangers = [
          { baseX: 210, y: 356, x: 210, r: 36, amp: 122, freq: 1.65, phase: Math.random() * 6 },
        ];
        if (ctxObj.speed >= 1.25) {
          strangers.push({ baseX: 210, y: 424, x: 210, r: 32, amp: 110, freq: 2.05, phase: 2.4 });
        }
      },

      onPointerDown(x, y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        if (y < 460) {
          // Direct tap on friend or upper arena fires cleanly toward tap point
          fireAtPoint(x, y);
        } else {
          swipeStart = { x, y };
        }
      },

      onPointerUp(x, y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        if (swipeStart) {
          const dx = x - swipeStart.x;
          const dy = y - swipeStart.y;
          if (dy < -18) {
            firePacket(dx, dy);
          } else {
            firePacket(Math.sin(aimAngle), -Math.cos(aimAngle));
          }
          swipeStart = null;
        }
      },

      update(dt, ctxObj) {
        const { state, introAge, elapsed, input, speed, w, h } = ctxObj;
        shootCooldown = Math.max(0, shootCooldown - dt);

        if (state === 'intro') {
          if (introAge > 0.42 && !introWarned) {
            introWarned = true;
            global.S26Audio.warn();
          }
          for (const s of strangers) {
            s.x = s.baseX + Math.sin(introAge * s.freq + s.phase) * 70;
          }
          return;
        }

        if (state === 'result') return;

        // Sway friends & strangers horizontally
        const swaySpd = 1 + (speed - 1) * 0.52;
        for (const f of friends) {
          f.x = f.baseX + Math.sin(elapsed * 1.9 * swaySpd + f.phase) * 34;
        }
        for (const s of strangers) {
          s.x = s.baseX + Math.sin(elapsed * s.freq * swaySpd + s.phase) * s.amp;
        }

        // Aim arrow control via keyboard / tilt
        if (input.keys.left) aimAngle -= 2.2 * dt;
        if (input.keys.right) aimAngle += 2.2 * dt;
        if (Math.abs(input.tiltX) > 0.12 && !input.pointerDown) {
          aimAngle = clamp(input.tiltX * 0.85, -0.85, 0.85);
        }
        aimAngle = clamp(aimAngle, -0.85, 0.85);

        const spaceEdge = input.keys.space && !prevSpace;
        prevSpace = input.keys.space;
        if (spaceEdge) {
          firePacket(Math.sin(aimAngle), -Math.cos(aimAngle));
        }

        // Advance packets & check collisions
        for (let i = packets.length - 1; i >= 0; i--) {
          const p = packets[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;

          // Check strangers first
          let hit = false;
          for (const s of strangers) {
            if (dist(p.x, p.y, s.x, s.y) <= s.r + p.r - 4) {
              stolenBy = s;
              global.S26Audio.badClick();
              ctxObj.particles.burst(s.x, s.y, 18, {
                colors: ['#ef4444', '#f97316', '#fde047'],
                speed: 220,
              });
              ctxObj.finish(false);
              return;
            }
          }

          // Check friends
          for (const f of friends) {
            if (!f.delivered && dist(p.x, p.y, f.x, f.y) <= f.r + p.r) {
              f.delivered = true;
              hit = true;
              global.S26Audio.zap(0.8);
              ctxObj.particles.burst(f.x, f.y, 20, {
                colors: ['#38bdf8', '#4ade80', '#fde047'],
                speed: 220,
              });
              break;
            }
          }

          if (hit || p.x < -30 || p.x > w + 30 || p.y < -30 || p.y > h + 30) {
            packets.splice(i, 1);
          }

          if (friends.every((f) => f.delivered)) {
            global.S26Audio.sparkle();
            ctxObj.finish(true);
            return;
          }
        }
      },

      onTimeout(ctxObj) {
        ctxObj.finish(friends.every((f) => f.delivered));
      },

      draw(ctx, ctxObj) {
        const { w, h, state, introAge, elapsed, won } = ctxObj;
        const t = state === 'intro' ? introAge : elapsed;

        // Bright rooftop sunset gradient
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#0c4a6e');
        bg.addColorStop(0.5, '#0284c7');
        bg.addColorStop(1, '#e0f2fe');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // 1. Friends waving across the top (Android + iPhone!)
        for (const f of friends) {
          const bob = Math.sin(t * 7 + f.phase) * 4;
          ctx.save();
          ctx.translate(f.x, f.y + bob);

          ctx.fillStyle = f.delivered ? '#dcfce7' : '#ffffff';
          ctx.strokeStyle = f.delivered ? '#22c55e' : '#38bdf8';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, f.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.font = '34px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(f.os, 0, -4);

          ctx.fillStyle = INK;
          ctx.font = '900 11px "Be Vietnam Pro", sans-serif';
          ctx.fillText(f.delivered ? '✓ 📸' : f.label, 0, 22);
          ctx.restore();

          if (!f.delivered && (state === 'intro' || state === 'playing')) {
            drawIconBubble(ctx, f.x, f.y - 52 + bob, '👋📸', { bg: '#fef08a', fontSize: 16, padX: 10, padY: 5 });
          } else if (f.delivered) {
            drawIconBubble(ctx, f.x, f.y - 52 + bob, '✓ 😍', { bg: '#dcfce7', fontSize: 18, padX: 10, padY: 5 });
          }
        }

        // 2. Sneaky strangers moving between Sam and friends
        for (const s of strangers) {
          const isThief = stolenBy === s;
          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.fillStyle = isThief ? '#fee2e2' : '#1e293b';
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, s.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.font = '30px "Segoe UI Emoji", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(isThief ? '😱💢' : '🕶️🚫', 0, 2);
          ctx.restore();
        }

        // 3. Flying photo packets
        for (const p of packets) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.fillStyle = '#38bdf8';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 3;
          roundRect(ctx, -20, -16, 40, 32, 10);
          ctx.fill();
          ctx.stroke();
          ctx.font = '18px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('📸', 0, 1);
          ctx.restore();
        }

        // 4. Aiming laser guide & Sam's Galaxy S26 launcher at bottom
        if (state === 'playing') {
          ctx.save();
          ctx.translate(LAUNCH_X, LAUNCH_Y);
          ctx.rotate(aimAngle);
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.78)';
          ctx.lineWidth = 4;
          ctx.setLineDash([8, 8]);
          ctx.beginPath();
          ctx.moveTo(0, -24);
          ctx.lineTo(0, -145);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#fde047';
          ctx.font = '24px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🔺', 0, -150);
          ctx.restore();
        }

        const samKey = state === 'result' ? (won ? 'sam_cool' : 'sam_fail') : 'sam_happy';
        Assets.drawSprite(ctx, samKey, 94, 704, 194, { anchor: 'feet' });

        drawGalaxyPhone(ctx, LAUNCH_X, LAUNCH_Y + 34, 96, 126, {
          screenBg: '#0f172a',
          borderColor: '#38bdf8',
          glow: true,
          drawScreen(sctx) {
            sctx.fillStyle = '#38bdf8';
            sctx.font = '900 12px "Be Vietnam Pro", sans-serif';
            sctx.textAlign = 'center';
            sctx.textBaseline = 'middle';
            sctx.fillText('QUICK SHARE', 0, -28);
            sctx.font = '28px sans-serif';
            sctx.fillText('📸', 0, 4);
            sctx.fillStyle = '#fde047';
            sctx.font = '900 13px "Baloo 2", sans-serif';
            sctx.fillText('500 RAW', 0, 34);
          },
        });

        if (state === 'result') {
          drawIconBubble(
            ctx,
            272,
            500,
            won ? '✓ 📸 500 RAW ⚡' : (stolenBy ? '😱 💢 ❌' : '❌ 📤 😭'),
            { bg: won ? '#dcfce7' : '#fee2e2', fontSize: 22, tailDir: 'none' }
          );
          drawFeaturePill(ctx, w, 658, 'Quick Share • iPhone & Android', won ? '✦ 📤' : '💡');
        }
      },
    };
  }

  /* =========================================================
   * BOSS STAGE: "SỐNG SÓT TẠI CONCERT" — "CONCERT!"
   * Intro: Stadium concert spotlights -> Sam aims S26 at Idol!
   * Phase 1 (1/3 ZOOM 5X!): Zoom 1x -> 5x ring onto Idol
   * Phase 2 (2/3 GIỮ THẲNG!): Horizon Lock through bumpy crowd
   * Phase 3 (3/3 CHE MÀN!): Privacy Display vs Deadline Alert & Peekers
   *          (with 0.25s settle + fresh-input guard against Phase 2 bleed!)
   * ========================================================= */
  function createBossConcertGame() {
    let subPhase = 1;
    let zoom = 1.0;
    let zoomHold = 0;
    let draggingZoom = false;

    let horizonCursor = 0;
    let horizonLock = 0;
    let horizonDragX = null;
    let horizonSeed = 0;

    let phase3Age = 0;
    let privacyOn = false;
    let prevSpace = false;
    let prevLeft = false;
    let prevRight = false;
    let prevTiltHigh = false;
    let introWarned = false;

    function enterPhase2(inst) {
      subPhase = 2;
      inst.command = 'GIỮ THẲNG!';
      inst.bannerElapsed = 0;
      horizonCursor = (Math.random() < 0.5 ? -1 : 1) * 0.52;
      horizonLock = 0;
      horizonDragX = null;
      draggingZoom = false;
      global.S26Audio.shutter();
      global.S26Audio.sparkle();
    }

    function enterPhase3(inst, input) {
      subPhase = 3;
      inst.command = 'CHE MÀN!';
      inst.bannerElapsed = 0;
      phase3Age = 0;
      privacyOn = false;
      horizonDragX = null;
      // Record held inputs from Phase 2 so only FRESH inputs count in Phase 3!
      prevSpace = input.keys.space;
      prevLeft = input.keys.left;
      prevRight = input.keys.right;
      prevTiltHigh = Math.abs(input.tiltX) > 0.55;
      global.S26Audio.warn();
      global.S26Audio.sparkle();
    }

    function activatePrivacy(ctxObj) {
      if (privacyOn || ctxObj.state !== 'playing') return;
      privacyOn = true;
      global.S26Audio.sparkle();
      ctxObj.particles.burst(210, 420, 32, {
        colors: ['#38bdf8', '#fde047', '#e879f9', '#4ade80'],
        speed: 280,
        size: 13,
      });
      ctxObj.finish(true);
    }

    const inst = {
      id: 'boss_concert',
      icon: '🎤',
      command: 'CONCERT!',
      featureName: 'Boss: Concert',
      featureTag: 'Boss Combo • Zoom 5x + Horizon Lock + Privacy',
      isBoss: true,
      bannerTopOnly: true,
      bannerElapsed: 0,
      introDuration: 1.35,
      baseDuration: 8.4,
      minDuration: 6.5,
      winPunchlineDur: 2.6,
      losePunchlineDur: 2.0,

      init() {
        subPhase = 1;
        inst.command = 'ZOOM 5X!';
        inst.bannerElapsed = 0;
        zoom = 1.0;
        zoomHold = 0;
        draggingZoom = false;

        horizonCursor = 0.5;
        horizonLock = 0;
        horizonDragX = null;
        horizonSeed = Math.random() * 8;

        phase3Age = 0;
        privacyOn = false;
        prevSpace = false;
        prevLeft = false;
        prevRight = false;
        prevTiltHigh = false;
        introWarned = false;
      },

      onPointerDown(x, y, ctxObj) {
        if (ctxObj.state !== 'playing') return;
        if (subPhase === 1) {
          // Zoom slider at y: 550..635 or tap 5X button / Idol
          if (y >= 540 && y <= 650 && x >= 38 && x <= 382) {
            draggingZoom = true;
            zoom = clamp(1 + ((x - 56) / 308) * 5, 1, 6);
            if (zoom >= 4.45 && zoom <= 5.55) {
              zoomHold = Math.max(zoomHold, 0.5);
            }
          } else {
            // Tap Idol / button nudges zoom toward 5x or snaps if already inside ring
            if (zoom >= 4.45 && zoom <= 5.55) {
              enterPhase2(inst);
              ctxObj.particles.burst(210, 320, 18, { colors: ['#38bdf8', '#fde047'] });
            } else {
              zoom = Math.min(5.0, zoom + 1.35);
              global.S26Audio.tap();
            }
          }
        } else if (subPhase === 2) {
          horizonDragX = x;
        } else if (subPhase === 3) {
          // Fresh pointer down after 0.25s settle guard activates Privacy Display!
          if (phase3Age >= 0.25) {
            activatePrivacy(ctxObj);
          }
        }
      },

      onPointerMove(x, _y, isDown, ctxObj) {
        if (ctxObj.state !== 'playing' || !isDown) return;
        if (subPhase === 1 && draggingZoom) {
          zoom = clamp(1 + ((x - 56) / 308) * 5, 1, 6);
        } else if (subPhase === 2 && horizonDragX !== null) {
          const dx = x - horizonDragX;
          horizonDragX = x;
          horizonCursor = clamp(horizonCursor + dx / 120, -1, 1);
        }
      },

      onPointerUp() {
        draggingZoom = false;
        horizonDragX = null;
      },

      update(dt, ctxObj) {
        const { state, introAge, elapsed, duration, input, speed } = ctxObj;
        inst.bannerElapsed += dt;

        if (state === 'intro') {
          if (introAge > 0.35 && !introWarned) {
            introWarned = true;
            global.S26Audio.warn();
          }
          inst.command = 'CONCERT!';
          return;
        }

        if (state === 'result') return;

        // On first frame of playing, ensure Phase 1 command is active
        if (subPhase === 1 && inst.command === 'CONCERT!') {
          inst.command = 'ZOOM 5X!';
          inst.bannerElapsed = 0;
        }

        const p1Deadline = duration * 0.44;
        const p2Deadline = duration * 0.80;

        if (subPhase === 1) {
          if (input.keys.right) zoom += 4.3 * dt;
          if (input.keys.left) zoom -= 4.3 * dt;
          if (Math.abs(input.tiltX) > 0.2 && !draggingZoom) {
            zoom += input.tiltX * 3.8 * dt;
          }
          zoom = clamp(zoom, 1, 6);

          const spaceEdge = input.keys.space && !prevSpace;
          prevSpace = input.keys.space;
          if (spaceEdge) {
            if (zoom >= 4.45 && zoom <= 5.55) {
              enterPhase2(inst);
              ctxObj.particles.burst(210, 320, 18, { colors: ['#38bdf8', '#fde047'] });
              return;
            }
            zoom = Math.min(5.0, zoom + 1.35);
            global.S26Audio.tap();
          }

          if (zoom >= 4.45 && zoom <= 5.55) {
            zoomHold += dt / 0.28;
            if (zoomHold >= 1) {
              enterPhase2(inst);
              ctxObj.particles.burst(210, 320, 18, { colors: ['#38bdf8', '#fde047'] });
              return;
            }
          } else {
            zoomHold = Math.max(0, zoomHold - dt * 1.5);
          }

          if (elapsed > p1Deadline) {
            global.S26Audio.badClick();
            ctxObj.finish(false);
          }
        } else if (subPhase === 2) {
          const push =
            Math.sin(elapsed * 4.4 + horizonSeed) * 1.15 +
            Math.cos(elapsed * 7.2 + horizonSeed * 1.7) * 0.48;
          horizonCursor += push * (0.85 + (speed - 1) * 0.22) * dt;

          if (input.keys.left) horizonCursor -= 2.9 * dt;
          if (input.keys.right) horizonCursor += 2.9 * dt;
          if (Math.abs(input.tiltX) > 0.08 && horizonDragX === null) {
            horizonCursor += input.tiltX * 3.3 * dt;
          }
          horizonCursor = clamp(horizonCursor, -1, 1);

          if (Math.abs(horizonCursor) < 0.30) {
            horizonLock += dt / (duration * 0.16);
            if (horizonLock >= 1) {
              horizonLock = 1;
              enterPhase3(inst, input);
              return;
            }
          } else {
            horizonLock = Math.max(0, horizonLock - dt * 0.2);
          }

          if (elapsed > p2Deadline) {
            global.S26Audio.badClick();
            ctxObj.finish(false);
          }
        } else if (subPhase === 3) {
          phase3Age += dt;

          const freshSpace = input.keys.space && !prevSpace;
          const freshLeft = input.keys.left && !prevLeft;
          const freshRight = input.keys.right && !prevRight;
          const tiltHigh = Math.abs(input.tiltX) > 0.55;
          const freshTilt = tiltHigh && !prevTiltHigh;

          prevSpace = input.keys.space;
          prevLeft = input.keys.left;
          prevRight = input.keys.right;
          prevTiltHigh = tiltHigh;

          if (phase3Age >= 0.25 && (freshSpace || freshLeft || freshRight || freshTilt)) {
            activatePrivacy(ctxObj);
          }
        }
      },

      onTimeout(ctxObj) {
        ctxObj.finish(privacyOn);
      },

      draw(ctx, ctxObj) {
        const { w, h, state, introAge, elapsed, won } = ctxObj;
        const t = state === 'intro' ? introAge : elapsed;

        // 1. Neon Concert Stadium Backdrop
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#09071d');
        bg.addColorStop(0.5, '#2e1065');
        bg.addColorStop(1, '#0f172a');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Sweeping stage spotlights
        ctx.save();
        for (let i = 0; i < 3; i++) {
          const sx = 90 + i * 120;
          const ang = Math.sin(t * 2.6 + i * 1.4) * 0.28;
          ctx.save();
          ctx.translate(sx, 120);
          ctx.rotate(ang);
          ctx.fillStyle = i === 1 ? 'rgba(56, 189, 248, 0.16)' : 'rgba(236, 72, 153, 0.16)';
          ctx.beginPath();
          ctx.moveTo(-18, 0);
          ctx.lineTo(18, 0);
          ctx.lineTo(95, 420);
          ctx.lineTo(-95, 420);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();

        // Combo pip indicator at top (1/3, 2/3, 3/3)
        if (state === 'playing') {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
          ctx.strokeStyle = '#f472b6';
          ctx.lineWidth = 2.5;
          roundRect(ctx, w / 2 - 74, 114, 148, 28, 999);
          ctx.fill();
          ctx.stroke();

          for (let p = 1; p <= 3; p++) {
            const px = w / 2 + (p - 2) * 38;
            const py = 128;
            ctx.fillStyle = p < subPhase ? '#4ade80' : p === subPhase ? '#fde047' : '#334155';
            ctx.beginPath();
            ctx.arc(px, py, 8, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 11px "Be Vietnam Pro", sans-serif';
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${subPhase}/3`, w / 2 + 64, 129);
        }

        // Bouncing crowd silhouettes
        ctx.fillStyle = '#090d1f';
        for (let i = 0; i < 9; i++) {
          const cx = i * 52 + 12;
          const bounce = Math.abs(Math.sin(t * 7 + i * 0.9)) * (subPhase === 2 ? 20 : 9);
          ctx.beginPath();
          ctx.arc(cx, 540 - bounce, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(cx - 22, 540 - bounce, 44, 130);
        }

        // 2. Central Galaxy S26 Filming / Deadline Viewfinder
        const phoneRot =
          state === 'playing' && subPhase === 2
            ? horizonCursor * 0.45 + Math.sin(elapsed * 9) * 0.08
            : 0;
        const showPrivacy = (state === 'playing' && privacyOn) || (state === 'result' && won);

        // Side blackout cones when Privacy Display activates in Phase 3 / Win!
        if (showPrivacy) {
          ctx.save();
          ctx.fillStyle = 'rgba(2, 6, 23, 0.92)';
          ctx.beginPath();
          ctx.moveTo(w / 2 - 80, 290);
          ctx.lineTo(0, 170);
          ctx.lineTo(0, 560);
          ctx.lineTo(w / 2 - 80, 480);
          ctx.closePath();
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(w / 2 + 80, 290);
          ctx.lineTo(w, 170);
          ctx.lineTo(w, 560);
          ctx.lineTo(w / 2 + 80, 480);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        const viewScale = state === 'playing' && subPhase === 1 ? 0.55 + (zoom - 1) * 0.22 : 1.5;
        drawGalaxyPhone(ctx, w / 2, 352, 240, 286, {
          rot: phoneRot,
          screenBg: subPhase === 3 && !showPrivacy ? '#450a0a' : '#1e1b4b',
          borderColor: showPrivacy ? '#4ade80' : subPhase === 3 ? '#ef4444' : '#38bdf8',
          glow: true,
          drawScreen(sctx, sw, sh) {
            if (subPhase < 3 || state === 'intro') {
              // Idol singing on stage inside camera viewfinder!
              sctx.save();
              sctx.scale(viewScale, viewScale);
              sctx.fillStyle = '#fde047';
              sctx.beginPath();
              sctx.arc(0, -18, 22, 0, Math.PI * 2);
              sctx.fill();
              sctx.font = '46px "Segoe UI Emoji", sans-serif';
              sctx.textAlign = 'center';
              sctx.textBaseline = 'middle';
              sctx.fillText('🎤', 0, -12);
              sctx.font = '24px sans-serif';
              sctx.fillText('⭐', -34, -36);
              sctx.fillText('🎶', 34, -36);
              sctx.restore();

              // Zoom badge
              sctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
              roundRect(sctx, -42, sh / 2 - 42, 84, 26, 999);
              sctx.fill();
              sctx.fillStyle = zoom >= 4.45 && zoom <= 5.55 ? '#4ade80' : '#fde047';
              sctx.font = '900 13px "Baloo 2", sans-serif';
              sctx.textAlign = 'center';
              sctx.textBaseline = 'middle';
              sctx.fillText(subPhase === 1 ? `${zoom.toFixed(1)}x` : '🔒 5.0x', 0, sh / 2 - 29);
            } else {
              // Phase 3 Boss Deadline Alert on screen!
              sctx.fillStyle = showPrivacy ? '#0c4a6e' : '#dc2626';
              roundRect(sctx, -sw / 2 + 12, -sh / 2 + 28, sw - 24, 110, 16);
              sctx.fill();
              sctx.fillStyle = '#ffffff';
              sctx.font = '40px "Segoe UI Emoji", sans-serif';
              sctx.textAlign = 'center';
              sctx.textBaseline = 'middle';
              sctx.fillText(showPrivacy ? '🛡️ 🔒' : '💼 💢', 0, -sh / 2 + 68);
              sctx.font = '900 16px "Baloo 2", sans-serif';
              sctx.fillText(showPrivacy ? 'PRIVACY ON' : 'DEADLINE!', 0, -sh / 2 + 110);
            }
          },
        });

        // Peeking neighbors in Phase 3 or Boss Result!
        if ((state === 'playing' && subPhase === 3) || state === 'result') {
          const peekAmt = state === 'playing' ? clamp(phase3Age / 0.25, 0, 1) : 1;
          Assets.drawSprite(ctx, 'peeker_orange', lerp(-60, 56, peekAmt), 500, 195, { anchor: 'feet', rot: 0.2 });
          Assets.drawSprite(ctx, 'peeker_pink', lerp(w + 60, w - 56, peekAmt), 500, 195, { anchor: 'feet', rot: -0.2 });

          if (showPrivacy) {
            drawIconBubble(ctx, 64, 244, '❓❓', { bg: '#ffffff', fontSize: 22 });
            drawIconBubble(ctx, w - 64, 244, '❓❓', { bg: '#ffffff', fontSize: 22 });
          } else if (state === 'playing') {
            drawIconBubble(ctx, 64, 244, '👀!', { bg: '#fef08a', fontSize: 22 });
            drawIconBubble(ctx, w - 64, 244, '👀!', { bg: '#fef08a', fontSize: 22 });
          }
        }

        // Sam at bottom left
        const samKey =
          state === 'result' ? (won ? 'sam_cool' : 'sam_fail') : (subPhase === 3 ? 'sam_panic' : 'sam_happy');
        Assets.drawSprite(ctx, samKey, 66, 692, 165, { anchor: 'feet' });

        // 3. Per-subphase interactive controls
        if (state === 'playing') {
          if (subPhase === 1) {
            // Zoom 1x -> 5x slider bar
            const rx = 56;
            const rw = 308;
            const ry = 574;
            ctx.fillStyle = '#1e293b';
            ctx.strokeStyle = INK;
            ctx.lineWidth = 4;
            roundRect(ctx, rx, ry, rw, 44, 22);
            ctx.fill();
            ctx.stroke();

            // 5x sweet-spot zone
            const zx = rx + ((4.45 - 1) / 5) * rw;
            const zw = ((5.55 - 4.45) / 5) * rw;
            ctx.fillStyle = 'rgba(74, 222, 128, 0.52)';
            roundRect(ctx, zx, ry + 4, zw, 36, 14);
            ctx.fill();

            const kx = rx + ((zoom - 1) / 5) * rw;
            ctx.fillStyle = zoom >= 4.45 && zoom <= 5.55 ? '#4ade80' : '#fde047';
            ctx.beginPath();
            ctx.arc(kx, ry + 22, 19, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = INK;
            ctx.font = '900 12px "Baloo 2", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('5x', kx, ry + 23);
          } else if (subPhase === 2) {
            // Horizon Lock progress + balance rail
            const inZone = Math.abs(horizonCursor) < 0.30;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
            roundRect(ctx, w / 2 - 90, 520, 180, 22, 999);
            ctx.fill();
            ctx.fillStyle = inZone ? '#4ade80' : '#38bdf8';
            roundRect(ctx, w / 2 - 86, 524, 172 * horizonLock, 14, 999);
            ctx.fill();

            const rx = 52;
            const rw = w - 104;
            const ry = 568;
            ctx.fillStyle = '#1e293b';
            ctx.strokeStyle = INK;
            ctx.lineWidth = 4;
            roundRect(ctx, rx, ry, rw, 44, 22);
            ctx.fill();
            ctx.stroke();

            const zw = rw * 0.30;
            ctx.fillStyle = inZone ? 'rgba(74, 222, 128, 0.55)' : 'rgba(56, 189, 248, 0.35)';
            roundRect(ctx, w / 2 - zw / 2, ry + 4, zw, 36, 14);
            ctx.fill();

            const kx = w / 2 + horizonCursor * (rw / 2 - 22);
            ctx.fillStyle = inZone ? '#4ade80' : '#fde047';
            ctx.beginPath();
            ctx.arc(kx, ry + 22, 19, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = INK;
            ctx.font = '900 16px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('⚖️', kx, ry + 23);
          } else if (subPhase === 3) {
            // Big tactile 🛡️ PRIVACY button
            const ready = phase3Age >= 0.25;
            ctx.fillStyle = ready ? '#38bdf8' : '#64748b';
            ctx.strokeStyle = INK;
            ctx.lineWidth = 4;
            roundRect(ctx, w / 2 - 110, 566, 220, 58, 18);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#082f49';
            ctx.font = '900 22px "Baloo 2", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('🛡️ PRIVACY 👆', w / 2, 596);
          }
        } else if (state === 'result') {
          drawIconBubble(
            ctx,
            246,
            568,
            won ? '👑 +1 ⚡ CONCERT CLEAR!' : '💥 LỘ HÀNG CONCERT!',
            { bg: won ? '#dcfce7' : '#fee2e2', fontSize: 19, tailDir: 'none' }
          );
          drawFeaturePill(ctx, w, 658, 'Boss Combo • Zoom 5x + Horizon + Privacy', won ? '👑 🎤' : '💡');
        }
      },
    };

    return inst;
  }

  global.S26Microgames = [
    createPrivacyGame,
    createHorizonGame,
    createNowNudgeGame,
    createCircleGame,
    createEraserGame,
    createChargeGame,
    createNightographyGame,
    createSunlightGame,
    createChip2nmGame,
    createQuickShareGame,
    createBossConcertGame,
  ];
})(window);
