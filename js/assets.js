// Loads every image and the font, and prepares scaled copies and collision masks.
import { Mask } from './geometry.js';

export const SCREEN_W = 1536;
export const SCREEN_H = 864;

const IMAGE_FILES = {
  // UI
  title_screen: 'assets/ui/title_screen.png',
  respawn_box: 'assets/ui/respawn_box.png',
  cursor: 'assets/ui/cursor.png',
  cursor_click: 'assets/ui/cursor_click.png',
  // Backgrounds
  stage_1: 'assets/backgrounds/stage_1.png',
  stage_2: 'assets/backgrounds/stage_2.png',
  stage_3: 'assets/backgrounds/stage_3.png',
  stage_4: 'assets/backgrounds/stage_4.jpg',
  stage_5: 'assets/backgrounds/stage_5.png',
  stage_5_triggered: 'assets/backgrounds/stage_5_triggered.png',
  stage_6: 'assets/backgrounds/stage_6.png',
  stage_7_underground: 'assets/backgrounds/stage_7_underground.png',
  stage_8_parking: 'assets/backgrounds/stage_8_parking.png',
  // Characters
  player_right_1: 'assets/characters/player_right_1.png',
  player_right_2: 'assets/characters/player_right_2.png',
  player_left_1: 'assets/characters/player_left_1.png',
  player_left_2: 'assets/characters/player_left_2.png',
  student_left_1: 'assets/characters/student_left_1.png',
  student_left_2: 'assets/characters/student_left_2.png',
  student_right_1: 'assets/characters/student_right_1.png',
  student_right_2: 'assets/characters/student_right_2.png',
  teacher_female_left_1: 'assets/characters/teacher_female_left_1.png',
  teacher_female_left_2: 'assets/characters/teacher_female_left_2.png',
  teacher_female_right_1: 'assets/characters/teacher_female_right_1.png',
  teacher_female_right_2: 'assets/characters/teacher_female_right_2.png',
  teacher_male_left_1: 'assets/characters/teacher_male_left_1.png',
  teacher_male_left_2: 'assets/characters/teacher_male_left_2.png',
  teacher_male_right_1: 'assets/characters/teacher_male_right_1.png',
  teacher_male_right_2: 'assets/characters/teacher_male_right_2.png',
  spider_horizontal_1: 'assets/characters/spider_horizontal_1.png',
  spider_horizontal_2: 'assets/characters/spider_horizontal_2.png',
  spider_vertical_1: 'assets/characters/spider_vertical_1.png',
  spider_vertical_2: 'assets/characters/spider_vertical_2.png',
  // Objects
  table: 'assets/objects/table.png',
  chair: 'assets/objects/chair.png',
  trash_1: 'assets/objects/trash_1.png',
  trash_2: 'assets/objects/trash_2.png',
  puddle: 'assets/objects/puddle.png',
  big_laser: 'assets/objects/big_laser.png',
  hatch_open: 'assets/objects/hatch_open.png',
  // Cutscenes
  intro_1: 'assets/cutscenes/intro_1.png',
  intro_2: 'assets/cutscenes/intro_2.png',
  intro_3: 'assets/cutscenes/intro_3.png',
  stage_6_end_1: 'assets/cutscenes/stage_6_end_1.jpg',
  stage_6_end_2: 'assets/cutscenes/stage_6_end_2.jpg',
  stage_6_end_3: 'assets/cutscenes/stage_6_end_3.jpg',
  continue_screen: 'assets/cutscenes/continue_screen.png',
  ending_1: 'assets/cutscenes/ending_1.png',
  ending_2: 'assets/cutscenes/ending_2.png',
  // Death screens
  death_hit: 'assets/deaths/hit.png',
  death_slip: 'assets/deaths/slip.png',
  death_fall: 'assets/deaths/fall.png',
  death_explode: 'assets/deaths/explode.png',
};

export const FONT_FAMILY = 'FreeSansBold';
const FONT_FILE = 'assets/fonts/freesansbold.ttf';
// Korean text (pause message): Gaegu Bold, cut down to the letters the game uses.
export const KOREAN_FONT_FAMILY = 'Gaegu';
const KOREAN_FONT_FILE = 'assets/fonts/gaegu_bold_subset.ttf';

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });
}

export async function loadAssets(onProgress) {
  const names = Object.keys(IMAGE_FILES);
  const total = names.length + 2;
  let done = 0;
  const tick = () => onProgress && onProgress(++done, total);

  const fontFace = new FontFace(FONT_FAMILY, `url(${FONT_FILE})`);
  const fontPromise = Promise.all([
    fontFace,
    new FontFace(KOREAN_FONT_FAMILY, `url(${KOREAN_FONT_FILE})`),
  ].map((face) => face.load().then((loaded) => {
    document.fonts.add(loaded);
    tick();
  })));

  const images = {};
  await Promise.all(names.map(async (name) => {
    images[name] = await loadImage(IMAGE_FILES[name]);
    tick();
  }));
  await fontPromise;
  return images;
}

// For each output pixel, which source pixel pygame.transform.scale copies.
// Same stepping as the stretch() routine in pygame's transform.c, so the
// result (and the collision masks made from it) match the original exactly.
function stretchIndices(srcSize, dstSize) {
  const indices = new Int32Array(dstSize);
  let src = 0;
  let err = 2 * srcSize - 2 * dstSize;
  for (let i = 0; i < dstSize; i++) {
    indices[i] = src;
    while (err >= 0) {
      src += 1;
      err -= 2 * dstSize;
    }
    err += 2 * srcSize;
  }
  return indices;
}

// pygame.transform.scale: a plain (nearest-neighbour) resize.
export function scaleImage(img, width, height) {
  const srcW = img.naturalWidth;
  const srcH = img.naturalHeight;
  const source = document.createElement('canvas');
  source.width = srcW;
  source.height = srcH;
  const sourceCtx = source.getContext('2d', { willReadFrequently: true });
  sourceCtx.drawImage(img, 0, 0);
  const src = sourceCtx.getImageData(0, 0, srcW, srcH).data;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const out = ctx.createImageData(width, height);
  const dst = out.data;
  const rows = stretchIndices(srcH, height);
  const cols = stretchIndices(srcW, width);
  for (let y = 0; y < height; y++) {
    const srcRow = rows[y] * srcW;
    for (let x = 0; x < width; x++) {
      const s = (srcRow + cols[x]) * 4;
      const d = (y * width + x) * 4;
      dst[d] = src[s];
      dst[d + 1] = src[s + 1];
      dst[d + 2] = src[s + 2];
      dst[d + 3] = src[s + 3];
    }
  }
  ctx.putImageData(out, 0, 0);
  return canvas;
}

// pygame's .convert(): the image loses its transparency and becomes fully opaque.
export function makeOpaque(canvas) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

// A full-screen picture (backgrounds, cutscenes, death screens).
export function screenImage(img) {
  return makeOpaque(scaleImage(img, SCREEN_W, SCREEN_H));
}

// A transparent sprite with its collision mask.
export function sprite(img, width, height) {
  const canvas = scaleImage(img, width, height);
  return { image: canvas, mask: Mask.fromCanvas(canvas), width, height };
}
