/**
 * Catálogo de armas, pasivas y evoluciones.
 *
 * Cada arma/pasiva tiene 8 niveles. Los niveles son aditivos sobre las
 * estadísticas base; al equipar una pasiva se aplican sus bonus globales.
 *
 * Evolución: el arma debe estar a nivel 8, la pasiva vinculada debe estar
 * equipada y el cofre de un jefe debe abrirse. La evolución se aplica desde
 * el sistema de cofres del juego.
 */

export const WEAPONS = [
  {
    id: 'whip',
    name: 'Látigo',
    icon: 'icon_whip',
    kind: 'Arma inicial',
    description: 'Un golpe horizontal amplio que corta la primera línea de la horda.',
    behavior: 'whip',
    base: {
      damage: 16,
      cooldown: 1.0,
      amount: 1,
      area: 1,
      speed: 0,
      pierce: 0,
      radius: 112,
      duration: 0.18,
      knockback: 46,
    },
    levels: [
      { label: 'Golpe frontal amplio.', mods: {} },
      { label: '+4 Daño · también golpea detrás', mods: { damage: 4 } },
      { label: '+5 Daño · +12% Área', mods: { damage: 5, area: 0.12 } },
      { label: '+5 Daño · -0,08 s Recarga', mods: { damage: 5, cooldown: -0.08 } },
      { label: '+6 Daño · +12% Área', mods: { damage: 6, area: 0.12 } },
      { label: '+7 Daño · -0,08 s Recarga', mods: { damage: 7, cooldown: -0.08 } },
      { label: '+8 Daño · +12% Área', mods: { damage: 8, area: 0.12 } },
      { label: '+10 Daño · +15% Área', mods: { damage: 10, area: 0.15 } },
    ],
    evolution: {
      id: 'bloodyTear',
      name: 'Lágrima de Sangre',
      icon: 'icon_bloodyTear',
      passive: 'hollowHeart',
      description: 'El látigo bebe de sus víctimas y restaura vida con cada impacto.',
      lore: 'Un pacto escrito con sangre antigua.',
      mods: { damage: 28, area: 0.2, cooldown: -0.15, radius: 22, knockback: 18 },
      tags: { lifesteal: 1.25, behindAlways: true },
    },
  },
  {
    id: 'magicWand',
    name: 'Varita Mágica',
    icon: 'icon_wand',
    kind: 'Proyectil dirigido',
    description: 'Dispara saetas mágicas hacia el enemigo más cercano.',
    behavior: 'wand',
    base: {
      damage: 10,
      cooldown: 0.85,
      amount: 1,
      area: 0.85,
      speed: 460,
      pierce: 0,
      radius: 7,
      duration: 1.5,
      knockback: 12,
    },
    levels: [
      { label: 'Persigue al enemigo más cercano.', mods: {} },
      { label: '+3 Daño', mods: { damage: 3 } },
      { label: '+3 Daño · -0,06 s Recarga', mods: { damage: 3, cooldown: -0.06 } },
      { label: '+1 Proyectil', mods: { amount: 1 } },
      { label: '+3 Daño · +80 Velocidad', mods: { damage: 3, speed: 80 } },
      { label: '+3 Daño · -0,06 s Recarga', mods: { damage: 3, cooldown: -0.06 } },
      { label: '+3 Daño · +10% Área', mods: { damage: 3, area: 0.1 } },
      { label: '+1 Proyectil · +4 Daño', mods: { amount: 1, damage: 4 } },
    ],
    evolution: {
      id: 'holyWand',
      name: 'Varita Sagrada',
      icon: 'icon_holyWand',
      passive: 'emptyTome',
      description: 'Las saetas consagradas buscan solas y atraviesan la oscuridad.',
      lore: 'La página que nunca debió ser leída.',
      mods: { damage: 16, amount: 1, cooldown: -0.16, speed: 120, pierce: 1 },
      tags: { homing: 3.2 },
    },
  },
  {
    id: 'knife',
    name: 'Cuchillo',
    icon: 'icon_knife',
    kind: 'Ráfaga direccional',
    description: 'Lanza cuchillos en la dirección en la que te mueves.',
    behavior: 'knife',
    base: {
      damage: 9,
      cooldown: 0.4,
      amount: 1,
      area: 0.8,
      speed: 550,
      pierce: 1,
      radius: 5,
      duration: 0.9,
      knockback: 8,
    },
    levels: [
      { label: 'Ráfaga rápida en tu dirección.', mods: {} },
      { label: '+2 Daño', mods: { damage: 2 } },
      { label: '+2 Daño · -0,03 s Recarga', mods: { damage: 2, cooldown: -0.03 } },
      { label: '+1 Proyectil', mods: { amount: 1 } },
      { label: '+3 Daño · +80 Velocidad', mods: { damage: 3, speed: 80 } },
      { label: '+3 Daño · -0,04 s Recarga', mods: { damage: 3, cooldown: -0.04 } },
      { label: '+3 Daño · +1 Perforación', mods: { damage: 3, pierce: 1 } },
      { label: '+1 Proyectil · +4 Daño', mods: { amount: 1, damage: 4 } },
    ],
    evolution: {
      id: 'thousandEdge',
      name: 'Mil Filos',
      icon: 'icon_thousandEdge',
      passive: 'bracers',
      description: 'Una tormenta de hojas invisibles que no se detiene ante nada.',
      lore: 'El acero recuerda cada nombre que ha borrado.',
      mods: { damage: 10, amount: 2, cooldown: -0.12, speed: 190, pierce: 24 },
      tags: { infinitePierce: true },
    },
  },
  {
    id: 'garlic',
    name: 'Ajo',
    icon: 'icon_garlic',
    kind: 'Aura constante',
    description: 'Un aura pestilente daña y empuja a todo lo que se acerca.',
    behavior: 'garlic',
    base: {
      damage: 6,
      cooldown: 0.62,
      amount: 1,
      area: 1,
      speed: 0,
      pierce: 0,
      radius: 76,
      duration: 0.22,
      knockback: 36,
    },
    levels: [
      { label: 'Aura circular a tu alrededor.', mods: {} },
      { label: '+2 Daño', mods: { damage: 2 } },
      { label: '+2 Daño · +8% Área', mods: { damage: 2, area: 0.08 } },
      { label: '+2 Daño · -0,04 s Recarga', mods: { damage: 2, cooldown: -0.04 } },
      { label: '+3 Daño · +10% Área', mods: { damage: 3, area: 0.1 } },
      { label: '+3 Daño · +10% Área', mods: { damage: 3, area: 0.1 } },
      { label: '+4 Daño · -0,05 s Recarga', mods: { damage: 4, cooldown: -0.05 } },
      { label: '+5 Daño · +15% Área', mods: { damage: 5, area: 0.15 } },
    ],
    evolution: {
      id: 'soulEater',
      name: 'Devorador de Almas',
      icon: 'icon_soulEater',
      passive: 'spinach',
      description: 'El aura consume la esencia de los caídos y te devuelve vida.',
      lore: 'El hambre que nunca nombra lo que come.',
      mods: { damage: 12, area: 0.28, cooldown: -0.1, radius: 18 },
      tags: { lifesteal: 1.0 },
    },
  },
  {
    id: 'kingBible',
    name: 'Biblia del Rey',
    icon: 'icon_bible',
    kind: 'Órbita',
    description: 'Libros espectrales orbitan a tu alrededor y trituran la horda.',
    behavior: 'bible',
    base: {
      damage: 12,
      cooldown: 2.75,
      amount: 1,
      area: 1,
      speed: 0,
      orbitSpeed: 2.3,
      pierce: 99,
      radius: 9,
      duration: 2.7,
      orbitRadius: 86,
      knockback: 15,
      hitInterval: 0.34,
    },
    levels: [
      { label: 'Un tomo orbita a tu alrededor.', mods: {} },
      { label: '+3 Daño', mods: { damage: 3 } },
      { label: '+0,3 s Duración', mods: { duration: 0.3 } },
      { label: '+0,3 Velocidad orbital', mods: { orbitSpeed: 0.3 } },
      { label: '+1 Libro', mods: { amount: 1 } },
      { label: '+3 Daño · +0,3 s Duración', mods: { damage: 3, duration: 0.3 } },
      { label: '+4 Daño · +12 Radio', mods: { damage: 4, orbitRadius: 12 } },
      { label: '+1 Libro · +0,3 s Duración', mods: { amount: 1, duration: 0.3 } },
    ],
    evolution: {
      id: 'unholyVespers',
      name: 'Vísperas Profanas',
      icon: 'icon_unholyVespers',
      passive: 'duplicator',
      description: 'Los libros no vuelven al estante: orbitan para siempre.',
      lore: 'La biblioteca que se lee a sí misma.',
      mods: { damage: 14, amount: 1, orbitSpeed: 0.8, orbitRadius: 22, duration: 9999 },
      tags: { persistent: true, hitInterval: 0.26 },
    },
  },
  {
    id: 'axe',
    name: 'Hacha',
    icon: 'icon_axe',
    kind: 'Arco parabólico',
    description: 'Un hacha pesada vuela en arco y atraviesa varias filas.',
    behavior: 'axe',
    base: {
      damage: 28,
      cooldown: 2.0,
      amount: 1,
      area: 0.9,
      speed: 280,
      pierce: 4,
      radius: 12,
      duration: 2.4,
      gravity: 690,
      lift: 430,
      knockback: 55,
    },
    levels: [
      { label: 'Lanzamiento en arco. Alto daño.', mods: {} },
      { label: '+6 Daño', mods: { damage: 6 } },
      { label: '+1 Hacha · +30 Velocidad', mods: { amount: 1, speed: 30 } },
      { label: '+6 Daño · -0,1 s Recarga', mods: { damage: 6, cooldown: -0.1 } },
      { label: '+8 Daño · +10% Área', mods: { damage: 8, area: 0.1 } },
      { label: '+1 Hacha', mods: { amount: 1 } },
      { label: '+8 Daño · +10% Área', mods: { damage: 8, area: 0.1 } },
      { label: '+10 Daño · -0,15 s Recarga', mods: { damage: 10, cooldown: -0.15 } },
    ],
    evolution: {
      id: 'deathSpiral',
      name: 'Espiral de Muerte',
      icon: 'icon_deathSpiral',
      passive: 'magnet',
      description: 'Las hachas giran en espirales imposibles y nunca pierden el filo.',
      lore: 'El hierro también puede ser atraído por la oscuridad.',
      mods: { damage: 35, amount: 1, area: 0.2, pierce: 3, speed: 60 },
      tags: { spiral: true, infinitePierce: true },
    },
  },
  {
    id: 'boomerang',
    name: 'Bumerán de Ceniza',
    icon: 'icon_boomerang',
    kind: 'Retorno perforante',
    description: 'Vuela en arco, atraviesa la horda y vuelve a tu mano para cortar de nuevo.',
    behavior: 'boomerang',
    base: {
      damage: 18,
      cooldown: 1.4,
      amount: 1,
      area: 0.95,
      speed: 390,
      pierce: 4,
      radius: 11,
      duration: 1.9,
      knockback: 24,
      returnSpeed: 560,
      maxDistance: 360,
    },
    levels: [
      { label: 'Sale, perfora y regresa.', mods: {} },
      { label: '+5 Daño', mods: { damage: 5 } },
      { label: '+1 Perforación · +40 Alcance', mods: { pierce: 1, maxDistance: 40 } },
      { label: '+5 Daño · -0,1 s Recarga', mods: { damage: 5, cooldown: -0.1 } },
      { label: '+1 Bumerán', mods: { amount: 1 } },
      { label: '+7 Daño · +60 Velocidad de retorno', mods: { damage: 7, returnSpeed: 60 } },
      { label: '+1 Perforación · +10% Área', mods: { pierce: 1, area: 0.1 } },
      { label: '+1 Bumerán · +8 Daño', mods: { amount: 1, damage: 8 } },
    ],
    evolution: {
      id: 'ashenEcho',
      name: 'Eco Devorador',
      icon: 'icon_ashenEcho',
      passive: 'bracers',
      description: 'El bumerán vuelve con el eco de cada alma que ha cortado.',
      lore: 'La ceniza recuerda la forma del filo.',
      mods: { damage: 26, amount: 1, pierce: 6, speed: 80, returnSpeed: 140, radius: 4 },
      tags: { infinitePierce: true },
    },
  },
  {
    id: 'chainLightning',
    name: 'Rayo en Cadena',
    icon: 'icon_chain',
    kind: 'Cadena dirigida',
    description: 'Un relámpago salta entre enemigos cercanos y pierde fuerza con cada salto.',
    behavior: 'chain',
    base: {
      damage: 15,
      cooldown: 1.7,
      amount: 1,
      area: 1,
      speed: 0,
      pierce: 0,
      radius: 9,
      duration: 0.35,
      knockback: 8,
      chainCount: 3,
      chainRange: 230,
      chainFalloff: 0.74,
    },
    levels: [
      { label: 'Salta entre 3 enemigos.', mods: {} },
      { label: '+4 Daño', mods: { damage: 4 } },
      { label: '+1 Salto', mods: { chainCount: 1 } },
      { label: '+4 Daño · -0,08 s Recarga', mods: { damage: 4, cooldown: -0.08 } },
      { label: '+40 Alcance de cadena', mods: { chainRange: 40 } },
      { label: '+1 Salto · +5 Daño', mods: { chainCount: 1, damage: 5 } },
      { label: '+5 Daño · -0,08 s Recarga', mods: { damage: 5, cooldown: -0.08 } },
      { label: '+1 Salto · +8 Daño', mods: { chainCount: 1, damage: 8 } },
    ],
    evolution: {
      id: 'soulStorm',
      name: 'Tormenta de Almas',
      icon: 'icon_soulStorm',
      passive: 'emptyTome',
      description: 'La cadena no termina: cada alma alcanzada arrastra a la siguiente.',
      lore: 'Un trueno que nunca deja de sonar.',
      mods: { damage: 24, chainCount: 4, chainRange: 70, cooldown: -0.2 },
      tags: { chainStorm: true },
    },
  },
  {
    id: 'drone',
    name: 'Cuervo Autómata',
    icon: 'icon_drone',
    kind: 'Compañero persistente',
    description: 'Un cuervo de relojería orbita a tu alrededor y dispara saetas por su cuenta.',
    behavior: 'drone',
    base: {
      damage: 9,
      cooldown: 2.6,
      amount: 1,
      area: 0.9,
      speed: 430,
      pierce: 0,
      radius: 8,
      duration: 8,
      knockback: 8,
      orbitRadius: 74,
      orbitSpeed: 1.9,
      fireInterval: 0.8,
    },
    levels: [
      { label: 'Un cuervo te acompaña.', mods: {} },
      { label: '+2 Daño', mods: { damage: 2 } },
      { label: '+0,8 s Duración', mods: { duration: 0.8 } },
      { label: '-0,08 s Cadencia del cuervo', mods: { fireInterval: -0.08 } },
      { label: '+1 Cuervo', mods: { amount: 1 } },
      { label: '+3 Daño · +0,8 s Duración', mods: { damage: 3, duration: 0.8 } },
      { label: '-0,08 s Cadencia · +30 Radio orbital', mods: { fireInterval: -0.08, orbitRadius: 30 } },
      { label: '+1 Cuervo · +4 Daño', mods: { amount: 1, damage: 4 } },
    ],
    evolution: {
      id: 'murderOfCrows',
      name: 'Legión de Cuervos',
      icon: 'icon_murderOfCrows',
      passive: 'duplicator',
      description: 'La bandada se multiplica y oscurece el cielo con sus saetas.',
      lore: 'No son aves. Son ideas que aprendieron a volar.',
      mods: { damage: 14, amount: 2, duration: 4, fireInterval: -0.18, orbitRadius: 18 },
      tags: { drone: true },
    },
  },
  {
    id: 'aegis',
    name: 'Escudo de Ánimas',
    icon: 'icon_aegis',
    kind: 'Órbita defensiva',
    description: 'Escudos espectrales orbitan y bloquean el avance enemigo y los proyectiles hostiles.',
    behavior: 'shield',
    base: {
      damage: 10,
      cooldown: 3.2,
      amount: 2,
      area: 1,
      speed: 0,
      pierce: 99,
      radius: 18,
      duration: 4.2,
      orbitSpeed: 1.7,
      orbitRadius: 62,
      hitInterval: 0.4,
      knockback: 44,
      damageReduction: 0.18,
    },
    levels: [
      { label: 'Dos escudos orbitan a tu alrededor.', mods: {} },
      { label: '+4 Daño', mods: { damage: 4 } },
      { label: '+0,8 s Duración', mods: { duration: 0.8 } },
      { label: '+6% Reducción de daño', mods: { damageReduction: 0.06 } },
      { label: '+1 Escudo', mods: { amount: 1 } },
      { label: '+5 Daño · +10 Radio orbital', mods: { damage: 5, orbitRadius: 10 } },
      { label: '-0,08 s Intervalo de golpe', mods: { hitInterval: -0.08 } },
      { label: '+1 Escudo · +8 Daño', mods: { amount: 1, damage: 8 } },
    ],
    evolution: {
      id: 'spectralBastion',
      name: 'Bastión Espectral',
      icon: 'icon_spectralBastion',
      passive: 'hollowHeart',
      description: 'Un muro de almas gira contigo y desvía la muerte.',
      lore: 'Los que juraron protegerte no descansan.',
      mods: { damage: 18, amount: 2, orbitRadius: 16, duration: 2, damageReduction: 0.12, hitInterval: -0.08 },
      tags: { shield: true, blockProjectiles: true },
    },
  },
  {
    id: 'laser',
    name: 'Láser de Éter',
    icon: 'icon_laser',
    kind: 'Haz continuo',
    description: 'Un haz perforante barre la horda. Tras tres descargas, el arma ventila.',
    behavior: 'laser',
    base: {
      damage: 10,
      cooldown: 2.2,
      amount: 1,
      area: 1,
      speed: 0,
      pierce: 99,
      radius: 12,
      duration: 0.4,
      beamLength: 520,
      beamWidth: 14,
      tickInterval: 0.08,
      knockback: 6,
      heatMax: 3,
    },
    levels: [
      { label: 'Haz perforante de corta duración.', mods: {} },
      { label: '+4 Daño', mods: { damage: 4 } },
      { label: '+2 Ancho de haz', mods: { beamWidth: 2 } },
      { label: '+60 Longitud', mods: { beamLength: 60 } },
      { label: '+5 Daño · -0,1 s Recarga', mods: { damage: 5, cooldown: -0.1 } },
      { label: '+2 Ancho · +0,05 s Duración', mods: { beamWidth: 2, duration: 0.05 } },
      { label: '+6 Daño · +60 Longitud', mods: { damage: 6, beamLength: 60 } },
      { label: '+8 Daño · -0,1 s Recarga', mods: { damage: 8, cooldown: -0.1 } },
    ],
    evolution: {
      id: 'starfall',
      name: 'Rayo Estelar',
      icon: 'icon_starfall',
      passive: 'spinach',
      description: 'El haz se convierte en una columna de luz que atraviesa la noche.',
      lore: 'Un fragmento de estrella aprendió a apuntar.',
      mods: { damage: 18, beamWidth: 8, beamLength: 140, tickInterval: -0.02, duration: 0.1 },
      tags: { beam: true },
    },
  },
  {
    id: 'zone',
    name: 'Estigma',
    icon: 'icon_zone',
    kind: 'Zona persistente',
    description: 'Marca el suelo con una herida ritual que corroe a todo lo que la pisa.',
    behavior: 'zone',
    base: {
      damage: 7,
      cooldown: 2.6,
      amount: 1,
      area: 1,
      speed: 0,
      pierce: 99,
      radius: 88,
      duration: 3.4,
      hitInterval: 0.45,
      knockback: 10,
    },
    levels: [
      { label: 'Abre una zona corrosiva.', mods: {} },
      { label: '+2 Daño', mods: { damage: 2 } },
      { label: '+10% Área', mods: { area: 0.1 } },
      { label: '+0,6 s Duración', mods: { duration: 0.6 } },
      { label: '+3 Daño · -0,05 s Intervalo', mods: { damage: 3, hitInterval: -0.05 } },
      { label: '+1 Zona', mods: { amount: 1 } },
      { label: '+4 Daño · +10% Área', mods: { damage: 4, area: 0.1 } },
      { label: '+0,8 s Duración · +5 Daño', mods: { duration: 0.8, damage: 5 } },
    ],
    evolution: {
      id: 'blackMire',
      name: 'Marea Negra',
      icon: 'icon_blackMire',
      passive: 'magnet',
      description: 'El estigma se extiende como una marea que no deja huella seca.',
      lore: 'La tierra recuerda cada gota derramada.',
      mods: { damage: 14, radius: 34, duration: 1.6, amount: 1, hitInterval: -0.06 },
      tags: { zone: true },
    },
  },
  {
    id: 'summon',
    name: 'Sabueso Espectral',
    icon: 'icon_summon',
    kind: 'Invocación temporal',
    description: 'Invoca un sabueso de niebla que persigue y desgarra a los enemigos.',
    behavior: 'summon',
    base: {
      damage: 16,
      cooldown: 3.4,
      amount: 1,
      area: 1,
      speed: 265,
      pierce: 99,
      radius: 13,
      duration: 5,
      hitInterval: 0.55,
      knockback: 26,
    },
    levels: [
      { label: 'Un sabueso caza por ti.', mods: {} },
      { label: '+4 Daño', mods: { damage: 4 } },
      { label: '+0,8 s Duración', mods: { duration: 0.8 } },
      { label: '+35 Velocidad', mods: { speed: 35 } },
      { label: '+1 Sabueso', mods: { amount: 1 } },
      { label: '+5 Daño · -0,08 s Intervalo', mods: { damage: 5, hitInterval: -0.08 } },
      { label: '+0,8 s Duración · +40 Velocidad', mods: { duration: 0.8, speed: 40 } },
      { label: '+1 Sabueso · +8 Daño', mods: { amount: 1, damage: 8 } },
    ],
    evolution: {
      id: 'wildHunt',
      name: 'Cacería Salvaje',
      icon: 'icon_wildHunt',
      passive: 'bracers',
      description: 'La jauría espectral rodea la horda y no suelta la presa.',
      lore: 'Los perros de la noche nunca olvidan un olor.',
      mods: { damage: 22, amount: 2, duration: 2, speed: 70, hitInterval: -0.1 },
      tags: { summon: true },
    },
  },
  {
    id: 'ricochet',
    name: 'Dardo Rebelde',
    icon: 'icon_ricochet',
    kind: 'Rebote dirigido',
    description: 'Un dardo que rebota de enemigo en enemigo buscando el siguiente blanco.',
    behavior: 'ricochet',
    base: {
      damage: 12,
      cooldown: 1.3,
      amount: 1,
      area: 0.9,
      speed: 480,
      pierce: 2,
      radius: 6,
      duration: 2.2,
      knockback: 10,
      bounces: 4,
      bounceRange: 520,
    },
    levels: [
      { label: 'Rebota hasta 4 veces.', mods: {} },
      { label: '+3 Daño', mods: { damage: 3 } },
      { label: '+1 Rebote', mods: { bounces: 1 } },
      { label: '+3 Daño · -0,05 s Recarga', mods: { damage: 3, cooldown: -0.05 } },
      { label: '+1 Perforación', mods: { pierce: 1 } },
      { label: '+1 Rebote · +4 Daño', mods: { bounces: 1, damage: 4 } },
      { label: '+4 Daño · +60 Velocidad', mods: { damage: 4, speed: 60 } },
      { label: '+1 Dardo · +6 Daño', mods: { amount: 1, damage: 6 } },
    ],
    evolution: {
      id: 'chaosNeedle',
      name: 'Aguja del Caos',
      icon: 'icon_chaosNeedle',
      passive: 'duplicator',
      description: 'Cada rebote abre una grieta y la aguja nunca elige el mismo camino.',
      lore: 'El azar también tiene punta.',
      mods: { damage: 18, amount: 1, bounces: 4, pierce: 2, speed: 80 },
      tags: { ricochet: true },
    },
  },
];

