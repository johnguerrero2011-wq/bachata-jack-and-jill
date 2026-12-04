let state = {
  scenario: 'juanito',
  leader: 'airam',
  song: 'BARCELONA.m4a'
};

function initUI(onStartGame) {
  const scenarioBtns = document.querySelectorAll('.scenario-btn');
  const leaderBtns = document.querySelectorAll('.leader-btn');
  const songBtns = document.querySelectorAll('.song-btn');
  const startBtn = document.getElementById('start-btn');
  const restartBtn = document.getElementById('restart-btn');

  scenarioBtns.forEach(b => b.addEventListener('click', () => {
    scenarioBtns.forEach(x => x.classList.remove('selected'));
    b.classList.add('selected');
    state.scenario = b.dataset.scenario || 'juanito';
  }));

  leaderBtns.forEach(b => b.addEventListener('click', () => {
    leaderBtns.forEach(x => x.classList.remove('selected'));
    b.classList.add('selected');
    state.leader = b.dataset.leader || 'airam';
  }));

  songBtns.forEach(b => b.addEventListener('click', () => {
    songBtns.forEach(x => x.classList.remove('selected'));
    b.classList.add('selected');
    state.song = b.dataset.song || 'BARCELONA.m4a';
  }));

  if (startBtn) {
    startBtn.addEventListener('click', onStartGame);
    startBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      onStartGame();
    }, { passive: false });
  }

  if (restartBtn) {
    restartBtn.addEventListener('click', () => {
      stopSong();
      showScreen('start');
    });
  }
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

