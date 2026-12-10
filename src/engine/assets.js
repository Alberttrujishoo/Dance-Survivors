/**
 * Assets procedurales + carga opcional de PNG.
 *
 * El juego arranca con sprites pixel-art generados en canvas offscreen. Si en
 * `assets/sprites/` existe un PNG real para un personaje o enemigo, se
 * reemplaza el respaldo al terminar de cargar. Los marcadores transparentes
 * de 1x1 se ignoran.
 */

const P = {
  outline: '#0a070d',
  outline2: '#17101f',
  bone: '#d8cfb1',
  boneShade: '#9c9075',
  skin: '#e3c4a7',
  skinShade: '#b98972',
  gold: '#d1ac57',
  goldLight: '#f4dc91',
  goldDark: '#806028',
  crimson: '#8e263c',
  crimsonLight: '#cf4e64',
  crimsonDark: '#471020',
  purple: '#53376f',
  purpleLight: '#8a68b4',
  purpleDark: '#28183b',
  green: '#5d794e',
  greenLight: '#8ba46c',
  blue: '#3c6f9e',
  blueLight: '#7ec7e8',
  blueDark: '#1a3451',
  brown: '#5d4228',
  brownLight: '#8b6842',
  leather: '#49321f',
  steel: '#a7b0bd',
  steelDark: '#56606e',
  black: '#19141f',
  white: '#f4ecd8',
  red: '#b6233e',
  redDark: '#5a0b1b',
  ghost: '#91a7c4',
  ghostLight: '#c7d8e8',
  moss: '#445d38',
  stone: '#2a2633',
  stoneLight: '#3b3546',
};

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function linePx(ctx, x0, y0, x1, y1, color, size = 1) {
  ctx.fillStyle = color;
  let x = Math.round(x0);
  let y = Math.round(y0);
  const tx = Math.round(x1);
  const ty = Math.round(y1);
  const dx = Math.abs(tx - x);
  const dy = Math.abs(ty - y);
  const sx = x < tx ? 1 : -1;
  const sy = y < ty ? 1 : -1;
  let err = dx - dy;
  let guard = 0;

  while (guard < 400) {
    ctx.fillRect(x, y, size, size);
    if (x === tx && y === ty) break;
    const e2 = err * 2;
    if (e2 > -dy) {
      err -= dy;
      x += sx;
    }
    if (e2 < dx) {
      err += dx;
      y += sy;
    }
    guard += 1;
  }
}

function makeWhiteSilhouette(canvas) {
  const { canvas: white, ctx } = makeCanvas(canvas.width, canvas.height);
  ctx.drawImage(canvas, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, white.width, white.height);
  ctx.globalCompositeOperation = 'source-over';
  return white;
}

function createSpriteFromCanvas(canvas, worldHeight) {
  return {
    canvas,
    white: makeWhiteSilhouette(canvas),
    width: canvas.width,
    height: canvas.height,
    worldHeight,
  };
}

function makeSprite(width, height, worldHeight, draw) {
  const { canvas, ctx } = makeCanvas(width, height);
  ctx.imageSmoothingEnabled = false;
  draw(ctx, width, height);
  return createSpriteFromCanvas(canvas, worldHeight);
}

function createGlow(size, colorInner, colorOuter) {
  const { canvas, ctx } = makeCanvas(size, size);
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, colorInner);
  gradient.addColorStop(0.35, colorOuter);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return createSpriteFromCanvas(canvas, size);
}

// --------------------------------------------------------------------------
// Personajes
// --------------------------------------------------------------------------

function drawMorgana(ctx) {
  // Melena y silueta
  px(ctx, 9, 4, 15, 18, P.outline);
  px(ctx, 10, 3, 13, 16, '#251020');
  px(ctx, 8, 8, 3, 17, '#1a0b18');
  px(ctx, 23, 8, 3, 15, '#1a0b18');

  // Botas
  px(ctx, 10, 33, 5, 9, P.outline);
  px(ctx, 18, 33, 5, 9, P.outline);
  px(ctx, 11, 33, 3, 8, '#241521');
  px(ctx, 19, 33, 3, 8, '#241521');
  px(ctx, 10, 40, 5, 2, '#0d090e');
  px(ctx, 18, 40, 5, 2, '#0d090e');

  // Falda / abrigo largo
  px(ctx, 8, 17, 17, 20, P.outline);
  px(ctx, 9, 17, 15, 18, P.crimsonDark);
  px(ctx, 10, 18, 13, 15, P.crimson);
  px(ctx, 11, 31, 11, 4, '#6c1b2e');
  px(ctx, 12, 24, 9, 8, '#762031');
  px(ctx, 12, 20, 2, 13, '#a93649');
  px(ctx, 20, 19, 2, 14, '#a93649');
  px(ctx, 12, 35, 9, 1, P.goldDark);
  px(ctx, 13, 19, 7, 1, P.goldDark);

  // Corpiño y hombros
  px(ctx, 8, 16, 17, 6, P.outline);
  px(ctx, 9, 16, 15, 5, '#341323');
  px(ctx, 10, 17, 13, 4, '#712238');
  px(ctx, 12, 17, 2, 4, P.gold);
  px(ctx, 18, 17, 2, 4, P.gold);
  px(ctx, 15, 17, 2, 3, P.goldLight);

  // Brazos
  px(ctx, 5, 19, 5, 13, P.outline);
  px(ctx, 6, 20, 3, 11, P.skinShade);
  px(ctx, 23, 19, 5, 13, P.outline);
  px(ctx, 23, 20, 3, 11, P.skinShade);
  px(ctx, 5, 30, 5, 3, P.skin);
  px(ctx, 23, 30, 5, 3, P.skin);

  // Rostro
  px(ctx, 11, 6, 11, 12, P.outline);
  px(ctx, 12, 7, 9, 10, P.skin);
  px(ctx, 13, 8, 7, 3, '#e8cdb2');
  px(ctx, 13, 7, 7, 1, '#2b1527');
  px(ctx, 12, 11, 2, 2, '#381223');
  px(ctx, 19, 11, 2, 2, '#381223');
  px(ctx, 14, 11, 1, 1, '#d8475f');
  px(ctx, 19, 11, 1, 1, '#d8475f');
  px(ctx, 16, 14, 2, 1, '#9c5b61');
  px(ctx, 13, 9, 1, 1, '#f3d7b8');

  // Flequillo y mechones
  px(ctx, 10, 4, 14, 4, '#32132b');
  px(ctx, 11, 5, 4, 2, '#4a1c3b');
  px(ctx, 19, 5, 4, 3, '#4a1c3b');
  px(ctx, 10, 6, 2, 11, '#241020');
  px(ctx, 22, 6, 2, 12, '#241020');
  px(ctx, 12, 16, 2, 4, '#32132b');
  px(ctx, 20, 16, 2, 5, '#32132b');

  // Látigo enroscado
  linePx(ctx, 25, 23, 29, 27, P.brown, 1);
  linePx(ctx, 29, 27, 28, 32, P.brownLight, 1);
  linePx(ctx, 28, 32, 25, 35, P.brown, 1);
  linePx(ctx, 25, 35, 22, 34, P.brownLight, 1);
  px(ctx, 24, 22, 3, 3, P.leather);
  px(ctx, 25, 22, 1, 1, P.gold);
}

function drawArcano(ctx) {
  // Piernas / túnica inferior
  px(ctx, 9, 33, 15, 9, P.outline);
  px(ctx, 10, 33, 13, 8, P.purpleDark);
  px(ctx, 11, 34, 11, 6, '#37234b');
  px(ctx, 12, 40, 4, 2, '#1a1024');
  px(ctx, 18, 40, 4, 2, '#1a1024');

  // Túnica
  px(ctx, 8, 18, 17, 19, P.outline);
  px(ctx, 9, 18, 15, 17, P.purple);
  px(ctx, 10, 19, 13, 14, '#624384');
  px(ctx, 12, 21, 9, 12, '#4b2f68');
  px(ctx, 15, 20, 2, 15, P.goldDark);
  px(ctx, 14, 33, 4, 2, P.gold);
  px(ctx, 10, 35, 13, 1, P.goldDark);

  // Brazos y manos
  px(ctx, 5, 20, 5, 12, P.outline);
  px(ctx, 6, 21, 3, 10, '#5f4080');
  px(ctx, 5, 31, 4, 3, P.skin);
  px(ctx, 23, 20, 4, 12, P.outline);
  px(ctx, 23, 21, 3, 10, '#5f4080');
  px(ctx, 24, 31, 3, 3, P.skin);

  // Cabeza
  px(ctx, 12, 8, 10, 11, P.outline);
  px(ctx, 13, 9, 8, 9, P.skin);
  px(ctx, 14, 11, 2, 2, P.outline2);
  px(ctx, 19, 11, 2, 2, P.outline2);
  px(ctx, 14, 11, 1, 1, P.blueLight);
  px(ctx, 19, 11, 1, 1, P.blueLight);
  px(ctx, 15, 15, 4, 1, '#7e4c57');
  px(ctx, 12, 9, 2, 3, '#d4b093');

  // Sombrero puntiagudo
  px(ctx, 8, 7, 18, 3, P.outline);
  px(ctx, 9, 6, 16, 2, P.purpleDark);
  px(ctx, 11, 2, 12, 5, P.outline);
  px(ctx, 12, 1, 9, 5, P.purple);
  px(ctx, 13, 0, 5, 3, '#704c98');
  px(ctx, 16, 3, 2, 3, P.gold);
  px(ctx, 10, 6, 14, 1, '#7f5ca5');

  // Báculo
  linePx(ctx, 27, 14, 27, 40, P.brown, 2);
  px(ctx, 26, 12, 3, 4, P.gold);
  px(ctx, 25, 9, 5, 4, P.blueDark);
  px(ctx, 26, 8, 3, 6, P.blueLight);
  px(ctx, 27, 9, 1, 4, '#d6f4ff');
  px(ctx, 27, 42, 4, 1, P.outline);

  // Libro flotante
  px(ctx, 3, 25, 9, 8, P.outline);
  px(ctx, 4, 26, 7, 6, '#6e2f3d');
  px(ctx, 5, 27, 2, 4, '#e6d7ae');
  px(ctx, 8, 27, 2, 4, '#e6d7ae');
  px(ctx, 6, 28, 3, 1, P.gold);
}

