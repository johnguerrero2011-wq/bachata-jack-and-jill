let canvas, ctx;
let elements = {};
let sparks = [];
let hitFeedbacks = [];
let comboPopups = [];
let currentLeader = LEADERS[0];
let currentFollower = FOLLOWERS[0];
let currentScenario = SCENARIOS[0];
let lastComboForErrorCheck = 0;
let errorReactionTimer = 0;
// Cache loaded scenario images
let scenarioImageCache = {};


window.initCanvasElements = initCanvasElements;
window.setupGameDisplay = setupGameDisplay;

function initCanvasElements() {
  elements.scenarioDisplay = document.getElementById('scenario-display');
  elements.pairDisplay = document.getElementById('pair-display');
  elements.scoreDisplay = document.getElementById('score-display');
  elements.comboDisplay = document.getElementById('combo-display');
  elements.hitsDisplay = document.getElementById('hits-display');
  elements.errorsDisplay = document.getElementById('errors-display');
  elements.dqFill = document.getElementById('dq-fill');
  elements.feedbackText = document.getElementById('feedback-text');

  // Preload scenario images and DJ Leo image
  SCENARIOS.forEach(sc => {
    const img = new Image();
    img.src = sc.image;
    scenarioImageCache[sc.id] = img;
  });

  const djImg = new Image();
  djImg.src = 'images/DJ/DJLeo.jfif';
  scenarioImageCache['djLeo'] = djImg;

  canvas = document.getElementById('game-canvas');
  if (canvas) {
    ctx = canvas.getContext('2d');
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
  }
}

function resizeCanvas() {
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width || 650;
  canvas.height = rect.height || 500;
}

function setupGameDisplay(leaderId, follower, scenarioId) {
  currentLeader = LEADERS.find(l => l.id === leaderId) || LEADERS[0];
  currentFollower = follower || FOLLOWERS[0];
  currentScenario = SCENARIOS.find(s => s.id === scenarioId) || SCENARIOS[0];

  if (elements.pairDisplay) elements.pairDisplay.textContent = `${currentLeader.name} + ${currentFollower.name}`;
  if (elements.scenarioDisplay) elements.scenarioDisplay.textContent = currentScenario.name;
  if (elements.dqFill) elements.dqFill.style.width = '0%';
  sparks = [];
  hitFeedbacks = [];
  comboPopups = [];
}

function resetCanvasDisplay() {
  sparks = [];
  hitFeedbacks = [];
  comboPopups = [];
}

function updateStatsDisplay(stats) {
  if (elements.scoreDisplay) elements.scoreDisplay.textContent = stats.score;
  if (elements.comboDisplay) elements.comboDisplay.textContent = stats.combo;
  if (elements.hitsDisplay) elements.hitsDisplay.textContent = stats.hits;
  if (elements.errorsDisplay) elements.errorsDisplay.textContent = stats.errors;
  if (elements.dqFill) elements.dqFill.style.width = stats.dq + '%';

  if (stats.combo === 0 && lastComboForErrorCheck > 2) {
    errorReactionTimer = Date.now();
  }
  lastComboForErrorCheck = stats.combo;
}

function triggerLaneGlow(laneIdx, type) {
  const btn = document.querySelectorAll('.target-btn')[laneIdx];
  if (btn) {
    btn.classList.add(type);
    setTimeout(() => btn.classList.remove(type), 150);
  }
}

function showHitFeedback(laneIdx, rating) {
  hitFeedbacks.push({ laneIdx, rating, time: Date.now() });
}

function showComboPopup(comboVal) {
  comboPopups.push({ val: comboVal, time: Date.now() });
}

function showJudgeFeedback(text, color) {
  if (!elements.feedbackText) return;
  elements.feedbackText.textContent = text;
  elements.feedbackText.style.color = color;
  elements.feedbackText.style.textShadow = '0 0 10px ' + color;

  setTimeout(() => {
    if (elements.feedbackText) {
      elements.feedbackText.textContent = '¡Baila al ritmo!';
      elements.feedbackText.style.color = '#00ffff';
      elements.feedbackText.style.textShadow = '0 0 10px #00ffff';
    }
  }, 1200);
}

