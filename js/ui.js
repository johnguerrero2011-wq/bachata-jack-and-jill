let state = {
  scenario: 'juanito',
  leader: 'airam',
  follower: 'bea',
  song: 'BARCELONA.m4a',
  currentStep: 1,
  participantRole: null,
  participantId: null,
  parejasUsadas: []
};

function initUI(onStartGame) {
  const leaderCards = document.querySelectorAll('#leader-grid .fighter-card');
  const followerCards = document.querySelectorAll('#follower-grid .fighter-card');
  const stageCards = document.querySelectorAll('.stage-card');
  const songBtns = document.querySelectorAll('.song-arcade-btn');
  const startBtn = document.getElementById('start-btn');
  const restartBtn = document.getElementById('restart-btn');

  const step1NextBtn = document.getElementById('step1-next-btn');
  const step2BackBtn = document.getElementById('step2-back-btn');
  const step2NextBtn = document.getElementById('step2-next-btn');
  const step3BackBtn = document.getElementById('step3-back-btn');

  const allCards = document.querySelectorAll('#leader-grid .fighter-card, #follower-grid .fighter-card');

  allCards.forEach(card => {
    card.addEventListener('click', () => {
      allCards.forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      // Leer atributos data-leader / data-follower según la columna
      if (card.dataset.leader) {
        state.participantRole = 'leader';
        state.participantId = card.dataset.leader;
      } else if (card.dataset.follower) {
        state.participantRole = 'follower';
        state.participantId = card.dataset.follower;
      }
      updateParticipantSelectionUI();
      updatePreviewDisplay();
    });
  });

  stageCards.forEach(card => {
    card.addEventListener('click', () => {
      stageCards.forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      state.scenario = card.dataset.scenario || 'juanito';
    });
  });

  songBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      songBtns.forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      state.song = btn.dataset.song || 'BARCELONA.m4a';
    });
  });

  if (step1NextBtn) step1NextBtn.addEventListener('click', () => showArcadeStep(2));
  if (step2BackBtn) step2BackBtn.addEventListener('click', () => showArcadeStep(1));
  if (step2NextBtn) step2NextBtn.addEventListener('click', () => { updateSummaryDisplay(); showArcadeStep(3); });
  if (step3BackBtn) step3BackBtn.addEventListener('click', () => showArcadeStep(2));

  if (startBtn) {
    startBtn.addEventListener('click', onStartGame);
    startBtn.addEventListener('touchstart', (e) => { e.preventDefault(); onStartGame(); }, { passive: false });
  }

  if (restartBtn) {
    restartBtn.addEventListener('click', () => {
      if (typeof stopSong === 'function') stopSong();
      showArcadeStep(1);
      showScreen('start');
    });
  }

  updatePreviewDisplay();
}

function showArcadeStep(stepNum) {
  state.currentStep = stepNum;
  document.querySelectorAll('.arcade-step').forEach(step => step.classList.remove('active-step'));
  const targetStep = document.getElementById(`arcade-step-${stepNum}`);
  if (targetStep) targetStep.classList.add('active-step');
}

function updatePreviewDisplay() {
  const leaderImg = document.getElementById('preview-leader-img');
  const leaderName = document.getElementById('preview-leader-name');
  const followerImg = document.getElementById('preview-follower-img');
  const followerName = document.getElementById('preview-follower-name');

  const leaderObj = LEADERS.find(l => l.id === state.leader) || LEADERS[0];
  const followerObj = FOLLOWERS.find(f => f.id === state.follower) || FOLLOWERS[0];

  if (leaderImg) { leaderImg.src = leaderObj.image; leaderImg.alt = leaderObj.name; }
  if (leaderName) leaderName.textContent = leaderObj.name;
  if (followerImg) { followerImg.src = followerObj.image; followerImg.alt = followerObj.name; }
  if (followerName) followerName.textContent = followerObj.name;
}

function updateParticipantSelectionUI() {
  const isLeader = state.participantRole === 'leader';
  const participantObj = isLeader 
    ? (LEADERS.find(l => l.id === state.participantId) || LEADERS[0])
    : (FOLLOWERS.find(f => f.id === state.participantId) || FOLLOWERS[0]);

  const previewImg = document.getElementById('preview-selected-img');
  const previewName = document.getElementById('preview-selected-name');
  const previewRole = document.getElementById('preview-selected-role');
  const banner = document.getElementById('role-announcement-banner');

  if (previewImg) { previewImg.src = participantObj.image; previewImg.alt = participantObj.name; }
  if (previewName) previewName.textContent = participantObj.name;
  if (previewRole) previewRole.textContent = isLeader ? 'LÍDER SELECCIONADO' : 'FOLLOWER SELECCIONADA';

  if (banner) {
    if (isLeader) {
      banner.innerHTML = `HAS ELEGIDO COMPETIR COMO LÍDER: <strong>${participantObj.name.toUpperCase()}</strong> — Tu Follower se asignará por sorteo en cada ronda.`;
    } else {
      banner.innerHTML = `HAS ELEGIDO COMPETIR COMO FOLLOWER: <strong>${participantObj.name.toUpperCase()}</strong> — Tu Líder se asignará por sorteo en cada ronda.`;
    }
  }
  updateSummaryDisplay();
}