function drawKael(ctx) {
  // Piernas
  px(ctx, 10, 33, 5, 9, P.outline);
  px(ctx, 18, 33, 5, 9, P.outline);
  px(ctx, 10, 33, 4, 8, '#2b3328');
  px(ctx, 19, 33, 3, 8, '#2b3328');
  px(ctx, 9, 40, 6, 2, P.outline);
  px(ctx, 18, 40, 6, 2, P.outline);

  // Capa corta / torso
  px(ctx, 8, 17, 17, 18, P.outline);
  px(ctx, 9, 17, 15, 16, '#253429');
  px(ctx, 10, 18, 13, 14, '#324b38');
  px(ctx, 12, 20, 9, 10, '#1e2f25');
  px(ctx, 11, 30, 10, 3, P.leather);
  px(ctx, 14, 30, 4, 2, P.steelDark);
  px(ctx, 10, 19, 2, 11, '#4c6b4d');
  px(ctx, 21, 20, 1, 10, '#17211a');

  // Brazos y guantes
  px(ctx, 5, 20, 5, 12, P.outline);
  px(ctx, 5, 21, 4, 9, '#2f4938');
  px(ctx, 5, 30, 5, 3, P.leather);
  px(ctx, 23, 20, 5, 12, P.outline);
  px(ctx, 24, 21, 3, 9, '#2f4938');
  px(ctx, 23, 30, 5, 3, P.leather);

  // Cabeza y máscara
  px(ctx, 11, 7, 11, 11, P.outline);
  px(ctx, 12, 8, 9, 9, P.skin);
  px(ctx, 12, 9, 9, 4, '#2a1721');
  px(ctx, 13, 11, 3, 2, '#dfb895');
  px(ctx, 18, 11, 2, 2, '#dfb895');
  px(ctx, 13, 12, 1, 1, '#7dd1b6');
  px(ctx, 18, 12, 1, 1, '#7dd1b6');
  px(ctx, 13, 15, 5, 1, '#5c3436');

  // Capucha
  px(ctx, 9, 4, 15, 6, P.outline);
  px(ctx, 10, 4, 13, 4, '#253c2d');
  px(ctx, 11, 3, 9, 2, '#35583e');
  px(ctx, 9, 7, 3, 9, '#1d2d23');
  px(ctx, 21, 7, 3, 9, '#1d2d23');

  // Bufanda carmesí
  px(ctx, 9, 16, 16, 3, P.outline);
  px(ctx, 10, 16, 14, 2, '#8e263c');
  px(ctx, 20, 17, 4, 7, '#7b1e32');
  px(ctx, 23, 21, 3, 5, '#651527');
  px(ctx, 20, 23, 3, 1, '#b23a4c');

  // Dagas
  px(ctx, 3, 22, 3, 11, P.outline);
  px(ctx, 4, 23, 1, 8, P.steel);
  px(ctx, 2, 30, 5, 2, P.goldDark);
  px(ctx, 27, 19, 3, 13, P.outline);
  px(ctx, 28, 20, 1, 9, P.steel);
  px(ctx, 26, 29, 5, 2, P.goldDark);
}

function drawVesper(ctx) {
  // Piernas y botas
  px(ctx, 10, 33, 5, 9, P.outline);
  px(ctx, 18, 33, 5, 9, P.outline);
  px(ctx, 10, 33, 4, 8, '#2a2340');
  px(ctx, 19, 33, 3, 8, '#2a2340');
  px(ctx, 9, 40, 6, 2, P.outline);
  px(ctx, 18, 40, 6, 2, P.outline);

  // Vestido largo de escenario
  px(ctx, 7, 17, 19, 20, P.outline);
  px(ctx, 8, 18, 17, 17, '#35254f');
  px(ctx, 9, 19, 15, 14, '#4a3470');
  px(ctx, 11, 23, 11, 11, '#2d2048');
  px(ctx, 10, 33, 13, 4, '#211735');
  px(ctx, 12, 19, 9, 2, P.goldDark);
  px(ctx, 13, 25, 7, 1, P.purpleLight);
  px(ctx, 12, 28, 9, 1, '#6e4f9f');

  // Brazos y guantes
  px(ctx, 4, 19, 5, 13, P.outline);
  px(ctx, 5, 20, 3, 10, '#4a3470');
  px(ctx, 4, 29, 5, 3, P.purpleLight);
  px(ctx, 24, 19, 5, 13, P.outline);
  px(ctx, 25, 20, 3, 10, '#4a3470');
  px(ctx, 24, 29, 5, 3, P.purpleLight);

  // Rostro y cabello recogido
  px(ctx, 11, 6, 11, 12, P.outline);
  px(ctx, 12, 7, 9, 10, P.skin);
  px(ctx, 13, 9, 7, 3, '#ecd0b8');
  px(ctx, 12, 11, 2, 2, '#3c2141');
  px(ctx, 19, 11, 2, 2, '#3c2141');
  px(ctx, 13, 12, 1, 1, '#c9a5ff');
  px(ctx, 19, 12, 1, 1, '#c9a5ff');
  px(ctx, 15, 15, 3, 1, '#a05b68');
  px(ctx, 9, 4, 15, 5, '#1b1228');
  px(ctx, 10, 5, 12, 3, '#2d1e43');
  px(ctx, 8, 7, 3, 12, '#1b1228');
  px(ctx, 22, 7, 3, 12, '#1b1228');

  // Batuta y chispa
  linePx(ctx, 27, 18, 31, 8, P.gold, 1);
  px(ctx, 30, 5, 3, 3, '#d9c6ff');
  px(ctx, 31, 4, 1, 1, '#ffffff');
  px(ctx, 6, 17, 2, 3, P.purpleLight);
  px(ctx, 3, 15, 1, 1, '#e0ccff');
  px(ctx, 5, 13, 1, 1, '#b48cff');
}


// --------------------------------------------------------------------------
// Enemigos
// --------------------------------------------------------------------------

function drawBat(ctx) {
  // Alas
  px(ctx, 1, 7, 9, 7, P.outline);
  px(ctx, 2, 8, 7, 5, '#3d1a2c');
  px(ctx, 4, 6, 4, 4, '#55233a');
  px(ctx, 16, 7, 9, 7, P.outline);
  px(ctx, 17, 8, 7, 5, '#3d1a2c');
  px(ctx, 18, 6, 4, 4, '#55233a');
  px(ctx, 3, 12, 5, 3, '#2b1121');
  px(ctx, 18, 12, 5, 3, '#2b1121');
  px(ctx, 0, 9, 3, 2, '#1a0a12');
  px(ctx, 23, 9, 3, 2, '#1a0a12');

  // Cuerpo
  px(ctx, 9, 8, 8, 11, P.outline);
  px(ctx, 10, 8, 6, 10, '#67233e');
  px(ctx, 11, 9, 4, 7, '#8e3151');
  px(ctx, 11, 5, 4, 5, P.outline);
  px(ctx, 12, 6, 2, 3, '#9d3a58');
  px(ctx, 10, 4, 2, 2, P.outline);
  px(ctx, 14, 4, 2, 2, P.outline);
  px(ctx, 11, 7, 1, 1, P.red);
  px(ctx, 14, 7, 1, 1, P.red);
  px(ctx, 10, 16, 1, 3, P.outline);
  px(ctx, 15, 16, 1, 3, P.outline);
  px(ctx, 11, 15, 1, 1, P.bone);
  px(ctx, 14, 15, 1, 1, P.bone);
}

function drawZombie(ctx) {
  // Piernas
  px(ctx, 7, 28, 5, 10, P.outline);
  px(ctx, 15, 28, 5, 10, P.outline);
  px(ctx, 8, 29, 3, 8, '#39442d');
  px(ctx, 16, 29, 3, 8, '#39442d');
  px(ctx, 6, 37, 6, 2, P.outline);
  px(ctx, 15, 37, 6, 2, P.outline);

  // Torso podrido
  px(ctx, 6, 15, 15, 16, P.outline);
  px(ctx, 7, 16, 13, 14, '#485740');
  px(ctx, 8, 17, 11, 10, '#5d714e');
  px(ctx, 10, 21, 3, 6, '#39452f');
  px(ctx, 16, 18, 2, 5, '#78875f');
  px(ctx, 7, 27, 13, 2, '#2f3829');
  px(ctx, 9, 18, 4, 2, '#342a27');

  // Brazos extendidos
  px(ctx, 2, 17, 6, 5, P.outline);
  px(ctx, 3, 18, 5, 3, '#63784f');
  px(ctx, 0, 18, 4, 4, P.outline);
  px(ctx, 1, 19, 3, 2, '#6f8558');
  px(ctx, 19, 17, 5, 4, P.outline);
  px(ctx, 20, 18, 4, 2, '#63784f');
  px(ctx, 22, 15, 4, 4, P.outline);
  px(ctx, 23, 16, 2, 2, '#6f8558');

  // Cabeza
  px(ctx, 9, 4, 12, 12, P.outline);
  px(ctx, 10, 5, 10, 10, '#758b5c');
  px(ctx, 11, 7, 3, 3, '#2f3528');
  px(ctx, 17, 7, 2, 3, '#2f3528');
  px(ctx, 11, 8, 1, 1, '#c7dd8c');
  px(ctx, 17, 8, 1, 1, '#c7dd8c');
  px(ctx, 12, 12, 6, 1, '#3b2c2a');
  px(ctx, 12, 13, 1, 2, P.bone);
  px(ctx, 16, 12, 1, 2, P.bone);
  px(ctx, 8, 5, 3, 3, '#4e5f3e');
  px(ctx, 18, 4, 2, 5, '#4e5f3e');
}

