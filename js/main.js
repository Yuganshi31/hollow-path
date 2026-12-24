// ===== Setup =====
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// ===== Assets =====
const backgroundImage = new Image();
backgroundImage.onerror = function () {
  console.error("Could not load assets/graveyard/png/BG.png - check the path.");
};
backgroundImage.src = "assets/graveyard/png/BG.png";

// Tiles are 128x128 files, drawn at 60x60.
const TILE = 60;

function loadTile(number) {
  const img = new Image();
  img.onerror = function () {
    console.error("Could not load tile " + number);
  };
  img.src = "assets/graveyard/png/Tiles/Tile (" + number + ").png";
  return img;
}

const tiles = [];
for (let n = 1; n <= 16; n++) {
  tiles[n] = loadTile(n);
}

// ===== Objects (decorations) =====
const OBJECT_SCALE = TILE / 128 * 1.5;
const GROUND_TOP = 6 * TILE;      // y where the grass row begins

function loadObject(fileName) {
  const img = new Image();
  img.onerror = function () {
    console.error("Could not load object " + fileName);
  };
  img.src = "assets/graveyard/png/Objects/" + fileName;
  return img;
}

// column = which grid column the object's left edge sits on.
// Ground chunks: 0-14 | 18-30 | 35-52 | 56-79. Keep objects away from the gaps.
const decorations = [
  // Ground A
  { image: loadObject("Sign.png"),          column: 2 },
  { image: loadObject("Bush (1).png"),      column: 5 },
  { image: loadObject("TombStone (1).png"), column: 9 },
  { image: loadObject("DeadBush.png"),      column: 12 },
  // Ground B
  { image: loadObject("Tree.png"),          column: 18 },
  { image: loadObject("TombStone (2).png"), column: 22 },
  { image: loadObject("Crate.png"),         column: 23 },
  { image: loadObject("Bush (2).png"),      column: 26 },
  { image: loadObject("ArrowSign.png"),     column: 29 },
  // Ground C
  { image: loadObject("DeadBush.png"),      column: 36 },
  { image: loadObject("Skeleton.png"),      column: 38 },
  { image: loadObject("TombStone (1).png"), column: 41 },
  { image: loadObject("Sign.png"),          column: 47 },
  { image: loadObject("Bush (1).png"),      column: 48 },
  { image: loadObject("ArrowSign.png"),     column: 51 },
  // Ground D
  { image: loadObject("Bush (2).png"),      column: 58 },
  { image: loadObject("TombStone (1).png"), column: 61 },
  { image: loadObject("Tree.png"),          column: 64 },
  { image: loadObject("DeadBush.png"),      column: 69 },
  { image: loadObject("TombStone (2).png"), column: 72 }
];

// ===== Bones buried in the dirt =====
function loadBone(number) {
  const img = new Image();
  img.onerror = function () {
    console.error("Could not load Bone (" + number + ").png");
  };
  img.src = "assets/graveyard/png/Tiles/Bone (" + number + ").png";
  return img;
}

const BONE_SCALE = TILE / 128 * 1.6;

// row 7 and row 8 are the dirt rows. Columns must be inside a ground chunk.
const bones = [
  { image: loadBone(1), column: 3,  row: 7 },
  { image: loadBone(3), column: 8,  row: 8 },
  { image: loadBone(4), column: 11, row: 7 },
  { image: loadBone(2), column: 20, row: 8 },
  { image: loadBone(3), column: 25, row: 7 },
  { image: loadBone(1), column: 29, row: 8 },
  { image: loadBone(4), column: 38, row: 7 },
  { image: loadBone(2), column: 44, row: 8 },
  { image: loadBone(3), column: 50, row: 7 },
  { image: loadBone(1), column: 60, row: 8 },
  { image: loadBone(4), column: 66, row: 7 },
  { image: loadBone(2), column: 74, row: 8 }
];

// ===== Level =====
const LEVEL_COLUMNS = 80;
const LEVEL_ROWS = 9;
const LEVEL_WIDTH = LEVEL_COLUMNS * TILE; // 4800 pixels
const GROUND_ROW = 6; // the grass row (must match GROUND_TOP = 6 * TILE above)

// Start with a completely empty level: 0 everywhere.
const level = [];
for (let row = 0; row < LEVEL_ROWS; row++) {
  level.push(new Array(LEVEL_COLUMNS).fill(0));
}

// Solid ground from firstColumn to lastColumn, grass on top and dirt below.
function addGround(firstColumn, lastColumn) {
  for (let row = GROUND_ROW; row < LEVEL_ROWS; row++) {
    for (let column = firstColumn; column <= lastColumn; column++) {
      const isLeftEdge = column === firstColumn && firstColumn > 0;
      const isRightEdge = column === lastColumn && lastColumn < LEVEL_COLUMNS - 1;

      let tile;
      if (row === GROUND_ROW) {
        tile = 2;
        if (isLeftEdge) tile = 1;
        if (isRightEdge) tile = 3;
      } else {
        tile = 5;
        if (isLeftEdge) tile = 4;
        if (isRightEdge) tile = 6;
      }
      level[row][column] = tile;
    }
  }
}

// A floating platform in one row, from firstColumn to lastColumn.
function addPlatform(row, firstColumn, lastColumn) {
  for (let column = firstColumn; column <= lastColumn; column++) {
    let tile = 15;
    if (column === firstColumn) tile = 14;
    if (column === lastColumn) tile = 16;
    level[row][column] = tile;
  }
}

// ----- The level layout -----
addGround(0, 14);
addGround(18, 30);
addGround(35, 52);
addGround(56, 79);