function initializeTournamentPools() {
  state.currentRound = 1;
  state.parejasUsadas = [];
  state.tournamentHistory = [];
}


function updateSummaryDisplay() {
  const isLeader = state.participantRole === 'leader';
  const participantObj = isLeader 
    ? (LEADERS.find(l => l.id === state.participantId) || LEADERS[0])
    : (FOLLOWERS.find(f => f.id === state.participantId) || FOLLOWERS[0]);
  const scenarioObj = (typeof SCENARIOS !== 'undefined' ? SCENARIOS : []).find(s => s.id === state.scenario) || { name: 'Sala Juanito' };

  const sumParticipant = document.getElementById('sum-participant');
  const sumPair = document.getElementById('sum-pair');
  const sumScenario = document.getElementById('sum-scenario');

  if (sumParticipant) sumParticipant.textContent = `${participantObj.name} (${isLeader ? 'Líder' : 'Follower'})`;
  if (sumPair) sumPair.textContent = '🎲 Sorteo aleatorio en cada ronda';
  if (sumScenario) sumScenario.textContent = scenarioObj.name;
}

function getSelectedLeaderAndFollowerForGame() {
  const isLeader = state.participantRole === 'leader';
  const participantObj = isLeader 
    ? (LEADERS.find(l => l.id === state.participantId) || LEADERS[0])
    : (FOLLOWERS.find(f => f.id === state.participantId) || FOLLOWERS[0]);

  const candidatePool = isLeader ? FOLLOWERS : LEADERS;
  const availableCandidates = candidatePool.filter(c => !state.parejasUsadas.includes(c.id));

  let assignedPartner;
  if (availableCandidates.length > 0) {
    assignedPartner = availableCandidates[Math.floor(Math.random() * availableCandidates.length)];
  } else {
    assignedPartner = candidatePool[Math.floor(Math.random() * candidatePool.length)];
  }

  if (!state.parejasUsadas.includes(assignedPartner.id)) {
    state.parejasUsadas.push(assignedPartner.id);
  }

  let leaderObj, followerObj;
  if (isLeader) {
    leaderObj = participantObj;
    followerObj = assignedPartner;
  } else {
    leaderObj = assignedPartner;
    followerObj = participantObj;
  }
  return { leader: leaderObj, follower: followerObj };
}




function showScreen(screenId) {
  document.querySelectorAll('.screen').forEach(s => {
    s.classList.remove('active');
    s.style.display = 'none';
  });
  const target = document.getElementById(screenId + '-screen');
  if (target) {
    target.classList.add('active');
    target.style.display = 'flex';
  }
}

function getSelectedScenario() {
  return state.scenario;
}

function getSelectedLeader() {
  return state.leader;
}

function getSelectedSong() {
  return state.song;
}

function updateResultsScreen(stats, follower, leaderId, isDisqualified) {
  const fs2 = document.getElementById('final-score');
  const fp = document.getElementById('final-pair');
  const fh = document.getElementById('final-hits');
  const fe = document.getElementById('final-errors');
  const fc = document.getElementById('final-combo');
  const fst = document.getElementById('final-status');
  const jc = document.getElementById('judges-comment');
  const rt2 = document.getElementById('result-title');
  const restartBtn = document.getElementById('restart-btn');

  const leaderObj = LEADERS.find(l => l.id === leaderId) || LEADERS[0];
  const tot = stats.hits + stats.errors;
  const acc = tot > 0 ? Math.round(stats.hits / tot * 100) : 0;

  if (fs2) fs2.textContent = stats.score;
  if (fp) fp.textContent = `${leaderObj.name} + ${follower.name}`;
  if (fh) fh.textContent = stats.hits;
  if (fe) fe.textContent = stats.errors;
  if (fc) fc.textContent = stats.maxCombo;

  // La canción siempre dura entera: nunca hay descalificación anticipada.
  // Siempre se muestra el veredicto normal basado en la precisión.
  if (fst) { fst.textContent = 'CALIFICADO'; fst.className = 'status-qualified'; }
  if (rt2) { rt2.textContent = '¡Resultados!'; rt2.style.color = '#00ffff'; }
  if (jc) {
    jc.textContent = acc >= 90 ? '¡Excelente! Eres un campeón de bachata. DJ Leo te da su aprobación.' :
                         acc >= 70 ? '¡Buen baile, sigue practicando!' :
                         '¡Necesitas más práctica! La bachata requiere ritmo y pasión.';
  }

  // Botón según si clasifica o no
  if (restartBtn) {
    if (acc >= 70) {
      restartBtn.textContent = '🎵 SIGUIENTE RONDA';
    } else {
      restartBtn.textContent = '🏠 VOLVER AL MENÚ PRINCIPAL';
    }
  }
}