function drawSkeleton(ctx) {
  // Piernas
  px(ctx, 8, 28, 4, 10, P.outline);
  px(ctx, 16, 28, 4, 10, P.outline);
  px(ctx, 9, 29, 2, 8, P.boneShade);
  px(ctx, 17, 29, 2, 8, P.boneShade);
  px(ctx, 7, 37, 5, 2, P.outline);
  px(ctx, 16, 37, 5, 2, P.outline);

  // Pelvis y columna
  px(ctx, 8, 25, 12, 5, P.outline);
  px(ctx, 9, 26, 10, 3, P.boneShade);
  px(ctx, 12, 14, 3, 12, P.outline);
  px(ctx, 13, 15, 1, 10, P.bone);

  // Costillas
  px(ctx, 6, 13, 15, 4, P.outline);
  px(ctx, 7, 14, 13, 2, P.boneShade);
  for (let i = 0; i < 4; i += 1) {
    px(ctx, 7, 17 + i * 2, 12, 1, i % 2 ? P.boneShade : P.bone);
  }
  px(ctx, 9, 16, 1, 9, P.outline2);
  px(ctx, 19, 16, 1, 9, P.outline2);

  // Brazos
  px(ctx, 3, 15, 4, 9, P.outline);
  px(ctx, 4, 16, 2, 7, P.boneShade);
  px(ctx, 2, 23, 4, 4, P.outline);
  px(ctx, 3, 24, 2, 2, P.bone);
  px(ctx, 21, 15, 4, 10, P.outline);
  px(ctx, 22, 16, 2, 8, P.boneShade);
  px(ctx, 21, 24, 4, 3, P.outline);

  // Espada oxidada
  px(ctx, 26, 14, 2, 16, P.outline);
  px(ctx, 26, 15, 1, 13, P.steelDark);
  px(ctx, 24, 26, 6, 2, P.goldDark);
  px(ctx, 25, 10, 4, 5, P.outline);
  px(ctx, 26, 11, 2, 3, '#7b4f30');

  // Calavera
  px(ctx, 9, 3, 12, 11, P.outline);
  px(ctx, 10, 4, 10, 9, P.bone);
  px(ctx, 11, 6, 3, 3, P.outline2);
  px(ctx, 17, 6, 2, 3, P.outline2);
  px(ctx, 12, 7, 1, 1, P.red);
  px(ctx, 17, 7, 1, 1, P.red);
  px(ctx, 12, 10, 6, 2, P.boneShade);
  px(ctx, 13, 11, 1, 1, P.outline);
  px(ctx, 16, 11, 1, 1, P.outline);
  px(ctx, 8, 7, 2, 2, P.boneShade);
  px(ctx, 20, 7, 2, 2, P.boneShade);
}

function drawImp(ctx) {
  // Alas pequeñas
  px(ctx, 0, 8, 7, 6, P.outline);
  px(ctx, 1, 9, 5, 4, '#6c2031');
  px(ctx, 16, 8, 7, 6, P.outline);
  px(ctx, 17, 9, 5, 4, '#6c2031');

  // Cuerpo
  px(ctx, 7, 8, 10, 12, P.outline);
  px(ctx, 8, 9, 8, 10, '#a94137');
  px(ctx, 9, 11, 6, 6, '#c75a43');
  px(ctx, 8, 18, 3, 4, P.outline);
  px(ctx, 14, 18, 3, 4, P.outline);
  px(ctx, 8, 19, 2, 3, '#742d25');
  px(ctx, 15, 19, 2, 3, '#742d25');

  // Cabeza
  px(ctx, 9, 4, 7, 6, P.outline);
  px(ctx, 10, 5, 5, 4, '#c85b44');
  px(ctx, 9, 2, 2, 3, P.outline);
  px(ctx, 15, 2, 2, 3, P.outline);
  px(ctx, 9, 2, 1, 1, P.bone);
  px(ctx, 16, 2, 1, 1, P.bone);
  px(ctx, 11, 6, 1, 1, '#ffe28a');
  px(ctx, 14, 6, 1, 1, '#ffe28a');
  px(ctx, 12, 8, 2, 1, '#3b1013');

  // Cola
  linePx(ctx, 17, 17, 21, 19, P.outline, 1);
  linePx(ctx, 21, 19, 21, 15, P.outline, 1);
  px(ctx, 20, 13, 3, 2, P.red);
}

function drawWraith(ctx) {
  // Aura inferior
  px(ctx, 5, 31, 18, 5, '#1b2233');
  px(ctx, 4, 34, 20, 3, '#131927');
  px(ctx, 7, 36, 3, 2, '#253147');
  px(ctx, 16, 36, 4, 2, '#253147');

  // Capa flotante
  px(ctx, 7, 12, 14, 23, P.outline);
  px(ctx, 8, 12, 12, 21, '#36445e');
  px(ctx, 9, 14, 10, 17, '#4e5f7c');
  px(ctx, 10, 16, 8, 13, '#60738f');
  px(ctx, 6, 22, 3, 9, '#2a3448');
  px(ctx, 19, 22, 3, 9, '#2a3448');
  px(ctx, 9, 29, 2, 5, '#7f93ac');
  px(ctx, 13, 30, 2, 4, '#7f93ac');
  px(ctx, 17, 28, 2, 5, '#7f93ac');

  // Capucha
  px(ctx, 8, 4, 13, 13, P.outline);
  px(ctx, 9, 4, 11, 12, '#2d3b52');
  px(ctx, 10, 5, 9, 9, '#465b78');
  px(ctx, 11, 8, 7, 5, '#0b1019');
  px(ctx, 12, 9, 2, 2, '#9dd3e8');
  px(ctx, 16, 9, 2, 2, '#9dd3e8');
  px(ctx, 13, 7, 3, 1, '#7089a7');

  // Manos espectrales
  px(ctx, 5, 18, 4, 3, '#b8cfe2');
  px(ctx, 19, 18, 4, 3, '#b8cfe2');
  px(ctx, 4, 20, 2, 2, '#8ea7bd');
  px(ctx, 22, 20, 2, 2, '#8ea7bd');
}

function drawBrute(ctx) {
  // Piernas
  px(ctx, 7, 35, 7, 12, P.outline);
  px(ctx, 20, 35, 7, 12, P.outline);
  px(ctx, 8, 36, 5, 10, '#3b333d');
  px(ctx, 21, 36, 5, 10, '#3b333d');
  px(ctx, 5, 45, 9, 2, P.outline);
  px(ctx, 20, 45, 9, 2, P.outline);

  // Torso acorazado
  px(ctx, 5, 15, 23, 22, P.outline);
  px(ctx, 6, 16, 21, 20, '#3e3542');
  px(ctx, 7, 17, 19, 17, '#564353');
  px(ctx, 9, 18, 15, 7, '#77515b');
  px(ctx, 10, 25, 13, 8, '#32283a');
  px(ctx, 12, 19, 2, 13, '#a66b55');
  px(ctx, 20, 19, 2, 13, '#a66b55');
  px(ctx, 8, 28, 17, 2, P.goldDark);

  // Hombreras
  px(ctx, 1, 14, 9, 8, P.outline);
  px(ctx, 2, 15, 7, 5, '#7b4a42');
  px(ctx, 24, 14, 8, 8, P.outline);
  px(ctx, 25, 15, 6, 5, '#7b4a42');
  px(ctx, 1, 15, 2, 3, P.bone);
  px(ctx, 29, 15, 2, 3, P.bone);

  // Brazos enormes
  px(ctx, 1, 20, 6, 12, P.outline);
  px(ctx, 2, 21, 4, 10, '#71534b');
  px(ctx, 0, 29, 6, 5, P.outline);
  px(ctx, 25, 20, 6, 12, P.outline);
  px(ctx, 26, 21, 4, 10, '#71534b');
  px(ctx, 26, 29, 7, 5, P.outline);

  // Cabeza con yelmo
  px(ctx, 9, 3, 15, 13, P.outline);
  px(ctx, 10, 4, 13, 11, '#6c5356');
  px(ctx, 11, 5, 11, 4, '#8d6b65');
  px(ctx, 11, 10, 11, 4, '#211821');
  px(ctx, 12, 11, 3, 2, '#e0a85f');
  px(ctx, 18, 11, 3, 2, '#e0a85f');
  px(ctx, 8, 4, 3, 3, P.bone);
  px(ctx, 23, 4, 3, 3, P.bone);

  // Mazo
  px(ctx, 31, 18, 2, 20, P.outline);
  px(ctx, 31, 19, 1, 17, P.brownLight);
  px(ctx, 29, 12, 7, 8, P.outline);
  px(ctx, 30, 13, 5, 6, P.steelDark);
  px(ctx, 31, 14, 2, 2, P.steel);
}

function drawBoneKnight(ctx) {
  // Capa
  px(ctx, 4, 20, 32, 31, P.outline);
  px(ctx, 5, 21, 30, 27, '#201529');
  px(ctx, 7, 24, 26, 22, '#321d37');
  px(ctx, 10, 28, 4, 16, '#4c284e');

  // Piernas
  px(ctx, 12, 42, 7, 12, P.outline);
  px(ctx, 22, 42, 7, 12, P.outline);
  px(ctx, 13, 43, 5, 9, '#3b3441');
  px(ctx, 23, 43, 5, 9, '#3b3441');
  px(ctx, 10, 52, 10, 3, P.outline);
  px(ctx, 21, 52, 10, 3, P.outline);

  // Armadura
  px(ctx, 8, 17, 24, 26, P.outline);
  px(ctx, 9, 18, 22, 23, '#36303b');
  px(ctx, 10, 19, 20, 18, '#514452');
  px(ctx, 13, 19, 14, 7, '#70505b');
  px(ctx, 13, 27, 14, 10, '#2b2430');
  px(ctx, 16, 20, 2, 12, '#a06a58');
  px(ctx, 24, 20, 2, 12, '#a06a58');
  px(ctx, 11, 29, 18, 2, P.goldDark);
  px(ctx, 18, 25, 3, 3, P.gold);

  // Hombreras puntiagudas
  px(ctx, 2, 15, 10, 9, P.outline);
  px(ctx, 3, 16, 8, 6, '#5b4658');
  px(ctx, 1, 13, 3, 4, P.outline);
  px(ctx, 1, 13, 2, 2, P.bone);
  px(ctx, 28, 15, 10, 9, P.outline);
  px(ctx, 29, 16, 8, 6, '#5b4658');
  px(ctx, 36, 13, 3, 4, P.outline);
  px(ctx, 37, 13, 2, 2, P.bone);

  // Brazos
  px(ctx, 3, 22, 6, 14, P.outline);
  px(ctx, 4, 23, 4, 11, '#49404e');
  px(ctx, 29, 22, 6, 14, P.outline);
  px(ctx, 30, 23, 4, 11, '#49404e');

  // Yelmo con cuernos
  px(ctx, 12, 5, 17, 14, P.outline);
  px(ctx, 13, 6, 15, 12, '#4c4350');
  px(ctx, 14, 7, 13, 4, '#6e5b63');
  px(ctx, 14, 12, 12, 4, '#17121a');
  px(ctx, 15, 13, 3, 2, '#f05c5c');
  px(ctx, 23, 13, 3, 2, '#f05c5c');
  px(ctx, 8, 3, 5, 5, P.outline);
  px(ctx, 9, 4, 4, 3, P.bone);
  px(ctx, 28, 3, 5, 5, P.outline);
  px(ctx, 29, 4, 4, 3, P.bone);
  px(ctx, 7, 2, 2, 3, P.boneShade);
  px(ctx, 33, 2, 2, 3, P.boneShade);

  // Espada grande
  px(ctx, 37, 12, 3, 30, P.outline);
  px(ctx, 38, 13, 1, 26, P.steel);
  px(ctx, 36, 38, 6, 2, P.goldDark);
  px(ctx, 37, 8, 3, 5, P.outline);
  px(ctx, 38, 9, 1, 3, '#8d6840');
  px(ctx, 36, 27, 2, 4, P.steelDark);
}