// ----- Floating platforms -----
addPlatform(4, 32, 33);  // stepping stone across the 4-tile gap (needed)
addPlatform(4, 26, 28);  // Ground B
addPlatform(4, 42, 45);  // Ground C: first step
addPlatform(3, 47, 48);  // Ground C: higher step
addPlatform(4, 58, 60);  // Ground D
addPlatform(4, 70, 72);  // Ground D
addPlatform(3, 74, 75);  // Ground D: top step. Columns 76-79 stay clear for the exit

// ===== Ninja animations =====
const NINJA_SCALE = 0.145;
const ART_FACES_RIGHT = true;
const FEET_OFFSET = 0;
const SHOW_HITBOX = false;

function loadAnimation(prefix, frameCount, frameTime, loops) {
  const frames = [];
  for (let i = 0; i < frameCount; i++) {
    const img = new Image();
    const number = String(i).padStart(3, "0");
    img.onerror = function () {
      console.error("Could not load ninja frame " + prefix + number + ".png");
    };
    img.src = "assets/ninja/png/" + prefix + number + ".png";
    frames.push(img);
  }
  return { frames: frames, frameTime: frameTime, loops: loops };
}

const ninjaAnimations = {
  idle: loadAnimation("Idle__", 10, 0.10, true),
  run:  loadAnimation("Run__",  10, 0.06, true),
  jump: loadAnimation("Jump__", 10, 0.07, false),
  attack: loadAnimation("Attack__", 10, 0.04, false)
};

// ===== Zombie enemies =====
const ZOMBIE_ART_FACES_RIGHT = true;
const ZOMBIE_FEET_OFFSET = 2;

function loadZombieFrames(folder, action, frameCount) {
  const frames = [];
  for (let i = 1; i <= frameCount; i++) {
    const img = new Image();
    img.onerror = function () {
      console.error("Could not load zombie frame " + action + " (" + i + ")");
    };
    img.src = "assets/Zombies/png/" + folder + "/" + action + " (" + i + ").png";
    frames.push(img);
  }
  return frames;
}

const maleWalkFrames = loadZombieFrames("male", "Walk", 10);
const femaleWalkFrames = loadZombieFrames("female", "Walk", 10);

const zombies = [];

function addZombie(frames, scale, startColumn, leftColumn, rightColumn) {
  zombies.push({
    frames: frames,
    scale: scale,
    x: startColumn * TILE,
    homeX: startColumn * TILE,   // where this zombie starts, for resets
    width: 40,
    height: 60,
    y: GROUND_TOP + SURFACE_SINK - 60,
    speed: 60,
    direction: 1,
    minX: leftColumn * TILE,
    maxX: rightColumn * TILE,
    frameIndex: 0,
    frameTimer: 0
  });
}

function updateZombies(deltaTime) {
  for (let i = 0; i < zombies.length; i++) {
    const z = zombies[i];

    z.x += z.speed * z.direction * deltaTime;
    if (z.x <= z.minX) { z.x = z.minX; z.direction = 1; }
    if (z.x + z.width >= z.maxX) { z.x = z.maxX - z.width; z.direction = -1; }

    z.frameTimer += deltaTime;
    while (z.frameTimer >= 0.08) {
      z.frameTimer -= 0.08;
      z.frameIndex = (z.frameIndex + 1) % z.frames.length;
    }
  }
}

function drawZombies() {
  for (let i = 0; i < zombies.length; i++) {
    const z = zombies[i];
    const img = z.frames[z.frameIndex];
    if (!(img.complete && img.naturalWidth > 0)) continue;

    const drawWidth = img.naturalWidth * z.scale;
    const drawHeight = img.naturalHeight * z.scale;
    const anchorX = Math.round(z.x + z.width / 2);
    const anchorY = Math.round(z.y + z.height + ZOMBIE_FEET_OFFSET);
    const movingRight = z.direction === 1;
    const needsFlip = movingRight !== ZOMBIE_ART_FACES_RIGHT;

    ctx.save();
    ctx.translate(anchorX, anchorY);
    if (needsFlip) ctx.scale(-1, 1);
    ctx.drawImage(img, -drawWidth / 2, -drawHeight, drawWidth, drawHeight);
    ctx.restore();
  }
}

// ===== Game data =====
const GRAVITY = 1800;
const JUMP_SPEED = 750;
const MAX_HEALTH = 3;
const INVULNERABLE_TIME = 1.2;
const KNOCKBACK_X = 320;
const KNOCKBACK_Y = 380;

// ===== Attack settings =====
const ATTACK_DURATION = 0.4;     // ninja swing length (10 frames x 0.04 s)
const ATTACK_HIT_START = 0.12;   // swing can hurt zombies from here...
const ATTACK_HIT_END = 0.28;     // ...until here
const ATTACK_REACH = 55;         // how far in front of the ninja the blade reaches

const startX = 100;
const startY = 300;

const SURFACE_SINK = 1;
const FOOT_INSET = 8;   // feet count only this far inside the hitbox edges

const player = {
  x: startX,
  y: startY,
  width: 40,
  height: 60,
  speed: 240,
  velocityY: 0,
  onGround: false,
  animation: "idle",
  frameIndex: 0,
  frameTimer: 0,
  facingRight: true,
  health: MAX_HEALTH,
  invulnerableTimer: 0,
  pushX: 0,
  attacking: false,
  attackTime: 0
};

// Ground B (18-30): the crate is at column 23, so patrol to its right.
addZombie(maleWalkFrames, 0.125, 25, 24, 29);
// Ground C (35-52)
addZombie(femaleWalkFrames, 0.11, 37, 36, 41);
addZombie(maleWalkFrames, 0.125, 49, 44, 51);
// Ground D (56-79): the exit gate is at column 77, so stay well before it.
addZombie(femaleWalkFrames, 0.11, 62, 59, 68);
addZombie(maleWalkFrames, 0.125, 72, 67, 74);

