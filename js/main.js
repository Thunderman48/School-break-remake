// SchoolBreak web version: a port of the original pygame main.py.
// The game runs at a fixed 60 updates per second, like clock.tick(60) in the original.
import {
  SCREEN_W, SCREEN_H, FONT_FAMILY, KOREAN_FONT_FAMILY,
  loadAssets, screenImage, scaleImage, sprite,
} from './assets.js';
import { Rect, pointInTriangle } from './geometry.js';
import { MovingObstacle, TriggeredStudent, ChasingTeacher, SpiderBot } from './entities.js';
import * as S from './stages.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const BLACK = '#000000';
const WHITE = '#ffffff';

// pygame.font.Font(None, size) uses FreeSansBold at 0.6875 x size.
// Heights and ascents were measured with pygame 2.6.1.
const TITLE_FONT = { size: 82, height: 82, ascent: 66 }; // Font(None, 120)
const BUTTON_FONT = { size: 55, height: 55, ascent: 44 }; // Font(None, 80)
const TIMER_FONT = { size: 34, height: 34, ascent: 28 }; // Font(None, 50)

const CUTSCENE_DURATION = 3000; // ms
const FADE_SPEED = 5;
const PLAYER_W = 100;
const PLAYER_H = 140;

// Pause screen (after ESC releases the mouse lock during a stage).
const PAUSE_TEXT = '클릭하여 계속';
const PAUSE_FONT = { family: KOREAN_FONT_FAMILY, size: 82, height: 82, ascent: 66 };
const PAUSE_DIM = 128; // 0-255: how dark the stage gets behind the message

// Respawn screen: how dark the stage gets behind the respawn box (0-255; 179 = 70%).
const RESPAWN_DIM = 179;

// The game's own cursor (hand-drawn arrow from the respawn box art).
const CURSOR_HEIGHT_PX = 32; // on-screen height
const CURSOR_TIP = [1, 1]; // arrow tip inside cursor.png
const CURSOR_CLICK_OFFSET = [16, 20]; // where cursor.png sits inside cursor_click.png

const rect = (r) => new Rect(r[0], r[1], r[2], r[3]);

// ---------------------------------------------------------------------------
// Text
// ---------------------------------------------------------------------------

function drawText(text, font, color, x, top, align) {
  ctx.font = `${font.size}px ${font.family || FONT_FAMILY}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, top + font.ascent);
}

// Text centred on (cx, cy), like font.render(...).get_rect(center=...).
function drawTextCentered(text, font, color, cx, cy) {
  drawText(text, font, color, cx, cy - Math.trunc(font.height / 2), 'center');
}

function formatTime(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const millis = ms % 1000;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}:${String(millis).padStart(3, '0')}`;
}

function fillScreen(color) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
}