export const WEAPON_BY_ID = Object.fromEntries(WEAPONS.map((weapon) => [weapon.id, weapon]));

export const PASSIVES = [
  {
    id: 'spinach',
    name: 'Espinaca',
    icon: 'icon_spinach',
    description: 'Hierro verde para músculos pálidos. Aumenta el daño de todas las armas.',
    stat: 'might',
    unit: '%',
    levels: [
      '+10% Daño', '+10% Daño', '+10% Daño', '+10% Daño',
      '+10% Daño', '+10% Daño', '+10% Daño', '+10% Daño',
    ],
  },
  {
    id: 'emptyTome',
    name: 'Tomo Vacío',
    icon: 'icon_tome',
    description: 'Sus páginas no contienen nada, y aun así susurran. Reduce la recarga.',
    stat: 'cooldown',
    unit: '%',
    levels: [
      '-5% Recarga', '-5% Recarga', '-5% Recarga', '-5% Recarga',
      '-5% Recarga', '-5% Recarga', '-5% Recarga', '-5% Recarga',
    ],
  },
  {
    id: 'bracers',
    name: 'Brazalete',
    icon: 'icon_bracers',
    description: 'Herramientas de caza con hilos de plata. Aceleran tus proyectiles.',
    stat: 'projectileSpeed',
    unit: '%',
    levels: [
      '+10% Vel. proyectil', '+10% Vel. proyectil', '+10% Vel. proyectil', '+10% Vel. proyectil',
      '+10% Vel. proyectil', '+10% Vel. proyectil', '+10% Vel. proyectil', '+10% Vel. proyectil',
    ],
  },
  {
    id: 'hollowHeart',
    name: 'Corazón Negro',
    icon: 'icon_heart',
    description: 'Un corazón que late a destiempo. Aumenta la vida máxima.',
    stat: 'maxHp',
    unit: '',
    levels: [
      '+20 Vida máxima', '+20 Vida máxima', '+20 Vida máxima', '+20 Vida máxima',
      '+20 Vida máxima', '+20 Vida máxima', '+20 Vida máxima', '+20 Vida máxima',
    ],
  },
  {
    id: 'duplicator',
    name: 'Duplicador',
    icon: 'icon_duplicator',
    description: 'Un espejo roto que duplica lo que no debería existir. Añade proyectiles.',
    stat: 'amount',
    unit: '',
    levels: [
      '+1 Proyectil', '+1 Proyectil', '+1 Proyectil', '+1 Proyectil',
      '+1 Proyectil', '+1 Proyectil', '+1 Proyectil', '+1 Proyectil',
    ],
  },
  {
    id: 'magnet',
    name: 'Imán',
    icon: 'icon_magnetPassive',
    description: 'Atrae la experiencia derramada desde más lejos.',
    stat: 'magnet',
    unit: '%',
    levels: [
      '+30% Radio de recogida', '+30% Radio de recogida', '+30% Radio de recogida', '+30% Radio de recogida',
      '+30% Radio de recogida', '+30% Radio de recogida', '+30% Radio de recogida', '+30% Radio de recogida',
    ],
  },
];

