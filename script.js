"use strict";

// Explicit game states keep screen flow predictable and easy to expand.
const GAME_STATE = Object.freeze({
  HOME: "HOME",
  COUNTDOWN: "COUNTDOWN",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  GAME_OVER: "GAME_OVER",
});

const canvas = document.querySelector("#gameCanvas");
const ctx = canvas.getContext("2d");
const arenaWrap = document.querySelector(".arena-wrap");
const moodEmoji = document.querySelector("#moodEmoji");
const countdownBanner = document.querySelector("#countdownBanner");
const levelToast = document.querySelector("#levelToast");

const scoreEl = document.querySelector("#score");
const highScoreEl = document.querySelector("#highScore");
const levelEl = document.querySelector("#level");
const homeHighScoreEl = document.querySelector("#homeHighScore");
const finalScoreEl = document.querySelector("#finalScore");
const gameOverHighScoreEl = document.querySelector("#gameOverHighScore");
const homeScreen = document.querySelector("#homeScreen");
const gameOverScreen = document.querySelector("#gameOverScreen");
const pauseBanner = document.querySelector("#pauseBanner");
const startButton = document.querySelector("#startButton");
const playAgainButton = document.querySelector("#playAgainButton");
const homeButton = document.querySelector("#homeButton");
const pauseButton = document.querySelector("#pauseButton");
const difficultyButtons = document.querySelectorAll("[data-difficulty]");
const playerNameInput = document.querySelector("#playerName");
const profileIcon = document.querySelector("#profileIcon");
const skinSelect = document.querySelector("#skin");
const themeSelect = document.querySelector("#theme");
const obstaclesModeInput = document.querySelector("#obstaclesMode");
const powerStatus = document.querySelector("#powerStatus");

const tileCount = 24;
const tileSize = canvas.width / tileCount;
const highScoreKey = "neonSnakeHighScore";
const profileKey = "neonSnakePlayerProfile";

const difficulties = {
  easy: { startSpeed: 7, maxSpeed: 13, speedGain: 0.25, obstacleCount: 8 },
  medium: { startSpeed: 9, maxSpeed: 17, speedGain: 0.38, obstacleCount: 14 },
  hard: { startSpeed: 12, maxSpeed: 22, speedGain: 0.52, obstacleCount: 22 },
};

const skins = {
  pixel: { head: "#ffffff", body: "#00f5ff", trim: "#7b2cbf", glow: "rgba(0, 245, 255, 0.76)" },
  dragon: { head: "#fff6fb", body: "#ff4d8d", trim: "#ffd60a", glow: "rgba(255, 77, 141, 0.78)" },
  plasma: { head: "#fff8cf", body: "#ffd60a", trim: "#ff4d8d", glow: "rgba(255, 214, 10, 0.7)" },
  synth: { head: "#ffffff", body: "#7b2cbf", trim: "#00f5ff", glow: "rgba(123, 44, 191, 0.78)" },
};

const powerupTypes = {
  slow: { label: "SLOW-MO", color: "#00f5ff", duration: 5500 },
  double: { label: "2X SCORE", color: "#ff4d8d", duration: 6500 },
  shield: { label: "SHIELD", color: "#ffd60a", duration: 8000 },
};

const themePalettes = {
  space: { start: "#10002b", mid: "#240046", end: "#030014", grid: "rgba(0, 245, 255, 0.14)" },
  arcade: { start: "#12001f", mid: "#3c096c", end: "#070015", grid: "rgba(255, 214, 10, 0.12)" },
  city: { start: "#09001d", mid: "#10002b", end: "#240046", grid: "rgba(255, 77, 141, 0.13)" },
};

const foodTypes = [
  { name: "CHERRY", color: "#ff4d8d", points: 10, shape: "cherry" },
  { name: "COIN", color: "#ffd60a", points: 10, shape: "coin" },
  { name: "GEM", color: "#00f5ff", points: 15, shape: "gem" },
  { name: "TAPE", color: "#7b2cbf", points: 20, shape: "tape" },
];

