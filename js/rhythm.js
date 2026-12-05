const SONG_BPM = {
  'BARCELONA.m4a': 126,
  'LOW.m4a': 122,
  'QUISIERA.m4a': 120,
  'UNIVERSO.m4a': 128,
  'MONEDITAm4a.m4a': 124
};

let gameState = null;
let lastBeatSpawnedIndex = -1;
let songOffset = 0.0;
let beatTimestamps = [];
let audioAnalysisLoaded = false;

const DIRS_LIST = ['l', 'u', 'd', 'r'];

const BACHATA_PATTERNS = {
  'basico': ['l', 'u', 'd', 'r'],
  'vuelta': ['l', 'd', 'u', 'r'],
  'atras': ['r', 'd', 'u', 'l'],
  'repique': ['l', 'u', 'd', 'r'],
  'breaks': ['l', null, 'd', 'r']
};

function initRhythm(stateRef) {
  gameState = stateRef;
  lastBeatSpawnedIndex = -1;
  beatTimestamps = [];
  audioAnalysisLoaded = false;

  // Generar inmediatamente los beats por matemáticas/BPM para que las notas aparezcan sin demora
  const bpm = (gameState && gameState.selectedSongFilename && SONG_BPM[gameState.selectedSongFilename]) || 126;
  const interval = 60 / bpm;
  for (let t = 60.0; t <= 130.0; t += interval) {
    beatTimestamps.push(Number(t.toFixed(3)));
  }
  audioAnalysisLoaded = true;
}

async function analyzeTrackBeats(audioSrc) {
  const fallbackToMathBeats = () => {
    beatTimestamps = [];
    const bpm = (gameState && gameState.selectedSongFilename && SONG_BPM[gameState.selectedSongFilename]) || 126;
    const interval = 60 / bpm;
    for (let t = 60.0; t <= 130.0; t += interval) {
      beatTimestamps.push(Number(t.toFixed(3)));
    }
    audioAnalysisLoaded = true;
  };

  try {
    const response = await fetch(`audio/${audioSrc}`);
    if (!response.ok) {
      fallbackToMathBeats();
      return;
    }
    const arrayBuffer = await response.arrayBuffer();
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      fallbackToMathBeats();
      return;
    }
    const audioCtx = new AudioCtx();
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);

    const channelData = audioBuffer.getChannelData(0);
    const sampleRate = audioBuffer.sampleRate;

    const startSec = 60.0;
    const endSec = 120.0;
    const startIndex = Math.floor(startSec * sampleRate);
    const endIndex = Math.min(Math.floor(endSec * sampleRate), channelData.length);

    const windowSize = Math.floor(sampleRate * 0.05);
    const hopSize = Math.floor(sampleRate * 0.01);
    const energyPeaks = [];

    for (let i = startIndex; i < endIndex - windowSize; i += hopSize) {
      let sum = 0;
      for (let j = 0; j < windowSize; j++) {
        const val = channelData[i + j];
        sum += val * val;
      }
      const rms = Math.sqrt(sum / windowSize);
      energyPeaks.push({ time: i / sampleRate, energy: rms });
    }

    if (energyPeaks.length === 0) {
      fallbackToMathBeats();
      return;
    }

    const minDistance = 0.38;
    let lastBeatTime = -999;
    let totalEnergy = 0;
    for (const p of energyPeaks) totalEnergy += p.energy;
    const avgEnergy = totalEnergy / energyPeaks.length;

    for (let i = 1; i < energyPeaks.length - 1; i++) {
      const prev = energyPeaks[i - 1];
      const curr = energyPeaks[i];
      const next = energyPeaks[i + 1];

      if (curr.energy > prev.energy && curr.energy >= next.energy && curr.energy > avgEnergy * 1.25) {
        if (curr.time - lastBeatTime >= minDistance) {
          beatTimestamps.push(Number(curr.time.toFixed(3)));
          lastBeatTime = curr.time;
        }
      }
    }

    if (beatTimestamps.length < 10) {
      fallbackToMathBeats();
    } else {
      audioAnalysisLoaded = true;
    }
  } catch (err) {
    fallbackToMathBeats();
  }
}
window.analyzeTrackBeats = analyzeTrackBeats;

function getSongClock() {
  if (typeof currentAudio !== 'undefined' && currentAudio && !currentAudio.paused && currentAudio.currentTime > 0) {
    return currentAudio.currentTime;
  }
  return 60.0 + (Date.now() - (typeof mainState !== 'undefined' && mainState.startTime ? mainState.startTime : (typeof gameState !== 'undefined' && gameState && gameState.startTime ? gameState.startTime : Date.now()))) / 1000;
}
window.getSongClock = getSongClock;

function getAudioCurrentTime() {
  return getSongClock();
}

function spawnNoteWithTargetTime(dir, targetAudioTime) {
  if (!dir) return;
  const laneIdx = LANE_MAP[dir];

  const n = {
    id: Date.now() + Math.random(),
    dir: dir,
    lane: laneIdx,
    targetAudioTime: targetAudioTime,
    hit: false,
    miss: false
  };

  gameState.notes.push(n);
}