export const PASSIVE_BY_ID = Object.fromEntries(PASSIVES.map((passive) => [passive.id, passive]));

/** Crea el objeto de arma que se guarda en la mochila. */
export function createWeaponRuntime(id, level = 1) {
  return {
    id,
    level,
    evolved: false,
    evolutionId: null,
    timer: 0.25,
    recheck: 0,
    heat: 0,
    stats: null,
  };
}

/** Crea el objeto de pasiva que se guarda en la mochila. */
export function createPassiveRuntime(id, level = 1) {
  return { id, level };
}

/**
 * Suma los bonus de todas las pasivas equipadas.
 * Los multiplicadores se aplican de forma acumulativa y legible.
 */
export function getPassiveBonuses(passives) {
  const result = {
    might: 0,
    cooldownReduction: 0,
    projectileSpeed: 0,
    maxHp: 0,
    amount: 0,
    magnet: 0,
  };

  for (let i = 0; i < passives.length; i += 1) {
    const passive = PASSIVE_BY_ID[passives[i].id];
    if (!passive) continue;
    const level = Math.max(1, Math.min(8, passives[i].level));

    if (passive.id === 'spinach') result.might += 0.1 * level;
    if (passive.id === 'emptyTome') result.cooldownReduction += 0.05 * level;
    if (passive.id === 'bracers') result.projectileSpeed += 0.1 * level;
    if (passive.id === 'hollowHeart') result.maxHp += 20 * level;
    if (passive.id === 'duplicator') result.amount += level;
    if (passive.id === 'magnet') result.magnet += 0.3 * level;
  }

  return result;
}