let snake;
let direction;
let nextDirection;
let food;
let obstacles;
let particles;
let powerup;
let activePowerup;
let score;
let highScore;
let speed;
let difficultyKey;
let difficulty;
let skinKey;
let selectedSkin;
let themeKey;
let obstacleMode;
let gameState;
let lastFrameTime;
let moveAccumulator;
let touchStart;
let audioContext;
let reactedToHighScore;
let currentLevel;
let countdownTimeout;

function setupDefaults() {
  highScore = Number(localStorage.getItem(highScoreKey)) || 0;
  difficultyKey = "medium";
  difficulty = difficulties[difficultyKey];
  skinKey = skinSelect.value;
  selectedSkin = skins[skinKey];
  themeKey = themeSelect.value;
  obstacleMode = obstaclesModeInput.checked;
  score = 0;
  speed = difficulty.startSpeed;
  particles = [];
  touchStart = null;
  reactedToHighScore = false;
  currentLevel = 1;
  lastFrameTime = performance.now();
  moveAccumulator = 0;

  resetBoardPreview();
  loadProfile();
  updateDifficultyButtons();
  updateScoreDisplays();
  updatePowerStatus();
  setGameState(GAME_STATE.HOME);
}

function resetBoardPreview() {
  snake = [
    { x: 11, y: 12 },
    { x: 10, y: 12 },
    { x: 9, y: 12 },
  ];
  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  food = { x: 15, y: 12, color: "#ff4fd8" };
  obstacles = [];
  powerup = null;
  activePowerup = null;
  clearCountdown();
}

function setGameState(nextState) {
  gameState = nextState;
  document.body.dataset.state = gameState.toLowerCase();
  homeScreen.classList.toggle("active", gameState === GAME_STATE.HOME);
  gameOverScreen.classList.toggle("active", gameState === GAME_STATE.GAME_OVER);
  pauseBanner.classList.toggle("active", gameState === GAME_STATE.PAUSED);
  pauseButton.setAttribute("aria-label", gameState === GAME_STATE.PAUSED ? "Resume game" : "Pause game");
}

function readHomeSettings() {
  difficulty = difficulties[difficultyKey];
  skinKey = skinSelect.value;
  selectedSkin = skins[skinKey];
  themeKey = themeSelect.value;
  document.body.dataset.theme = themeKey;
  obstacleMode = obstaclesModeInput.checked;
}

function selectDifficulty(nextDifficulty) {
  difficultyKey = nextDifficulty;
  updateDifficultyButtons();
}

