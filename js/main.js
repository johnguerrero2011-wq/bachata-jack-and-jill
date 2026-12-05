const KM_NUMS = {
  'Digit1': 'l', 'Numpad1': 'l',
  'Digit2': 'u', 'Numpad2': 'u',
  'Digit3': 'd', 'Numpad3': 'd',
  'Digit4': 'r', 'Numpad4': 'r'
};

let currentAudio = null;
let isMuted = false;

function initAudioPlayer() {
  const muteBtn = document.getElementById('mute-btn');
  if (muteBtn) {
    muteBtn.onclick = () => {
      isMuted = !isMuted;
      if (currentAudio) {
        currentAudio.muted = isMuted;
      }
      muteBtn.textContent = isMuted ? '🔇' : '🔊';
    };
  }

  const minusBtn = document.getElementById('offset-minus');
  const plusBtn = document.getElementById('offset-plus');
  if (minusBtn) {
    minusBtn.onclick = () => {
      if (typeof songOffset !== 'undefined') {
        songOffset -= 0.05; // -50ms
        updateOffsetDisplay();
      }
    };
  }
  if (plusBtn) {
    plusBtn.onclick = () => {
      if (typeof songOffset !== 'undefined') {
        songOffset += 0.05; // +50ms
        updateOffsetDisplay();
      }
    };
  }
}

function updateOffsetDisplay() {
  const display = document.getElementById('offset-display');
  if (display && typeof songOffset !== 'undefined') {
    const ms = Math.round(songOffset * 1000);
    display.textContent = (ms > 0 ? '+' : '') + ms + 'ms';
  }
}

function playSong(songFilename) {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  
  // Iniciar análisis automático de golpes de audio (analyzeTrackBeats) para esta canción
  if (typeof analyzeTrackBeats === 'function') {
    analyzeTrackBeats(songFilename);
  }

  const audioPath = `audio/${songFilename}`;
  currentAudio = new Audio(audioPath);
  currentAudio.volume = 0.85;
  currentAudio.muted = isMuted;

  const setTimeAndPlay = () => {
    try {
      currentAudio.currentTime = 60;
    } catch (e) {
      console.log("Error setting currentTime:", e);
    }
    currentAudio.play().catch(err => {
      console.log("Audio play error:", err);
    });
  };

  if (currentAudio.readyState >= 1) {
    setTimeAndPlay();
  } else {
    currentAudio.addEventListener('loadedmetadata', () => {
      setTimeAndPlay();
    }, { once: true });
    // Fallback por si acaso el evento no dispara o se retrasa
    currentAudio.load();
  }
}

function stopSong() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
}

let mainState = {
  screen: 'start',
  scenario: 'juanito',
  leader: 'airam',
  follower: null,
  score: 0,
  combo: 0,
  maxCombo: 0,
  hits: 0,
  errors: 0,
  dq: 0,
  isDisqualified: false,
  startTime: 0,
  lastSpawnTime: 0,
  notes: [],
  animFrame: null,
  spawnInterval: null
};

function init() {
  initCanvasElements();
  initRhythm(mainState);
  initAudioPlayer();
  setupEventListeners();
  showScreen('start');
}

function setupEventListeners() {
  initUI(startGame);

  // Eventos de teclado (Teclas 1-2-3-4, flechas, WASD)
  document.addEventListener('keydown', (e) => {
    if (mainState.screen !== 'game') return;
    let dir = KM[e.code] || KM_NUMS[e.code];
    if (dir) {
      const hintElem = document.querySelector(`.key-hint[data-key="${e.code}"]`);
      if (hintElem) hintElem.classList.add('pressed');
      triggerLaneGlow(LANE_MAP[dir], 'press');
      handleInput(dir);
      e.preventDefault();
    }
  });

  document.addEventListener('keyup', (e) => {
    const dir = KM[e.code] || KM_NUMS[e.code];
    if (dir) {
      const hintElem = document.querySelector(`.key-hint[data-key="${e.code}"]`);
      if (hintElem) hintElem.classList.remove('pressed');
    }
  });

  // Eventos de controles táctiles (móvil y ratón en botones inferiores)
  document.querySelectorAll('.target-btn, .touch-btn').forEach(btn => {
    const dir = btn.dataset.dir;
    if (!dir) return;

    const triggerAction = (e) => {
      e.preventDefault();
      if (mainState.screen !== 'game') return;
      btn.classList.add('pressed');
      triggerLaneGlow(LANE_MAP[dir], 'press');
      handleInput(dir);
    };

    btn.addEventListener('touchstart', triggerAction, { passive: false });
    btn.addEventListener('mousedown', triggerAction);
    btn.addEventListener('touchend', (e) => {
      e.preventDefault();
      btn.classList.remove('pressed');
    });
    btn.addEventListener('mouseup', () => {
      btn.classList.remove('pressed');
    });
  });
}