function drawNecromancer(ctx) {
  // Túnica inferior
  px(ctx, 7, 30, 26, 22, P.outline);
  px(ctx, 8, 31, 24, 19, '#2e1c42');
  px(ctx, 10, 32, 20, 17, '#43305b');
  px(ctx, 12, 36, 3, 13, '#5c4274');
  px(ctx, 22, 35, 3, 15, '#2a183c');
  px(ctx, 16, 39, 3, 11, '#1c1029');

  // Cuerpo
  px(ctx, 10, 17, 20, 18, P.outline);
  px(ctx, 11, 18, 18, 16, '#3e2958');
  px(ctx, 13, 19, 14, 12, '#593b75');
  px(ctx, 15, 20, 2, 10, P.goldDark);
  px(ctx, 23, 20, 2, 10, P.goldDark);
  px(ctx, 11, 28, 18, 2, P.goldDark);
  px(ctx, 18, 23, 4, 4, '#7de2b0');

  // Capucha y rostro
  px(ctx, 11, 4, 18, 15, P.outline);
  px(ctx, 12, 5, 16, 13, '#2e1b42');
  px(ctx, 13, 6, 14, 10, '#4c3268');
  px(ctx, 15, 8, 10, 7, '#0c0712');
  px(ctx, 16, 10, 2, 2, '#79e4ac');
  px(ctx, 22, 10, 2, 2, '#79e4ac');
  px(ctx, 18, 14, 4, 1, '#839b81');
  px(ctx, 8, 6, 4, 10, '#241432');
  px(ctx, 29, 6, 4, 10, '#241432');

  // Brazos y manos
  px(ctx, 6, 19, 6, 13, P.outline);
  px(ctx, 7, 20, 4, 10, '#4a2f65');
  px(ctx, 5, 29, 5, 4, P.boneShade);
  px(ctx, 29, 19, 5, 13, P.outline);
  px(ctx, 30, 20, 3, 10, '#4a2f65');
  px(ctx, 30, 29, 5, 4, P.boneShade);

  // Báculo
  px(ctx, 34, 13, 2, 37, P.outline);
  px(ctx, 34, 14, 1, 35, P.brown);
  px(ctx, 32, 8, 7, 7, P.outline);
  px(ctx, 33, 9, 5, 5, '#3c6b4b');
  px(ctx, 34, 10, 3, 3, '#89f0b6');
  px(ctx, 35, 9, 1, 5, '#d4ffe9');
}

function drawReaper(ctx) {
  // Aura de muerte
  px(ctx, 6, 52, 32, 10, '#1c0710');
  px(ctx, 3, 58, 38, 5, '#12050a');
  px(ctx, 9, 62, 7, 2, '#2a0a14');
  px(ctx, 28, 62, 8, 2, '#2a0a14');

  // Capa
  px(ctx, 7, 14, 30, 44, P.outline);
  px(ctx, 8, 15, 28, 40, '#10080f');
  px(ctx, 10, 17, 24, 36, '#1d0d18');
  px(ctx, 12, 23, 4, 27, '#2c1221');
  px(ctx, 23, 21, 4, 30, '#2c1221');
  px(ctx, 17, 30, 3, 23, '#0b060b');
  px(ctx, 9, 50, 5, 6, '#2c1221');
  px(ctx, 15, 53, 4, 5, '#1d0d18');
  px(ctx, 22, 51, 5, 6, '#2c1221');
  px(ctx, 29, 52, 4, 5, '#1d0d18');

  // Capucha
  px(ctx, 11, 2, 22, 24, P.outline);
  px(ctx, 12, 3, 20, 21, '#170b14');
  px(ctx, 14, 5, 16, 16, '#2a1421');
  px(ctx, 15, 9, 14, 9, '#08050a');
  px(ctx, 17, 11, 3, 3, '#ff284f');
  px(ctx, 25, 11, 3, 3, '#ff284f');
  px(ctx, 18, 12, 1, 1, '#ffd0d8');
  px(ctx, 26, 12, 1, 1, '#ffd0d8');
  px(ctx, 19, 18, 7, 1, '#7b2635');
  px(ctx, 9, 3, 4, 6, P.outline);
  px(ctx, 31, 3, 4, 6, P.outline);
  px(ctx, 8, 1, 2, 4, '#2a1421');
  px(ctx, 34, 1, 2, 4, '#2a1421');

  // Manos huesudas
  px(ctx, 5, 27, 6, 4, P.boneShade);
  px(ctx, 34, 27, 6, 4, P.boneShade);
  px(ctx, 4, 30, 2, 3, P.bone);
  px(ctx, 39, 30, 2, 3, P.bone);

  // Guadaña
  px(ctx, 41, 8, 2, 53, P.outline);
  px(ctx, 41, 9, 1, 50, '#6f5a42');
  px(ctx, 31, 4, 12, 5, P.outline);
  px(ctx, 32, 5, 9, 2, P.steel);
  px(ctx, 30, 3, 3, 3, P.steelDark);
  px(ctx, 38, 2, 5, 2, P.steel);
  px(ctx, 24, 9, 10, 2, P.outline);
  px(ctx, 25, 9, 8, 1, P.steelDark);

  // Brillo rojo
  px(ctx, 17, 12, 1, 1, '#ff9aa9');
  px(ctx, 27, 12, 1, 1, '#ff9aa9');
}

// --------------------------------------------------------------------------
// Objetos
// --------------------------------------------------------------------------

function drawGem(ctx, colors) {
  const [dark, mid, light] = colors;
  px(ctx, 4, 1, 4, 1, P.outline);
  px(ctx, 2, 2, 8, 2, P.outline);
  px(ctx, 1, 4, 10, 5, P.outline);
  px(ctx, 3, 9, 6, 2, P.outline);
  px(ctx, 3, 2, 6, 2, dark);
  px(ctx, 2, 4, 8, 4, mid);
  px(ctx, 4, 8, 4, 1, dark);
  px(ctx, 4, 3, 3, 2, light);
  px(ctx, 3, 5, 2, 2, light);
  px(ctx, 7, 5, 2, 2, dark);
}

function drawCoin(ctx) {
  px(ctx, 3, 1, 6, 1, P.outline);
  px(ctx, 2, 2, 8, 8, P.outline);
  px(ctx, 1, 3, 10, 6, P.outline);
  px(ctx, 2, 3, 8, 2, '#e4bd55');
  px(ctx, 2, 5, 8, 4, '#c79737');
  px(ctx, 3, 5, 2, 3, '#ffe79a');
  px(ctx, 7, 5, 2, 3, '#8f6922');
  px(ctx, 5, 3, 2, 6, '#f3d77a');
  px(ctx, 5, 4, 1, 4, '#9d7328');
}

function drawChicken(ctx) {
  px(ctx, 4, 3, 10, 3, P.outline);
  px(ctx, 2, 6, 14, 8, P.outline);
  px(ctx, 3, 5, 12, 8, '#9f5331');
  px(ctx, 4, 6, 10, 5, '#c77b45');
  px(ctx, 5, 7, 4, 3, '#e0a35a');
  px(ctx, 12, 9, 3, 3, '#754027');
  px(ctx, 1, 12, 16, 3, P.outline);
  px(ctx, 2, 11, 14, 2, '#74452c');
  px(ctx, 10, 2, 2, 4, '#e5d8b5');
  px(ctx, 11, 1, 1, 2, '#f5ecd7');
}

function drawMagnet(ctx) {
  px(ctx, 3, 2, 4, 9, P.outline);
  px(ctx, 13, 2, 4, 9, P.outline);
  px(ctx, 5, 2, 3, 9, '#b73243');
  px(ctx, 12, 2, 3, 9, '#b73243');
  px(ctx, 5, 10, 10, 4, P.outline);
  px(ctx, 6, 9, 8, 5, '#d84c5d');
  px(ctx, 7, 10, 6, 2, '#f27a86');
  px(ctx, 3, 15, 4, 2, P.outline);
  px(ctx, 13, 15, 4, 2, P.outline);
  px(ctx, 4, 15, 2, 2, P.steel);
  px(ctx, 14, 15, 2, 2, P.steel);
  px(ctx, 8, 4, 2, 5, '#7a1f2d');
}

function drawRosary(ctx) {
  px(ctx, 7, 1, 3, 8, P.outline);
  px(ctx, 6, 3, 5, 2, P.gold);
  px(ctx, 4, 8, 2, 2, P.goldLight);
  px(ctx, 4, 8, 1, 1, P.white);
  px(ctx, 11, 8, 2, 2, P.goldLight);
  px(ctx, 3, 11, 2, 2, P.goldLight);
  px(ctx, 12, 11, 2, 2, P.goldLight);
  px(ctx, 5, 14, 2, 2, P.goldLight);
  px(ctx, 10, 14, 2, 2, P.goldLight);
  px(ctx, 7, 16, 2, 2, P.goldLight);
  px(ctx, 7, 10, 3, 3, P.outline);
  px(ctx, 8, 10, 1, 3, P.gold);
}

function drawClock(ctx) {
  px(ctx, 4, 1, 8, 1, P.outline);
  px(ctx, 2, 2, 12, 12, P.outline);
  px(ctx, 3, 3, 10, 10, '#7e5a2d');
  px(ctx, 4, 4, 8, 8, '#d6b866');
  px(ctx, 5, 5, 6, 6, '#f2df9e');
  px(ctx, 7, 5, 2, 4, '#51402a');
  px(ctx, 8, 7, 4, 2, '#51402a');
  px(ctx, 7, 0, 3, 2, '#b89545');
  px(ctx, 13, 6, 2, 3, '#b89545');
}

function drawChest(ctx) {
  px(ctx, 2, 4, 20, 3, P.outline);
  px(ctx, 3, 3, 18, 2, '#9b712f');
  px(ctx, 2, 6, 20, 12, P.outline);
  px(ctx, 3, 6, 18, 5, '#7c5624');
  px(ctx, 3, 11, 18, 6, '#5f411b');
  px(ctx, 4, 7, 16, 2, '#b0843d');
  px(ctx, 8, 6, 2, 12, '#cda74f');
  px(ctx, 15, 6, 2, 12, '#cda74f');
  px(ctx, 10, 9, 4, 4, P.outline);
  px(ctx, 11, 10, 2, 2, P.goldLight);
  px(ctx, 3, 16, 18, 2, '#3c270d');
  px(ctx, 4, 4, 6, 1, '#d3a952');
}