// ===== Exit gate =====
const exitDoor = {
  x: 77 * TILE,
  width: 70,
  height: 110
};
exitDoor.y = GROUND_TOP + SURFACE_SINK - exitDoor.height;

let levelComplete = false;
let gameOver = false;

function restartLevel() {
  player.x = startX;
  player.y = startY;
  player.velocityY = 0;
  player.pushX = 0;
  player.health = MAX_HEALTH;
  player.invulnerableTimer = 0;

  for (let i = 0; i < zombies.length; i++) {
    zombies[i].x = zombies[i].homeX;
    zombies[i].direction = 1;
  }

  levelComplete = false;
  gameOver = false;
  updateCamera();
}

let cameraX = 0;

const keys = {};

// ===== Sound (synthesised, no files needed) =====
let audioCtx = null;
let masterGain = null;
let muted = false;
let ambientStarted = false;

function initAudio() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioCtx = new AudioContextClass();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = muted ? 0 : 1;
    masterGain.connect(audioCtx.destination);
  }
  if (audioCtx.state === "suspended") audioCtx.resume();
  startAmbient();
}

function toggleMute() {
  muted = !muted;
  if (masterGain) masterGain.gain.value = muted ? 0 : 1;
}

// One short beep that slides from startFreq to endFreq and fades out.
function playTone(startFreq, endFreq, duration, type, volume, delay) {
  if (!audioCtx) return;
  const start = audioCtx.currentTime + (delay || 0);
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(startFreq, start);
  osc.frequency.exponentialRampToValueAtTime(endFreq, start + duration);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(start);
  osc.stop(start + duration);
}

const sounds = {
  jump:     function () { playTone(300, 620, 0.15, "square", 0.06); },
  hit:      function () { playTone(220, 60, 0.30, "sawtooth", 0.12); },
  fall:     function () { playTone(500, 70, 0.55, "triangle", 0.14); },
  gameOver: function () {
    playTone(300, 200, 0.35, "sawtooth", 0.10, 0);
    playTone(220, 120, 0.35, "sawtooth", 0.10, 0.30);
    playTone(160, 50, 0.90, "sawtooth", 0.10, 0.60);
  },
  win: function () {
    playTone(392, 392, 0.18, "triangle", 0.12, 0);
    playTone(494, 494, 0.18, "triangle", 0.12, 0.15);
    playTone(587, 587, 0.18, "triangle", 0.12, 0.30);
    playTone(784, 784, 0.50, "triangle", 0.12, 0.45);
  }
};

// A low, slowly pulsing drone: two slightly different pitches beat against each other.
function startAmbient() {
  if (ambientStarted || !audioCtx) return;
  ambientStarted = true;

  const droneGain = audioCtx.createGain();
  droneGain.gain.value = 0.05;
  droneGain.connect(masterGain);

  const low = audioCtx.createOscillator();
  const low2 = audioCtx.createOscillator();
  low.type = "sine";  low.frequency.value = 55;
  low2.type = "sine"; low2.frequency.value = 55.7;
  low.connect(droneGain);
  low2.connect(droneGain);

  // A very slow wobble on the volume, so the drone breathes.
  const lfo = audioCtx.createOscillator();
  const lfoDepth = audioCtx.createGain();
  lfo.frequency.value = 0.12;
  lfoDepth.gain.value = 0.025;
  lfo.connect(lfoDepth);
  lfoDepth.connect(droneGain.gain);

  low.start(); low2.start(); lfo.start();
}

window.addEventListener("mousedown", initAudio);

// ===== Input =====
window.addEventListener("keydown", function (event) {
  keys[event.code] = true;

  initAudio();
  if (event.code === "KeyM" && !event.repeat) toggleMute();

    if ((event.code === "Escape" || event.code === "KeyP") && !event.repeat) {
    if (gameState === "playing" && !gameOver && !levelComplete) pauseGame();
    else if (gameState === "paused") resumeGame();
  }
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(event.code)) {
    event.preventDefault();
  }
});

window.addEventListener("keyup", function (event) {
  keys[event.code] = false;
});

window.addEventListener("blur", function () {
  for (const code in keys) keys[code] = false;
  if (gameState === "playing" && !gameOver && !levelComplete) pauseGame();
});

// ===== Game state and menu =====
let gameState = "menu";   // "menu" or "playing"

const guiSheet = new Image();
guiSheet.onerror = function () {
  console.error("Could not load assets/gui/png/Button.png");
};
guiSheet.src = "assets/gui/png/Button.png";

const windowsSheet = new Image();
windowsSheet.onerror = function () {
  console.error("Could not load assets/gui/png/Windows.png");
};
windowsSheet.src = "assets/gui/png/Windows.png";

// Rectangles on Windows.png (from the sprite finder).
const PANEL_ART = {
  blank: { x: 2661, y: 2111, width: 612, height: 650 }   // empty parchment (#19)
};

// Heart icon on Windows.png (#32 from the sprite finder).
const HEART_ART = { x: 4345, y: 2671, width: 122, height: 113 };