/**
 * Calcula las estadísticas finales de un arma.
 * @param {string} id
 * @param {number} level
 * @param {boolean} evolved
 * @param {object} playerStats multiplicadores ya calculados del jugador
 */
export function computeWeaponStats(id, level, evolved, playerStats) {
  const config = WEAPON_BY_ID[id];
  if (!config) return null;

  const stats = { ...config.base };
  const cappedLevel = Math.max(1, Math.min(8, level));

  for (let i = 1; i < cappedLevel; i += 1) {
    const mods = config.levels[i]?.mods;
    if (!mods) continue;
    for (const key in mods) {
      if (key in stats) stats[key] += mods[key];
      else stats[key] = mods[key];
    }
  }

  let tags = {};
  if (evolved && config.evolution) {
    for (const key in config.evolution.mods) {
      if (key in stats) stats[key] += config.evolution.mods[key];
      else stats[key] = config.evolution.mods[key];
    }
    tags = { ...config.evolution.tags };
  }

  const might = playerStats?.might ?? 1;
  const cooldownMultiplier = playerStats?.cooldown ?? 1;
  const areaMultiplier = playerStats?.area ?? 1;
  const projectileSpeed = playerStats?.projectileSpeed ?? 1;
  const extraAmount = playerStats?.amount ?? 0;

  stats.damage = stats.damage * might;
  stats.cooldown = Math.max(0.12, stats.cooldown * cooldownMultiplier);
  stats.area = stats.area * areaMultiplier;
  stats.speed = stats.speed * projectileSpeed;
  stats.amount = Math.round(stats.amount + extraAmount);
  stats.tags = tags;
  stats.name = evolved ? config.evolution.name : config.name;
  stats.icon = evolved ? config.evolution.icon : config.icon;

  return stats;
}