function drawTorch(ctx) {
  px(ctx, 6, 12, 4, 24, P.outline);
  px(ctx, 7, 13, 2, 21, P.brown);
  px(ctx, 7, 13, 1, 16, P.brownLight);
  px(ctx, 4, 11, 8, 4, P.outline);
  px(ctx, 5, 11, 6, 2, P.steelDark);
  px(ctx, 5, 7, 6, 5, P.outline);
  px(ctx, 6, 4, 4, 5, '#d2641e');
  px(ctx, 7, 2, 3, 4, '#f0a02c');
  px(ctx, 8, 3, 2, 4, '#ffe084');
  px(ctx, 5, 7, 2, 3, '#b83e1b');
  px(ctx, 11, 5, 2, 3, '#e97d22');
  px(ctx, 3, 34, 10, 3, P.outline);
}

function drawCandelabra(ctx) {
  px(ctx, 9, 11, 4, 25, P.outline);
  px(ctx, 10, 12, 2, 21, '#6d5b40');
  px(ctx, 4, 32, 14, 4, P.outline);
  px(ctx, 5, 33, 12, 2, '#9a7a46');
  px(ctx, 2, 13, 18, 3, P.outline);
  px(ctx, 3, 13, 16, 1, '#a88950');
  px(ctx, 3, 9, 3, 5, P.outline);
  px(ctx, 3, 4, 3, 6, '#d9c69e');
  px(ctx, 3, 1, 3, 3, '#e58b2e');
  px(ctx, 4, 0, 1, 3, '#ffdc75');
  px(ctx, 16, 9, 3, 5, P.outline);
  px(ctx, 16, 4, 3, 6, '#d9c69e');
  px(ctx, 16, 1, 3, 3, '#e58b2e');
  px(ctx, 17, 0, 1, 3, '#ffdc75');
  px(ctx, 9, 8, 3, 4, '#cdb790');
  px(ctx, 9, 5, 3, 4, '#e58b2e');
  px(ctx, 10, 4, 1, 4, '#ffe49a');
  px(ctx, 11, 3, 1, 2, '#fff2bd');
}

// --------------------------------------------------------------------------
// Proyectiles e iconos
// --------------------------------------------------------------------------

function drawWandBolt(ctx) {
  px(ctx, 3, 1, 4, 1, '#9fe8ff');
  px(ctx, 1, 2, 8, 5, '#4f9dcc');
  px(ctx, 2, 2, 6, 4, '#b9efff');
  px(ctx, 3, 1, 4, 6, '#79d6ff');
  px(ctx, 2, 3, 2, 2, '#eaffff');
  px(ctx, 0, 3, 1, 2, 'rgba(125,220,255,0.45)');
}

function drawHolyBolt(ctx) {
  px(ctx, 4, 0, 2, 10, '#ffe8a3');
  px(ctx, 1, 3, 8, 3, '#f2ca61');
  px(ctx, 2, 2, 6, 6, '#fff4c7');
  px(ctx, 3, 2, 4, 4, '#ffffff');
}

function drawKnife(ctx) {
  px(ctx, 3, 2, 10, 3, P.outline);
  px(ctx, 4, 3, 9, 1, '#c3ccd7');
  px(ctx, 5, 2, 5, 1, '#f0f5f8');
  px(ctx, 2, 3, 3, 1, P.steelDark);
  px(ctx, 0, 1, 4, 1, P.goldDark);
  px(ctx, 0, 4, 4, 1, P.goldDark);
  px(ctx, 0, 2, 2, 2, P.leather);
  px(ctx, 12, 2, 1, 1, '#ffffff');
}

function drawAxe(ctx) {
  px(ctx, 8, 7, 3, 13, P.outline);
  px(ctx, 9, 8, 1, 11, P.brownLight);
  px(ctx, 3, 3, 11, 7, P.outline);
  px(ctx, 4, 4, 9, 5, P.steelDark);
  px(ctx, 5, 5, 7, 2, P.steel);
  px(ctx, 3, 4, 3, 5, '#c8d1d9');
  px(ctx, 13, 4, 2, 4, '#7d8997');
  px(ctx, 2, 2, 5, 3, P.steel);
  px(ctx, 4, 10, 5, 2, P.goldDark);
}

function drawBible(ctx) {
  px(ctx, 1, 2, 10, 12, P.outline);
  px(ctx, 2, 3, 8, 10, '#563269');
  px(ctx, 2, 3, 3, 10, P.goldDark);
  px(ctx, 5, 4, 5, 8, '#7a4c8f');
  px(ctx, 7, 5, 1, 5, P.goldLight);
  px(ctx, 6, 6, 3, 1, P.goldLight);
  px(ctx, 2, 11, 8, 1, P.gold);
}

function drawVespers(ctx) {
  px(ctx, 2, 4, 16, 13, P.outline);
  px(ctx, 3, 5, 14, 10, '#4a2770');
  px(ctx, 4, 5, 3, 10, '#7d54a5');
  px(ctx, 8, 6, 2, 7, P.goldLight);
  px(ctx, 6, 8, 6, 2, P.goldLight);
  px(ctx, 1, 7, 3, 3, P.purpleLight);
  px(ctx, 16, 7, 3, 3, P.purpleLight);
  px(ctx, 0, 9, 2, 2, P.blueLight);
  px(ctx, 18, 9, 2, 2, P.blueLight);
}

function drawBoomerangBolt(ctx) {
  linePx(ctx, 2, 4, 12, 10, P.outline, 3);
  linePx(ctx, 2, 4, 12, 10, P.brownLight, 1);
  linePx(ctx, 12, 10, 22, 4, P.outline, 3);
  linePx(ctx, 12, 10, 22, 4, P.bone, 1);
  px(ctx, 10, 9, 3, 3, P.goldDark);
  px(ctx, 13, 8, 2, 2, P.goldLight);
  px(ctx, 3, 3, 2, 2, '#8e7a54');
  px(ctx, 21, 3, 2, 2, '#8e7a54');
}

function drawRaven(ctx) {
  px(ctx, 4, 5, 12, 5, P.outline);
  px(ctx, 5, 6, 10, 3, '#221a2e');
  px(ctx, 3, 8, 15, 4, P.outline);
  px(ctx, 4, 9, 13, 2, '#312544');
  px(ctx, 7, 4, 4, 3, '#171020');
  px(ctx, 10, 3, 2, 2, P.purpleLight);
  px(ctx, 13, 7, 2, 2, '#b98cff');
  px(ctx, 16, 9, 3, 2, P.goldDark);
  linePx(ctx, 7, 11, 5, 15, '#553b74', 1);
  linePx(ctx, 12, 11, 14, 15, '#553b74', 1);
}

function drawAegisShield(ctx) {
  px(ctx, 3, 3, 14, 12, P.outline);
  px(ctx, 4, 4, 12, 10, '#3c315c');
  px(ctx, 5, 5, 10, 8, '#7562a8');
  px(ctx, 7, 6, 2, 8, P.goldLight);
  px(ctx, 12, 6, 2, 8, P.goldLight);
  px(ctx, 6, 12, 8, 4, P.outline);
  px(ctx, 7, 12, 6, 3, '#4b3b74');
  px(ctx, 10, 14, 2, 3, P.goldDark);
  px(ctx, 1, 5, 2, 3, P.purpleLight);
  px(ctx, 17, 5, 2, 3, P.purpleLight);
}

function drawWolfSummon(ctx) {
  px(ctx, 3, 6, 15, 9, P.outline);
  px(ctx, 4, 7, 13, 7, '#9fb8d6');
  px(ctx, 6, 5, 4, 4, '#7f9cbe');
  px(ctx, 11, 5, 4, 4, '#7f9cbe');
  px(ctx, 4, 10, 4, 4, '#d7e7f7');
  px(ctx, 14, 10, 5, 4, '#d7e7f7');
  px(ctx, 15, 12, 3, 2, '#46617f');
  px(ctx, 7, 8, 1, 1, '#c7f5ff');
  px(ctx, 12, 8, 1, 1, '#c7f5ff');
  linePx(ctx, 5, 15, 3, 19, '#9fb8d6', 1);
  linePx(ctx, 14, 15, 17, 19, '#9fb8d6', 1);
  px(ctx, 10, 2, 2, 2, '#e8f6ff');
}

function drawRicochetBolt(ctx) {
  linePx(ctx, 2, 11, 9, 4, '#6c5a8f', 3);
  linePx(ctx, 9, 4, 14, 10, '#b6a3dd', 2);
  linePx(ctx, 14, 10, 20, 4, '#6c5a8f', 3);
  px(ctx, 8, 3, 3, 3, '#efe0ff');
  px(ctx, 13, 9, 3, 3, '#d4b9ff');
  px(ctx, 19, 2, 2, 2, '#ffffff');
}

function drawBoneBolt(ctx) {
  px(ctx, 3, 3, 5, 5, P.outline);
  px(ctx, 4, 4, 3, 3, '#b9a8dd');
  px(ctx, 1, 7, 2, 2, '#7f6bb2');
  px(ctx, 5, 1, 2, 2, '#7f6bb2');
  px(ctx, 4, 4, 1, 1, '#ffffff');
}


function drawSpear(ctx) {
  px(ctx, 9, 1, 2, 18, P.outline);
  px(ctx, 9, 2, 1, 16, P.steel);
  px(ctx, 6, 1, 6, 3, P.goldDark);
  px(ctx, 8, 0, 2, 2, P.goldLight);
}

function drawLeaf(ctx) {
  px(ctx, 11, 1, 2, 4, '#2e542c');
  px(ctx, 8, 4, 8, 4, '#4e7c3f');
  px(ctx, 5, 6, 12, 6, '#6ca04f');
  px(ctx, 3, 9, 12, 8, '#7bad55');
  px(ctx, 5, 16, 6, 3, '#4e7c3f');
  px(ctx, 12, 12, 5, 3, '#5f9147');
  linePx(ctx, 12, 6, 12, 16, '#c7e293', 1);
  linePx(ctx, 12, 9, 8, 7, '#9ac56e', 1);
  linePx(ctx, 12, 11, 16, 9, '#9ac56e', 1);
}

function drawTome(ctx) {
  px(ctx, 2, 3, 18, 17, P.outline);
  px(ctx, 3, 4, 16, 15, '#243f68');
  px(ctx, 4, 4, 4, 15, '#192d4b');
  px(ctx, 9, 5, 9, 13, '#3d6696');
  px(ctx, 12, 7, 2, 8, '#92c3e8');
  px(ctx, 10, 9, 6, 2, '#92c3e8');
  px(ctx, 17, 6, 2, 2, P.blueLight);
}