// Draw one heart with its top-left corner at (x, y). full = false gives a faded, empty heart.
// Draw a heart with its top-left corner at (x, y). full = false gives a dark, empty heart.
function drawHeart(x, y, width, full) {
  const w = width;
  const h = width * 0.9;

  ctx.save();
  ctx.translate(x, y);

  ctx.beginPath();
  ctx.moveTo(w / 2, h);                                                        // bottom tip
  ctx.bezierCurveTo(-w * 0.15, h * 0.55, w * 0.1, -h * 0.15, w / 2, h * 0.28); // left lobe to top dip
  ctx.bezierCurveTo(w * 0.9, -h * 0.15, w * 1.15, h * 0.55, w / 2, h);         // right lobe back to tip
  ctx.closePath();

  ctx.fillStyle = full ? "#c9303a" : "rgba(255, 255, 255, 0.10)";
  ctx.fill();
  ctx.lineJoin = "round";
  ctx.lineWidth = 2;
  ctx.strokeStyle = full ? "#3d0a10" : "rgba(255, 255, 255, 0.30)";
  ctx.stroke();

  if (full) {
    // Small shine on the upper left lobe.
    ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
    ctx.beginPath();
    ctx.ellipse(w * 0.27, h * 0.27, w * 0.09, h * 0.06, -0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawGuiPanel(art, box) {
  if (!(windowsSheet.complete && windowsSheet.naturalWidth > 0)) return false;

  ctx.save();
  ctx.filter = "brightness(0.5) saturate(0.6)";   // dim the parchment to suit the graveyard
  ctx.drawImage(
    windowsSheet,
    art.x, art.y, art.width, art.height,
    box.x, box.y, box.width, box.height
  );
  ctx.restore();
  return true;
}

const BUTTON_ART_HAS_TEXT = false;   // blank buttons: we draw our own label
const BUTTON_ART = {
  normal:  { x: 177, y: 190, width: 363, height: 195 },
  hover:   { x: 562, y: 190, width: 362, height: 195 },
  pressed: { x: 945, y: 190, width: 362, height: 195 }
};

// Draw one cut-out of the sheet into a box. Returns false if the sheet isn't loaded yet.
function drawGuiButton(art, box) {
  if (!(guiSheet.complete && guiSheet.naturalWidth > 0)) return false;

  ctx.save();
  ctx.filter = "hue-rotate(35deg) brightness(0.6) saturate(0.65)";
  ctx.drawImage(
    guiSheet,
    art.x, art.y, art.width, art.height,      // which part of the sheet
    box.x, box.y, box.width, box.height       // where to draw it
  );
  ctx.restore();
  return true;
}

// ===== Buttons =====
function createButton(label, x, y, width, height, onClick) {
  return { label: label, x: x, y: y, width: width, height: height,
           onClick: onClick, hovered: false, pressed: false };
}

function startGame() {
  restartLevel();
  gameState = "playing";
  clearButtonStates();
}

function pauseGame() {
  gameState = "paused";
  clearButtonStates();
}

function resumeGame() {
  gameState = "playing";
  clearButtonStates();
}

// Button art keeps a 363:178 shape, so height = width * 178 / 363.
// One shared panel (same 612:650 shape as the parchment art).
const pausePanel = { x: 260, y: 36, width: 440, height: 467 };
const resultPanel = pausePanel;

// Button size comes from the art, so it is never stretched.
const BTN_W = 170;
const BTN_H = Math.round(BTN_W * BUTTON_ART.normal.height / BUTTON_ART.normal.width);
const CENTRE_X = canvas.width / 2 - BTN_W / 2;

const menuButtons = [
  createButton("START GAME", canvas.width / 2 - 110, 300, 220, Math.round(220 * BUTTON_ART.normal.height / BUTTON_ART.normal.width), startGame)
];

const pauseButtons = [
  createButton("RESUME",  CENTRE_X, 190, BTN_W, BTN_H, resumeGame),
  createButton("RESTART", CENTRE_X, 295, BTN_W, BTN_H, startGame)
];

function goToMenu() {
  restartLevel();
  gameState = "menu";
  clearButtonStates();
}

const gameOverButtons = [
  createButton("RETRY",     CENTRE_X, 225, BTN_W, BTN_H, startGame),
  createButton("MAIN MENU", CENTRE_X, 330, BTN_W, BTN_H, goToMenu)
];

const victoryButtons = [
  createButton("PLAY AGAIN", CENTRE_X, 275, BTN_W, BTN_H, startGame),
  createButton("MAIN MENU",  CENTRE_X, 380, BTN_W, BTN_H, goToMenu)
];

function getActiveButtons() {
  if (gameState === "menu") return menuButtons;
  if (gameState === "paused") return pauseButtons;
  if (gameOver) return gameOverButtons;
  if (levelComplete) return victoryButtons;
  return [];
}

function clearButtonStates() {
  const all = menuButtons.concat(pauseButtons, gameOverButtons, victoryButtons);
  for (let i = 0; i < all.length; i++) {
    all[i].hovered = false;
    all[i].pressed = false;
  }
  canvas.style.cursor = "default";
}

function drawButton(button) {
  let art = BUTTON_ART.normal;
  if (button.hovered) art = BUTTON_ART.hover;
  if (button.pressed) art = BUTTON_ART.pressed;

  const drawn = drawGuiButton(art, button);
  if (!drawn) {
    ctx.fillStyle = "#3b7a34";
    ctx.fillRect(button.x, button.y, button.width, button.height);
  }

  // Label, sized to the button. It sinks a few pixels when pressed.
  const labelX = button.x + button.width / 2;
  const labelY = button.y + button.height * 0.57 + (button.pressed ? 3 : 0);
  ctx.textAlign = "center";
  ctx.font = "bold " + Math.round(button.height * 0.22) + "px serif";
  ctx.lineJoin = "round";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#0b1a14";
  ctx.strokeText(button.label, labelX, labelY);
  ctx.fillStyle = button.hovered ? "#e6fff0" : "#bfe3d0";
  ctx.fillText(button.label, labelX, labelY);
  ctx.textAlign = "left";
}

// Convert a mouse event into game (960x540) coordinates.
function getMousePosition(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * canvas.width / rect.width,
    y: (event.clientY - rect.top) * canvas.height / rect.height
  };
}

function isInside(point, box) {
  return point.x >= box.x && point.x <= box.x + box.width &&
         point.y >= box.y && point.y <= box.y + box.height;
}

canvas.addEventListener("mousemove", function (event) {
  const point = getMousePosition(event);
  const active = getActiveButtons();
  let overAny = false;
  for (let i = 0; i < active.length; i++) {
    active[i].hovered = isInside(point, active[i]);
    if (active[i].hovered) overAny = true;
  }
  canvas.style.cursor = overAny ? "pointer" : "default";
});

canvas.addEventListener("mousedown", function (event) {
  const point = getMousePosition(event);
  const active = getActiveButtons();
  for (let i = 0; i < active.length; i++) {
    if (isInside(point, active[i])) active[i].pressed = true;
  }
});

window.addEventListener("mouseup", function () {
  const all = menuButtons.concat(pauseButtons, gameOverButtons, victoryButtons);
  for (let i = 0; i < all.length; i++) all[i].pressed = false;
});

canvas.addEventListener("click", function (event) {
  const point = getMousePosition(event);
  const active = getActiveButtons();
  for (let i = 0; i < active.length; i++) {
    if (isInside(point, active[i])) {
      active[i].onClick();
      break;   // the click may have changed the screen, so stop here
    }
  }
});

// ===== Solid objects =====
const solidObjects = [];

function addSolidObject(item) {
  const img = item.image;
  if (!(img.complete && img.naturalWidth > 0)) return;

  const width = img.naturalWidth * OBJECT_SCALE;
  const height = img.naturalHeight * OBJECT_SCALE;
  solidObjects.push({
    x: item.column * TILE,
    y: GROUND_TOP - height + SURFACE_SINK,
    width: width,
    height: height
  });
}

const crateDecoration = decorations.find(function (d) {
  return d.image.src.includes("Crate");
});

crateDecoration.image.addEventListener("load", function () {
  addSolidObject(crateDecoration);
});

function overlaps(a, b) {
  return a.x < b.x + b.width &&
         a.x + a.width > b.x &&
         a.y < b.y + b.height &&
         a.y + a.height > b.y;
}

// ===== Collision helper =====
function isSolid(x, y) {
  const column = Math.floor(x / TILE);
  const row = Math.floor(y / TILE);

  if (row < 0 || row >= level.length) return false;
  if (column < 0 || column >= level[0].length) return false;

  return level[row][column] !== 0;
}

function isSideBlocked(x) {
  const topPoint = player.y + 1;
  const middlePoint = player.y + player.height / 2;
  const bottomPoint = player.y + player.height - 4;

  return isSolid(x, topPoint) || isSolid(x, middlePoint) || isSolid(x, bottomPoint);
}

// ===== Update =====
function update(deltaTime) {

  // Menu: world is frozen, waiting for Play.
  if (gameState === "menu") {
    if (keys["Enter"]) startGame();
    return;
  }

    // Paused: world is frozen.
  if (gameState === "paused") return;

  // Level finished or player dead: freeze the game until R is pressed.
  if (levelComplete || gameOver) {
    if (keys["KeyR"]) restartLevel();
    return;
  }

  if (player.invulnerableTimer > 0) player.invulnerableTimer -= deltaTime;

  // ----- Horizontal movement -----
  const movingLeft = keys["KeyA"] || keys["ArrowLeft"];
  const movingRight = keys["KeyD"] || keys["ArrowRight"];

  if (movingLeft) {
    player.x -= player.speed * deltaTime;
  }
  if (movingRight) {
    player.x += player.speed * deltaTime;
  }

  player.x += player.pushX * deltaTime;

  const goingLeft = movingLeft || player.pushX < 0;
  const goingRight = movingRight || player.pushX > 0;

  player.pushX -= player.pushX * 6 * deltaTime;
  if (Math.abs(player.pushX) < 10) player.pushX = 0;

  if (player.x < 0) player.x = 0;
  if (player.x + player.width > LEVEL_WIDTH) {
    player.x = LEVEL_WIDTH - player.width;
  }

  if (goingRight) {
    const rightEdge = player.x + player.width;
    if (isSideBlocked(rightEdge)) {
      const wallColumn = Math.floor(rightEdge / TILE);
      player.x = wallColumn * TILE - player.width;
    }
  }
  if (goingLeft) {
    if (isSideBlocked(player.x)) {
      const wallColumn = Math.floor(player.x / TILE);
      player.x = (wallColumn + 1) * TILE;
    }
  }

  for (let i = 0; i < solidObjects.length; i++) {
    const obj = solidObjects[i];
    if (overlaps(player, obj)) {
      if (goingRight) {
        player.x = obj.x - player.width;
      } else if (goingLeft) {
        player.x = obj.x + obj.width;
      }
    }
  }

  // ----- Jump -----
    if (keys["Space"] && player.onGround) {
    player.velocityY = -JUMP_SPEED;
    player.onGround = false;
    sounds.jump();
  }

  // ----- Gravity and vertical movement -----
  player.velocityY += GRAVITY * deltaTime;
  player.y += player.velocityY * deltaTime;

  player.onGround = false;

  if (player.velocityY > 0) {
    const feetY = player.y + player.height;
    const leftFoot = isSolid(player.x + player.width / 2 - 3, feetY);
    const rightFoot = isSolid(player.x + player.width / 2 + 3, feetY);

    if (leftFoot || rightFoot) {
      const tileRow = Math.floor(feetY / TILE);
      player.y = tileRow * TILE - player.height;
      player.velocityY = 0;
      player.onGround = true;
    }
  }

  if (player.velocityY < 0) {
    const headY = player.y;
    const leftHead = isSolid(player.x + 1, headY);
    const rightHead = isSolid(player.x + player.width - 1, headY);

    if (leftHead || rightHead) {
      const tileRow = Math.floor(headY / TILE);
      player.y = (tileRow + 1) * TILE;
      player.velocityY = 0;
    }
  }

  for (let i = 0; i < solidObjects.length; i++) {
    const obj = solidObjects[i];
    if (overlaps(player, obj)) {
      if (player.velocityY >= 0) {
        player.y = obj.y - player.height;
        player.velocityY = 0;
        player.onGround = true;
      } else {
        player.y = obj.y + obj.height;
        player.velocityY = 0;
      }
    }
  }

    // ----- Fell into a gap: lose a heart, back to the start -----
  if (player.y > canvas.height + 100) {
    player.health--;
    if (player.health <= 0) { gameOver = true; sounds.gameOver(); }
    else sounds.fall();
    player.x = startX;
    player.y = startY;
    player.velocityY = 0;
    player.pushX = 0;
    player.invulnerableTimer = INVULNERABLE_TIME;
  }

  updateCamera();
  updateAnimation(deltaTime, !!movingLeft, !!movingRight);
  updateZombies(deltaTime);
  checkZombieHits();

      if (!gameOver && overlaps(player, exitDoor)) {
    levelComplete = true;
    sounds.win();
  }
}


function updateAnimation(deltaTime, movingLeft, movingRight) {
  if (movingRight && !movingLeft) player.facingRight = true;
  if (movingLeft && !movingRight) player.facingRight = false;

  let wanted = "idle";
  if (!player.onGround) {
    wanted = "jump";
  } else if (movingLeft !== movingRight) {
    wanted = "run";
  }

  if (wanted !== player.animation) {
    player.animation = wanted;
    player.frameIndex = 0;
    player.frameTimer = 0;
  }

  const anim = ninjaAnimations[player.animation];
  player.frameTimer += deltaTime;
  while (player.frameTimer >= anim.frameTime) {
    player.frameTimer -= anim.frameTime;
    player.frameIndex++;
    if (player.frameIndex >= anim.frames.length) {
      player.frameIndex = anim.loops ? 0 : anim.frames.length - 1;
    }
  }
}

function checkZombieHits() {
  if (player.invulnerableTimer > 0) return;

  for (let i = 0; i < zombies.length; i++) {
    const z = zombies[i];
    const hurtBox = { x: z.x + 6, y: z.y + 6, width: z.width - 12, height: z.height - 6 };

    if (overlaps(player, hurtBox)) {
      player.health--;
      player.invulnerableTimer = INVULNERABLE_TIME;
      if (player.health <= 0) { gameOver = true; sounds.gameOver(); }
      else sounds.hit();

      const playerCentre = player.x + player.width / 2;
      const zombieCentre = z.x + z.width / 2;
      player.pushX = playerCentre < zombieCentre ? -KNOCKBACK_X : KNOCKBACK_X;
      player.velocityY = -KNOCKBACK_Y;
      player.onGround = false;
      return;
    }
  }
}

function updateCamera() {
  cameraX = Math.round(player.x + player.width / 2 - canvas.width / 2);

  if (cameraX < 0) cameraX = 0;
  const maxCameraX = LEVEL_WIDTH - canvas.width;
  if (cameraX > maxCameraX) cameraX = maxCameraX;
}

// ===== Draw =====
function drawLevel() {
  const firstColumn = Math.max(0, Math.floor(cameraX / TILE));
  const lastColumn = Math.min(LEVEL_COLUMNS - 1, Math.ceil((cameraX + canvas.width) / TILE));

  for (let row = 0; row < level.length; row++) {
    for (let column = firstColumn; column <= lastColumn; column++) {
      const tileNumber = level[row][column];
      if (tileNumber === 0) continue;

      const image = tiles[tileNumber];
      if (image.complete && image.naturalWidth > 0) {
        ctx.drawImage(image, column * TILE, row * TILE, TILE, TILE);
      }
    }
  }
}

function drawDecorations() {
  for (let i = 0; i < decorations.length; i++) {
    const item = decorations[i];
    const img = item.image;
    if (!(img.complete && img.naturalWidth > 0)) continue;

    const drawWidth = img.naturalWidth * OBJECT_SCALE;
    const drawHeight = img.naturalHeight * OBJECT_SCALE;
    const x = item.column * TILE;
    const y = GROUND_TOP - drawHeight + SURFACE_SINK;

    ctx.drawImage(img, x, y, drawWidth, drawHeight);
  }
}

function drawBones() {
  for (let i = 0; i < bones.length; i++) {
    const item = bones[i];
    const img = item.image;
    if (!(img.complete && img.naturalWidth > 0)) continue;

    ctx.drawImage(
      img,
      item.column * TILE,
      item.row * TILE,
      img.naturalWidth * BONE_SCALE,
      img.naturalHeight * BONE_SCALE
    );
  }
}

function drawExit() {
  const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 400);
  const centreX = exitDoor.x + exitDoor.width / 2;
  const centreY = exitDoor.y + exitDoor.height / 2;
  const frame = 14;
  const left = exitDoor.x - frame;
  const right = exitDoor.x + exitDoor.width;
  const top = exitDoor.y - frame;
  const bottom = exitDoor.y + exitDoor.height;

  const glow = ctx.createRadialGradient(centreX, centreY, 10, centreX, centreY, 150);
  glow.addColorStop(0, "rgba(120, 255, 200, " + (0.30 + 0.20 * pulse) + ")");
  glow.addColorStop(1, "rgba(120, 255, 200, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(centreX - 150, centreY - 150, 300, 300);

  ctx.fillStyle = "#2a3436";
  ctx.fillRect(left, top, frame, exitDoor.height + frame);
  ctx.fillRect(right, top, frame, exitDoor.height + frame);
  ctx.fillRect(left - 6, top - 10, exitDoor.width + frame * 2 + 12, 14);
  ctx.fillStyle = "#1e2527";
  ctx.fillRect(left - 8, bottom - 6, exitDoor.width + frame * 2 + 16, 8);

  const light = ctx.createLinearGradient(0, bottom, 0, exitDoor.y);
  light.addColorStop(0, "rgba(190, 255, 225, " + (0.85 + 0.15 * pulse) + ")");
  light.addColorStop(1, "rgba(90, 220, 170, " + (0.20 + 0.15 * pulse) + ")");
  ctx.fillStyle = light;
  ctx.fillRect(exitDoor.x, exitDoor.y, exitDoor.width, exitDoor.height);

  ctx.strokeStyle = "#141a1b";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left + 4, top + 30);  ctx.lineTo(left + 10, top + 50);
  ctx.moveTo(right + 4, top + 70); ctx.lineTo(right + 9, top + 92);
  ctx.moveTo(left + 20, top - 8);  ctx.lineTo(left + 26, top);
  ctx.stroke();
}

function drawVignette() {
  const centreX = canvas.width / 2;
  const centreY = canvas.height / 2;
  const gradient = ctx.createRadialGradient(centreX, centreY, 220, centreX, centreY, 620);
  gradient.addColorStop(0, "rgba(0, 0, 0, 0)");
  gradient.addColorStop(1, "rgba(0, 0, 0, 0.55)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

const BG_ZOOM = 1.25;

function drawBackground() {
  if (!(backgroundImage.complete && backgroundImage.naturalWidth > 0)) {
    ctx.fillStyle = "#111";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    return;
  }

  const drawWidth = Math.round(canvas.width * BG_ZOOM);
  const drawHeight = Math.round(drawWidth * backgroundImage.naturalHeight / backgroundImage.naturalWidth);

  const maxCameraX = LEVEL_WIDTH - canvas.width;
  const progress = cameraX / maxCameraX;

  const spareWidth = drawWidth - canvas.width;
  const x = -(progress * spareWidth);
  const y = Math.round((canvas.height - drawHeight) / 2);

  ctx.drawImage(backgroundImage, x, y, drawWidth, drawHeight);
}

function drawPlayer() {
  if (player.invulnerableTimer > 0 && !gameOver && Math.floor(player.invulnerableTimer * 10) % 2 === 0) return;

  const anim = ninjaAnimations[player.animation];
  const img = anim.frames[player.frameIndex];

  if (!(img.complete && img.naturalWidth > 0)) {
    ctx.fillStyle = "red";
    ctx.fillRect(Math.round(player.x), Math.round(player.y), player.width, player.height);
    return;
  }

  const drawWidth = img.naturalWidth * NINJA_SCALE;
  const drawHeight = img.naturalHeight * NINJA_SCALE;

  const anchorX = Math.round(player.x + player.width / 2);
  const anchorY = Math.round(player.y + player.height + FEET_OFFSET);

  const needsFlip = player.facingRight !== ART_FACES_RIGHT;

  ctx.save();
  ctx.translate(anchorX, anchorY);
  if (needsFlip) ctx.scale(-1, 1);
  ctx.drawImage(img, -drawWidth / 2, -drawHeight, drawWidth, drawHeight);
  ctx.restore();

  if (SHOW_HITBOX) {
    ctx.strokeStyle = "lime";
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(player.x), Math.round(player.y), player.width, player.height);
  }
}

function drawHUD() {
  const HEART_WIDTH = 38;
  const HEART_GAP = 8;

  for (let i = 0; i < MAX_HEALTH; i++) {
    const x = 20 + i * (HEART_WIDTH + HEART_GAP);
    drawHeart(x, 18, HEART_WIDTH, i < player.health);
  }
}

function drawMenu() {
  ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.textAlign = "center";

  ctx.font = "bold 68px serif";
  ctx.save();
  ctx.shadowColor = "rgba(120, 255, 200, 0.55)";
  ctx.shadowBlur = 24;
  ctx.fillStyle = "#cfe8e4";
  ctx.fillText("THE HOLLOW PATH", canvas.width / 2, 190);
  ctx.restore();

  ctx.fillStyle = "#7fa3a0";
  ctx.font = "italic 22px serif";
  ctx.fillText("Escape the graveyard before the moon sets", canvas.width / 2, 235);

  for (let i = 0; i < menuButtons.length; i++) drawButton(menuButtons[i]);

  ctx.textAlign = "center";
  ctx.fillStyle = "#9bb";
  ctx.font = "16px sans-serif";
  ctx.fillText("A / D or Arrow keys: move     Space: jump     Esc or P: pause     Enter: play", canvas.width / 2, 470);
  ctx.textAlign = "left";
}

function drawPause() {
  ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const drawn = drawGuiPanel(PANEL_ART.blank, pausePanel);
  if (!drawn) {
    ctx.fillStyle = "#3a2f22";
    ctx.fillRect(pausePanel.x, pausePanel.y, pausePanel.width, pausePanel.height);
  }

  ctx.textAlign = "center";
  ctx.font = "bold 40px serif";
  ctx.lineJoin = "round";
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#1a120a";
  ctx.strokeText("PAUSED", canvas.width / 2, 150);
  ctx.fillStyle = "#e8dcc0";
  ctx.fillText("PAUSED", canvas.width / 2, 150);
  ctx.textAlign = "left";

  for (let i = 0; i < pauseButtons.length; i++) drawButton(pauseButtons[i]);
}

function drawDebug() {
  // Outline every solid tile near the player.
  const firstCol = Math.floor(player.x / TILE) - 2;
  const lastCol = Math.floor(player.x / TILE) + 2;
  ctx.strokeStyle = "rgba(255, 255, 0, 0.8)";
  ctx.lineWidth = 1;
  for (let row = 0; row < LEVEL_ROWS; row++) {
    for (let col = firstCol; col <= lastCol; col++) {
      if (col >= 0 && col < LEVEL_COLUMNS && level[row][col] !== 0) {
        ctx.strokeRect(col * TILE, row * TILE, TILE, TILE);
      }
    }
  }
  // The two foot-check points.
  const feetY = player.y + player.height;
  ctx.fillStyle = "red";
  ctx.fillRect(player.x + FOOT_INSET - 2, feetY - 2, 4, 4);
  ctx.fillRect(player.x + player.width - FOOT_INSET - 2, feetY - 2, 4, 4);
}

// A five-pointed star centred at (cx, cy).
function drawStar(cx, cy, radius, filled) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.45;
    const angle = -Math.PI / 2 + i * Math.PI / 5;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = filled ? "#e8c64a" : "rgba(0, 0, 0, 0.35)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#3a2a08";
  ctx.stroke();
}

function drawTitle(text, y, colour, size) {
  ctx.textAlign = "center";
  ctx.font = "bold " + (size || 34) + "px serif";
  ctx.lineJoin = "round";
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#1a120a";
  ctx.strokeText(text, canvas.width / 2, y);
  ctx.fillStyle = colour;
  ctx.fillText(text, canvas.width / 2, y);
  ctx.textAlign = "left";
}

function drawResultPanel() {
  if (!drawGuiPanel(PANEL_ART.blank, resultPanel)) {
    ctx.fillStyle = "#3a2f22";
    ctx.fillRect(resultPanel.x, resultPanel.y, resultPanel.width, resultPanel.height);
  }
}

function drawGameOver() {
  ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawResultPanel();
  drawTitle("GAME OVER", 160, "#e0505a");

  ctx.textAlign = "center";
  ctx.fillStyle = "#e8dcc0";
  ctx.font = "italic 20px serif";
  ctx.fillText("The graveyard claims another soul...", canvas.width / 2, 210);
  ctx.textAlign = "left";

  for (let i = 0; i < gameOverButtons.length; i++) drawButton(gameOverButtons[i]);
}

function drawVictory() {
  ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawResultPanel();
  drawTitle("LEVEL COMPLETE", 150, "#e8dcc0");

  // Stars: 1 for finishing, 1 for 2+ hearts left, 1 for full health.
  const stars = 1 + (player.health >= 2 ? 1 : 0) + (player.health >= 3 ? 1 : 0);
  for (let i = 0; i < 3; i++) {
    drawStar(canvas.width / 2 - 60 + i * 60, 220, 24, i < stars);
  }

  ctx.textAlign = "center";
  ctx.fillStyle = "#e8dcc0";
  ctx.font = "20px serif";
  ctx.fillText("Hearts left: " + player.health + " / " + MAX_HEALTH, canvas.width / 2, 270);
  ctx.textAlign = "left";

  for (let i = 0; i < victoryButtons.length; i++) drawButton(victoryButtons[i]);
}

function draw() {
  drawBackground();

  ctx.save();
  ctx.translate(-cameraX, 0);

  drawLevel();
  drawBones();
  drawDecorations();
  drawExit();

  drawZombies();
  drawPlayer();
  if (SHOW_HITBOX) drawDebug();

  ctx.restore();
  drawFog();
  drawVignette();
  drawHUD();

  if (gameOver) drawGameOver();
  if (levelComplete) drawVictory();

  // The menu is drawn last, on top of everything.
  if (gameState === "paused") drawPause();
  if (gameState === "menu") drawMenu();
}

// ===== Fog =====
const fogPuffs = [
  { x: 0,   y: 400, size: 170, speed: 14, alpha: 0.16 },
  { x: 260, y: 440, size: 210, speed: 9,  alpha: 0.14 },
  { x: 520, y: 380, size: 150, speed: 18, alpha: 0.12 },
  { x: 780, y: 450, size: 200, speed: 11, alpha: 0.15 },
  { x: 1040, y: 410, size: 180, speed: 16, alpha: 0.13 }
];

function drawFog() {
  const time = performance.now() / 1000;
  const wrapWidth = canvas.width + 500;

  for (let i = 0; i < fogPuffs.length; i++) {
    const puff = fogPuffs[i];

    let x = (puff.x + time * puff.speed - cameraX * 0.3) % wrapWidth;
    if (x < 0) x += wrapWidth;
    x -= 250;

    const gradient = ctx.createRadialGradient(x, puff.y, 0, x, puff.y, puff.size);
    gradient.addColorStop(0, "rgba(190, 215, 220, " + puff.alpha + ")");
    gradient.addColorStop(1, "rgba(190, 215, 220, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(x - puff.size, puff.y - puff.size, puff.size * 2, puff.size * 2);
  }
}

// ===== Game loop =====
let lastTime = 0;

function gameLoop(timestamp) {
  let deltaTime = (timestamp - lastTime) / 1000;
  lastTime = timestamp;
  if (deltaTime > 0.05) deltaTime = 0.05;

  update(deltaTime);
  draw();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);