function updateDifficultyButtons() {
  difficultyButtons.forEach((button) => {
    const isActive = button.dataset.difficulty === difficultyKey;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

function startNewRun() {
  readHomeSettings();
  saveProfile();
  playSound("menu");
  startRun();
}

function playAgain() {
  playSound("menu");
  startRun();
}

function startRun() {
  document.activeElement?.blur();

  snake = [
    { x: 11, y: 12 },
    { x: 10, y: 12 },
    { x: 9, y: 12 },
  ];
  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score = 0;
  speed = difficulty.startSpeed;
  obstacles = obstacleMode ? createObstacles(difficulty.obstacleCount) : [];
  powerup = null;
  activePowerup = null;
  particles = [];
  reactedToHighScore = false;
  currentLevel = 1;
  lastFrameTime = performance.now();
  moveAccumulator = 0;

  setMoodEmoji("😎", false);
  updateScoreDisplays();
  spawnFood();
  updatePowerStatus();
  beginCountdown();
}

function backToHome() {
  clearCountdown();
  resetBoardPreview();
  updateScoreDisplays();
  updatePowerStatus();
  syncProfilePreview();
  setGameState(GAME_STATE.HOME);
  playSound("menu");
}

function loadProfile() {
  const savedProfile = JSON.parse(localStorage.getItem(profileKey) || "{}");
  playerNameInput.value = savedProfile.name || "";
  syncProfilePreview();
}

function saveProfile() {
  const name = normalizePlayerName(playerNameInput.value);
  playerNameInput.value = name === "PLAYER 1" ? "" : name;
  localStorage.setItem(profileKey, JSON.stringify({ name }));
  syncProfilePreview();
}

function syncProfilePreview() {
  const name = normalizePlayerName(playerNameInput.value);
  profileIcon.textContent = makeInitials(name);
  profileIcon.style.borderColor = pickProfileColor(name);
  profileIcon.style.boxShadow = `0 0 14px ${pickProfileColor(name)}99, inset 0 0 18px rgba(255, 255, 255, 0.08)`;
}

function normalizePlayerName(name) {
  const cleaned = name
    .trim()
    .replace(/\s+/g, " ")
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, "");
  return cleaned || "PLAYER 1";
}

function makeInitials(name) {
  const parts = name.match(/[A-Z0-9]+/g) || ["P1"];
  const first = parts[0]?.[0] || "P";
  const second = parts.length > 1 ? parts[1][0] : parts[0]?.[1] || "1";
  return `${first}${second}`.toUpperCase();
}

function pickProfileColor(name) {
  const colors = ["#00f5ff", "#ff4d8d", "#ffd60a", "#7b2cbf"];
  const hash = [...name].reduce((total, char) => total + char.charCodeAt(0), 0);
  return colors[hash % colors.length];
}

function createObstacles(count) {
  const blocked = new Set(snake.map(toKey));
  const generated = [];

  while (generated.length < count) {
    const cell = randomCell();
    const nearStart = Math.abs(cell.x - 11) < 4 && Math.abs(cell.y - 12) < 4;

    if (!blocked.has(toKey(cell)) && !nearStart) {
      generated.push(cell);
      blocked.add(toKey(cell));
    }
  }

  return generated;
}

function beginCountdown() {
  const steps = ["READY", "3", "2", "1", "GO"];
  let index = 0;

  clearCountdown();
  setGameState(GAME_STATE.COUNTDOWN);
  showCountdownStep(steps[index]);

  countdownTimeout = window.setInterval(() => {
    index += 1;

    if (index >= steps.length) {
      clearCountdown();
      lastFrameTime = performance.now();
      setGameState(GAME_STATE.PLAYING);
      return;
    }

    showCountdownStep(steps[index]);
  }, 760);
}

function showCountdownStep(text) {
  countdownBanner.textContent = text;
  countdownBanner.classList.remove("active");
  void countdownBanner.offsetWidth;
  countdownBanner.classList.add("active");
  playSound(text === "GO" ? "powerup" : "menu");
}

function clearCountdown() {
  if (countdownTimeout) {
    window.clearInterval(countdownTimeout);
    countdownTimeout = null;
  }

  countdownBanner.classList.remove("active");
}

function gameLoop(currentTime) {
  const delta = currentTime - lastFrameTime;
  lastFrameTime = currentTime;

  if (gameState === GAME_STATE.PLAYING) {
    moveAccumulator += delta;
    const stepDelay = 1000 / getCurrentSpeed();

    while (moveAccumulator >= stepDelay && gameState === GAME_STATE.PLAYING) {
      moveSnake();
      moveAccumulator -= stepDelay;
    }

    updatePowerups(currentTime);
  }

  updateParticles(delta);
  drawGame();
  requestAnimationFrame(gameLoop);
}

function getCurrentSpeed() {
  return activePowerup?.type === "slow" ? speed * 0.55 : speed;
}

function moveSnake() {
  direction = nextDirection;

  const head = {
    x: snake[0].x + direction.x,
    y: snake[0].y + direction.y,
  };

  const willEatFood = head.x === food.x && head.y === food.y;
  const bodyToCheck = willEatFood ? snake : snake.slice(0, -1);
  const hitWall = head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount;
  const hitSelf = bodyToCheck.some((segment) => segment.x === head.x && segment.y === head.y);
  const hitObstacle = obstacles.some((obstacle) => obstacle.x === head.x && obstacle.y === head.y);

  if (hitWall || hitSelf || hitObstacle) {
    if (activePowerup?.type === "shield") {
      activePowerup = null;
      updatePowerStatus();
      playSound("shield");
      return;
    }

    endGame();
    return;
  }

  snake.unshift(head);

  if (willEatFood) {
    eatFood(head);
  } else {
    snake.pop();
  }
}

function eatFood(position) {
  const multiplier = activePowerup?.type === "double" ? 2 : 1;
  score += food.points * multiplier;
  speed = Math.min(difficulty.maxSpeed, speed + difficulty.speedGain);
  updateScoreDisplays();
  spawnBurst(position, food.color);
  playSound("eat");
  spawnFood();

  if (!powerup && Math.random() < 0.28) {
    spawnPowerup();
  }
}

function spawnFood() {
  const type = foodTypes[Math.floor(Math.random() * foodTypes.length)];
  food = { ...findOpenCell(), ...type };
}

function spawnPowerup() {
  const types = Object.keys(powerupTypes);
  const type = types[Math.floor(Math.random() * types.length)];
  powerup = { ...findOpenCell(), type };
}

function updatePowerups(now) {
  if (powerup && snake[0].x === powerup.x && snake[0].y === powerup.y) {
    const details = powerupTypes[powerup.type];
    activePowerup = {
      type: powerup.type,
      endsAt: now + details.duration,
    };
    spawnBurst(powerup, details.color);
    powerup = null;
    updatePowerStatus();
    playSound("powerup");
  }

  if (activePowerup && now > activePowerup.endsAt) {
    activePowerup = null;
    updatePowerStatus();
  }
}

function endGame() {
  clearCountdown();
  arenaWrap.classList.add("shake");
  window.setTimeout(() => arenaWrap.classList.remove("shake"), 420);
  setMoodEmoji("😂", true);
  finalScoreEl.textContent = score;
  updateScoreDisplays();
  setGameState(GAME_STATE.GAME_OVER);
  playSound("laugh");
  playSound("gameover");
}

function togglePause() {
  if (gameState === GAME_STATE.PLAYING) {
    setGameState(GAME_STATE.PAUSED);
    return;
  }

  if (gameState === GAME_STATE.PAUSED) {
    lastFrameTime = performance.now();
    setGameState(GAME_STATE.PLAYING);
  }
}

function updateScoreDisplays() {
  const oldHighScore = highScore;
  const nextLevel = getLevel();

  if (score > highScore) {
    highScore = score;
    localStorage.setItem(highScoreKey, String(highScore));
  }

  if (gameState === GAME_STATE.PLAYING && score > oldHighScore && !reactedToHighScore) {
    reactedToHighScore = true;
    setMoodEmoji("😢", true);
    playSound("sad");
  }

  if (gameState === GAME_STATE.PLAYING && nextLevel > currentLevel) {
    currentLevel = nextLevel;
    showLevelToast(currentLevel);
    playSound("powerup");
  }

  scoreEl.textContent = score;
  highScoreEl.textContent = highScore;
  levelEl.textContent = nextLevel;
  homeHighScoreEl.textContent = highScore;
  gameOverHighScoreEl.textContent = highScore;
}

function setMoodEmoji(emoji, show) {
  moodEmoji.textContent = emoji;
  moodEmoji.classList.toggle("active", show);
}

function getLevel() {
  return Math.max(1, Math.floor(score / 50) + 1);
}

function showLevelToast(level) {
  levelToast.textContent = `LEVEL ${level}`;
  levelToast.classList.remove("active");
  void levelToast.offsetWidth;
  levelToast.classList.add("active");
}

function updatePowerStatus() {
  if (!activePowerup) {
    powerStatus.textContent = "READY";
    return;
  }

  powerStatus.textContent = `${powerupTypes[activePowerup.type].label} active`;
}

function drawGame() {
  drawBackground();
  drawObstacles();
  drawFood();
  drawPowerup();
  drawSnake();
  drawParticles();
}

function drawBackground() {
  const palette = themePalettes[themeKey] || themePalettes.space;
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, palette.start);
  gradient.addColorStop(0.55, palette.mid);
  gradient.addColorStop(1, palette.end);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = palette.grid;
  ctx.lineWidth = 1;

  for (let i = 0; i <= tileCount; i += 1) {
    const line = i * tileSize;
    ctx.beginPath();
    ctx.moveTo(line, 0);
    ctx.lineTo(line, canvas.height);
    ctx.moveTo(0, line);
    ctx.lineTo(canvas.width, line);
    ctx.stroke();
  }
}

function drawSnake() {
  snake.forEach((segment, index) => {
    const inset = index === 0 ? 3 : 5;
    const x = segment.x * tileSize + inset;
    const y = segment.y * tileSize + inset;
    const size = tileSize - inset * 2;

    ctx.shadowBlur = index === 0 ? 24 : 16;
    ctx.shadowColor = selectedSkin.glow;
    ctx.fillStyle = index === 0 ? selectedSkin.head : selectedSkin.body;
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = selectedSkin.trim;
    ctx.fillRect(x + size * 0.18, y + size * 0.18, size * 0.22, size * 0.22);
  });

  ctx.shadowBlur = 0;
}

function drawFood() {
  const pulse = 0.28 + Math.sin(performance.now() / 130) * 0.06;
  drawPixelFood(food.x, food.y, food, pulse);
}

function drawPixelFood(gridX, gridY, item, sizeRatio) {
  const size = tileSize * (sizeRatio * 2.2);
  const x = centerOf(gridX) - size / 2;
  const y = centerOf(gridY) - size / 2;
  const pixel = Math.max(2, size / 5);

  ctx.shadowBlur = 24;
  ctx.shadowColor = item.color;
  ctx.fillStyle = item.color;

  if (item.shape === "coin") {
    ctx.fillRect(x + pixel, y, pixel * 3, pixel);
    ctx.fillRect(x, y + pixel, pixel * 5, pixel * 3);
    ctx.fillRect(x + pixel, y + pixel * 4, pixel * 3, pixel);
  } else if (item.shape === "gem") {
    ctx.fillRect(x + pixel * 2, y, pixel, pixel);
    ctx.fillRect(x + pixel, y + pixel, pixel * 3, pixel);
    ctx.fillRect(x, y + pixel * 2, pixel * 5, pixel);
    ctx.fillRect(x + pixel, y + pixel * 3, pixel * 3, pixel);
    ctx.fillRect(x + pixel * 2, y + pixel * 4, pixel, pixel);
  } else if (item.shape === "tape") {
    ctx.fillRect(x, y + pixel, pixel * 5, pixel * 3);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x + pixel, y + pixel * 2, pixel, pixel);
    ctx.fillRect(x + pixel * 3, y + pixel * 2, pixel, pixel);
  } else {
    ctx.fillRect(x + pixel, y + pixel, pixel * 3, pixel * 3);
    ctx.fillStyle = "#00f5ff";
    ctx.fillRect(x + pixel * 3, y, pixel, pixel);
  }

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x + pixel * 2, y + pixel * 2, pixel, pixel);
  ctx.shadowBlur = 0;
}