/** Reconstruye las stats cacheadas de un arma equipada. */
export function refreshWeaponStats(weapon, playerStats) {
  weapon.stats = computeWeaponStats(weapon.id, weapon.level, weapon.evolved, playerStats);
  return weapon.stats;
}

/** Devuelve el nombre visible de un arma (incluye evolución). */
export function getWeaponName(weapon) {
  const config = WEAPON_BY_ID[weapon.id];
  if (!config) return '???';
  return weapon.evolved ? config.evolution.name : config.name;
}

/** Etiqueta del próximo nivel. */
export function getWeaponNextLabel(weapon) {
  if (weapon.evolved) return 'Forma definitiva';
  const config = WEAPON_BY_ID[weapon.id];
  if (!config || weapon.level >= 8) return 'Nivel máximo';
  return config.levels[weapon.level]?.label ?? '';
}

/** Comprueba si un arma cumple los requisitos de evolución. */
export function canEvolveWeapon(weapon, passives) {
  if (!weapon || weapon.evolved || weapon.level < 8) return false;
  const config = WEAPON_BY_ID[weapon.id];
  if (!config?.evolution) return false;
  return passives.some((passive) => passive.id === config.evolution.passive);
}

/** Lista de armas listas para evolucionar con el próximo cofre. */
export function getEvolvableWeapons(weapons, passives) {
  return weapons.filter((weapon) => canEvolveWeapon(weapon, passives));
}

/** Aplica la evolución a un arma y devuelve el objeto de configuración. */
export function evolveWeapon(weapon, playerStats) {
  const config = WEAPON_BY_ID[weapon.id];
  if (!config?.evolution) return null;
  weapon.evolved = true;
  weapon.evolutionId = config.evolution.id;
  refreshWeaponStats(weapon, playerStats);
  return config.evolution;
}

/** Icono de UI para un arma, incluyendo su evolución. */
export function getWeaponIcon(weapon) {
  const config = WEAPON_BY_ID[weapon.id];
  if (!config) return 'icon_whip';
  return weapon.evolved ? config.evolution.icon : config.icon;
}

/** Icono de UI para una pasiva. */
export function getPassiveIcon(id) {
  return PASSIVE_BY_ID[id]?.icon ?? 'icon_spinach';
}

/** Texto de la pasiva en el formato "+10% Daño". */
export function getPassiveLevelLabel(id, level) {
  const passive = PASSIVE_BY_ID[id];
  if (!passive) return '';
  return passive.levels[Math.max(0, Math.min(7, level - 1))];
}