function checkAndSpawnBeats(currentTime, currentSongFilename) {
  if (!audioAnalysisLoaded || beatTimestamps.length === 0) {
    return;
  }

  const noteSpeed = (typeof CONFIG !== 'undefined' && CONFIG.NOTE_SPEED) ? CONFIG.NOTE_SPEED : 1.6;
  const horizonTime = currentTime + noteSpeed + 0.15;

  let maxIdx = lastBeatSpawnedIndex;
  for (let i = lastBeatSpawnedIndex + 1; i < beatTimestamps.length; i++) {
    const beatTime = beatTimestamps[i] + songOffset;
    if (beatTime <= horizonTime) {
      maxIdx = i;
    } else {
      break;
    }
  }

  if (maxIdx > lastBeatSpawnedIndex) {
    for (let b = Math.max(0, lastBeatSpawnedIndex + 1); b <= maxIdx; b++) {
      const beatTime = beatTimestamps[b] + songOffset;

      if (beatTime <= horizonTime && beatTime >= currentTime - 0.3) {
        const beatInMeasure = b % 4;
        const measureNumber = Math.floor(b / 4);
        const twoMeasureBlock = Math.floor(measureNumber / 2);

        let patternKey = 'basico';
        if (currentTime >= 85) {
          const patternsPool = ['basico', 'vuelta', 'atras', 'repique', 'breaks'];
          patternKey = patternsPool[twoMeasureBlock % patternsPool.length];
        } else {
          const patternsPool = ['basico', 'vuelta', 'atras'];
          patternKey = patternsPool[twoMeasureBlock % patternsPool.length];
        }

        const patternDirs = BACHATA_PATTERNS[patternKey] || BACHATA_PATTERNS['basico'];
        let noteDir = patternDirs[beatInMeasure];

        if (patternKey === 'breaks' && beatInMeasure === 1) {
          noteDir = null;
        }

        if (noteDir) {
          spawnNoteWithTargetTime(noteDir, beatTime);
        }

        if (patternKey === 'repique' && beatInMeasure === 3) {
          const extraDir = DIRS_LIST[Math.floor(Math.random() * DIRS_LIST.length)];
          spawnNoteWithTargetTime(extraDir, beatTime + 0.25);
        }

        if (currentTime >= 85 && measureNumber % 2 === 0 && beatInMeasure === 2) {
          const extraDir = DIRS_LIST[Math.floor(Math.random() * DIRS_LIST.length)];
          spawnNoteWithTargetTime(extraDir, beatTime + 0.25);
        }
      }
    }
    lastBeatSpawnedIndex = maxIdx;
  }
}



function updateNotes() {
  const curAudioTime = getAudioCurrentTime();
  const missGraceSec = 0.35; // 350ms de margen de gracia

  for (let i = gameState.notes.length - 1; i >= 0; i--) {
    const n = gameState.notes[i];
    if (n.miss || n.hit) continue;

    if (curAudioTime > n.targetAudioTime + missGraceSec) {
      processMissNote(n);
    }
  }

  gameState.notes = gameState.notes.filter(n => {
    if (n.hit && (curAudioTime - n.targetAudioTime) > 0.5) return false;
    if (n.miss) return false;
    return true;
  });
}

function handleInput(dir) {
  let bestNote = null;
  let bestTimeDiff = Infinity;
  const curAudioTime = getAudioCurrentTime();

  for (const n of gameState.notes) {
    if (n.dir !== dir || n.hit || n.miss) continue;
    const timeDiffMs = Math.abs(curAudioTime - n.targetAudioTime) * 1000;

    if (timeDiffMs <= 380) {
      if (timeDiffMs < bestTimeDiff) {
        bestTimeDiff = timeDiffMs;
        bestNote = n;
      }
    }
  }

  if (bestNote) {
    processHitNote(bestNote, bestTimeDiff);
  } else {
    let nearNote = null;
    let nearDiff = Infinity;
    for (const n of gameState.notes) {
      if (n.dir !== dir || n.hit || n.miss) continue;
      const timeDiffMs = Math.abs(curAudioTime - n.targetAudioTime) * 1000;
      if (timeDiffMs < nearDiff) {
        nearDiff = timeDiffMs;
        nearNote = n;
      }
    }
    if (nearNote && nearDiff < 530) {
      addErrorPoints(5);
      showJudgeFeedback('FALLO', '#ff4444');
      triggerLaneGlow(LANE_MAP[dir], 'miss');
      showHitFeedback(LANE_MAP[dir], 'miss');
    }
  }
}

function processHitNote(n, timeDiff) {
  n.hit = true;
  let rating, points, color;

  if (timeDiff <= 160) {
    rating = 'perfect';
    points = CONFIG.PTS_P;
    color = '#00ff00';
  } else {
    rating = 'good';
    points = CONFIG.PTS_G;
    color = '#ffff00';
  }

  gameState.score += points;
  gameState.hits++;

  gameState.combo++;
  if (gameState.combo > gameState.maxCombo) {
    gameState.maxCombo = gameState.combo;
  }

  const laneIdx = LANE_MAP[n.dir];
  triggerLaneGlow(laneIdx, rating);
  showHitFeedback(laneIdx, rating);
  showJudgeFeedback(rating === 'perfect' ? '¡PERFECTO!' : '¡BIEN!', color);

  if (gameState.combo > 1 && gameState.combo % 5 === 0) {
    showComboPopup(gameState.combo);
    triggerSpecialDance();
  }

  if (gameState.combo >= 3) {
    setComboDancing(true);
  } else {
    setComboDancing(false);
  }
}

function processMissNote(n) {
  n.miss = true;
  gameState.missCount = (gameState.missCount || 0) + 1;
  gameState.errors++;
  gameState.combo = 0;
  addErrorPoints(CONFIG.DQ_INC);

  const laneIdx = LANE_MAP[n.dir];
  triggerLaneGlow(laneIdx, 'miss');
  showHitFeedback(laneIdx, 'miss');
  setComboDancing(false);
  showJudgeFeedback('MISS', '#ff4444');
}

function addErrorPoints(amount) {
  gameState.dq = Math.min(100, gameState.dq + amount);
  // La descalificación anticipada se elimina por completo: la canción debe sonar entera
  // aunque el jugador no acierte ninguna nota. No se establece isDisqualified aquí.
}