function drawBracers(ctx) {
  px(ctx, 5, 3, 13, 18, P.outline);
  px(ctx, 6, 4, 11, 15, '#6e737e');
  px(ctx, 7, 5, 9, 5, '#aab3bf');
  px(ctx, 7, 11, 9, 6, '#4c525c');
  px(ctx, 8, 12, 7, 2, P.goldDark);
  px(ctx, 8, 15, 7, 2, P.goldDark);
  px(ctx, 9, 6, 3, 2, '#d5dce3');
  px(ctx, 5, 17, 3, 5, '#5a6069');
  px(ctx, 15, 17, 3, 5, '#5a6069');
}

function drawHeart(ctx) {
  px(ctx, 4, 3, 5, 3, P.outline);
  px(ctx, 11, 3, 5, 3, P.outline);
  px(ctx, 2, 5, 12, 6, P.outline);
  px(ctx, 3, 5, 5, 5, '#5e162d');
  px(ctx, 10, 5, 5, 5, '#5e162d');
  px(ctx, 4, 6, 3, 3, '#8e263c');
  px(ctx, 11, 6, 3, 3, '#8e263c');
  px(ctx, 3, 9, 10, 4, P.outline);
  px(ctx, 5, 9, 6, 3, '#6f172a');
  px(ctx, 7, 12, 2, 3, P.outline);
  px(ctx, 8, 13, 1, 1, '#3f0c18');
}

function drawDuplicator(ctx) {
  px(ctx, 2, 5, 7, 7, P.outline);
  px(ctx, 3, 6, 5, 5, '#3c6f9e');
  px(ctx, 4, 6, 2, 2, '#a8e4ff');
  px(ctx, 12, 12, 7, 7, P.outline);
  px(ctx, 13, 13, 5, 5, '#8e263c');
  px(ctx, 17, 13, 1, 2, '#ffd2d8');
  px(ctx, 9, 8, 2, 2, P.gold);
  px(ctx, 11, 6, 1, 1, P.goldLight);
  px(ctx, 8, 10, 1, 1, P.goldLight);
}

function drawMagnetIcon(ctx) {
  px(ctx, 5, 2, 5, 12, P.outline);
  px(ctx, 14, 2, 5, 12, P.outline);
  px(ctx, 7, 2, 3, 11, '#c93b4f');
  px(ctx, 13, 2, 3, 11, '#c93b4f');
  px(ctx, 7, 11, 9, 5, P.outline);
  px(ctx, 8, 10, 7, 6, '#de5364');
  px(ctx, 9, 12, 5, 2, '#f4828e');
  px(ctx, 5, 17, 5, 3, '#c9d1da');
  px(ctx, 14, 17, 5, 3, '#c9d1da');
  px(ctx, 6, 16, 3, 2, P.steelDark);
  px(ctx, 15, 16, 3, 2, P.steelDark);
}

function drawWhipIcon(ctx) {
  linePx(ctx, 5, 18, 10, 12, P.brownLight, 2);
  linePx(ctx, 10, 12, 16, 10, P.brown, 2);
  linePx(ctx, 16, 10, 20, 5, P.brownLight, 2);
  px(ctx, 3, 17, 5, 5, P.leather);
  px(ctx, 3, 17, 2, 2, P.gold);
  px(ctx, 19, 3, 3, 4, P.goldDark);
}

function drawBloodyWhipIcon(ctx) {
  linePx(ctx, 4, 19, 9, 13, '#a9324a', 2);
  linePx(ctx, 9, 13, 15, 10, '#e45a70', 2);
  linePx(ctx, 15, 10, 20, 4, '#a9324a', 2);
  px(ctx, 2, 17, 5, 5, P.leather);
  px(ctx, 3, 17, 2, 2, P.gold);
  px(ctx, 12, 12, 2, 2, '#ff8da0');
  px(ctx, 18, 7, 2, 2, '#ff8da0');
  px(ctx, 20, 2, 2, 3, P.crimsonLight);
}

function drawWandIcon(ctx) {
  linePx(ctx, 5, 19, 15, 9, P.brownLight, 2);
  px(ctx, 14, 7, 5, 5, P.blueDark);
  px(ctx, 15, 6, 3, 6, P.blueLight);
  px(ctx, 16, 7, 1, 4, '#e7fdff');
  px(ctx, 12, 4, 2, 2, P.goldLight);
  px(ctx, 19, 9, 2, 2, P.goldLight);
  px(ctx, 7, 16, 2, 2, P.gold);
}

function drawHolyWandIcon(ctx) {
  linePx(ctx, 4, 20, 13, 11, P.goldDark, 2);
  px(ctx, 11, 3, 4, 11, P.gold);
  px(ctx, 8, 6, 10, 4, P.gold);
  px(ctx, 12, 4, 2, 9, '#fff3b8');
  px(ctx, 9, 7, 8, 2, '#fff3b8');
  px(ctx, 15, 13, 2, 2, '#fff7cf');
  px(ctx, 20, 2, 2, 2, P.goldLight);
}

function drawKnifeIcon(ctx) {
  linePx(ctx, 5, 18, 15, 8, P.steel, 2);
  linePx(ctx, 4, 19, 8, 15, P.leather, 2);
  px(ctx, 3, 16, 5, 7, P.goldDark);
  px(ctx, 15, 7, 3, 3, '#e8f0f5');
  px(ctx, 17, 4, 2, 2, '#ffffff');
}

function drawThousandIcon(ctx) {
  linePx(ctx, 3, 19, 11, 11, P.steel, 1);
  linePx(ctx, 8, 20, 16, 12, P.steel, 1);
  linePx(ctx, 13, 20, 21, 12, P.steel, 1);
  px(ctx, 2, 17, 4, 5, P.goldDark);
  px(ctx, 7, 18, 4, 5, P.goldDark);
  px(ctx, 12, 18, 4, 5, P.goldDark);
  px(ctx, 15, 8, 2, 2, P.goldLight);
  px(ctx, 19, 4, 2, 2, P.goldLight);
}

function drawGarlicIcon(ctx) {
  px(ctx, 8, 3, 2, 4, '#315a2d');
  px(ctx, 12, 2, 2, 5, '#315a2d');
  px(ctx, 5, 6, 13, 12, P.outline);
  px(ctx, 6, 6, 11, 10, '#d9d2b4');
  px(ctx, 8, 8, 2, 7, '#f0ead2');
  px(ctx, 12, 7, 2, 8, '#bbb397');
  px(ctx, 15, 9, 1, 5, '#a39b80');
  px(ctx, 6, 17, 11, 2, P.outline);
  px(ctx, 4, 9, 2, 3, '#9a9177');
  px(ctx, 18, 10, 2, 3, '#9a9177');
}

function drawSoulEaterIcon(ctx) {
  px(ctx, 5, 4, 13, 14, P.outline);
  px(ctx, 6, 5, 11, 11, '#654b2f');
  px(ctx, 7, 7, 9, 7, '#89b25b');
  px(ctx, 9, 8, 2, 2, '#1b2519');
  px(ctx, 14, 8, 2, 2, '#1b2519');
  px(ctx, 10, 12, 4, 1, '#1b2519');
  px(ctx, 11, 3, 2, 3, '#315a2d');
  px(ctx, 15, 2, 2, 4, '#315a2d');
  px(ctx, 4, 17, 15, 2, '#3b2c1c');
}

function drawBibleIcon(ctx) {
  px(ctx, 3, 2, 15, 18, P.outline);
  px(ctx, 4, 3, 13, 16, '#4f2b62');
  px(ctx, 4, 3, 4, 16, '#2e173d');
  px(ctx, 9, 5, 7, 12, '#70448a');
  px(ctx, 11, 6, 2, 7, P.goldLight);
  px(ctx, 9, 8, 6, 2, P.goldLight);
  px(ctx, 14, 4, 2, 2, '#b687d5');
}

function drawUnholyIcon(ctx) {
  px(ctx, 2, 4, 17, 16, P.outline);
  px(ctx, 3, 5, 15, 13, '#3c1f61');
  px(ctx, 4, 5, 4, 13, '#61448c');
  px(ctx, 9, 7, 3, 9, P.goldLight);
  px(ctx, 6, 10, 9, 3, P.goldLight);
  px(ctx, 1, 7, 3, 2, P.blueLight);
  px(ctx, 17, 7, 3, 2, P.blueLight);
  px(ctx, 0, 10, 3, 2, P.purpleLight);
  px(ctx, 18, 10, 3, 2, P.purpleLight);
}

function drawAxeIcon(ctx) {
  linePx(ctx, 10, 6, 10, 21, P.brownLight, 2);
  px(ctx, 3, 3, 12, 8, P.outline);
  px(ctx, 4, 4, 10, 6, P.steelDark);
  px(ctx, 5, 5, 8, 2, P.steel);
  px(ctx, 2, 4, 3, 5, '#c7d0da');
  px(ctx, 13, 4, 2, 4, '#7e8997');
  px(ctx, 6, 12, 4, 2, P.goldDark);
}

function drawDeathSpiralIcon(ctx) {
  px(ctx, 3, 3, 12, 8, P.outline);
  px(ctx, 4, 4, 10, 6, P.steelDark);
  px(ctx, 5, 5, 8, 2, P.steel);
  linePx(ctx, 12, 8, 18, 13, P.brownLight, 2);
  linePx(ctx, 18, 13, 12, 18, P.goldDark, 2);
  linePx(ctx, 12, 18, 5, 15, P.brownLight, 2);
  px(ctx, 16, 5, 2, 2, P.goldLight);
  px(ctx, 20, 10, 2, 2, P.goldLight);
}

function drawBoomerangIcon(ctx) {
  linePx(ctx, 3, 5, 12, 14, P.outline, 4);
  linePx(ctx, 3, 5, 12, 14, P.brownLight, 2);
  linePx(ctx, 12, 14, 21, 5, P.outline, 4);
  linePx(ctx, 12, 14, 21, 5, P.bone, 2);
  px(ctx, 10, 12, 4, 4, P.goldDark);
  px(ctx, 3, 4, 2, 2, P.goldLight);
  px(ctx, 20, 4, 2, 2, P.goldLight);
  linePx(ctx, 6, 18, 17, 18, '#7a512f', 1);
}

function drawAshenEchoIcon(ctx) {
  drawBoomerangIcon(ctx);
  px(ctx, 4, 3, 2, 2, '#ffb37a');
  px(ctx, 19, 3, 2, 2, '#ffb37a');
  px(ctx, 8, 20, 3, 1, '#e56b4a');
  px(ctx, 14, 21, 3, 1, '#e56b4a');
  px(ctx, 11, 17, 2, 2, P.goldLight);
}