function triggerSpecialDance() {
  addSparks(canvas ? canvas.width / 2 : 325, canvas ? canvas.height * 0.42 : 200, '#ff0077', 30);
}

function setComboDancing(isDancing) {}

function addSparks(x, y, color, count = 15) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 2 + Math.random() * 6;
    sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, color, alpha: 1 });
  }
}

function renderUnifiedGame(state) {
  if (!canvas || !ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);

  // 1. Dibujar imagen real del escenario elegido de fondo al 100% de opacidad (cover aspect ratio) sin capas opacas lavadas
  const stageImg = scenarioImageCache[currentScenario.id];
  if (stageImg && stageImg.complete && stageImg.naturalWidth > 0) {
    ctx.save();
    ctx.globalAlpha = 1.0;
    const imgAspect = stageImg.naturalWidth / stageImg.naturalHeight;
    const canvasAspect = w / h;
    let drawW = w, drawH = h, offsetX = 0, offsetY = 0;
    if (canvasAspect > imgAspect) {
      drawH = w / imgAspect;
      offsetY = (h - drawH) / 2;
    } else {
      drawW = h * imgAspect;
      offsetX = (w - drawW) / 2;
    }
    ctx.drawImage(stageImg, offsetX, offsetY, drawW, drawH);
    ctx.restore();
  } else {
    const isJuanito = currentScenario.id === 'juanito';
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    if (isJuanito) {
      bgGrad.addColorStop(0, '#150a21');
      bgGrad.addColorStop(0.5, '#0a0514');
      bgGrad.addColorStop(1, '#05020a');
    } else {
      bgGrad.addColorStop(0, '#041a1a');
      bgGrad.addColorStop(0.5, '#020d14');
      bgGrad.addColorStop(1, '#02040a');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);
  }

  // 2. DJ Leo integrado dentro de la cabina real del escenario en segundo plano (z-order correcto)
  const isJuanito = currentScenario.id === 'juanito';
  // Posición de la cabina según el escenario:
  // - "Juanito + Copas": cabina iluminada derecha-central (aprox x: 72% ancho, y: 38% alto)
  // - "Terraza Bambú": cabina o escenario elevado central al fondo (aprox x: 50% ancho, y: 32% alto)
  const djBoothX = isJuanito ? w * 0.72 : w * 0.50;
  const djBoothY = isJuanito ? h * 0.38 : h * 0.32;

  const time = Date.now() / 180;
  const djBounce = Math.sin(time * 1.5) * 2;
  const djSway = Math.sin(time * 0.8) * 1.5;

  ctx.save();
  ctx.translate(djBoothX + djSway, djBoothY + djBounce);

  // Dibujar la foto real de DJ Leo (de cintura/pecho para arriba) dentro de la cabina
  const djImg = scenarioImageCache['djLeo'];
  const portraitW = isJuanito ? 80 : 90;
  const portraitH = isJuanito ? 80 : 90;

  ctx.save();
  // Efecto de iluminación rítmica de DJ en la cabina
  const flashAlpha = 0.2 + Math.abs(Math.sin(time * 2)) * 0.25;
  ctx.shadowColor = '#00ffff';
  ctx.shadowBlur = 12;

  // Clip circular o con forma de busto para su retrato real
  ctx.beginPath();
  ctx.arc(0, -10, portraitW / 2, 0, Math.PI * 2);
  ctx.clip();

  if (djImg && djImg.complete && djImg.naturalWidth > 0) {
    ctx.drawImage(djImg, -portraitW / 2, -10 - portraitH / 2, portraitW, portraitH);
  } else {
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(-portraitW / 2, -10 - portraitH / 2, portraitW, portraitH);
    ctx.fillStyle = '#00ffcc';
    ctx.font = 'bold 12px Segoe UI, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('DJ LEO', 0, -10);
  }
  ctx.restore();

  // Borde brillante de neón alrededor del retrato
  ctx.strokeStyle = '#00ffcc';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, -10, portraitW / 2, 0, Math.PI * 2);
  ctx.stroke();

  // Mostrador / Mesa de mezclas física de la cabina que tapa la parte inferior de su imagen
  ctx.fillStyle = 'rgba(10, 10, 25, 0.9)';
  ctx.strokeStyle = '#ff0077';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-portraitW * 0.75, 12, portraitW * 1.5, 30, 8);
  ctx.fill(); ctx.stroke();

  // Luces de la mesa de mezclas al ritmo de la bachata
  for (let i = -2; i <= 2; i++) {
    const barH = 3 + Math.abs(Math.sin(time * 3 + i * 0.8)) * 12;
    ctx.fillStyle = i % 2 === 0 ? '#00ffff' : '#ff0077';
    ctx.fillRect(i * 12 - 3, 27 - barH, 6, barH);
  }

  // Pequeña etiqueta discreta estilo neón "DJ LEO" cerca de su cabina
  ctx.fillStyle = '#ffe600';
  ctx.shadowColor = '#ffe600';
  ctx.shadowBlur = 10;
  ctx.font = 'bold 11px Segoe UI, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('🎧 DJ LEO', 0, -portraitW / 2 - 14);

  ctx.restore();


  // 3. Dancers & Couple Choreography (Piso de pista real: y: ~63% - 65%, con escala aumentada y sombra elíptica)
  const dancersY = h * 0.635;
  const combo = state.combo || 0;
  const nowMs = Date.now();
  const isErrorReacting = (nowMs - errorReactionTimer) < 800;

  let choreoMode = 'basic';
  if (combo >= 15) choreoMode = 'dip';
  else if (combo >= 10) choreoMode = 'sensual';
  else if (combo >= 5) choreoMode = 'turn';
  else choreoMode = 'basic';

  if (isErrorReacting) choreoMode = 'error';

  const beatCycle = nowMs / 140;
  let leaderX = w / 2 - 48;
  let followerX = w / 2 + 48;
  let leaderY = dancersY;
  let followerY = dancersY;
  let leaderLean = 0;
  let followerLean = 0;
  let hipSway = Math.sin(beatCycle) * 14;
  let bodyRollPhase = Math.sin(nowMs / 100);
  let turnAngle = 0;
  let armRaise = false;
  let dipFactor = 0;
  let skirtFlare = 0;

  if (choreoMode === 'basic') {
    leaderX += Math.sin(beatCycle) * 9;
    followerX -= Math.sin(beatCycle) * 9;
    hipSway = Math.sin(beatCycle * 2) * 16;
  } else if (choreoMode === 'turn') {
    turnAngle = (nowMs / 250) % (Math.PI * 2);
    armRaise = true;
    skirtFlare = Math.sin(nowMs / 80) * 20;
  } else if (choreoMode === 'sensual') {
    bodyRollPhase = Math.sin(nowMs / 120);
    hipSway = bodyRollPhase * 18;
    leaderLean = bodyRollPhase * 0.15;
    followerLean = bodyRollPhase * 0.25;
  } else if (choreoMode === 'dip') {
    dipFactor = 1;
    leaderY += 15;
    followerY += 35;
    followerLean = 0.75;
    leaderLean = -0.2;
    if (Math.random() < 0.2) {
      addSparks(w / 2, dancersY + 30, '#ff0077', 1);
    }
  } else if (choreoMode === 'error') {
    leaderX += (Math.random() - 0.5) * 6;
    followerX += (Math.random() - 0.5) * 6;
  }

  // Sombra elíptica oscura suave bajo los pies para anclarlos visualmente al suelo de madera de la pista
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
  ctx.shadowBlur = 15;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(w / 2, dancersY + 74, 115 + (dipFactor * 30), 26, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowColor = '#00ffff'; ctx.shadowBlur = 20;
  ctx.fillStyle = 'rgba(0, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.ellipse(w / 2, dancersY + 72, 105 + (dipFactor * 25), 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.scale(1.12, 1.12);
  // Ajustar coordenadas relativas al centro escalado
  const scaledW = w / 1.12;
  const scaledH = h / 1.12;
  const adjLeaderX = leaderX / 1.12 + (w - scaledW) / 2;
  const adjFollowerX = followerX / 1.12 + (w - scaledW) / 2;
  const adjDancersY = dancersY / 1.12;

  drawStylizedCouple(ctx, {
    leaderX: adjLeaderX, leaderY: adjDancersY + (leaderY - dancersY),
    followerX: adjFollowerX, followerY: adjDancersY + (followerY - dancersY),
    leaderColor: currentLeader.c, followerColor: currentFollower.c,
    leaderEmoji: currentLeader.emoji, followerEmoji: currentFollower.emoji,
    leaderName: currentLeader.name, followerName: currentFollower.name,
    hipSway, bodyRollPhase, turnAngle, armRaise, dipFactor, skirtFlare, leaderLean, followerLean, choreoMode, isErrorReacting, nowMs
  });
  ctx.restore();

  // 3. Lanes & Notes
  const laneWidth = w / 4;
  for (let i = 0; i < 4; i++) {
    const lx = i * laneWidth + laneWidth / 2;
    const laneGrad = ctx.createLinearGradient(lx, h * 0.70, lx, h - 45);
    laneGrad.addColorStop(0, 'rgba(255,255,255,0.02)');
    laneGrad.addColorStop(1, i === 0 ? 'rgba(0,229,255,0.3)' : i === 1 ? 'rgba(255,0,119,0.3)' : i === 2 ? 'rgba(255,230,0,0.3)' : 'rgba(255,102,0,0.3)');
    ctx.strokeStyle = laneGrad; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(lx, h * 0.70); ctx.lineTo(lx, h - 45); ctx.stroke();
  }

  const hitLineY = h - 45;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(20, hitLineY); ctx.lineTo(w - 20, hitLineY); ctx.stroke();

  const noteTravelTime = CONFIG.NOTE_SPEED * 1000;
  const curAudioTime = typeof window.getSongClock === 'function' ? window.getSongClock() : ((typeof currentAudio !== 'undefined' && currentAudio && !currentAudio.paused && currentAudio.currentTime > 0) ? currentAudio.currentTime : (60.0 + (Date.now() - state.startTime) / 1000));
  const laneCenters = [laneWidth * 0.5, laneWidth * 1.5, laneWidth * 2.5, laneWidth * 3.5];
  const noteColors = ['#00e5ff', '#ff0077', '#ffe600', '#ff6600'];
  const symbols = ['1', '2', '3', '4'];

  if (state.notes) {
    for (const n of state.notes) {
      if (n.miss) continue;
      const beatTime = n.targetAudioTime;
      const progress = 1 - ((beatTime - curAudioTime) / CONFIG.NOTE_SPEED);
      const startY = h * 0.70;
      const currentY = startY + (hitLineY - startY) * progress;
      const nx = laneCenters[n.lane];

      ctx.save();
      ctx.shadowColor = noteColors[n.lane]; ctx.shadowBlur = 15;
      ctx.fillStyle = noteColors[n.lane];
      ctx.beginPath(); ctx.arc(nx, currentY, 22, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();

      ctx.fillStyle = n.lane === 2 ? '#000' : '#fff';
      ctx.font = 'bold 16px Segoe UI, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(symbols[n.lane], nx, currentY);
      ctx.restore();
    }
  }

  // Sparks
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.x += s.vx; s.y += s.vy; s.alpha -= 0.02;
    if (s.alpha <= 0) { sparks.splice(i, 1); continue; }
    ctx.save(); ctx.globalAlpha = s.alpha; ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.arc(s.x, s.y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Hit Feedbacks
  const now = Date.now();
  for (let i = hitFeedbacks.length - 1; i >= 0; i--) {
    const fb = hitFeedbacks[i];
    const age = now - fb.time;
    if (age > 800) { hitFeedbacks.splice(i, 1); continue; }
    const progress = age / 800;
    const fx = laneCenters[fb.laneIdx];
    const fy = hitLineY - 30 - progress * 50;

    ctx.save();
    ctx.globalAlpha = 1 - progress;
    ctx.font = 'bold 20px Segoe UI, sans-serif';
    ctx.textAlign = 'center'; ctx.shadowBlur = 12;
    const text = fb.rating === 'perfect' ? '¡PERFECTO!' : fb.rating === 'good' ? '¡BIEN!' : '¡FALLO!';
    const col = fb.rating === 'perfect' ? '#00ff00' : fb.rating === 'good' ? '#ffff00' : '#ff4444';
    ctx.fillStyle = col; ctx.shadowColor = col;
    ctx.fillText(text, fx, fy);
    ctx.restore();
  }

  // Combo Popups
  for (let i = comboPopups.length - 1; i >= 0; i--) {
    const cp = comboPopups[i];
    const age = now - cp.time;
    if (age > 600) { comboPopups.splice(i, 1); continue; }
    const progress = age / 600;
    ctx.save();
    ctx.globalAlpha = 1 - progress;
    ctx.font = 'bold 28px Segoe UI, sans-serif';
    ctx.textAlign = 'center'; ctx.fillStyle = '#ff0077';
    ctx.shadowColor = '#ff0077'; ctx.shadowBlur = 20;
    ctx.fillText('¡COMBO x' + cp.val + '!', w / 2, h * 0.35 - progress * 40);
    ctx.restore();
  }
}


function drawStylizedCouple(ctx, p) {
  const combo = typeof window.getCombo === 'function' ? window.getCombo() : 0;
  const isExcited = combo >= 10;

  // 1. LEADER (Líder: camisa entallada, cuello, botones, mangas remangadas, cinturón, pantalón y zapatos)
  ctx.save();
  ctx.translate(p.leaderX, p.leaderY);
  ctx.rotate(p.leaderLean);

  ctx.shadowColor = p.leaderColor;
  ctx.shadowBlur = 15;

  const hairSway = Math.sin(p.nowMs / 120) * 3;
  
  // Cabeza y Rostro detallado Líder
  ctx.fillStyle = currentLeader.skinTone || '#f5d6c6';
  ctx.beginPath();
  ctx.arc(0, -42, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#331100'; ctx.lineWidth = 1; ctx.stroke();

  // Peinado diferenciado líder
  ctx.fillStyle = currentLeader.hairColor || '#1a1a1a';
  if (currentLeader.hairStyle === 'pompadour') {
    ctx.beginPath(); ctx.arc(hairSway, -53, 11, Math.PI * 0.7, Math.PI * 2.3); ctx.fill();
  } else if (currentLeader.hairStyle === 'undercut') {
    ctx.fillRect(-11, -55, 22, 9);
  } else if (currentLeader.hairStyle === 'textured_crop') {
    ctx.beginPath(); ctx.arc(hairSway, -52, 12, Math.PI, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(0, -50, 12, Math.PI * 0.8, Math.PI * 2.2); ctx.fill();
  }

  // Ojos, cejas y nariz
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(-4, -44, 3.5, 0, Math.PI * 2); ctx.arc(4, -44, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath(); ctx.arc(-4, -44, 1.8, 0, Math.PI * 2); ctx.arc(4, -44, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillRect(-5, -46, 1.5, 1.5); ctx.fillRect(3, -46, 1.5, 1.5);

  ctx.strokeStyle = currentLeader.hairColor || '#1a1a1a'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-7, -49); ctx.lineTo(-1, -48); ctx.moveTo(1, -48); ctx.lineTo(7, -49); ctx.stroke();

  ctx.fillStyle = '#e0b5a0';
  ctx.fillRect(-1, -42, 2, 4);

  // Boca dinámica líder
  ctx.strokeStyle = '#a33'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (p.isErrorReacting) {
    ctx.arc(0, -36, 3, Math.PI, 0, false);
  } else if (isExcited) {
    ctx.fillStyle = '#800';
    ctx.beginPath(); ctx.arc(0, -35, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else {
    ctx.arc(0, -37, 4, 0, Math.PI, false);
  }
  ctx.stroke();

  // Cuello y Ropa líder
  ctx.fillStyle = currentLeader.skinTone || '#f5d6c6';
  ctx.fillRect(-3, -30, 6, 8);

  ctx.fillStyle = currentLeader.shirtColor;
  ctx.beginPath();
  ctx.roundRect(-14, -22, 28, 38, 8);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -22); ctx.lineTo(-7, -8); ctx.lineTo(7, -8); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff0077';
  ctx.fillRect(-1, -4, 2, 3); ctx.fillRect(-1, 2, 2, 3);

  // Cinturón y pantalón
  ctx.fillStyle = '#111';
  ctx.fillRect(-14, 15, 28, 5);
  ctx.fillStyle = '#ffe600';
  ctx.fillRect(-2, 15, 4, 5);

  ctx.fillStyle = currentLeader.pantsColor || '#101820';
  ctx.beginPath();
  ctx.roundRect(-13 + (p.hipSway * 0.4), 20, 26, 12, 4);
  ctx.fill();

  // Brazos y piernas líder
  ctx.strokeStyle = currentLeader.shirtColor; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-12, -15);
  ctx.lineTo(-27, p.armRaise ? -35 : -4);
  ctx.lineTo(p.followerX - p.leaderX - 12, p.armRaise ? -25 : 6);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(12, -15);
  ctx.lineTo(25, 4);
  ctx.lineTo(16, 14);
  ctx.stroke();

  ctx.fillStyle = currentLeader.skinTone || '#f5d6c6';
  ctx.beginPath();
  ctx.arc(p.followerX - p.leaderX - 12, p.armRaise ? -25 : 6, 4, 0, Math.PI * 2);
  ctx.arc(16, 14, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = currentLeader.pantsColor || '#101820'; ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-6, 32); ctx.lineTo(-13 + p.hipSway * 0.5, 48); ctx.lineTo(-17, 64);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(6, 32); ctx.lineTo(p.dipFactor ? 15 : 8 + p.hipSway * 0.3, 48); ctx.lineTo(p.dipFactor ? 24 : 13, 64);
  ctx.stroke();

  ctx.fillStyle = '#111118';
  ctx.beginPath();
  ctx.ellipse(-17, 65, 7, 3.5, 0, 0, Math.PI * 2);
  ctx.ellipse(p.dipFactor ? 24 : 13, 65, 7, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffe600'; ctx.lineWidth = 1; ctx.stroke();

  ctx.shadowBlur = 4; ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px Segoe UI, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(currentLeader.name, 0, 78);
  ctx.restore();


  // 2. FOLLOWER (Seguidora: vestido elegante de bachata, pliegues, falda que ondea, pendientes brillantes y tacones)
  ctx.save();
  ctx.translate(p.followerX, p.followerY);
  ctx.rotate(p.followerLean);
  if (p.turnAngle) {
    ctx.rotate(Math.sin(p.turnAngle) * 0.15);
  }

  ctx.shadowColor = currentFollower.c;
  ctx.shadowBlur = 18;

  const fHairSway = Math.sin(p.nowMs / 100) * 5;
  ctx.fillStyle = currentFollower.skinTone || '#f5d6c6';
  ctx.beginPath();
  ctx.arc(0, -42, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#331100'; ctx.lineWidth = 1; ctx.stroke();

  // Peinado seguidora
  ctx.fillStyle = currentFollower.hairColor || '#2b1406';
  if (currentFollower.hairStyle === 'high_ponytail') {
    ctx.beginPath(); ctx.arc(0, -50, 11, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(fHairSway + 6, -58, 7, 0, Math.PI * 2); ctx.fill();
  } else if (currentFollower.hairStyle === 'bob_cut') {
    ctx.beginPath(); ctx.arc(0, -42, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = currentFollower.skinTone || '#f5d6c6';
    ctx.beginPath(); ctx.arc(0, -40, 11, 0, Math.PI * 2); ctx.fill();
  } else if (currentFollower.hairStyle === 'curls_updo') {
    ctx.beginPath(); ctx.arc(0, -54, 10, 0, Math.PI * 2); ctx.arc(-6, -50, 8, 0, Math.PI * 2); ctx.arc(6, -50, 8, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(0, -46, 12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(fHairSway - 8, -30, 5, 14, -0.3, 0, Math.PI * 2);
    ctx.ellipse(fHairSway + 8, -30, 5, 14, 0.3, 0, Math.PI * 2); ctx.fill();
  }

  // Pendientes brillantes
  ctx.fillStyle = '#ffe600';
  ctx.beginPath(); ctx.arc(-13, -38, 2, 0, Math.PI * 2); ctx.arc(13, -38, 2, 0, Math.PI * 2); ctx.fill();

  // Ojos, cejas y boca seguidora
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(-4, -44, 3.5, 0, Math.PI * 2); ctx.arc(4, -44, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath(); ctx.arc(-4, -44, 1.8, 0, Math.PI * 2); ctx.arc(4, -44, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillRect(-5, -46, 1.5, 1.5); ctx.fillRect(3, -46, 1.5, 1.5);

  ctx.strokeStyle = currentFollower.hairColor || '#2b1406'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-7, -49); ctx.lineTo(-1, -48); ctx.moveTo(1, -48); ctx.lineTo(7, -49); ctx.stroke();

  ctx.fillStyle = '#e0b5a0';
  ctx.fillRect(-1, -42, 2, 4);

  ctx.strokeStyle = '#c22'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (p.isErrorReacting) {
    ctx.arc(0, -36, 3, Math.PI, 0, false);
  } else if (isExcited) {
    ctx.fillStyle = '#a00';
    ctx.beginPath(); ctx.arc(0, -35, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else {
    ctx.arc(0, -37, 4, 0, Math.PI, false);
  }
  ctx.stroke();

  ctx.fillStyle = currentFollower.skinTone || '#f5d6c6';
  ctx.fillRect(-3, -30, 6, 8);

  ctx.fillStyle = currentFollower.c;
  ctx.beginPath();
  ctx.roundRect(-12, -22, 24, 32, 7);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -22); ctx.lineTo(-6, -10); ctx.lineTo(6, -10); ctx.closePath();
  ctx.fill();

  ctx.fillStyle = currentFollower.accentColor || '#ffffff';
  ctx.fillRect(-12, 6, 24, 4);

  ctx.fillStyle = currentFollower.c;
  ctx.beginPath();
  const flareWidth = 36 + p.skirtFlare + (p.turnAngle ? Math.abs(Math.sin(p.turnAngle)) * 28 : 0);
  const skirtWave = Math.sin(p.nowMs / 80) * 4;
  ctx.moveTo(-12, 10);
  ctx.lineTo(-flareWidth + skirtWave, 50);
  ctx.lineTo(flareWidth + skirtWave, 50);
  ctx.lineTo(12, 10);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-6, 10); ctx.lineTo(-flareWidth * 0.5, 50);
  ctx.moveTo(6, 10); ctx.lineTo(flareWidth * 0.5, 50);
  ctx.stroke();

  ctx.strokeStyle = currentFollower.c; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-11, -15);
  ctx.lineTo(p.leaderX - p.followerX + 12, p.armRaise ? -30 : 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(11, -15);
  ctx.lineTo(24, 0);
  ctx.stroke();

  ctx.fillStyle = currentFollower.skinTone || '#f5d6c6';
  ctx.beginPath();
  ctx.arc(p.leaderX - p.followerX + 12, p.armRaise ? -30 : 2, 3.5, 0, Math.PI * 2);
  ctx.arc(24, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = currentFollower.skinTone || '#f5d6c6'; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-5, 38); ctx.lineTo(-11, 58);
  ctx.moveTo(5, 38); ctx.lineTo(11, 58);
  ctx.stroke();

  ctx.fillStyle = '#ff0077';
  ctx.beginPath();
  ctx.ellipse(-11, 60, 5, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(11, 60, 5, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillRect(-13, 58, 2, 4);
  ctx.fillRect(11, 58, 2, 4);

  ctx.shadowBlur = 4; ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px Segoe UI, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(currentFollower.name, 0, 74);
  ctx.restore();
}


function drawStylizedDancer(ctx, x, y, color, emoji, name, isLeader, scale) {
  renderUnifiedGame({ combo: 0, notes: [] });
}


