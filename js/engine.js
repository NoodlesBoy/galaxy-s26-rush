/* =========================================================
 * S26 PANIC! × SAM — Core WarioWare Loop, Intro Phase & Card
 * ========================================================= */
(function (global) {
  'use strict';

  const LOGICAL_W = 420;
  const LOGICAL_H = 746;
  const BEST_KEY = 's26_panic_best_v2';

  const {
    INK,
    clamp,
    roundRect,
    drawSparkle,
    drawComicBurst,
    drawIntroHintBanner,
    drawCommandBanner,
    drawTimerBar,
    Particles,
  } = global.S26Art;

  const CONTROL_HINTS = {
    privacy: '📱 Nghiêng / bấm NGƯỢC hướng nhìn',
    horizon: '📱 Nghiêng / kéo giữ chấm giữa',
    nownudge: '👆 Chạm đúng bong bóng gợi ý',
    circle: '✍️ Vẽ vòng quanh món đồ',
    eraser: '👆 Chạm xóa vật thừa (né Sam)',
    charge: '👆 Chọn 65W rồi bấm liên tục',
    nightography: '👆 Kéo đèn soi rồi bấm 📸',
    sunlight: '👋 Vuốt gạt nắng rồi quét QR',
    chip2nm: '👆 Chạm diệt lũ quái Lag',
    quickshare: '👆 Vuốt ném file cho bạn bè',
    boss_concert: '🔥 Zoom 5x → Giữ thẳng → Che màn!',
    ip68_water: '📳 Lắc máy / chà văng nước',
    armor_drop: '📱 Nghiêng / chạm né vật rơi',
    vapor_cool: '📳 Lắc / vuốt thổi khí mát',
    spen_precision: '📱 Nghiêng / kéo qua cổng 1→2→3',
    powershare: '📱 Nghiêng / kéo úp khít vòng sạc',
    knox_vault: '👆 Giữ tay trong vòng & ĐỪNG rung',
    bixby_agentic: '📱 Nghiêng / vuốt theo hướng thẻ',
    audio_eraser: '👆 Kéo các thanh ồn xuống 0',
    space_zoom: '🎚️ Kéo thanh Zoom rồi bấm 📸',
    live_translate: '🔄 Xoay đĩa trùng biểu tượng',
    sketch_image: '✍️ Vẽ nối theo số 1 → 5',
    scam_shield: '👆 Kéo thả hất cuộc gọi lừa đảo',
    best_face: '👆 Bấm 📸 đúng lúc cả nhóm cười',
    smart_switch: '👇 Nhấn giữ & thả vùng xanh',
    os_updates: '📱 Nghiêng / kéo ăn 🛡️ né 🐛',
  };

  const Assets = global.S26Assets;
  const Audio = global.S26Audio;
  const MicrogameFactories = global.S26Microgames;

  const Catalogue = MicrogameFactories.map((fn) => {
    const inst = fn();
    return {
      id: inst.id,
      icon: inst.icon,
      command: inst.command,
      featureName: inst.featureName,
      featureTag: inst.featureTag,
      isBoss: Boolean(inst.isBoss),
      factory: fn,
    };
  }).sort((a, b) => Number(a.isBoss) - Number(b.isBoss));

  // DOM References
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const screenTitle = document.getElementById('screenTitle');
  const screenDemos = document.getElementById('screenDemos');
  const screenGameOver = document.getElementById('screenGameOver');
  const btnHome = document.getElementById('btnHome');
  const hudModePill = document.getElementById('hudModePill');
  const hudStageText = document.getElementById('hudStageText');
  const btnSound = document.getElementById('btnSound');
  const btnTilt = document.getElementById('btnTilt');
  const tiltDot = document.getElementById('tiltDot');
  const tiltLabel = document.getElementById('tiltLabel');
  const titleBestChip = document.getElementById('titleBestChip');
  const titleBestVal = document.getElementById('titleBestVal');
  const demoGrid = document.getElementById('demoGrid');
  const toastEl = document.getElementById('toast');

  let viewScale = 1;
  let viewOffX = 0;
  let viewOffY = 0;
  let canvasCssW = LOGICAL_W;
  let canvasCssH = LOGICAL_H;

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvasCssW = Math.max(1, rect.width);
    canvasCssH = Math.max(1, rect.height);
    canvas.width = Math.round(canvasCssW * dpr);
    canvas.height = Math.round(canvasCssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    viewScale = Math.min(canvasCssW / LOGICAL_W, canvasCssH / LOGICAL_H);
    viewOffX = (canvasCssW - LOGICAL_W * viewScale) / 2;
    viewOffY = (canvasCssH - LOGICAL_H * viewScale) / 2;
  }

  function clientToLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - viewOffX) / viewScale,
      y: (clientY - rect.top - viewOffY) / viewScale,
    };
  }

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  // =========================================================
  // Input & Real Mobile Tilt / Shake Sensor Manager
  // =========================================================
  const input = {
    pointerDown: false,
    x: LOGICAL_W / 2,
    y: LOGICAL_H / 2,
    keys: { left: false, right: false, up: false, down: false, space: false },
    tiltActive: false,
    tiltX: 0,
    tiltY: 0,
    gamma: 0,
    beta: 0,
    betaNeutral: null,
    shakeBoost: 0,
    shakeMag: 0,
    shakeDelta: 0,
    shakeEnergy: 0,
    wheelDelta: 0,
    hasSensorEvent: false,
  };

  function resetMotionTransientInputs() {
    input.tiltX = 0;
    input.tiltY = 0;
    input.betaNeutral = null;
    input.shakeDelta = 0;
    input.shakeEnergy = 0;
    input.wheelDelta = 0;
  }

  function handleOrientation(e) {
    if (
      e.beta == null ||
      e.gamma == null ||
      typeof e.beta !== 'number' ||
      typeof e.gamma !== 'number' ||
      Number.isNaN(e.beta) ||
      Number.isNaN(e.gamma) ||
      (e.beta === 0 && e.gamma === 0)
    ) {
      return;
    }
    input.hasSensorEvent = true;
    input.gamma = e.gamma;
    input.beta = e.beta;
    if (input.tiltActive) {
      if (input.betaNeutral === null) {
        input.betaNeutral = clamp(e.beta, -10, 85);
      }
      input.tiltX = clamp(e.gamma / 26 + input.shakeBoost, -1, 1);
      input.tiltY = clamp((e.beta - input.betaNeutral) / 26, -1, 1);
    }
  }

  function handleMotion(e) {
    if (!input.tiltActive) return;
    const hasPure = e.acceleration && typeof e.acceleration.x === 'number';
    const acc = hasPure ? e.acceleration : e.accelerationIncludingGravity;
    if (!acc || typeof acc.x !== 'number') return;

    const ax = acc.x || 0;
    const ay = acc.y || 0;
    const az = acc.z || 0;

    if (Math.abs(ax) > 5.5) {
      input.shakeBoost = clamp(-ax / 10, -0.8, 0.8);
    }

    const rawMag = Math.hypot(ax, ay, az);
    const dynMag = hasPure ? rawMag : Math.max(0, rawMag - 9.81);
    input.shakeMag = clamp(dynMag / 14, 0, 2);
    if (dynMag > 3.2) {
      input.shakeDelta = Math.min(2.5, input.shakeDelta + input.shakeMag * 0.14);
    }
  }

  function updateTiltUi() {
    tiltDot.classList.toggle('on', input.tiltActive);
    tiltLabel.textContent = input.tiltActive ? 'Lắc: BẬT' : 'Lắc';
  }

  async function enableMotionSensors(fromButton = false) {
    if (typeof window.DeviceOrientationEvent === 'undefined') {
      if (fromButton) showToast('💡 Dùng kéo chuột hoặc phím ← → nhé!');
      return false;
    }
    try {
      const requests = [];
      let orientIdx = -1;
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        orientIdx = requests.length;
        requests.push(DeviceOrientationEvent.requestPermission());
      }
      if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
        requests.push(DeviceMotionEvent.requestPermission());
      }
      if (requests.length > 0) {
        const results = await Promise.allSettled(requests);
        if (orientIdx >= 0) {
          const oRes = results[orientIdx];
          if (oRes.status !== 'fulfilled' || oRes.value !== 'granted') {
            if (fromButton) showToast('Vẫn chơi mượt bằng chạm/kéo!');
            return false;
          }
        }
      }
      input.tiltActive = true;
      updateTiltUi();
      window.addEventListener('deviceorientation', handleOrientation, true);
      window.addEventListener('devicemotion', handleMotion, true);
      if (fromButton) {
        setTimeout(() => {
          showToast(input.hasSensorEvent ? '📱 Đã bật cảm biến lắc/nghiêng!' : '💻 Trên PC: dùng kéo / bấm / ← →');
        }, 350);
      }
      return true;
    } catch (_e) {
      if (fromButton) showToast('💡 Chơi bằng chạm/kéo!');
      return false;
    }
  }

  btnTilt.addEventListener('click', () => {
    document.activeElement?.blur?.();
    Audio.tap();
    if (input.tiltActive) {
      input.tiltActive = false;
      input.shakeMag = 0;
      input.shakeBoost = 0;
      resetMotionTransientInputs();
      updateTiltUi();
      showToast('Đã tắt cảm biến lắc');
    } else {
      enableMotionSensors(true);
    }
  });

  // =========================================================
  // Core Game State (now with dedicated 'intro' cutscene!)
  // =========================================================
  const particles = new Particles();

  function loadBestScore() {
    try {
      return Number(localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch (_e) {
      return 0;
    }
  }

  const game = {
    mode: 'arcade',
    demoId: null,
    phase: 'title', // 'title' | 'intermission' | 'speedup' | 'intro' | 'playing' | 'result' | 'gameover'
    phaseAge: 0,
    stage: 0,
    regularPlayed: 0,
    bossLifeRestored: false,
    score: 0,
    best: loadBestScore(),
    lives: 4,
    maxLives: 4,
    speed: 1.0,
    maxSpeed: 1.0,
    queue: [],
    current: null,
    introDur: 1.2,
    duration: 5.0,
    elapsed: 0,
    wonCurrent: null,
    lastWon: null,
    lastFeature: null,
    clearedSet: new Set(),
    shake: 0,
    lastTickSecond: -1,
    totalTime: 0,
  };

  function getRankTitle(score) {
    if (score <= 2) return 'Tập Sự S26 😅';
    if (score <= 6) return 'Thoát Quê Cứng 😎';
    if (score <= 12) return 'Chiến Thần S26 🔥';
    if (score <= 20) return 'Bậc Thầy Galaxy AI ✨';
    if (score <= 25) return 'Huyền Thoại S26 Ultra 👑';
    return 'Đế Vương Galaxy S26 🏆';
  }

  function refreshBestUi() {
    if (game.best > 0) {
      titleBestChip.hidden = false;
      titleBestVal.textContent = String(game.best);
    } else {
      titleBestChip.hidden = true;
    }
  }

  function buildNextQueue(isFirstRun) {
    const rest = Catalogue.filter((c) => !c.isBoss && c.id !== 'privacy');
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    if (isFirstRun) {
      const priv = Catalogue.find((c) => c.id === 'privacy');
      return [priv, ...rest];
    }
    const all = Catalogue.filter((c) => !c.isBoss);
    for (let i = all.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [all[i], all[j]] = [all[j], all[i]];
    }
    if (game.current && all[0].id === game.current.id && all.length > 1) {
      [all[0], all[1]] = [all[1], all[0]];
    }
    return all;
  }

  function setOverlays(activeEl) {
    [screenTitle, screenDemos, screenGameOver].forEach((el) => {
      el.classList.toggle('active', el === activeEl);
    });
    const inRun = activeEl === null;
    btnHome.hidden = !inRun;
    hudModePill.hidden = !inRun;
  }

  function startArcade() {
    document.activeElement?.blur?.();
    Audio.ensure();
    Audio.tap();
    if (!input.tiltActive && typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission !== 'function') {
      enableMotionSensors(false);
    }

    game.mode = 'arcade';
    game.demoId = null;
    game.stage = 0;
    game.regularPlayed = 0;
    game.bossLifeRestored = false;
    game.score = 0;
    game.lives = game.maxLives;
    game.speed = 1.0;
    game.maxSpeed = 1.0;
    game.lastWon = null;
    game.lastFeature = null;
    game.clearedSet = new Set();
    game.queue = buildNextQueue(true);

    setOverlays(null);
    enterIntermission();
  }

  function startDemo(featureId) {
    document.activeElement?.blur?.();
    Audio.ensure();
    Audio.tap();
    if (!input.tiltActive && typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission !== 'function') {
      enableMotionSensors(false);
    }

    const item = Catalogue.find((c) => c.id === featureId);
    if (!item) return;

    game.mode = 'demo';
    game.demoId = featureId;
    game.stage = 0;
    game.regularPlayed = 0;
    game.bossLifeRestored = false;
    game.score = 0;
    game.lives = 1;
    game.speed = 1.0;
    game.maxSpeed = 1.0;
    game.lastWon = null;
    game.lastFeature = null;
    game.clearedSet = new Set();
    game.queue = [item];

    setOverlays(null);
    launchNextMicrogame();
  }

  function returnToTitle() {
    Audio.stopBgm();
    Audio.tap();
    game.phase = 'title';
    game.current = null;
    particles.clear();
    refreshBestUi();
    setOverlays(screenTitle);
  }

  function enterIntermission() {
    game.phase = 'intermission';
    game.phaseAge = 0;
    Audio.stopBgm();
    Audio.intermissionJingle(game.lastWon);
    const upcomingBoss = game.mode === 'arcade' && game.queue[0] && game.queue[0].isBoss;
    hudStageText.textContent = upcomingBoss
      ? `👑 BOSS • ${game.speed.toFixed(1)}x`
      : `#${String(game.stage + 1).padStart(2, '0')} • ${game.speed.toFixed(1)}x`;
  }

  function enterSpeedUp() {
    game.phase = 'speedup';
    game.phaseAge = 0;
    game.speed = Math.min(1.55, Number((game.speed + 0.12).toFixed(2)));
    game.maxSpeed = Math.max(game.maxSpeed, game.speed);
    Audio.stopBgm();
    Audio.speedUp();
    particles.burst(LOGICAL_W / 2, LOGICAL_H * 0.46, 30, {
      colors: ['#fde047', '#38bdf8', '#f472b6', '#4ade80'],
      speed: 310,
      size: 13,
    });
    hudStageText.textContent = `⚡ ${game.speed.toFixed(1)}x!`;
  }

  function makeMicrogameCtx() {
    return {
      w: LOGICAL_W,
      h: LOGICAL_H,
      state: game.phase, // 'intro' | 'playing' | 'result'
      introAge: game.phase === 'intro' ? game.phaseAge : game.introDur,
      elapsed: game.elapsed,
      duration: game.duration,
      speed: game.speed,
      won: game.wonCurrent,
      resultAge: game.phase === 'result' ? game.phaseAge : 0,
      input,
      particles,
      finish: finishCurrentMicrogame,
    };
  }

  function launchNextMicrogame() {
    if (game.queue.length === 0) {
      game.queue = buildNextQueue(false);
    }
    const meta = game.queue.shift();
    const inst = meta.factory();
    game.current = inst;
    game.stage += 1;
    if (!inst.isBoss) {
      game.regularPlayed += 1;
    }
    game.bossLifeRestored = false;
    // Generous intro window (+1.2s) so players watch the silent gag AND see the control cue before the timer starts!
    const baseIntro = (inst.introDuration || 1.2) + 1.2;
    game.introDur = Math.max(1.45, baseIntro / Math.pow(game.speed, 0.35));

    // Generous, phone-friendly play duration (keep survival stages snappy while giving goal stages +55% breathing room!)
    const durScale = inst.isBoss ? 1.45 : inst.isSurvival ? 1.15 : 1.55;
    const minPlay = inst.isBoss ? 8.8 : inst.isSurvival ? 4.6 : 4.8;
    game.duration = Math.max(minPlay, (inst.baseDuration * durScale) / Math.pow(game.speed, 0.48));
    game.elapsed = 0;
    game.wonCurrent = null;
    game.phase = 'intro';
    game.phaseAge = 0;
    game.lastTickSecond = -1;
    resetMotionTransientInputs();
    particles.clear();

    hudStageText.textContent =
      game.mode === 'demo'
        ? `${inst.icon} ${inst.featureName}`
        : inst.isBoss
          ? `👑 BOSS • ${game.speed.toFixed(1)}x`
          : `#${String(game.stage).padStart(2, '0')} • ${game.speed.toFixed(1)}x`;

    inst.init(makeMicrogameCtx());
  }

  function startPlayingPhase() {
    game.phase = 'playing';
    game.phaseAge = 0;
    game.elapsed = 0;
    Audio.startBgm(game.speed);
  }

  function finishCurrentMicrogame(won) {
    if (game.phase !== 'playing') return;
    game.phase = 'result';
    game.phaseAge = 0;
    game.wonCurrent = Boolean(won);
    game.lastWon = Boolean(won);
    game.lastFeature = {
      name: game.current.featureName,
      icon: game.current.icon,
    };
    Audio.stopBgm();

    if (won) {
      game.score += 1;
      game.clearedSet.add(game.current.id);
      if (game.mode === 'arcade' && game.current.isBoss) {
        const prevLives = game.lives;
        game.lives = Math.min(game.maxLives, game.lives + 1);
        game.bossLifeRestored = game.lives > prevLives;
        Audio.sparkle();
      }
      if (game.mode === 'arcade' && game.score > game.best) {
        game.best = game.score;
        try { localStorage.setItem(BEST_KEY, String(game.best)); } catch (_e) {}
      }
      Audio.win();
      particles.burst(LOGICAL_W / 2, 165, 22, {
        colors: ['#4ade80', '#38bdf8', '#fde047', '#f472b6'],
        speed: 240,
      });
    } else {
      game.bossLifeRestored = false;
      game.lives = Math.max(0, game.lives - 1);
      game.shake = 12;
      Audio.lose();
    }
  }

  function enterGameOver() {
    game.phase = 'gameover';
    Audio.stopBgm();
    renderGameOverUi();
    setOverlays(screenGameOver);
  }

  // =========================================================
  // Visual-First Intermission & Speed Up Screens starring SAM
  // =========================================================
  function drawBatteryLife(ctx, x, y, alive, cracking, t) {
    ctx.save();
    ctx.translate(x, y);
    if (cracking) ctx.rotate(Math.sin(t * 45) * 0.2);

    ctx.fillStyle = alive ? '#22c55e' : '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    roundRect(ctx, -18, -26, 36, 52, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = alive ? '#86efac' : '#475569';
    roundRect(ctx, -8, -33, 16, 7, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = alive ? '#052e16' : '#ef4444';
    ctx.font = '900 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(alive ? '⚡' : '✕', 0, 2);
    ctx.restore();
  }

  function drawIntermission(ctx) {
    const w = LOGICAL_W;
    const h = LOGICAL_H;
    const t = game.phaseAge;

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(0.55, '#1e1b4b');
    bg.addColorStop(1, '#0b1024');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Sunburst rays
    ctx.save();
    ctx.translate(w / 2, h * 0.48);
    ctx.rotate(t * 0.45);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-28, -460);
      ctx.lineTo(28, -460);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    const upcomingBoss = game.mode === 'arcade' && game.queue[0] && game.queue[0].isBoss;
    if (upcomingBoss) {
      const grad = ctx.createLinearGradient(w / 2 - 122, 102, w / 2 + 122, 150);
      grad.addColorStop(0, '#fde047');
      grad.addColorStop(0.55, '#f472b6');
      grad.addColorStop(1, '#c084fc');
      ctx.fillStyle = grad;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      roundRect(ctx, w / 2 - 126, 100, 252, 52, 999);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = INK;
      ctx.font = '900 22px "Baloo 2", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('👑 BOSS STAGE!', w / 2, 127);
    } else {
      // Clean stage number pill
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      roundRect(ctx, w / 2 - 78, 102, 156, 48, 999);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = INK;
      ctx.font = '900 28px "Baloo 2", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`#${String(game.stage + 1).padStart(2, '0')}`, w / 2, 127);
    }

    // Battery Lives (centered symmetrically for 4 lives)
    const spacing = game.maxLives >= 4 ? 50 : 58;
    for (let i = 0; i < game.maxLives; i++) {
      const alive = i < game.lives;
      const justLost = game.lastWon === false && i === game.lives;
      const bx = w / 2 + (i - (game.maxLives - 1) / 2) * spacing;
      drawBatteryLife(ctx, bx, 206, alive, justLost, t);
    }

    // Real SAM Sprite celebrating or reacting!
    const bounce = Math.abs(Math.sin(t * 7)) * 18;
    const samKey = game.lastWon === true ? 'sam_cool' : game.lastWon === false ? 'sam_fail' : 'sam_happy';
    Assets.drawSprite(ctx, samKey, w / 2, 534 - bounce, 286, { anchor: 'feet' });

    // Clean 1-line feature pill (zero clutter!)
    if (game.lastFeature) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
      ctx.lineWidth = 2.5;
      roundRect(ctx, w / 2 - 130, 568, 260, 44, 999);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 15px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${game.lastFeature.icon} ${game.lastFeature.name}`, w / 2, 591);
    }

    // Compact icon stats
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '900 18px "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`⭐ ${game.score}   •   ⚡ ${game.speed.toFixed(1)}x`, w / 2, 666);
  }

  function drawSpeedUp(ctx) {
    const w = LOGICAL_W;
    const h = LOGICAL_H;
    const t = game.phaseAge;

    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.34)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 16; i++) {
      const y = ((i * 55 + t * 650) % (h + 100)) - 50;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y - 35);
      ctx.stroke();
    }

    const pulse = 1 + Math.sin(t * 22) * 0.08;
    ctx.save();
    ctx.translate(w / 2, h * 0.44);
    ctx.scale(pulse, pulse);
    drawComicBurst(ctx, 0, 0, 175, 130, 12, '#fde047', INK, t * 2);
    ctx.fillStyle = '#dc2626';
    ctx.font = '900 44px "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SPEED UP!', 0, -14);
    ctx.fillStyle = INK;
    ctx.font = '900 28px "Baloo 2", sans-serif';
    ctx.fillText(`⚡ ${game.speed.toFixed(1)}x ⚡`, 0, 34);
    ctx.restore();
  }

  function drawResultStamp(ctx) {
    const t = Math.min(1, game.phaseAge / 0.16);
    const scale = 1.6 - 0.6 * (1 - Math.pow(1 - t, 3));
    const label = game.wonCurrent ? '✓ NICE!' : '✕ OOPS!';
    ctx.save();
    ctx.translate(LOGICAL_W / 2, 88);
    ctx.scale(scale, scale);
    ctx.rotate(game.wonCurrent ? -0.04 : 0.04);

    ctx.font = '900 24px "Baloo 2", sans-serif';
    const bw = Math.max(152, ctx.measureText(label).width + 44);
    const bh = 44;
    ctx.fillStyle = game.wonCurrent ? '#22c55e' : '#ef4444';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    roundRect(ctx, -bw / 2, -bh / 2, bw, bh, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 2);
    ctx.restore();

    if (game.wonCurrent && game.bossLifeRestored) {
      ctx.save();
      const bounce = Math.sin(game.phaseAge * 14) * 4;
      ctx.translate(LOGICAL_W / 2, 134 + bounce);
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      roundRect(ctx, -64, -18, 128, 36, 999);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = '900 18px "Baloo 2", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+1 ⚡ PIN!', 0, 1);
      ctx.restore();
    }
  }

  // =========================================================
  // Main 60fps Loop
  // =========================================================
  let lastTs = performance.now();

  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    game.totalTime += dt;

    input.shakeBoost *= Math.pow(0.06, dt);
    input.shakeEnergy = clamp(
      Math.max(input.shakeEnergy * Math.pow(0.08, dt), Math.min(1, input.shakeMag * 0.7)),
      0,
      1
    );
    input.shakeMag *= Math.pow(0.04, dt);
    if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 36);

    if (game.phase === 'intermission') {
      game.phaseAge += dt;
      if (game.phaseAge >= 1.55) {
        launchNextMicrogame();
      }
    } else if (game.phase === 'speedup') {
      game.phaseAge += dt;
      if (game.phaseAge >= 1.35) {
        launchNextMicrogame();
      }
    } else if (game.phase === 'intro' && game.current) {
      game.phaseAge += dt;
      game.current.update(dt, makeMicrogameCtx());
      if (game.phaseAge >= game.introDur) {
        startPlayingPhase();
      }
    } else if (game.phase === 'playing' && game.current) {
      game.elapsed += dt;
      game.phaseAge += dt;
      const remain = game.duration - game.elapsed;

      if (remain <= 2.1 && remain > 0) {
        const secBucket = Math.ceil(remain * 2);
        if (secBucket !== game.lastTickSecond) {
          game.lastTickSecond = secBucket;
          Audio.tick(remain < 1.1);
        }
      }

      game.current.update(dt, makeMicrogameCtx());

      if (game.phase === 'playing' && game.elapsed >= game.duration) {
        game.current.onTimeout(makeMicrogameCtx());
      }
    } else if (game.phase === 'result' && game.current) {
      game.phaseAge += dt;
      game.elapsed += dt;
      game.current.update(dt, makeMicrogameCtx());

      const targetDur = game.wonCurrent
        ? game.current.winPunchlineDur || 1.85
        : game.current.losePunchlineDur || 1.75;

      if (game.phaseAge >= targetDur) {
        if (game.mode === 'demo' || game.lives <= 0) {
          enterGameOver();
        } else if (game.current.isBoss) {
          enterSpeedUp();
        } else if (game.regularPlayed > 0 && game.regularPlayed % 8 === 0) {
          const bossItem = Catalogue.find((c) => c.isBoss);
          if (bossItem) game.queue.unshift(bossItem);
          enterIntermission();
        } else if (game.regularPlayed > 0 && game.regularPlayed % 5 === 0) {
          enterSpeedUp();
        } else {
          enterIntermission();
        }
      }
    }

    input.shakeDelta = 0;
    input.wheelDelta = 0;

    particles.update(dt);

    // Render
    ctx.save();
    ctx.fillStyle = '#070b1a';
    ctx.fillRect(0, 0, canvasCssW, canvasCssH);

    const sx = game.shake > 0 ? (Math.random() - 0.5) * game.shake : 0;
    const sy = game.shake > 0 ? (Math.random() - 0.5) * game.shake : 0;
    ctx.translate(viewOffX + sx, viewOffY + sy);
    ctx.scale(viewScale, viewScale);

    ctx.beginPath();
    ctx.rect(0, 0, LOGICAL_W, LOGICAL_H);
    ctx.clip();

    if (game.phase === 'intermission') {
      drawIntermission(ctx);
    } else if (game.phase === 'speedup') {
      drawSpeedUp(ctx);
    } else if ((game.phase === 'intro' || game.phase === 'playing' || game.phase === 'result') && game.current) {
      const mctx = makeMicrogameCtx();
      game.current.draw(ctx, mctx);
      particles.draw(ctx);

      if (game.phase === 'intro') {
        drawIntroHintBanner(
          ctx,
          LOGICAL_W,
          LOGICAL_H,
          game.current.command,
          CONTROL_HINTS[game.current.id] || '',
          game.phaseAge,
          game.introDur
        );
      } else if (game.phase === 'playing') {
        // Keep banner cleanly docked at top so gameplay center stays 100% visible!
        drawCommandBanner(
          ctx,
          LOGICAL_W,
          LOGICAL_H,
          game.current.command,
          game.current.bannerElapsed ?? game.elapsed,
          { topOnly: true }
        );
        drawTimerBar(ctx, LOGICAL_W, LOGICAL_H, 1 - game.elapsed / game.duration, game.totalTime);
      } else if (game.phase === 'result') {
        drawResultStamp(ctx);
      }
    } else {
      ctx.fillStyle = '#090e21';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      for (let i = 0; i < 10; i++) {
        const px = (i * 83 + game.totalTime * 14) % LOGICAL_W;
        const py = (i * 119 + Math.sin(game.totalTime + i) * 18) % LOGICAL_H;
        drawSparkle(ctx, px, py, 6, i % 2 === 0 ? 'rgba(56,189,248,0.28)' : 'rgba(192,132,252,0.25)', game.totalTime + i);
      }
    }

    ctx.restore();
    requestAnimationFrame(tick);
  }

  // =========================================================
  // Compact Visual Demo Picker, Game Over & SAM PNG Scorecard
  // =========================================================
  function populateDemoPicker() {
    demoGrid.innerHTML = '';
    for (const item of Catalogue) {
      const btn = document.createElement('button');
      btn.className = item.isBoss ? 'demo-card boss' : 'demo-card';
      btn.innerHTML = `
        <span class="demo-card-icon">${item.icon}</span>
        <span class="demo-card-cmd">${item.command}</span>
        <span class="demo-card-feat">${item.isBoss ? '👑 ' : '✦ '}${item.featureName}</span>
      `;
      btn.addEventListener('click', () => startDemo(item.id));
      demoGrid.appendChild(btn);
    }
  }

  function renderGameOverUi() {
    const modeLabel = document.getElementById('goModeLabel');
    const scoreEl = document.getElementById('goScore');
    const rankEl = document.getElementById('goRankTitle');
    const bestEl = document.getElementById('goBest');
    const maxSpEl = document.getElementById('goMaxSpeed');
    const featList = document.getElementById('goFeatureList');
    const replayBtn = document.getElementById('btnReplay');
    const goSamImg = document.getElementById('goSamImg');

    if (game.mode === 'demo' && game.current) {
      modeLabel.textContent = game.current.featureName.toUpperCase();
      scoreEl.textContent = game.wonCurrent ? '✓' : '✕';
      rankEl.textContent = game.wonCurrent ? 'Quá đỉnh! 🔥' : 'Thử lại nha! 😅';
      replayBtn.textContent = `↻ ${game.current.featureName.toUpperCase()}`;
      goSamImg.src = game.wonCurrent ? 'assets/sam_cool.png' : 'assets/sam_fail.png';
    } else {
      modeLabel.textContent = 'ĐIỂM SỐ';
      scoreEl.textContent = String(game.score);
      rankEl.textContent = getRankTitle(game.score);
      replayBtn.textContent = '↻ CHƠI LẠI NGAY';
      goSamImg.src = game.score >= 3 ? 'assets/sam_cool.png' : 'assets/sam_fail.png';
    }

    bestEl.textContent = String(game.best);
    maxSpEl.textContent = `${game.maxSpeed.toFixed(1)}x`;

    const unlockedEl = document.getElementById('goUnlockedHeader');
    if (unlockedEl) {
      unlockedEl.textContent = `✦ ĐÃ MỞ ${game.clearedSet.size} / ${Catalogue.length} TÍNH NĂNG`;
    }

    featList.innerHTML = '';
    for (const item of Catalogue) {
      const cleared = game.clearedSet.has(item.id);
      const b = document.createElement('button');
      b.className = `feat-badge${cleared ? ' cleared' : ''}${item.isBoss ? ' boss' : ''}`;
      b.innerHTML = `
        <span class="feat-badge-ico">${item.icon}</span>
        <div>
          <div class="feat-badge-name">${item.featureName}</div>
          <div class="feat-badge-stat">${cleared ? '✓ Đã mở' : '▶ Thử'}</div>
        </div>
      `;
      b.addEventListener('click', () => startDemo(item.id));
      featList.appendChild(b);
    }
  }

  function drawWrappedFeatureName(c, text, cx, cy, maxW, lineH) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return;

    const lines = [];
    let cur = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${cur} ${words[i]}`;
      if (c.measureText(candidate).width <= maxW) {
        cur = candidate;
      } else {
        lines.push(cur);
        cur = words[i];
      }
    }
    lines.push(cur);

    if (lines.length > 2) {
      const mid = Math.ceil(words.length / 2);
      const line1 = words.slice(0, mid).join(' ');
      const line2 = words.slice(mid).join(' ');
      c.fillText(line1, cx, cy - lineH / 2, maxW);
      c.fillText(line2, cx, cy + lineH / 2, maxW);
    } else if (lines.length === 2) {
      c.fillText(lines[0], cx, cy - lineH / 2, maxW);
      c.fillText(lines[1], cx, cy + lineH / 2, maxW);
    } else {
      c.fillText(lines[0], cx, cy, maxW);
    }
  }

  function drawVectorSamEmblem(c, cx, cy, isFail) {
    c.save();
    c.translate(cx, cy);

    // Glow halo
    const halo = c.createRadialGradient(0, -10, 14, 0, -10, 96);
    halo.addColorStop(0, isFail ? 'rgba(248, 113, 113, 0.45)' : 'rgba(56, 189, 248, 0.45)');
    halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
    c.fillStyle = halo;
    c.beginPath();
    c.arc(0, -10, 96, 0, Math.PI * 2);
    c.fill();

    // Galaxy S26 frame behind Sam emblem
    c.fillStyle = '#1e293b';
    c.strokeStyle = '#38bdf8';
    c.lineWidth = 4;
    roundRect(c, -52, -88, 104, 176, 18);
    c.fill();
    c.stroke();

    c.fillStyle = '#0f172a';
    roundRect(c, -44, -80, 88, 160, 12);
    c.fill();

    // Stylized vector Sam/Trophy emblem
    c.fillStyle = isFail ? '#fca5a5' : '#fde047';
    c.strokeStyle = INK;
    c.lineWidth = 4;
    c.beginPath();
    c.arc(0, -18, 32, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Expressive eyes + mouth
    c.fillStyle = INK;
    if (isFail) {
      c.font = '900 16px sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('✕  ✕', 0, -22);
      c.beginPath();
      c.arc(0, -4, 10, Math.PI * 1.15, Math.PI * 1.85);
      c.lineWidth = 3;
      c.stroke();
    } else {
      c.beginPath();
      c.arc(-10, -22, 4, 0, Math.PI * 2);
      c.arc(10, -22, 4, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.arc(0, -14, 13, 0.15 * Math.PI, 0.85 * Math.PI);
      c.lineWidth = 3.5;
      c.stroke();
    }

    // Trophy base / S26 badge
    c.fillStyle = isFail ? '#ef4444' : '#38bdf8';
    c.strokeStyle = INK;
    c.lineWidth = 3;
    roundRect(c, -30, 24, 60, 28, 10);
    c.fill();
    c.stroke();

    c.fillStyle = '#ffffff';
    c.font = '900 14px "Baloo 2", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(isFail ? 'OOPS!' : '🏆 S26', 0, 39);

    drawSparkle(c, -46, -64, 12, '#fde047', 0.2);
    drawSparkle(c, 48, -56, 10, '#f472b6', 0.7);
    c.restore();
  }

  function drawShareCardScene(c, useVectorFallback) {
    const W = 720;
    const H = 1280;

    const g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#090f29');
    g.addColorStop(0.5, '#1e1b4b');
    g.addColorStop(1, '#070b1a');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);

    // Top Header (y: 40..155)
    c.fillStyle = 'rgba(56, 189, 248, 0.2)';
    c.strokeStyle = '#38bdf8';
    c.lineWidth = 3;
    roundRect(c, 160, 40, 400, 44, 999);
    c.fill();
    c.stroke();

    c.fillStyle = '#bae6fd';
    c.font = '800 18px "Be Vietnam Pro", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('✦ SAMSUNG GALAXY S26 SERIES', 360, 63);

    c.fillStyle = '#fde047';
    c.font = '900 58px "Baloo 2", sans-serif';
    c.fillText('S26 PANIC! × SAM', 360, 128);

    // Hero Summary Card (x: 42, y: 185, w: 636, h: 270)
    c.fillStyle = 'rgba(15, 23, 42, 0.85)';
    c.strokeStyle = '#818cf8';
    c.lineWidth = 4;
    roundRect(c, 42, 185, 636, 270, 30);
    c.fill();
    c.stroke();

    const isFail = game.score === 0 && game.mode === 'arcade';
    const samKey = isFail ? 'sam_fail' : 'sam_cool';
    let drewSprite = false;
    if (!useVectorFallback) {
      drewSprite = Assets.drawSprite(c, samKey, 174, 438, 240, { anchor: 'feet' });
    }
    if (!drewSprite) {
      drawVectorSamEmblem(c, 174, 322, isFail);
    }
    drawSparkle(c, 84, 232, 18, '#fde047', 0.3);
    drawSparkle(c, 268, 246, 15, '#e879f9', 0.8);

    // Hero right side stats
    const rx = 468;
    c.fillStyle = '#fde047';
    c.font = '900 96px "Baloo 2", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(String(game.score), rx, 256);

    c.fillStyle = '#ffffff';
    c.font = '900 24px "Baloo 2", sans-serif';
    c.fillText(getRankTitle(game.score), rx, 320, 352);

    c.fillStyle = '#cbd5e1';
    c.font = '800 19px "Be Vietnam Pro", sans-serif';
    c.fillText(`🏆 ${game.best}   •   ⚡ ${game.maxSpeed.toFixed(1)}x`, rx, 364);

    c.fillStyle = 'rgba(56, 189, 248, 0.2)';
    c.strokeStyle = '#38bdf8';
    c.lineWidth = 2;
    roundRect(c, rx - 126, 390, 252, 38, 999);
    c.fill();
    c.stroke();

    c.fillStyle = '#bae6fd';
    c.font = '800 16px "Be Vietnam Pro", sans-serif';
    c.fillText(`✦ ${game.clearedSet.size} / ${Catalogue.length} Tính năng`, rx, 410);

    // 5x5 Regular Feature Grid (25 regular stages, y: 486..1036)
    const regularItems = Catalogue.filter((it) => !it.isBoss).slice(0, 25);
    const cellW = 118;
    const cellH = 102;
    const gap = 10;
    const gridX = 45;
    const gridY = 486;

    regularItems.forEach((item, idx) => {
      const col = idx % 5;
      const row = Math.floor(idx / 5);
      const cx = gridX + col * (cellW + gap);
      const cy = gridY + row * (cellH + gap);
      const cleared = game.clearedSet.has(item.id);

      c.fillStyle = cleared ? 'rgba(37, 99, 235, 0.28)' : 'rgba(15, 23, 42, 0.72)';
      c.strokeStyle = cleared ? '#38bdf8' : 'rgba(148, 163, 184, 0.25)';
      c.lineWidth = cleared ? 2.5 : 1.5;
      roundRect(c, cx, cy, cellW, cellH, 16);
      c.fill();
      c.stroke();

      if (cleared) {
        c.fillStyle = '#22c55e';
        c.beginPath();
        c.arc(cx + cellW - 15, cy + 15, 9, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#ffffff';
        c.font = '900 11px sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('✓', cx + cellW - 15, cy + 16);
      }

      c.font = '900 28px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#ffffff';
      c.fillText(item.icon, cx + cellW / 2, cy + 36);

      c.fillStyle = cleared ? '#ffffff' : '#94a3b8';
      c.font = '800 11.5px "Be Vietnam Pro", sans-serif';
      drawWrappedFeatureName(c, item.featureName, cx + cellW / 2, cy + 74, cellW - 12, 14);
    });

    // 1 Full-width Boss Banner (x: 45, y: 1052, w: 630, h: 72)
    const bossItem = Catalogue.find((it) => it.isBoss);
    const bossCleared = bossItem ? game.clearedSet.has(bossItem.id) : false;
    c.fillStyle = bossCleared
      ? 'rgba(250, 204, 21, 0.2)'
      : 'rgba(30, 41, 59, 0.75)';
    c.strokeStyle = bossCleared ? '#fde047' : 'rgba(253, 224, 71, 0.45)';
    c.lineWidth = 2.5;
    roundRect(c, 45, 1052, 630, 72, 18);
    c.fill();
    c.stroke();

    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillStyle = '#fde047';
    c.font = '900 21px "Baloo 2", "Be Vietnam Pro", sans-serif';
    c.fillText(`${bossItem ? bossItem.icon : '🎤'} 👑 Boss: Concert`, 68, 1089);

    c.textAlign = 'right';
    c.fillStyle = bossCleared ? '#4ade80' : '#94a3b8';
    c.font = '800 16px "Be Vietnam Pro", sans-serif';
    c.fillText(bossCleared ? '✓ Đã chinh phục' : 'Chưa mở', 652, 1089);

    // Footer (y: 1218)
    c.textAlign = 'center';
    c.fillStyle = '#38bdf8';
    c.font = '800 20px "Be Vietnam Pro", sans-serif';
    c.fillText('📱 Galaxy S26 Series Experience • S26 PANIC! × SAM', 360, 1218);
  }

  function downloadShareCard() {
    Audio.sparkle();
    const out = document.createElement('canvas');
    out.width = 720;
    out.height = 1280;
    const c = out.getContext('2d');

    drawShareCardScene(c, false);

    let dataUrl = '';
    try {
      dataUrl = out.toDataURL('image/png');
    } catch (_err) {
      const cleanOut = document.createElement('canvas');
      cleanOut.width = 720;
      cleanOut.height = 1280;
      const cleanCtx = cleanOut.getContext('2d');
      drawShareCardScene(cleanCtx, true);
      dataUrl = cleanOut.toDataURL('image/png');
    }

    const link = document.createElement('a');
    link.download = `S26-Panic-Sam-${game.score}.png`;
    link.href = dataUrl;
    link.click();
    showToast('📸 Đã lưu ảnh thành tích!');
  }

  // =========================================================
  // Events
  // =========================================================
  canvas.addEventListener('pointerdown', (e) => {
    Audio.ensure();
    const p = clientToLogical(e.clientX, e.clientY);
    input.pointerDown = true;
    input.x = p.x;
    input.y = p.y;
    try { canvas.setPointerCapture(e.pointerId); } catch (_err) {}
    if (game.phase === 'playing' && game.current && game.current.onPointerDown) {
      game.current.onPointerDown(p.x, p.y, makeMicrogameCtx());
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    const p = clientToLogical(e.clientX, e.clientY);
    input.x = p.x;
    input.y = p.y;
    if (game.phase === 'playing' && game.current && game.current.onPointerMove) {
      game.current.onPointerMove(p.x, p.y, input.pointerDown, makeMicrogameCtx());
    }
  });

  function endPointer(e) {
    if (!input.pointerDown) return;
    const p = clientToLogical(e.clientX, e.clientY);
    input.pointerDown = false;
    input.x = p.x;
    input.y = p.y;
    if (game.phase === 'playing' && game.current && game.current.onPointerUp) {
      game.current.onPointerUp(p.x, p.y, makeMicrogameCtx());
    }
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  canvas.addEventListener('wheel', (e) => {
    if (game.phase !== 'playing' || !game.current) return;
    e.preventDefault();
    const p = clientToLogical(e.clientX, e.clientY);
    input.wheelDelta += e.deltaY;
    if (game.current.onWheel) {
      game.current.onWheel(e.deltaY, p.x, p.y, makeMicrogameCtx());
    }
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (
      (game.phase === 'intro' || game.phase === 'playing') &&
      (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'Space' || e.code === 'Enter')
    ) {
      e.preventDefault();
    }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.keys.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.keys.right = true;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') input.keys.up = true;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') input.keys.down = true;
    if (e.code === 'Space' || e.code === 'Enter') input.keys.space = true;
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.keys.right = false;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') input.keys.up = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') input.keys.down = false;
    if (e.code === 'Space' || e.code === 'Enter') input.keys.space = false;
  });
  window.addEventListener('blur', () => {
    input.keys.left = false;
    input.keys.right = false;
    input.keys.up = false;
    input.keys.down = false;
    input.keys.space = false;
  });

  document.getElementById('btnPlayArcade').addEventListener('click', startArcade);
  document.getElementById('btnOpenDemos').addEventListener('click', () => {
    Audio.ensure();
    Audio.tap();
    setOverlays(screenDemos);
  });
  document.getElementById('btnCloseDemos').addEventListener('click', () => {
    Audio.tap();
    setOverlays(screenTitle);
  });
  btnHome.addEventListener('click', returnToTitle);
  document.getElementById('btnBackTitle').addEventListener('click', returnToTitle);
  document.getElementById('btnReplay').addEventListener('click', () => {
    if (game.mode === 'demo' && game.demoId) startDemo(game.demoId);
    else startArcade();
  });
  document.getElementById('btnDownloadCard').addEventListener('click', downloadShareCard);

  btnSound.addEventListener('click', () => {
    document.activeElement?.blur?.();
    const muted = Audio.toggleMute();
    btnSound.textContent = muted ? '🔇' : '🔊';
    if (!muted) Audio.tap();
  });

  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();
  populateDemoPicker();
  refreshBestUi();
  updateTiltUi();
  requestAnimationFrame(tick);
})(window);