function drawChainIcon(ctx) {
  linePx(ctx, 13, 2, 8, 12, '#f6d96e', 3);
  linePx(ctx, 8, 12, 15, 11, '#f6d96e', 2);
  linePx(ctx, 15, 11, 10, 21, '#c49a35', 3);
  px(ctx, 12, 3, 3, 2, '#fff6c2');
  px(ctx, 7, 13, 3, 2, '#fff6c2');
  px(ctx, 13, 12, 3, 2, '#fff6c2');
  px(ctx, 3, 7, 2, 2, P.goldLight);
  px(ctx, 19, 16, 2, 2, P.goldLight);
}

function drawSoulStormIcon(ctx) {
  drawChainIcon(ctx);
  px(ctx, 3, 3, 2, 2, '#b98cff');
  px(ctx, 19, 3, 2, 2, '#b98cff');
  px(ctx, 4, 19, 2, 2, '#b98cff');
  px(ctx, 18, 20, 2, 2, '#d9c6ff');
  px(ctx, 9, 8, 2, 2, '#e8dcff');
}

function drawDroneIcon(ctx) {
  px(ctx, 5, 7, 13, 6, P.outline);
  px(ctx, 6, 8, 11, 4, '#2b213c');
  px(ctx, 8, 5, 5, 3, '#1b1427');
  px(ctx, 11, 4, 2, 2, P.purpleLight);
  px(ctx, 14, 9, 2, 2, '#c9a5ff');
  px(ctx, 17, 10, 3, 2, P.goldDark);
  linePx(ctx, 8, 12, 5, 17, '#5e4780', 1);
  linePx(ctx, 14, 12, 17, 17, '#5e4780', 1);
  px(ctx, 4, 18, 2, 2, P.blueLight);
  px(ctx, 18, 18, 2, 2, P.blueLight);
}

function drawMurderIcon(ctx) {
  drawDroneIcon(ctx);
  px(ctx, 2, 2, 2, 2, '#b98cff');
  px(ctx, 20, 4, 2, 2, '#b98cff');
  px(ctx, 6, 20, 2, 2, '#d9c6ff');
  px(ctx, 17, 21, 2, 2, '#d9c6ff');
  px(ctx, 10, 10, 2, 2, '#ffffff');
}

function drawAegisIcon(ctx) {
  px(ctx, 4, 2, 15, 13, P.outline);
  px(ctx, 5, 3, 13, 11, '#3c315c');
  px(ctx, 6, 4, 11, 9, '#7562a8');
  px(ctx, 8, 5, 2, 9, P.goldLight);
  px(ctx, 13, 5, 2, 9, P.goldLight);
  px(ctx, 6, 13, 10, 5, P.outline);
  px(ctx, 7, 13, 8, 4, '#4b3b74');
  px(ctx, 10, 16, 2, 4, P.goldDark);
  px(ctx, 2, 6, 2, 4, P.purpleLight);
  px(ctx, 19, 6, 2, 4, P.purpleLight);
}

function drawBastionIcon(ctx) {
  drawAegisIcon(ctx);
  px(ctx, 1, 2, 2, 3, P.goldLight);
  px(ctx, 20, 2, 2, 3, P.goldLight);
  px(ctx, 3, 19, 3, 2, P.gold);
  px(ctx, 17, 19, 3, 2, P.gold);
  px(ctx, 10, 8, 3, 3, '#ffffff');
}

function drawLaserIcon(ctx) {
  linePx(ctx, 2, 20, 21, 4, '#7fe6ff', 3);
  linePx(ctx, 4, 19, 20, 5, '#d6fbff', 1);
  px(ctx, 2, 18, 4, 4, P.outline);
  px(ctx, 3, 19, 3, 3, '#2f5d78');
  px(ctx, 18, 2, 4, 4, '#ffffff');
  px(ctx, 5, 6, 2, 2, '#9fe8ff');
}

function drawStarfallIcon(ctx) {
  linePx(ctx, 12, 2, 12, 22, '#ffe8a3', 3);
  linePx(ctx, 3, 12, 21, 12, '#f2ca61', 2);
  linePx(ctx, 5, 5, 19, 19, '#fff4c7', 1);
  linePx(ctx, 19, 5, 5, 19, '#fff4c7', 1);
  px(ctx, 10, 10, 4, 4, '#ffffff');
  px(ctx, 11, 3, 2, 2, '#ffe8a3');
  px(ctx, 3, 11, 2, 2, '#ffe8a3');
}

function drawZoneIcon(ctx) {
  px(ctx, 4, 8, 16, 9, P.outline);
  px(ctx, 5, 9, 14, 7, '#7d2f3c');
  px(ctx, 6, 10, 12, 5, '#a94755');
  px(ctx, 8, 11, 8, 3, '#d06a72');
  px(ctx, 7, 6, 2, 3, '#5c1d29');
  px(ctx, 11, 4, 2, 4, '#5c1d29');
  px(ctx, 15, 6, 2, 3, '#5c1d29');
  px(ctx, 3, 19, 18, 2, '#3f151f');
  px(ctx, 6, 8, 2, 1, '#ffb6a8');
}

function drawBlackMireIcon(ctx) {
  px(ctx, 2, 9, 20, 8, P.outline);
  px(ctx, 3, 10, 18, 6, '#2a1639');
  px(ctx, 4, 11, 16, 4, '#4b2a63');
  px(ctx, 7, 12, 10, 2, '#7a4c99');
  px(ctx, 5, 5, 2, 5, '#1b0f27');
  px(ctx, 11, 3, 2, 6, '#1b0f27');
  px(ctx, 17, 5, 2, 5, '#1b0f27');
  px(ctx, 10, 13, 3, 1, '#b98cff');
  px(ctx, 15, 15, 2, 1, '#b98cff');
}

function drawSummonIcon(ctx) {
  px(ctx, 4, 6, 16, 12, P.outline);
  px(ctx, 5, 7, 14, 9, '#9fb8d6');
  px(ctx, 7, 4, 4, 5, '#7f9cbe');
  px(ctx, 13, 4, 4, 5, '#7f9cbe');
  px(ctx, 5, 11, 4, 4, '#d7e7f7');
  px(ctx, 15, 11, 4, 4, '#d7e7f7');
  px(ctx, 16, 13, 3, 2, '#46617f');
  px(ctx, 8, 9, 2, 2, '#c7f5ff');
  px(ctx, 14, 9, 2, 2, '#c7f5ff');
  px(ctx, 11, 14, 2, 2, '#3f5874');
  px(ctx, 10, 2, 4, 2, '#e8f6ff');
}

function drawWildHuntIcon(ctx) {
  drawSummonIcon(ctx);
  px(ctx, 2, 3, 3, 2, '#b98cff');
  px(ctx, 19, 3, 3, 2, '#b98cff');
  px(ctx, 2, 19, 3, 2, '#b98cff');
  px(ctx, 19, 19, 3, 2, '#b98cff');
  px(ctx, 10, 14, 4, 2, '#ffffff');
}

function drawRicochetIcon(ctx) {
  linePx(ctx, 3, 16, 9, 8, '#8f7ab8', 3);
  linePx(ctx, 9, 8, 14, 14, '#d4b9ff', 2);
  linePx(ctx, 14, 14, 21, 5, '#8f7ab8', 3);
  px(ctx, 8, 6, 4, 4, '#f4eaff');
  px(ctx, 13, 12, 4, 4, '#d4b9ff');
  px(ctx, 20, 3, 3, 3, '#ffffff');
  px(ctx, 4, 19, 2, 2, P.goldLight);
}

function drawChaosNeedleIcon(ctx) {
  linePx(ctx, 3, 20, 20, 3, '#d4b9ff', 2);
  linePx(ctx, 7, 16, 16, 7, '#ffffff', 1);
  px(ctx, 19, 2, 3, 3, '#ffe8a3');
  px(ctx, 2, 19, 3, 3, '#7f6bb2');
  px(ctx, 5, 5, 2, 2, '#b98cff');
  px(ctx, 18, 17, 2, 2, '#b98cff');
  px(ctx, 11, 11, 2, 2, '#f4eaff');
}

function drawIcon(name) {
  switch (name) {
    case 'icon_whip': return (ctx) => drawWhipIcon(ctx);
    case 'icon_bloodyTear': return (ctx) => drawBloodyWhipIcon(ctx);
    case 'icon_wand': return (ctx) => drawWandIcon(ctx);
    case 'icon_holyWand': return (ctx) => drawHolyWandIcon(ctx);
    case 'icon_knife': return (ctx) => drawKnifeIcon(ctx);
    case 'icon_thousandEdge': return (ctx) => drawThousandIcon(ctx);
    case 'icon_garlic': return (ctx) => drawGarlicIcon(ctx);
    case 'icon_soulEater': return (ctx) => drawSoulEaterIcon(ctx);
    case 'icon_bible': return (ctx) => drawBibleIcon(ctx);
    case 'icon_unholyVespers': return (ctx) => drawUnholyIcon(ctx);
    case 'icon_axe': return (ctx) => drawAxeIcon(ctx);
    case 'icon_deathSpiral': return (ctx) => drawDeathSpiralIcon(ctx);
    case 'icon_boomerang': return (ctx) => drawBoomerangIcon(ctx);
    case 'icon_ashenEcho': return (ctx) => drawAshenEchoIcon(ctx);
    case 'icon_chain': return (ctx) => drawChainIcon(ctx);
    case 'icon_soulStorm': return (ctx) => drawSoulStormIcon(ctx);
    case 'icon_drone': return (ctx) => drawDroneIcon(ctx);
    case 'icon_murderOfCrows': return (ctx) => drawMurderIcon(ctx);
    case 'icon_aegis': return (ctx) => drawAegisIcon(ctx);
    case 'icon_spectralBastion': return (ctx) => drawBastionIcon(ctx);
    case 'icon_laser': return (ctx) => drawLaserIcon(ctx);
    case 'icon_starfall': return (ctx) => drawStarfallIcon(ctx);
    case 'icon_zone': return (ctx) => drawZoneIcon(ctx);
    case 'icon_blackMire': return (ctx) => drawBlackMireIcon(ctx);
    case 'icon_summon': return (ctx) => drawSummonIcon(ctx);
    case 'icon_wildHunt': return (ctx) => drawWildHuntIcon(ctx);
    case 'icon_ricochet': return (ctx) => drawRicochetIcon(ctx);
    case 'icon_chaosNeedle': return (ctx) => drawChaosNeedleIcon(ctx);
    case 'icon_spinach': return (ctx) => drawLeaf(ctx);
    case 'icon_tome': return (ctx) => drawTome(ctx);
    case 'icon_bracers': return (ctx) => drawBracers(ctx);
    case 'icon_heart': return (ctx) => drawHeart(ctx);
    case 'icon_duplicator': return (ctx) => drawDuplicator(ctx);
    case 'icon_magnetPassive': return (ctx) => drawMagnetIcon(ctx);
    default: return (ctx) => drawHeart(ctx);
  }
}