function drawFade(alpha) {
  ctx.globalAlpha = Math.min(255, Math.max(0, alpha)) / 255;
  fillScreen(BLACK);
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------------------
// Input: the player is wherever the mouse (or finger) is.
// ---------------------------------------------------------------------------

const mouse = {
  x: 0, // player position in game pixels (whole numbers)
  y: 0,
  fx: 0, // exact position while the mouse is locked
  fy: 0,
  visible: true, // cursor shown (menus) or hidden (playing)
  held: false, // mouse button held down (click cursor animation)
  hold: false, // ignore movement (game paused because the lock was released)
};
const clickQueue = [];
const lockEvents = []; // 'locked' / 'unlocked', handled by the game each frame
let escapePressed = false;

// Mouse lock (Pointer Lock API): the real cursor is captured inside the game so it
// can't leave the game area. Browsers always release it on ESC. Touch has no lock.
const lockSupported = 'requestPointerLock' in canvas;
let locked = false;
let lastUnlockTime = -Infinity;

function clampToGame(x, y) {
  return [Math.min(SCREEN_W - 1, Math.max(0, x)), Math.min(SCREEN_H - 1, Math.max(0, y))];
}

function toGameCoords(event) {
  const box = canvas.getBoundingClientRect();
  const x = Math.floor((event.clientX - box.left) * SCREEN_W / box.width);
  const y = Math.floor((event.clientY - box.top) * SCREEN_H / box.height);
  return clampToGame(x, y);
}

function setMouse(x, y) {
  [mouse.fx, mouse.fy] = clampToGame(x, y);
  mouse.x = Math.floor(mouse.fx);
  mouse.y = Math.floor(mouse.fy);
}

function requestLock() {
  if (!lockSupported || locked) return;
  try {
    const result = canvas.requestPointerLock();
    if (result && result.catch) result.catch(() => {});
  } catch (error) {
    // Lock refused (e.g. asked again too soon after ESC); the next click tries again.
  }
}

window.addEventListener('pointermove', (event) => {
  if (locked) {
    // Locked: move by the mouse's movement, scaled so it matches the normal cursor on screen.
    const box = canvas.getBoundingClientRect();
    setMouse(mouse.fx + event.movementX * SCREEN_W / box.width,
      mouse.fy + event.movementY * SCREEN_H / box.height);
  } else if (!mouse.hold) {
    setMouse(...toGameCoords(event));
  }
});

canvas.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  if (!locked) {
    if (!mouse.hold) setMouse(...toGameCoords(event));
    if (event.pointerType === 'mouse') requestLock();
  }
  mouse.held = true;
  clickQueue.push([mouse.x, mouse.y]);
});

window.addEventListener('pointerup', () => { mouse.held = false; });
window.addEventListener('pointercancel', () => { mouse.held = false; });

document.addEventListener('pointerlockchange', () => {
  const nowLocked = document.pointerLockElement === canvas;
  if (nowLocked === locked) return;
  locked = nowLocked;
  if (!locked) lastUnlockTime = performance.now();
  lockEvents.push(locked ? 'locked' : 'unlocked');
});

canvas.addEventListener('contextmenu', (event) => event.preventDefault());

window.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  // The ESC that releases the lock only releases the lock.
  if (locked || performance.now() - lastUnlockTime < 300) return;
  escapePressed = true;
});

function setMouseVisible(visible) {
  if (mouse.visible !== visible) {
    mouse.visible = visible;
    canvas.style.cursor = visible ? 'default' : 'none';
  }
}

// ---------------------------------------------------------------------------
// Game
// ---------------------------------------------------------------------------

