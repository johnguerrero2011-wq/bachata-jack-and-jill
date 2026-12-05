let state = {
  scenario: 'juanito',
  leader: 'airam',
  follower: 'yaiza',
  song: 'BARCELONA.m4a',
  currentStep: 1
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

  leaderCards.forEach(card => {
    card.addEventListener('click', () => {
      leaderCards.forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      state.leader = card.dataset.leader || 'airam';
      updatePreviewDisplay();
    });
  });

  followerCards.forEach(card => {
    card.addEventListener('click', () => {
      followerCards.forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      state.follower = card.dataset.follower || 'yaiza';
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
  const leaderObj = (typeof LEADERS !== 'undefined' ? LEADERS : []).find(l => l.id === state.leader) || LEADERS[0];
  const followerObj = (typeof FOLLOWERS !== 'undefined' ? FOLLOWERS : []).find(f => f.id === state.follower) || FOLLOWERS[0];

  const lImg = document.getElementById('preview-leader-img');
  const lName = document.getElementById('preview-leader-name');
  const fImg = document.getElementById('preview-follower-img');
  const fName = document.getElementById('preview-follower-name');

  if (lImg) { lImg.src = leaderObj.image; lImg.alt = leaderObj.name; }
  if (lName) lName.textContent = leaderObj.name;
  if (fImg) { fImg.src = followerObj.image; fImg.alt = followerObj.name; }
  if (fName) fName.textContent = followerObj.name;
}

function updateSummaryDisplay() {
  const leaderObj = (typeof LEADERS !== 'undefined' ? LEADERS : []).find(l => l.id === state.leader) || { name: 'Airam' };
  const followerObj = (typeof FOLLOWERS !== 'undefined' ? FOLLOWERS : []).find(f => f.id === state.follower) || { name: 'Yaiza' };
  const scenarioObj = (typeof SCENARIOS !== 'undefined' ? SCENARIOS : []).find(s => s.id === state.scenario) || { name: 'Sala Juanito' };

  const sumPair = document.getElementById('sum-pair');
  const sumScenario = document.getElementById('sum-scenario');

  if (sumPair) sumPair.textContent = `${leaderObj.name} + ${followerObj.name}`;
  if (sumScenario) sumScenario.textContent = scenarioObj.name;
}

function getSelectedFollower() {
  const followerObj = (typeof FOLLOWERS !== 'undefined' ? FOLLOWERS : []).find(f => f.id === state.follower) || (typeof FOLLOWERS !== 'undefined' ? FOLLOWERS[0] : { id: 'bea', name: 'Bea', c: '#00e5ff', image: 'images/Concursante/Followers/Bea.jfif' });
  return followerObj;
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

  const leaderObj = LEADERS.find(l => l.id === leaderId) || LEADERS[0];
  const tot = stats.hits + stats.errors;
  const acc = tot > 0 ? Math.round(stats.hits / tot * 100) : 0;

  if (fs2) fs2.textContent = stats.score;
  if (fp) fp.textContent = `${leaderObj.name} + ${follower.name}`;
  if (fh) fh.textContent = stats.hits;
  if (fe) fe.textContent = stats.errors;
  if (fc) fc.textContent = stats.maxCombo;

  if (isDisqualified) {
    if (fst) { fst.textContent = '¡DESCALIFICADO!'; fst.className = 'status-disqualified'; }
    if (rt2) { rt2.textContent = '¡DESCALIFICADO!'; rt2.style.color = '#ff4444'; }
    if (jc) jc.textContent = 'Demasiados errores. El DJ Leo no está contento.';
  } else {
    if (fst) { fst.textContent = 'CALIFICADO'; fst.className = 'status-qualified'; }
    if (rt2) { rt2.textContent = '¡Resultados!'; rt2.style.color = '#00ffff'; }
    if (jc) {
      jc.textContent = acc >= 90 ? '¡Excelente! Eres un campeón de bachata. DJ Leo te da su aprobación.' :
                       acc >= 70 ? '¡Buen baile, sigue practicando!' :
                       '¡Necesitas más práctica! La bachata requiere ritmo y pasión.';
    }
  }
}