// --------------------------------------------------------------------------
// Suelo procedural
// --------------------------------------------------------------------------

function mulberry32(seed) {
  let state = seed >>> 0;
  return function random() {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawStoneTile(ctx, variant) {
  const random = mulberry32(974 + variant * 313);
  px(ctx, 0, 0, 128, 128, '#15121b');

  // Losas en hileras alternas
  const rows = 4;
  for (let row = 0; row < rows; row += 1) {
    const y = row * 32;
    const offset = row % 2 === 0 ? 0 : -16;
    for (let col = -1; col < 5; col += 1) {
      const x = col * 32 + offset;
      const shade = Math.floor(random() * 16);
      px(ctx, x + 1, y + 1, 30, 30, `rgb(${28 + shade},${24 + shade},${34 + shade})`);
      px(ctx, x + 2, y + 2, 28, 2, `rgba(122,106,134,${0.07 + random() * 0.05})`);
      px(ctx, x + 2, y + 28, 28, 2, 'rgba(0,0,0,0.16)');
      px(ctx, x + 29, y + 2, 2, 28, 'rgba(0,0,0,0.15)');
    }
  }

  // Musgo y humedad
  for (let i = 0; i < 18; i += 1) {
    const x = Math.floor(random() * 124);
    const y = Math.floor(random() * 124);
    px(ctx, x, y, 1 + Math.floor(random() * 3), 1 + Math.floor(random() * 2), random() > 0.45 ? '#2c3d29' : '#24341f');
  }

  // Grietas
  for (let i = 0; i < 3; i += 1) {
    let x = 12 + Math.floor(random() * 100);
    let y = 12 + Math.floor(random() * 100);
    for (let step = 0; step < 8; step += 1) {
      px(ctx, x, y, 1, 1, '#0c0a10');
      x += random() > 0.4 ? 1 : -1;
      y += random() > 0.25 ? 1 : 0;
    }
  }

  // Detalles ambientales según variante
  if (variant === 1) {
    // Huesos
    px(ctx, 76, 58, 12, 2, '#6e6757');
    px(ctx, 72, 56, 4, 4, '#8f8470');
    px(ctx, 88, 56, 4, 4, '#8f8470');
    px(ctx, 82, 61, 2, 5, '#5f594c');
    px(ctx, 18, 89, 10, 2, '#5b5549');
    px(ctx, 22, 86, 3, 7, '#7a7160');
  } else if (variant === 2) {
    // Vela derretida y cera
    px(ctx, 48, 70, 8, 5, '#4d4639');
    px(ctx, 50, 62, 4, 9, '#a79a7e');
    px(ctx, 51, 60, 2, 3, '#d4c39b');
    px(ctx, 49, 75, 7, 2, '#756a51');
  } else if (variant === 3) {
    // Símbolo tallado
    linePx(ctx, 82, 78, 92, 92, '#211c28', 2);
    linePx(ctx, 92, 78, 82, 92, '#211c28', 2);
    px(ctx, 86, 83, 3, 4, '#3a2e43');
  }

  // Viñeta de la losa para esconder el tileado
  const edge = ctx.createRadialGradient(64, 64, 36, 64, 64, 92);
  edge.addColorStop(0, 'rgba(0,0,0,0)');
  edge.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, 128, 128);
}

// --------------------------------------------------------------------------
// Asset Store
// --------------------------------------------------------------------------

export class AssetStore {
  constructor() {
    this.sprites = new Map();
    this.iconCache = new Map();
    this.buildProcedural();
  }

  set(key, sprite) {
    this.sprites.set(key, sprite);
  }

  get(key) {
    return this.sprites.get(key) ?? this.sprites.get('icon_heart');
  }

  buildProcedural() {
    // Suelo
    for (let i = 0; i < 4; i += 1) {
      this.set(`floor_${i}`, makeSprite(128, 128, 128, (ctx) => drawStoneTile(ctx, i)));
    }

    // Personajes
    this.set('char_morgana', makeSprite(32, 44, 64, drawMorgana));
    this.set('char_arcano', makeSprite(32, 44, 64, drawArcano));
    this.set('char_kael', makeSprite(32, 44, 64, drawKael));
    this.set('char_vesper', makeSprite(32, 44, 64, drawVesper));

    // Enemigos
    this.set('enemy_bat', makeSprite(26, 20, 34, drawBat));
    this.set('enemy_zombie', makeSprite(24, 40, 46, drawZombie));
    this.set('enemy_skeleton', makeSprite(30, 40, 47, drawSkeleton));
    this.set('enemy_imp', makeSprite(23, 23, 32, drawImp));
    this.set('enemy_wraith', makeSprite(27, 39, 48, drawWraith));
    this.set('enemy_brute', makeSprite(34, 48, 58, drawBrute));
    this.set('enemy_boneKnight', makeSprite(40, 56, 72, drawBoneKnight));
    this.set('enemy_necromancer', makeSprite(38, 54, 84, drawNecromancer));
    this.set('enemy_reaper', makeSprite(44, 65, 118, drawReaper));

    // Botín
    this.set('gem_blue', makeSprite(12, 12, 16, (ctx) => drawGem(ctx, ['#214e83', '#3c8cc7', '#b4eaff'])));
    this.set('gem_green', makeSprite(12, 12, 17, (ctx) => drawGem(ctx, ['#286138', '#55a85e', '#c4f6b5'])));
    this.set('gem_red', makeSprite(12, 12, 19, (ctx) => drawGem(ctx, ['#7b1d2b', '#c5364f', '#ffb6c0'])));
    this.set('coin', makeSprite(12, 12, 17, drawCoin));
    this.set('chicken', makeSprite(18, 15, 23, drawChicken));
    this.set('magnet', makeSprite(18, 18, 24, drawMagnet));
    this.set('rosary', makeSprite(18, 19, 25, drawRosary));
    this.set('clock', makeSprite(18, 18, 24, drawClock));
    this.set('chest', makeSprite(24, 20, 27, drawChest));

    // Objetos destructibles
    this.set('prop_torch', makeSprite(16, 37, 52, drawTorch));
    this.set('prop_candelabra', makeSprite(22, 36, 56, drawCandelabra));

    // Proyectiles
    this.set('bolt_wand', makeSprite(9, 7, 15, drawWandBolt));
    this.set('bolt_holy', makeSprite(9, 9, 17, drawHolyBolt));
    this.set('bolt_knife', makeSprite(15, 6, 14, drawKnife));
    this.set('bolt_axe', makeSprite(16, 20, 34, drawAxe));
    this.set('bolt_bible', makeSprite(12, 15, 25, drawBible));
    this.set('bolt_vespers', makeSprite(20, 17, 30, drawVespers));
    this.set('bolt_knifeEvo', makeSprite(18, 8, 18, drawKnife));
    this.set('bolt_boomerang', makeSprite(24, 14, 22, drawBoomerangBolt));
    this.set('bolt_boomerangEvo', makeSprite(26, 16, 26, drawBoomerangBolt));
    this.set('drone_raven', makeSprite(20, 18, 26, drawRaven));
    this.set('drone_ravenEvo', makeSprite(24, 21, 31, drawRaven));
    this.set('bolt_aegis', makeSprite(20, 20, 26, drawAegisShield));
    this.set('bolt_aegisEvo', makeSprite(23, 23, 30, drawAegisShield));
    this.set('summon_wolf', makeSprite(22, 22, 30, drawWolfSummon));
    this.set('summon_wolfEvo', makeSprite(26, 26, 35, drawWolfSummon));
    this.set('bolt_ricochet', makeSprite(22, 14, 18, drawRicochetBolt));
    this.set('bolt_ricochetEvo', makeSprite(25, 16, 21, drawRicochetBolt));
    this.set('bolt_bone', makeSprite(9, 9, 16, drawBoneBolt));

    // Iconos de cartas / HUD
    const iconNames = [
      'icon_whip', 'icon_bloodyTear', 'icon_wand', 'icon_holyWand', 'icon_knife',
      'icon_thousandEdge', 'icon_garlic', 'icon_soulEater', 'icon_bible',
      'icon_unholyVespers', 'icon_axe', 'icon_deathSpiral', 'icon_spinach',
      'icon_tome', 'icon_bracers', 'icon_heart', 'icon_duplicator', 'icon_magnetPassive',
      'icon_boomerang', 'icon_ashenEcho', 'icon_chain', 'icon_soulStorm',
      'icon_drone', 'icon_murderOfCrows', 'icon_aegis', 'icon_spectralBastion',
      'icon_laser', 'icon_starfall', 'icon_zone', 'icon_blackMire',
      'icon_summon', 'icon_wildHunt', 'icon_ricochet', 'icon_chaosNeedle',
    ];
    for (const iconName of iconNames) {
      this.set(iconName, makeSprite(24, 24, 24, drawIcon(iconName)));
    }

    // Brillos
    this.set('glow_amber', createGlow(96, 'rgba(255,196,93,0.5)', 'rgba(180,100,30,0.18)'));
    this.set('glow_red', createGlow(112, 'rgba(255,70,100,0.34)', 'rgba(150,20,45,0.12)'));
    this.set('glow_blue', createGlow(80, 'rgba(120,220,255,0.28)', 'rgba(50,90,160,0.08)'));
  }

  /** Devuelve un data URL de icono para usarlo en el DOM. */
  iconDataURL(key) {
    if (this.iconCache.has(key)) return this.iconCache.get(key);
    const sprite = this.get(key);
    const data = sprite.canvas.toDataURL('image/png');
    this.iconCache.set(key, data);
    return data;
  }

  /**
   * Intenta cargar PNGs reales. Los archivos ausentes o los marcadores
   * transparentes no rompen nada: se mantiene el arte procedural.
   */
  async loadConfiguredSprites(definitions) {
    const loads = definitions.map(async (definition) => {
      if (!definition.path) return;
      const image = await new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = definition.path;
      });
      if (!image || image.naturalWidth <= 2 || image.naturalHeight <= 2) return;

      const { canvas, ctx } = makeCanvas(image.naturalWidth, image.naturalHeight);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(image, 0, 0);
      this.set(definition.key, createSpriteFromCanvas(canvas, definition.worldHeight ?? 64));
    });

    await Promise.allSettled(loads);
    return this;
  }
}