function createGame(img) {
  // --- Images ---
  const title = screenImage(img.title_screen);
  const continueScreen = screenImage(img.continue_screen);
  const cutscenes = [img.intro_1, img.intro_2, img.intro_3].map(screenImage);
  const stage6Cutscenes = [img.stage_6_end_1, img.stage_6_end_2, img.stage_6_end_3].map(screenImage);
  const stage8Cutscenes = [img.ending_1, img.ending_2].map(screenImage);

  const deathHit = screenImage(img.death_hit);
  const deathSlip = screenImage(img.death_slip);
  const deathFall = screenImage(img.death_fall);
  const deathExplode = screenImage(img.death_explode);

  const stage5Background = screenImage(img.stage_5);
  const stage5TriggeredBackground = screenImage(img.stage_5_triggered);
  const stageBackgrounds = {
    1: screenImage(img.stage_1),
    2: screenImage(img.stage_2),
    3: screenImage(img.stage_3),
    4: screenImage(img.stage_4),
    5: stage5Background,
    6: screenImage(img.stage_6),
    7: screenImage(img.stage_7_underground),
    8: screenImage(img.stage_8_parking),
  };

  const person = (name) => sprite(img[name], PLAYER_W, PLAYER_H);
  const playerImagesRight = [person('player_right_1'), person('player_right_2')];
  const playerImagesLeft = [person('player_left_1'), person('player_left_2')];
  const studentLeft = [person('student_left_1'), person('student_left_2')];
  const studentRight = [person('student_right_1'), person('student_right_2')];
  const teacherImages = {
    female: {
      left: [person('teacher_female_left_1'), person('teacher_female_left_2')],
      right: [person('teacher_female_right_1'), person('teacher_female_right_2')],
    },
    male: {
      left: [person('teacher_male_left_1'), person('teacher_male_left_2')],
      right: [person('teacher_male_right_1'), person('teacher_male_right_2')],
    },
  };
  const spider = (name) => sprite(img[name], 300, 300);
  const spiderH = [spider('spider_horizontal_1'), spider('spider_horizontal_2')];
  const spiderV = [spider('spider_vertical_1'), spider('spider_vertical_2')];

  const scaled = (name, factor) => {
    const w = Math.trunc(img[name].naturalWidth * factor);
    const h = Math.trunc(img[name].naturalHeight * factor);
    return sprite(img[name], w, h);
  };
  const objects = {
    table: scaled('table', 0.4),
    chair: scaled('chair', 0.4),
    trash_1: sprite(img.trash_1, 80, 80),
    trash_2: sprite(img.trash_2, 80, 80),
    puddle: sprite(img.puddle, 80, 80),
  };
  const hatchOpen = scaleImage(img.hatch_open, 290, 292);
  const bigLaser = scaleImage(img.big_laser, SCREEN_W, 170);
  const respawnBox = scaleImage(img.respawn_box, S.RESPAWN_BOX_SIZE[0], S.RESPAWN_BOX_SIZE[1]);
  const respawnBoxes = {};
  for (const [stage, [x, y]] of Object.entries(S.RESPAWN_BOXES)) {
    respawnBoxes[stage] = new Rect(x, y, S.RESPAWN_BOX_SIZE[0], S.RESPAWN_BOX_SIZE[1]);
  }

  // --- Level objects ---
  const placed = (spr, pos, deathImage) => ({
    sprite: spr, rect: new Rect(pos[0], pos[1], spr.width, spr.height), deathImage,
  });
  const stageObstacles = { 1: [], 2: [], 3: [], 4: [] };
  for (const pos of S.TABLE_COORDS) stageObstacles[1].push(placed(objects.table, pos, deathHit));
  for (const pos of S.CHAIR_COORDS) stageObstacles[1].push(placed(objects.chair, pos, deathHit));
  for (const stage of [2, 4]) {
    for (const [name, pos] of S.SLIP_OBSTACLES[stage]) {
      stageObstacles[stage].push(placed(objects[name], pos, deathSlip));
    }
  }

  const movingObstacles = {
    2: S.STAGE_2_STUDENTS.map((s) => new MovingObstacle(s.start, s.end, studentLeft, studentRight)),
  };
  const specialObstacles = {
    3: [new TriggeredStudent(S.STAGE_3_STUDENT.start, S.STAGE_3_STUDENT.end, studentRight)],
    4: S.STAGE_4_TEACHERS.map((t) => new ChasingTeacher(t.start, teacherImages[t.kind].left, teacherImages[t.kind].right)),
    5: S.STAGE_5_SPIDERS.map((pos) => new SpiderBot(pos, spiderH, spiderV)),
  };

  const stageGoals = {};
  for (const [stage, goals] of Object.entries(S.STAGE_GOALS)) {
    stageGoals[stage] = goals.map((g) => ({ rect: rect(g.rect), dest: g.dest }));
  }
  const laserZones = S.LASER_ZONES.map(rect);
  const startButton = rect(S.START_BUTTON);
  const creditsButton = rect(S.CREDITS_BUTTON);
  const quitButton = rect(S.QUIT_BUTTON);
  const continueButton = rect(S.CONTINUE_BUTTON);
  const stage3Trigger = rect(S.STAGE_3_TRIGGER);
  const stage6HatchTrigger = rect(S.STAGE_6_HATCH_TRIGGER);

  // --- State ---
  const t0 = performance.now();
  const getTicks = () => Math.floor(performance.now() - t0);

  let currentStage = 1;
  let lastCheckpointStage = 1;
  let gameState = 'start_menu';
  let fadeAlpha = 0;
  let startTime = 0;
  let finalTime = 0;
  let timeScreenStart = 0;
  let stage6HatchTriggered = false;

  let currentCutsceneBatch = [];
  let cutsceneIndex = 0;
  let cutsceneState = 'fading_in';
  let cutsceneTimer = 0;
  let cutsceneFadeAlpha = 255;

  let lastMouseX = 0;
  let playerImages = playerImagesRight;
  let playerDirection = 'right';
  let playerFrame = 0;
  const playerAnimationSpeed = 10;
  let playerAnimationTimer = 0;
  let playerSprite = playerImages[playerFrame];
  let playerRect = new Rect(0, 0, PLAYER_W, PLAYER_H);
  let playerPos = [0, 0];

  let laserState = 'idle'; // idle, first_cooldown, firing, cooldown
  let laserTimer = 0;
  let laserIndex = 0;

  let gameOverImage = deathHit;
  // Respawn box: while waiting, the stage is frozen until the mouse enters the box.
  let waitingForSpawn = false;
  let waitStart = 0;
  // Pause: the mouse lock was released (ESC) during a stage.
  let paused = false;
  let pauseStart = 0;
  // Last frame's player position, for the path check (null = no path this frame).
  let prevPlayerPos = null;
  let creditRenders = [];

  // --- Helpers ---
  function startCutscene(batch) {
    currentCutsceneBatch = batch;
    gameState = 'cutscene';
    cutsceneIndex = 0;
    cutsceneState = 'fading_in';
    cutsceneFadeAlpha = 255;
    cutsceneTimer = 0;
  }

  function resetObstacles() {
    for (const list of Object.values(specialObstacles)) list.forEach((o) => o.reset());
    for (const list of Object.values(movingObstacles)) list.forEach((o) => o.reset());
  }

  // Fix: the original never reset these when starting a new game, so a second
  // playthrough kept the old checkpoint, enemy positions and stage 5 background.
  function resetForNewGame() {
    currentStage = 1;
    lastCheckpointStage = 1;
    resetObstacles();
    stageBackgrounds[5] = stage5Background;
    stage6HatchTriggered = false;
    laserState = 'idle';
    laserIndex = 0;
    fadeAlpha = 0;
    waitingForSpawn = false;
    endPause();
  }

  function endPause() {
    paused = false;
    mouse.hold = false;
  }

  function handleLockEvent(event) {
    if (event === 'unlocked' && gameState === 'game' && !paused) {
      paused = true;
      pauseStart = getTicks();
      mouse.hold = true; // the player stays where it was
    } else if (event === 'locked' && paused) {
      // Resume where we left off; timers skip the paused time.
      const pausedFor = getTicks() - pauseStart;
      startTime += pausedFor;
      laserTimer += pausedFor;
      waitStart += pausedFor;
      endPause();
    }
  }

  // Freeze the stage (enemies, lasers, timer) until the mouse is in the stage's respawn box.
  function beginSpawnWait() {
    if (respawnBoxes[currentStage]) {
      waitingForSpawn = true;
      waitStart = getTicks();
    }
  }

  function startCreditsRoll() {
    gameState = 'credits_roll';
    creditRenders = S.CREDIT_NAMES.map((name, i) => ({
      text: name,
      top: (SCREEN_H + i * 100) - Math.trunc(BUTTON_FONT.height / 2),
    }));
  }

  function retryFromCheckpoint() {
    resetObstacles();
    stageBackgrounds[5] = stage5Background;
    stage6HatchTriggered = false;
    currentStage = lastCheckpointStage;
    if (currentStage === 6) {
      laserState = 'first_cooldown';
      laserIndex = 0;
      laserTimer = getTicks();
    } else {
      laserState = 'idle';
      laserIndex = 0;
    }
    gameState = 'game';
    beginSpawnWait();
  }

  function goToTitle() {
    gameState = 'start_menu';
    waitingForSpawn = false;
    endPause();
    creditRenders = [];
  }

  // --- Events ---
  function handleClick([x, y]) {
    if (gameState === 'start_menu') {
      if (startButton.collidepoint(x, y)) {
        resetForNewGame();
        startCutscene(cutscenes);
      } else if (creditsButton.collidepoint(x, y)) {
        gameState = 'credits';
      } else if (quitButton.collidepoint(x, y)) {
        // QUIT returns to the title screen on the web; we are already there.
        goToTitle();
      }
    } else if (gameState === 'cut_after') {
      if (continueButton.collidepoint(x, y)) {
        if (currentCutsceneBatch === stage6Cutscenes) {
          currentStage = 7;
          gameState = 'game';
        } else {
          gameState = 'game';
          startTime = getTicks();
          beginSpawnWait();
        }
      }
    } else if (gameState === 'credits') {
      gameState = 'start_menu';
    } else if (gameState === 'cutscene') {
      if (cutsceneState === 'showing') {
        cutsceneState = 'fading_out';
        cutsceneTimer = 0;
      }
    } else if (gameState === 'game_over') {
      retryFromCheckpoint();
    } else if (gameState === 'show_time') {
      startCreditsRoll();
    } else if (gameState === 'credits_roll') {
      gameState = 'start_menu';
      creditRenders = [];
    }
  }

  // --- Path check helpers ---
  function playerRectAt([x, y]) {
    const r = new Rect(0, 0, PLAYER_W, PLAYER_H);
    r.setCenter(x, y);
    return r;
  }

  // Every whole-pixel position on the line from `from` to `to` (not including `from`).
  function pathPositions(from, to) {
    if (!from) return [to];
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const steps = Math.max(Math.abs(dx), Math.abs(dy));
    if (steps === 0) return [to];
    const points = [];
    for (let i = 1; i <= steps; i++) {
      points.push([Math.round(from[0] + dx * i / steps), Math.round(from[1] + dy * i / steps)]);
    }
    return points;
  }

  // The death screen for whatever the player would touch at `pos`, or null.
  // Same checks and order as the original: lasers, stairs, objects, students, other enemies.
  function hazardAt(pos) {
    const rect = playerRectAt(pos);
    if (currentStage === 6 && laserState === 'firing' && laserIndex < laserZones.length &&
        rect.colliderect(laserZones[laserIndex])) return deathExplode;
    if (currentStage === 3) {
      for (const [v1, v2, v3] of S.STAGE_3_FALL_TRIANGLES) {
        if (pointInTriangle(pos, v1, v2, v3)) return deathFall;
      }
    }
    const touches = (other) => playerSprite.mask.overlap(
      other.sprite.mask, other.rect.x - rect.x, other.rect.y - rect.y,
    );
    for (const obstacle of stageObstacles[currentStage] || []) {
      if (touches(obstacle)) return obstacle.deathImage;
    }
    for (const obstacle of movingObstacles[currentStage] || []) {
      if (touches(obstacle)) return deathHit;
    }
    for (const obstacle of specialObstacles[currentStage] || []) {
      if (touches(obstacle)) return obstacle instanceof SpiderBot ? deathExplode : deathHit;
    }
    return null;
  }

  // --- Game logic (only while playing) ---
  function updateGame() {
    if (paused) return;
    if (waitingForSpawn) {
      if (!respawnBoxes[currentStage].collidepoint(mouse.x, mouse.y)) return;
      // In the box: reset the enemies and unfreeze. The timer and laser
      // countdown skip the time spent waiting.
      resetObstacles();
      const waited = getTicks() - waitStart;
      startTime += waited;
      laserTimer += waited;
      waitingForSpawn = false;
      prevPlayerPos = null; // the player appears in the box: no path from before
    }

    for (const obstacle of movingObstacles[currentStage] || []) obstacle.update();

    for (const obstacle of specialObstacles[currentStage] || []) {
      if (obstacle instanceof ChasingTeacher) {
        obstacle.update(playerPos, stageObstacles[currentStage] || []);
      } else if (obstacle instanceof SpiderBot) {
        obstacle.update(playerPos);
      } else {
        obstacle.update();
      }
    }

    if (currentStage === 3 && playerRect.colliderect(stage3Trigger)) {
      for (const obstacle of specialObstacles[3]) {
        if (obstacle instanceof TriggeredStudent) obstacle.trigger();
      }
    }

    playerAnimationTimer += 1;
    if (playerAnimationTimer >= playerAnimationSpeed) {
      playerAnimationTimer = 0;
      playerFrame = (playerFrame + 1) % playerImages.length;
      playerSprite = playerImages[playerFrame];
    }

    playerPos = [mouse.x, mouse.y];
    const currentMouseX = playerPos[0];
    if (currentMouseX < lastMouseX && playerDirection !== 'left') {
      playerImages = playerImagesLeft;
      playerDirection = 'left';
    } else if (currentMouseX > lastMouseX && playerDirection !== 'right') {
      playerImages = playerImagesRight;
      playerDirection = 'right';
    }
    lastMouseX = currentMouseX;

    playerRect = new Rect(0, 0, PLAYER_W, PLAYER_H);
    playerRect.setCenter(playerPos[0], playerPos[1]);

    // Path check: test every position on the straight line from last frame's
    // spot to this one, so fast moves, lag and touch jumps can't skip anything.
    const path = pathPositions(prevPlayerPos, playerPos);
    prevPlayerPos = playerPos;

    if (currentStage === 6) {
      // Passing over the hatch button counts.
      if (path.some((p) => playerRectAt(p).colliderect(stage6HatchTrigger))) stage6HatchTriggered = true;

      if (laserIndex < laserZones.length) {
        const now = getTicks();
        if (laserState === 'first_cooldown' && now - laserTimer > S.LASER_FIRST_DELAY) {
          laserState = 'firing';
          laserTimer = now;
        } else if (laserState === 'cooldown' && now - laserTimer > S.LASER_COOLDOWN) {
          laserState = 'firing';
          laserTimer = now;
        } else if (laserState === 'firing' && now - laserTimer > S.LASER_DURATION) {
          laserState = 'cooldown';
          laserTimer = now;
          laserIndex += 1;
        }
      }
    }

    if (currentStage === 5) {
      // Passing over the floor switch counts.
      const a = S.STAGE_5_SWITCH_AREA;
      if (path.some(([x, y]) => x >= a.minX && x <= a.maxX && y >= a.minY && y <= a.maxY)) {
        stageBackgrounds[5] = stage5TriggeredBackground;
      }
    }

    // Passing over the trigger counts. (The end position is left out: like the
    // original, standing on the trigger is picked up at the start of the next frame.)
    if (currentStage === 3 && path.slice(0, -1).some((p) => playerRectAt(p).colliderect(stage3Trigger))) {
      for (const obstacle of specialObstacles[3]) {
        if (obstacle instanceof TriggeredStudent) obstacle.trigger();
      }
    }

    // Hazards: the first one touched anywhere along the path ends the run.
    for (const p of path) {
      const deathImage = hazardAt(p);
      if (deathImage) {
        gameOverImage = deathImage;
        gameState = 'game_over';
        break;
      }
    }

    // Stage 6's exit only works once the hatch is open.
    if (currentStage === 6 && !stage6HatchTriggered) return;

    for (const goal of stageGoals[currentStage] || []) {
      if (!playerRect.colliderect(goal.rect)) continue;
      const destination = goal.dest;
      if (destination in stageBackgrounds) {
        currentStage = destination;
        lastCheckpointStage = destination;
        if (destination === 6) {
          stage6HatchTriggered = false;
          laserState = 'first_cooldown';
          laserIndex = 0;
          laserTimer = getTicks();
        }
      } else if (currentStage === 6) {
        finalTime = getTicks() - startTime;
        startCutscene(stage6Cutscenes);
      } else if (destination === 100) {
        finalTime = getTicks() - startTime;
        startCutscene(stage8Cutscenes);
      } else {
        finalTime = getTicks() - startTime;
        gameState = 'fade_out';
      }
      break;
    }
  }

  // --- Drawing (some screens also advance their own timers here, as in the original) ---
  function drawStageBase() {
    ctx.drawImage(stageBackgrounds[currentStage], 0, 0);
    for (const obstacle of stageObstacles[currentStage] || []) {
      ctx.drawImage(obstacle.sprite.image, obstacle.rect.x, obstacle.rect.y);
    }
    for (const obstacle of movingObstacles[currentStage] || []) obstacle.draw(ctx);
  }

  function draw() {
    if (gameState === 'start_menu') {
      setMouseVisible(true);
      ctx.drawImage(title, 0, 0);
    } else if (gameState === 'cutscene') {
      setMouseVisible(true);

      if (cutsceneState === 'fading_in') {
        cutsceneFadeAlpha -= FADE_SPEED;
        if (cutsceneFadeAlpha <= 0) {
          cutsceneFadeAlpha = 0;
          cutsceneState = 'showing';
          cutsceneTimer = getTicks();
        }
      } else if (cutsceneState === 'showing') {
        if (getTicks() - cutsceneTimer > CUTSCENE_DURATION) cutsceneState = 'fading_out';
      } else if (cutsceneState === 'fading_out') {
        cutsceneFadeAlpha += FADE_SPEED;
        if (cutsceneFadeAlpha >= 255) {
          cutsceneFadeAlpha = 255;
          cutsceneIndex += 1;
          if (cutsceneIndex >= currentCutsceneBatch.length) {
            if (currentCutsceneBatch === stage8Cutscenes) {
              finalTime = getTicks() - startTime;
              gameState = 'fade_out';
            } else {
              gameState = 'cut_after';
            }
          } else {
            cutsceneState = 'fading_in';
          }
        }
      }

      if (cutsceneIndex < currentCutsceneBatch.length) {
        ctx.drawImage(currentCutsceneBatch[cutsceneIndex], 0, 0);
      }
      drawFade(cutsceneFadeAlpha);
    } else if (gameState === 'cut_after') {
      setMouseVisible(true);
      ctx.drawImage(continueScreen, 0, 0);
    } else if (gameState === 'credits') {
      setMouseVisible(true);
      fillScreen(BLACK);
      drawTextCentered('Made by NEXTLAB', TITLE_FONT, WHITE, SCREEN_W / 2, SCREEN_H / 2);
    } else if (gameState === 'game_over') {
      setMouseVisible(true);
      ctx.drawImage(gameOverImage, 0, 0);
    } else if (gameState === 'fade_out') {
      drawStageBase();
      ctx.drawImage(playerSprite.image, playerRect.x, playerRect.y);

      fadeAlpha += 4;
      drawFade(fadeAlpha);

      if (fadeAlpha >= 255) {
        gameState = 'show_time';
        currentStage = 1;
        fadeAlpha = 0;
        timeScreenStart = getTicks();
      }
    } else if (gameState === 'show_time') {
      setMouseVisible(true);
      fillScreen(BLACK);
      drawTextCentered(`Your Time: ${formatTime(finalTime)}`, TITLE_FONT, WHITE, SCREEN_W / 2, SCREEN_H / 2);

      if (getTicks() - timeScreenStart > 5000) startCreditsRoll();
    } else if (gameState === 'credits_roll') {
      setMouseVisible(true);
      fillScreen(BLACK);
      let allOffScreen = true;
      for (const line of creditRenders) {
        line.top -= 1;
        if (line.top + BUTTON_FONT.height > 0) allOffScreen = false;
        drawText(line.text, BUTTON_FONT, WHITE, SCREEN_W / 2, line.top, 'center');
      }
      if (allOffScreen && creditRenders.length) {
        gameState = 'start_menu';
        creditRenders = [];
      }
    } else if (gameState === 'game') {
      drawPlayScene();
      if (paused) {
        // Paused after ESC: dimmed stage and a message.
        drawFade(PAUSE_DIM);
        drawTextCentered(PAUSE_TEXT, PAUSE_FONT, WHITE, SCREEN_W / 2, SCREEN_H / 2);
      }
    }

    // While the mouse is locked the real cursor is hidden, so draw the game's own.
    if (locked && mouse.visible) drawCursor();
  }

  function drawCursor() {
    // About 32 screen pixels tall, whatever the window size.
    const box = canvas.getBoundingClientRect();
    const k = (CURSOR_HEIGHT_PX * SCREEN_H / box.height) / img.cursor.naturalHeight;
    const x = mouse.x - CURSOR_TIP[0] * k;
    const y = mouse.y - CURSOR_TIP[1] * k;
    ctx.imageSmoothingEnabled = true;
    if (mouse.held) {
      ctx.drawImage(img.cursor_click, x - CURSOR_CLICK_OFFSET[0] * k, y - CURSOR_CLICK_OFFSET[1] * k,
        img.cursor_click.naturalWidth * k, img.cursor_click.naturalHeight * k);
    } else {
      ctx.drawImage(img.cursor, x, y, img.cursor.naturalWidth * k, img.cursor.naturalHeight * k);
    }
    ctx.imageSmoothingEnabled = false;
  }

  function drawPlayScene() {
    if (waitingForSpawn) {
      // Frozen stage with the respawn box; the cursor shows where the mouse is.
      setMouseVisible(true);
      drawStageBase();
      for (const obstacle of specialObstacles[currentStage] || []) obstacle.draw(ctx);
      // Darken everything but the box so it stands out.
      drawFade(RESPAWN_DIM);
      const box = respawnBoxes[currentStage];
      ctx.drawImage(respawnBox, box.x, box.y);
      // The timer is hidden on the respawn screen.
      return;
    }
    // Paused: show the normal cursor so the player can click to continue.
    setMouseVisible(paused);
    drawStageBase();
    for (const obstacle of specialObstacles[currentStage] || []) obstacle.draw(ctx);

    if (currentStage === 6 && stage6HatchTriggered) {
      ctx.drawImage(hatchOpen, S.STAGE_6_HATCH_POS[0], S.STAGE_6_HATCH_POS[1]);
    }
    if (currentStage === 6 && laserState === 'firing' && laserIndex < laserZones.length) {
      const zone = laserZones[laserIndex];
      ctx.drawImage(bigLaser, zone.x, zone.y);
    }

    if (!paused) drawText(formatTime(getTicks() - startTime), TIMER_FONT, BLACK, 20, 20, 'left');
    ctx.drawImage(playerSprite.image, playerRect.x, playerRect.y);
  }

  // One pass of the original's main loop: events, game logic, drawing.
  function frame() {
    const stateBefore = gameState;
    while (lockEvents.length) handleLockEvent(lockEvents.shift());
    if (escapePressed) {
      escapePressed = false;
      // ESC returns to the title screen on the web (the original closed the game).
      goToTitle();
    }
    while (clickQueue.length) handleClick(clickQueue.shift());
    // Coming into a stage from another screen: no path from the old position.
    if (gameState === 'game' && stateBefore !== 'game') prevPlayerPos = null;
    if (gameState === 'game') updateGame();
    draw();
  }

  return { frame };
}

// ---------------------------------------------------------------------------
// Startup and main loop
// ---------------------------------------------------------------------------

function showMessage(text) {
  fillScreen(BLACK);
  ctx.font = `40px ${FONT_FAMILY}, sans-serif`;
  ctx.fillStyle = WHITE;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, SCREEN_W / 2, SCREEN_H / 2);
}

async function start() {
  showMessage('Loading...');
  let game;
  try {
    const images = await loadAssets((done, total) => showMessage(`Loading... ${done} / ${total}`));
    game = createGame(images);
  } catch (error) {
    console.error(error);
    showMessage('Could not load the game. It must be opened through a web server.');
    return;
  }

  const STEP = 1000 / 60;
  let last = performance.now();
  let accumulator = STEP; // run the first frame right away
  function loop(now) {
    accumulator += Math.min(now - last, 250);
    last = now;
    while (accumulator >= STEP) {
      game.frame();
      accumulator -= STEP;
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

start();
