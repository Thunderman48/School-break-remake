// Fixed level data, copied from the original main.py.
// Rectangles are [x, y, width, height]; points are [x, y].

// Invisible buttons on the title screen.
export const START_BUTTON = [30, 94, 146, 84];
export const CREDITS_BUTTON = [39, 196, 129, 83];
export const QUIT_BUTTON = [44, 296, 135, 81];

// Button in the top-left corner of the "continue" screen shown after a cutscene.
export const CONTINUE_BUTTON = [17, 13, 77, 77];

// Stage 1 furniture (top-left corners).
export const TABLE_COORDS = [
  [301, 156], [261, 679], [343, 700], [593, 451], [618, 750],
  [812, 700], [923, 241], [1175, 730], [1258, 449], [1400, 223],
  [100, 300], [100, 300], [100, 500], [1000, 100], [1000, 500], [31, 781],
];
export const CHAIR_COORDS = [
  [187, 750], [711, 226], [1006, 700], [1394, 730], [1349, 199],
  [1430, 643], [200, 100], [200, 300], [200, 500], [1100, 100],
  [1100, 500], [118, 752], [215, 709],
];

// Slippery things (top-left corners). Stepping on them shows the slip death screen.
export const SLIP_OBSTACLES = {
  2: [['trash_1', [1311, 430]], ['trash_2', [820, 656]], ['puddle', [319, 466]]],
  4: [['puddle', [1040, 682]], ['trash_1', [335, 389]], ['trash_2', [971, 361]]],
};

// Stage 2 students walking between two x positions.
export const STAGE_2_STUDENTS = [
  { start: [829, 700], end: [1487, 700] },
  { start: [17, 187], end: [678, 187] },
  { start: [663, 444], end: [1420, 444] },
  { start: [20, 516], end: [698, 516] },
];

// Stage 3: a student starts running when the player touches the trigger.
export const STAGE_3_STUDENT = { start: [301, 669], end: [1480, 456] };
export const STAGE_3_TRIGGER = [1092, 486, 89, 200];
// Falling off the stairs: the player's point must not be inside these triangles.
export const STAGE_3_FALL_TRIANGLES = [
  [[589, 0], [1217, 101], [1536, 101]],
  [[0, 288], [322, 309], [1069, 441]],
  [[1069, 441], [295, 542], [0, 542]],
  [[1536, 747], [1106, 745], [503, 864]],
];

// Stage 4 teachers.
export const STAGE_4_TEACHERS = [
  { start: [155, 328], kind: 'female' },
  { start: [865, 117], kind: 'male' },
  { start: [1200, 746], kind: 'female' },
];

// Stage 5 spider robots, and the area that switches the background.
export const STAGE_5_SPIDERS = [[800, 400], [249, 218], [1248, 691]];
export const STAGE_5_SWITCH_AREA = { minX: 36, maxX: 164, minY: 663, maxY: 795 };

// Stage 6: the hatch trigger, where the open hatch is drawn, and the laser rows.
export const STAGE_6_HATCH_TRIGGER = [1114, 769, 67, 113];
export const STAGE_6_HATCH_POS = [-10, 12];
export const LASER_ZONES = [
  [0, 2, 1536, 170],
  [0, 174, 1536, 170],
  [0, 346, 1536, 170],
  [0, 518, 1536, 170],
  [0, 690, 1536, 170],
];
export const LASER_FIRST_DELAY = 1500; // ms before the first laser
export const LASER_COOLDOWN = 700; // ms between lasers
export const LASER_DURATION = 400; // ms each laser stays on

// Respawn boxes (new in the remake). After dying, and at the start of the game,
// the stage waits with everything frozen until the mouse is inside the box.
// The box image is shown at the size it has in the cutscenes (1536 / 1382 scale).
// Top-left corners; each box sits at the stage's entrance, i.e. under the
// previous stage's exit. Stage 1 uses the top-left corner, where the
// continue button that starts the game is.
export const RESPAWN_BOX_SIZE = [141, 146];
export const RESPAWN_BOXES = {
  1: [10, 10],
  2: [1205, 708],
  3: [87, 10],
  4: [10, 684],
  5: [1215, 10],
  6: [354, 10],
};

// Where each stage's exit is and where it leads.
// A destination that is not a stage number (99, 100) ends that part of the game.
export const STAGE_GOALS = {
  1: [{ rect: [1118, 820, 315, 45], dest: 2 }],
  2: [{ rect: [0, 0, 314, 110], dest: 3 }],
  3: [{ rect: [0, 650, 10, 864], dest: 4 }],
  4: [{ rect: [1132, 0, 306, 23], dest: 5 }],
  5: [{ rect: [307, 0, 235, 46], dest: 6 }],
  6: [{ rect: [-10, 12, 290, 292], dest: 99 }],
  7: [{ rect: [1171, 697, 84, 103], dest: 8 }],
  8: [{ rect: [0, 0, 150, 106], dest: 100 }],
};

// Ending credits. (Fix: the original was missing a comma after the second
// "Sung Hoon Choi", which removed the blank line before "Dog".)
export const CREDIT_NAMES = [
  'Game Director',
  'Patrick Yang',
  '',
  'Lead Programmer',
  'Yoon Ha Ji',
  '',
  'Character Design',
  'Club Story Art',
  '',
  'Art Director',
  'Sung Hoon Choi',
  '',
  'Our Team',
  'Haeun Kim',
  'Yewon Kim',
  'Si woon Kim',
  'He Hoo Shin',
  '',
  'Art Slave 1',
  'Sung Hoon Choi',
  '',
  'Dog',
  'Rouis',
  '',
  'Special Thanks to...',
  '',
  '',
  'You!',
];
