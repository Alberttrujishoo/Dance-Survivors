/**
 * Catálogo de personajes jugables.
 *
 * Para añadir un personaje nuevo basta con agregar otro objeto a este array.
 * Si `spritePath` no existe (o el PNG es un marcador transparente), el motor
 * dibuja automáticamente un sprite pixel-art procedural para ese personaje.
 *
 * Modificadores:
 * - maxHp: vida inicial (número absoluto)
 * - moveSpeed: velocidad base en px/s (número absoluto)
 * - might: multiplicador de daño
 * - area: multiplicador de tamaño de las áreas
 * - cooldown: multiplicador de espera entre ataques (menor = más rápido)
 * - amount: proyectiles/impactos extra
 * - magnet: multiplicador del radio de recogida
 * - growth: multiplicador de experiencia obtenida
 */
export const CHARACTERS = [
  {
    id: 'morgana',
    name: 'Morgana',
    title: 'La Azotadora',
    description: 'Una cazadora de sangre noble que convierte cada golpe en una sentencia. Resistente y brutal.',
    spritePath: 'assets/sprites/morgana.png',
    portraitTint: 'rgba(137, 51, 90, 0.36)',
    startingWeapon: 'whip',
    stats: {
      maxHp: 125,
      moveSpeed: 104,
      might: 1.08,
      area: 1.02,
      cooldown: 1.0,
      amount: 0,
      magnet: 1.0,
      growth: 1.0,
    },
    statBars: {
      Vida: 0.82,
      Poder: 0.88,
      Velocidad: 0.55,
      Suerte: 0.6,
    },
  },
  {
    id: 'arcano',
    name: 'Arcano',
    title: 'El Último Lector',
    description: 'Expulsado de la orden por leer libros que respondían. Su magia busca siempre el corazón más cercano.',
    spritePath: 'assets/sprites/arcano.png',
    portraitTint: 'rgba(62, 104, 158, 0.42)',
    startingWeapon: 'magicWand',
    stats: {
      maxHp: 104,
      moveSpeed: 101,
      might: 0.96,
      area: 1.1,
      cooldown: 0.9,
      amount: 0,
      magnet: 1.1,
      growth: 1.12,
    },
    statBars: {
      Vida: 0.45,
      Poder: 0.66,
      Velocidad: 0.52,
      Suerte: 0.92,
    },
  },
  {
    id: 'kael',
    name: 'Kael',
    title: 'Sombra del Camino',
    description: 'Nadie recuerda su rostro; solo el brillo de sus cuchillos. Rápido, frágil y siempre un paso por delante.',
    spritePath: 'assets/sprites/kael.png',
    portraitTint: 'rgba(50, 122, 96, 0.36)',
    startingWeapon: 'knife',
    stats: {
      maxHp: 112,
      moveSpeed: 118,
      might: 0.96,
      area: 0.96,
      cooldown: 1.03,
      amount: 0,
      magnet: 0.95,
      growth: 1.05,
    },
    statBars: {
      Vida: 0.58,
      Poder: 0.62,
      Velocidad: 0.95,
      Suerte: 0.72,
    },
  },
  {
    id: 'vesper',
    name: 'Vesper',
    title: 'La Coreógrafa',
    description: 'Dirige la horda como una orquesta desafinada. Su batuta convierte cada chispa en un relámpago.',
    spritePath: 'assets/sprites/vesper.png',
    portraitTint: 'rgba(92, 62, 146, 0.42)',
    startingWeapon: 'chainLightning',
    stats: {
      maxHp: 100,
      moveSpeed: 108,
      might: 0.98,
      area: 1.14,
      cooldown: 0.94,
      amount: 0,
      magnet: 1.08,
      growth: 1.08,
    },
    statBars: {
      Vida: 0.44,
      Poder: 0.74,
      Velocidad: 0.66,
      Suerte: 0.86,
    },
  },
];

/** Devuelve un personaje por id, o el primero si no existe. */
export function getCharacter(id) {
  return CHARACTERS.find((character) => character.id === id) ?? CHARACTERS[0];
}
