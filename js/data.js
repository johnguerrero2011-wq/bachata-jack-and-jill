const CONFIG = {
  NOTE_SPEED: 1.6,      // segundos que tarda la nota en llegar al centro del botón (1.6s exactos)
  SPAWN: 650,           // ms entre apariciones de notas (compás bachata - 650ms)
  PERFECT: 130,         // ms de tolerancia para ¡PERFECTO!
  GOOD: 260,            // ms de tolerancia para ¡BIEN!
  PTS_P: 100,
  PTS_G: 50,
  DQ_INC: 8,
  DUR: 60000            // 60 segundos completos de baile
};

const LEADERS = [
  { 
    id: 'airam', 
    name: 'Airam', 
    image: 'images/Concursante/Lideres/Airam.jfif', 
    c: '#00e5ff',
    skinTone: '#f5d6c6',
    hairStyle: 'fade',
    hairColor: '#1a1a1a',
    shirtColor: '#00e5ff',
    pantsColor: '#101820',
    details: 'Barba corta y camisa entallada azul neón'
  },
  { 
    id: 'jean', 
    name: 'Jean', 
    image: 'images/Concursante/Lideres/Jean.jfif', 
    c: '#ff0077',
    skinTone: '#eac0a0',
    hairStyle: 'pompadour',
    hairColor: '#4a2511',
    shirtColor: '#ff0077',
    pantsColor: '#18101a',
    details: 'Tupé elegante y camisa fucsia con botones'
  },
  { 
    id: 'jony', 
    name: 'Jony', 
    image: 'images/Concursante/Lideres/Jony.jfif', 
    c: '#ffe600',
    skinTone: '#f8d2bc',
    hairStyle: 'undercut',
    hairColor: '#221100',
    shirtColor: '#ffe600',
    pantsColor: '#14141c',
    details: 'Estilo moderno con camisa amarilla brillante'
  },
  { 
    id: 'vitor', 
    name: 'Vitor', 
    image: 'images/Concursante/Lideres/Vitor.jfif', 
    c: '#ff6600',
    skinTone: '#dfb195',
    hairStyle: 'textured_crop',
    hairColor: '#111111',
    shirtColor: '#ff6600',
    pantsColor: '#101015',
    details: 'Corte texturizado y camisa naranja tropical'
  }
];

const FOLLOWERS = [
  { 
    id: 'bea', 
    name: 'Bea', 
    image: 'images/Concursante/Followers/Bea.jfif', 
    c: '#00e5ff',
    skinTone: '#f2cdbc',
    hairStyle: 'high_ponytail',
    hairColor: '#1a1005',
    dressColor: '#00e5ff',
    accentColor: '#ffffff',
    details: 'Coleta alta dinámica y vestido azul cian con brillo'
  },
  { 
    id: 'nely', 
    name: 'Nely', 
    image: 'images/Concursante/Followers/Nely.jfif', 
    c: '#ff6600',
    skinTone: '#ebb99e',
    hairStyle: 'curls_updo',
    hairColor: '#1f1208',
    dressColor: '#ff6600',
    accentColor: '#ffe600',
    details: 'Recogido rizado y vestido naranja vibrante con vuelo'
  },
  { 
    id: 'noe', 
    name: 'Noe', 
    image: 'images/Concursante/Followers/Noe.jfif', 
    c: '#ffe600',
    skinTone: '#f5d6c6',
    hairStyle: 'bob_cut',
    hairColor: '#522e0e',
    dressColor: '#ffe600',
    accentColor: '#ff0077',
    details: 'Media melena elegante y vestido amarillo brillante'
  },
  { 
    id: 'paula', 
    name: 'Paula', 
    image: 'images/Concursante/Followers/Paula.jfif', 
    c: '#ff0077',
    skinTone: '#f5d6c6',
    hairStyle: 'wavy_long',
    hairColor: '#2b1406',
    dressColor: '#ff0077',
    accentColor: '#ffffff',
    details: 'Melena larga ondulada y vestido rosa fucsia con pliegues'
  }
];

const SCENARIOS = [
  { id: 'juanito', name: 'Juanito + Copas', image: 'images/Escenarios/Juanito+copas.jfif' },
  { id: 'bambu', name: 'Terraza Bambú', image: 'images/Escenarios/Bambu.jfif' }
];

const KM = {
  'Digit1': 'l', 'Numpad1': 'l',
  'Digit2': 'u', 'Numpad2': 'u',
  'Digit3': 'd', 'Numpad3': 'd',
  'Digit4': 'r', 'Numpad4': 'r',
  'ArrowLeft': 'l', 'ArrowUp': 'u', 'ArrowDown': 'd', 'ArrowRight': 'r',
  'KeyA': 'l', 'KeyW': 'u', 'KeyS': 'd', 'KeyD': 'r',
  'Space': 'r'
};

const LANE_MAP = { l: 0, u: 1, d: 2, r: 3 };

const LANE_CONFIG = {
  l: { symbol: '1', color: '#00e5ff', name: '1 Azul', dir: 'l', lane: 0 },
  u: { symbol: '2', color: '#ff0077', name: '2 Rosa', dir: 'u', lane: 1 },
  d: { symbol: '3', color: '#ffe600', name: '3 Amarillo', dir: 'd', lane: 2 },
  r: { symbol: '4', color: '#ff6600', name: '4 Naranja', dir: 'r', lane: 3 }
};