function drawPowerup() {
  if (!powerup) {
    return;
  }

  const details = powerupTypes[powerup.type];
  drawOrb(powerup.x, powerup.y, details.color, 0.28);

  ctx.fillStyle = "#041012";
  ctx.font = "bold 15px system-ui";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(details.label[0], centerOf(powerup.x), centerOf(powerup.y));
}

function drawObstacles() {
  ctx.shadowBlur = 16;
  ctx.shadowColor = "rgba(255, 77, 141, 0.72)";
  ctx.fillStyle = "#ff4d8d";

  obstacles.forEach((obstacle) => {
    const inset = 5;
    const x = obstacle.x * tileSize + inset;
    const y = obstacle.y * tileSize + inset;
    const size = tileSize - inset * 2;
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = "#ffd60a";
    ctx.fillRect(x + size * 0.28, y + size * 0.28, size * 0.44, size * 0.44);
    ctx.fillStyle = "#ff4d8d";
  });

  ctx.shadowBlur = 0;
}

function drawParticles() {
  particles.forEach((particle) => {
    ctx.globalAlpha = Math.max(particle.life / particle.maxLife, 0);
    ctx.fillStyle = particle.color;
    ctx.shadowBlur = 14;
    ctx.shadowColor = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

function drawOrb(gridX, gridY, color, sizeRatio) {
  const radius = tileSize * sizeRatio;
  const x = centerOf(gridX);
  const y = centerOf(gridY);

  ctx.shadowBlur = 24;
  ctx.shadowColor = color;
  ctx.fillStyle = color;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x - radius * 0.35, y - radius * 0.35, radius * 0.7, radius * 0.7);
  ctx.shadowBlur = 0;
}

function spawnBurst(cell, color) {
  for (let i = 0; i < 24; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speedValue = 1 + Math.random() * 2.6;

    particles.push({
      x: centerOf(cell.x),
      y: centerOf(cell.y),
      vx: Math.cos(angle) * speedValue,
      vy: Math.sin(angle) * speedValue,
      radius: 1.8 + Math.random() * 3.4,
      color,
      life: 640,
      maxLife: 640,
    });
  }
}

function updateParticles(delta) {
  particles.forEach((particle) => {
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.life -= delta;
  });

  particles = particles.filter((particle) => particle.life > 0);
}

function setDirection(newDirection) {
  if (gameState !== GAME_STATE.PLAYING) {
    return;
  }

  const movingHorizontal = nextDirection.x !== 0;
  const movingVertical = nextDirection.y !== 0;

  if (newDirection.x !== 0 && movingHorizontal) {
    return;
  }

  if (newDirection.y !== 0 && movingVertical) {
    return;
  }

  nextDirection = newDirection;
}

function handleKeydown(event) {
  const isTypingField = ["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName);

  if (isTypingField && gameState !== GAME_STATE.PLAYING) {
    return;
  }

  const key = event.key.toLowerCase();
  const code = event.code.toLowerCase();

  if (key === " " || code === "space") {
    event.preventDefault();
    togglePause();
    return;
  }

  const keyDirections = {
    arrowup: { x: 0, y: -1 },
    w: { x: 0, y: -1 },
    keyw: { x: 0, y: -1 },
    arrowdown: { x: 0, y: 1 },
    s: { x: 0, y: 1 },
    keys: { x: 0, y: 1 },
    arrowleft: { x: -1, y: 0 },
    a: { x: -1, y: 0 },
    keya: { x: -1, y: 0 },
    arrowright: { x: 1, y: 0 },
    d: { x: 1, y: 0 },
    keyd: { x: 1, y: 0 },
  };

  const newDirection = keyDirections[key] || keyDirections[code];

  if (newDirection) {
    event.preventDefault();
    document.activeElement?.blur();
    setDirection(newDirection);
  }
}

function handleTouchStart(event) {
  const touch = event.changedTouches[0];
  touchStart = { x: touch.clientX, y: touch.clientY };
}

function handleTouchEnd(event) {
  if (!touchStart) {
    return;
  }

  const touch = event.changedTouches[0];
  const dx = touch.clientX - touchStart.x;
  const dy = touch.clientY - touchStart.y;

  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) {
    return;
  }

  if (Math.abs(dx) > Math.abs(dy)) {
    setDirection({ x: dx > 0 ? 1 : -1, y: 0 });
  } else {
    setDirection({ x: 0, y: dy > 0 ? 1 : -1 });
  }

  touchStart = null;
}

function playSound(type) {
  try {
    audioContext ||= new AudioContext();

    const sequenceMap = {
      laugh: [
        [720, 0.05, "square"],
        [860, 0.05, "square"],
        [720, 0.05, "square"],
        [940, 0.08, "square"],
      ],
      sad: [
        [440, 0.1, "triangle"],
        [330, 0.12, "triangle"],
        [220, 0.16, "triangle"],
      ],
    };

    if (sequenceMap[type]) {
      playSequence(sequenceMap[type]);
      return;
    }

    const toneMap = {
      menu: [520, 0.06, "square"],
      eat: [880, 0.07, "square"],
      powerup: [1180, 0.12, "triangle"],
      shield: [260, 0.16, "sawtooth"],
      gameover: [92, 0.38, "sawtooth"],
    };

    const [frequency, duration, wave] = toneMap[type];
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = wave;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.001, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.14, audioContext.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);

    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } catch {
    // Browsers may block audio until interaction; gameplay still continues.
  }
}

function playSequence(sequence) {
  let offset = 0;

  sequence.forEach(([frequency, duration, wave]) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const startAt = audioContext.currentTime + offset;
    const endAt = startAt + duration;

    oscillator.type = wave;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.001, startAt);
    gain.gain.exponentialRampToValueAtTime(0.12, startAt + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, endAt);

    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(startAt);
    oscillator.stop(endAt);
    offset += duration * 0.86;
  });
}