function startGame() {
  mainState.scenario = getSelectedScenario() || 'juanito';
  
  if (typeof getSelectedLeaderAndFollowerForGame === 'function') {
    const pair = getSelectedLeaderAndFollowerForGame();
    mainState.leader = pair.leader.id;
    mainState.follower = pair.follower;
  } else {
    mainState.leader = 'airam';
    mainState.follower = FOLLOWERS[0];
  }

  const selectedSong = typeof getSelectedSong === 'function' ? getSelectedSong() : 'BARCELONA.m4a';
  mainState.selectedSongFilename = selectedSong;

  playSong(selectedSong);

  mainState.score = 0;
  mainState.combo = 0;
  mainState.maxCombo = 0;
  mainState.hits = 0;
  mainState.errors = 0;
  mainState.dq = 0;
  mainState.isDisqualified = false;
  mainState.notes = [];
  mainState.startTime = Date.now();
  mainState.lastSpawnTime = Date.now();

  initRhythm(mainState);

  if (mainState.spawnInterval) {
    clearInterval(mainState.spawnInterval);
    mainState.spawnInterval = null;
  }

  setupGameDisplay(mainState.leader, mainState.follower, mainState.scenario);
  
  // Cambiar a pantalla de juego primero para que el DOM se muestre y el canvas tenga dimensiones reales
  mainState.screen = 'game';
  showScreen('game');

  // Asegurar dimensiones del canvas tras mostrar la pantalla de juego
  const canvasElem = document.getElementById('game-canvas');
  if (canvasElem) {
    const rect = canvasElem.getBoundingClientRect();
    canvasElem.width = rect.width || canvasElem.offsetWidth || 650;
    canvasElem.height = rect.height || canvasElem.offsetHeight || 450;
  }
  if (typeof resizeCanvas === 'function') {
    resizeCanvas();
  }

  // Llamar al dibujado inicial
  renderUnifiedGame(mainState);

  const fb = document.getElementById('feedback-text');
  if (fb) {
    fb.textContent = '¡Baila!';
    fb.style.color = '#00ffff';
    fb.style.textShadow = '0 0 10px #00ffff';
  }
  
  gameLoop();
}

function gameLoop() {
  if (mainState.screen !== 'game') return;
  const now = Date.now();

  if (now - mainState.startTime >= CONFIG.DUR) {
    endGame();
    return;
  }

  // Sincronización exacta por reloj de audio (audio.currentTime) + BPM por canción
  if (currentAudio && !currentAudio.paused) {
    const curTime = currentAudio.currentTime;
    const songName = mainState.selectedSongFilename || 'BARCELONA.m4a';
    if (typeof checkAndSpawnBeats === 'function') {
      checkAndSpawnBeats(curTime, songName);
    }
  }

  updateNotes();
  updateStatsDisplay(mainState);
  renderUnifiedGame(mainState);
  mainState.animFrame = requestAnimationFrame(gameLoop);
}

function endGame() {
  if (mainState.animFrame) cancelAnimationFrame(mainState.animFrame);
  if (mainState.spawnInterval) {
    clearInterval(mainState.spawnInterval);
    mainState.spawnInterval = null;
  }
  stopSong();
  mainState.screen = 'results';

  resetCanvasDisplay();
  updateResultsScreen(
    { score: mainState.score, hits: mainState.hits, errors: mainState.errors, maxCombo: mainState.maxCombo },
    mainState.follower,
    mainState.leader,
    mainState.isDisqualified
  );
  showScreen('results');
}

window.Game = {
  rhythm: {
    start: startGame
  },
  start: startGame
};

window.iniciarJuego = function() {
  startGame();
};

document.addEventListener('DOMContentLoaded', init);
// Also initialize immediately in case DOM is already loaded when scripts load at body end
init();

