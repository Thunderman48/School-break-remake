// SchoolBreak web version: a port of the original pygame main.py.
// The game runs at a fixed 60 updates per second, like clock.tick(60) in the original.
import {
  SCREEN_W, SCREEN_H, FONT_FAMILY,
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

const rect = (r) => new Rect(r[0], r[1], r[2], r[3]);

// ---------------------------------------------------------------------------
// Text
// ---------------------------------------------------------------------------

function drawText(text, font, color, x, top, align) {
  ctx.font = `${font.size}px ${FONT_FAMILY}`;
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

const mouse = { x: 0, y: 0, visible: true };
const clickQueue = [];
let escapePressed = false;

function toGameCoords(event) {
  const box = canvas.getBoundingClientRect();
  const x = Math.floor((event.clientX - box.left) * SCREEN_W / box.width);
  const y = Math.floor((event.clientY - box.top) * SCREEN_H / box.height);
  return [Math.min(SCREEN_W - 1, Math.max(0, x)), Math.min(SCREEN_H - 1, Math.max(0, y))];
}

window.addEventListener('pointermove', (event) => {
  [mouse.x, mouse.y] = toGameCoords(event);
});

canvas.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  const pos = toGameCoords(event);
  [mouse.x, mouse.y] = pos;
  clickQueue.push(pos);
});

canvas.addEventListener('contextmenu', (event) => event.preventDefault());

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') escapePressed = true;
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

  // --- Game logic (only while playing) ---
  function updateGame() {
    if (waitingForSpawn) {
      if (!respawnBoxes[currentStage].collidepoint(mouse.x, mouse.y)) return;
      // In the box: reset the enemies and unfreeze. The timer and laser
      // countdown skip the time spent waiting.
      resetObstacles();
      const waited = getTicks() - waitStart;
      startTime += waited;
      laserTimer += waited;
      waitingForSpawn = false;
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

    if (currentStage === 6) {
      if (playerRect.colliderect(stage6HatchTrigger)) stage6HatchTriggered = true;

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

      if (laserState === 'firing' && laserIndex < laserZones.length) {
        if (playerRect.colliderect(laserZones[laserIndex])) {
          gameOverImage = deathExplode;
          gameState = 'game_over';
        }
      }
    }

    if (currentStage === 5) {
      const a = S.STAGE_5_SWITCH_AREA;
      if (playerPos[0] >= a.minX && playerPos[0] <= a.maxX && playerPos[1] >= a.minY && playerPos[1] <= a.maxY) {
        stageBackgrounds[5] = stage5TriggeredBackground;
      }
    }

    if (currentStage === 3) {
      for (const [v1, v2, v3] of S.STAGE_3_FALL_TRIANGLES) {
        if (pointInTriangle(playerPos, v1, v2, v3)) {
          gameOverImage = deathFall;
          gameState = 'game_over';
          break;
        }
      }
    }

    const overlaps = (other) => playerSprite.mask.overlap(
      other.sprite.mask, other.rect.x - playerRect.x, other.rect.y - playerRect.y,
    );

    if (gameState !== 'game_over') {
      for (const obstacle of stageObstacles[currentStage] || []) {
        if (overlaps(obstacle)) {
          gameOverImage = obstacle.deathImage;
          gameState = 'game_over';
          break;
        }
      }
    }

    if (gameState !== 'game_over') {
      for (const obstacle of movingObstacles[currentStage] || []) {
        if (overlaps(obstacle)) {
          gameOverImage = deathHit;
          gameState = 'game_over';
          break;
        }
      }
    }

    if (gameState !== 'game_over') {
      for (const obstacle of specialObstacles[currentStage] || []) {
        if (overlaps(obstacle)) {
          gameOverImage = obstacle instanceof SpiderBot ? deathExplode : deathHit;
          gameState = 'game_over';
          break;
        }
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
    } else if (gameState === 'game' && waitingForSpawn) {
      // Frozen stage with the respawn box; the normal cursor shows where the mouse is.
      setMouseVisible(true);
      drawStageBase();
      for (const obstacle of specialObstacles[currentStage] || []) obstacle.draw(ctx);
      const box = respawnBoxes[currentStage];
      ctx.drawImage(respawnBox, box.x, box.y);
      // The timer is hidden on the respawn screen.
    } else if (gameState === 'game') {
      setMouseVisible(false);
      drawStageBase();
      for (const obstacle of specialObstacles[currentStage] || []) obstacle.draw(ctx);

      if (currentStage === 6 && stage6HatchTriggered) {
        ctx.drawImage(hatchOpen, S.STAGE_6_HATCH_POS[0], S.STAGE_6_HATCH_POS[1]);
      }
      if (currentStage === 6 && laserState === 'firing' && laserIndex < laserZones.length) {
        const zone = laserZones[laserIndex];
        ctx.drawImage(bigLaser, zone.x, zone.y);
      }

      drawText(formatTime(getTicks() - startTime), TIMER_FONT, BLACK, 20, 20, 'left');
      ctx.drawImage(playerSprite.image, playerRect.x, playerRect.y);
    }
  }

  // One pass of the original's main loop: events, game logic, drawing.
  function frame() {
    if (escapePressed) {
      escapePressed = false;
      // ESC returns to the title screen on the web (the original closed the game).
      goToTitle();
    }
    while (clickQueue.length) handleClick(clickQueue.shift());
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