function findOpenCell() {
  let cell = randomCell();

  while (isOccupied(cell)) {
    cell = randomCell();
  }

  return cell;
}

function randomCell() {
  return {
    x: Math.floor(Math.random() * tileCount),
    y: Math.floor(Math.random() * tileCount),
  };
}

function isOccupied(cell) {
  return (
    snake.some((segment) => segment.x === cell.x && segment.y === cell.y) ||
    obstacles.some((obstacle) => obstacle.x === cell.x && obstacle.y === cell.y) ||
    (food && food.x === cell.x && food.y === cell.y) ||
    (powerup && powerup.x === cell.x && powerup.y === cell.y)
  );
}

function toKey(cell) {
  return `${cell.x},${cell.y}`;
}

function centerOf(gridPosition) {
  return gridPosition * tileSize + tileSize / 2;
}

function roundRect(x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
}

startButton.addEventListener("click", startNewRun);
playAgainButton.addEventListener("click", playAgain);
homeButton.addEventListener("click", backToHome);
pauseButton.addEventListener("click", togglePause);
document.addEventListener("keydown", handleKeydown, { capture: true });
canvas.addEventListener("touchstart", handleTouchStart, { passive: true });
canvas.addEventListener("touchend", handleTouchEnd, { passive: true });
themeSelect.addEventListener("change", () => {
  themeKey = themeSelect.value;
  document.body.dataset.theme = themeKey;
  playSound("menu");
});
skinSelect.addEventListener("change", () => {
  skinKey = skinSelect.value;
  selectedSkin = skins[skinKey];
  playSound("menu");
});
playerNameInput.addEventListener("input", syncProfilePreview);

difficultyButtons.forEach((button) => {
  button.addEventListener("click", () => {
    selectDifficulty(button.dataset.difficulty);
  });
});

document.querySelectorAll("[data-direction]").forEach((button) => {
  button.addEventListener("click", () => {
    const directions = {
      up: { x: 0, y: -1 },
      down: { x: 0, y: 1 },
      left: { x: -1, y: 0 },
      right: { x: 1, y: 0 },
    };

    setDirection(directions[button.dataset.direction]);
  });
});

setupDefaults();
drawGame();
requestAnimationFrame(gameLoop);
