'use strict';

/* ============================================================
   TAM SİQNAL — oyun məzmunu (server tərəfi, məxfi məlumatlar)
   Bütün məxfi cavablar yalnız burada saxlanılır və müştəriyə
   yalnız icazə verilən hissə göndərilir.
   ============================================================ */

const VALUES = [
  { key: 'v1', az: 'Mövqeyini bildir', en: 'Speak up' },
  { key: 'v2', az: 'Mənə güvən', en: 'Count on me' },
  { key: 'v3', az: 'Məhdudiyyətləri mübahisələndir', en: 'Be disruptive' }
];

const MISSION_KEYS = ['m1', 'm2', 'm3'];

const MISSION_TITLES = {
  m1: { az: 'İtirilmiş siqnal', en: 'The Lost Signal', value: 0, minutes: 10 },
  m2: { az: 'Şəbəkənin yenidən qurulması', en: 'Rebuilding the Network', value: 1, minutes: 12 },
  m3: { az: 'Alternativ marşrut', en: 'Alternative Route', value: 2, minutes: 13 }
};

/* ---------- MISSİYA 1 — Mövqeyini bildir / Speak up ---------- */

const M1_STATIONS = {
  A: {
    x: 7, y: 4,
    trusted: 'X',
    secret: {
      az: 'Stansiya E-nin Y kanalı etibarlıdır.',
      en: 'Station E’s Y channel is reliable.'
    },
    order: {
      az: 'Stansiya A, Stansiya E-dən əvvəl gəlir.',
      en: 'Station A comes before Station E.'
    }
  },
  B: {
    x: 9, y: 2,
    trusted: 'Y',
    secret: {
      az: 'Stansiya C-nin X kanalı etibarlıdır.',
      en: 'Station C’s X channel is reliable.'
    },
    order: {
      az: 'Stansiya B, Stansiya D-dən dərhal sonra gəlir.',
      en: 'Station B comes immediately after Station D.'
    }
  },
  C: {
    x: 6, y: 1,
    trusted: 'X',
    secret: {
      az: 'Stansiya D-nin Y kanalı etibarlıdır.',
      en: 'Station D’s Y channel is reliable.'
    },
    order: {
      az: 'Stansiya C sonuncu yerdədir.',
      en: 'Station C is in the last position.'
    }
  },
  D: {
    x: 5, y: 8,
    trusted: 'Y',
    secret: {
      az: 'Stansiya A-nın X kanalı etibarlıdır.',
      en: 'Station A’s X channel is reliable.'
    },
    order: {
      az: 'Stansiya E, Stansiya D-dən əvvəl gəlir.',
      en: 'Station E comes before Station D.'
    }
  },
  E: {
    x: 0, y: 3,
    trusted: 'Y',
    secret: {
      az: 'Stansiya B-nin Y kanalı etibarlıdır.',
      en: 'Station B’s Y channel is reliable.'
    },
    order: {
      az: 'Stansiya B, Stansiya C-dən əvvəl gəlir.',
      en: 'Station B comes before Station C.'
    }
  }
};

const M1_BY_SEAT = { 1: 'A', 2: 'B', 3: 'C', 4: 'D', 5: 'E' };
const M1_SOLUTION_ORDER = ['A', 'E', 'D', 'B', 'C'];
const M1_SOLUTION_CODE = '73826';
const M1_INITIAL_ORDER = ['B', 'E', 'A', 'D', 'C'];

/* ---------- MISSİYA 2 — Mənə güvən / Count on me ---------- */

// Hər iştirakçı NÖVBƏTİ iştirakçının modulunun açarını daşıyır.
const M2_KEYS_BY_SEAT = { 1: '2641', 2: '5830', 3: '9174', 4: '4062', 5: '7318' };

// İştirakçının öz modulunu açmaq üçün ona lazım olan açar (əvvəlki iştirakçıda olan).
function m2OwnModuleKey(seat) {
  const prev = seat === 1 ? 5 : seat - 1;
  return M2_KEYS_BY_SEAT[prev];
}

const M2_FRAGMENTS = {
  1: {
    title: { az: 'Hissə 1', en: 'Fragment 1' },
    lines: {
      az: ['A stansiyası', 'A → B istiqaməti', 'A → C istiqaməti'],
      en: ['Station A', 'A → B direction', 'A → C direction']
    }
  },
  2: {
    title: { az: 'Hissə 2', en: 'Fragment 2' },
    lines: {
      az: ['B və C stansiyaları', 'B → D, B → E', 'C → D, C → E'],
      en: ['Stations B and C', 'B → D, B → E', 'C → D, C → E']
    }
  },
  3: {
    title: { az: 'Hissə 3', en: 'Fragment 3' },
    lines: {
      az: ['D və E stansiyaları', 'D → F, D → G', 'E → F, E → G'],
      en: ['Stations D and E', 'D → F, D → G', 'E → F, E → G']
    }
  },
  4: {
    title: { az: 'Hissə 4', en: 'Fragment 4' },
    lines: {
      az: ['F və G stansiyaları', 'F → H', 'G → H'],
      en: ['Stations F and G', 'F → H', 'G → H']
    }
  },
  5: {
    title: { az: 'Hissə 5', en: 'Fragment 5' },
    lines: {
      az: ['Stansiya identifikatorları', 'A=4 · B=7 · C=8 · D=3 · E=2 · F=1 · G=6 · H=5'],
      en: ['Station identifiers', 'A=4 · B=7 · C=8 · D=3 · E=2 · F=1 · G=6 · H=5']
    }
  }
};

/* ---------- MISSİYA 3 — Məhdudiyyətləri mübahisələndir / Be disruptive ---------- */

const M3_NODES = {
  A: { id: 4, x: 50, y: 8 },
  B: { id: 7, x: 20, y: 27 },
  C: { id: 8, x: 80, y: 27 },
  D: { id: 3, x: 14, y: 52 },
  E: { id: 2, x: 86, y: 52 },
  F: { id: 1, x: 32, y: 78 },
  G: { id: 6, x: 68, y: 78 },
  H: { id: 5, x: 50, y: 96 }
};

const M3_EDGES = [
  ['A', 'B'], ['A', 'C'],
  ['B', 'D'], ['B', 'E'], ['C', 'D'], ['C', 'E'],
  ['D', 'F'], ['D', 'G'], ['E', 'F'], ['E', 'G'],
  ['F', 'H'], ['G', 'H']
];

const M3_STANDARD_ROUTE = ['A', 'B', 'D', 'G', 'H'];
const M3_SOLUTION_ROUTE = ['A', 'C', 'E', 'F', 'H'];
const M3_FINAL_CODE = '48215';

const M3_PRIVATE_INFO = {
  1: { az: 'B stansiyası hazırda əlçatan deyil.', en: 'Station B is currently unavailable.' },
  2: { az: 'D stansiyasının ötürmə qabiliyyəti kifayət etmir.', en: 'Station D’s capacity is insufficient.' },
  3: { az: 'G stansiyası bu missiya üçün əlçatan deyil.', en: 'Station G is unavailable for this mission.' },
  4: {
    az: 'Bərpa marşrutu A stansiyasından başlayaraq H stansiyasında bitməlidir.',
    en: 'The recovery route must start at Station A and end at Station H.'
  },
  5: {
    az: 'Final kodu seçilmiş beş stansiyanın rəqəm identifikatorlarının marşrut sırası ilə birləşdirilməsindən yaranır.',
    en: 'The final code is formed by concatenating the numeric identifiers of the five selected stations in route order.'
  }
};

/* ---------- Ssenarilər ---------- */

const SCENARIOS = {
  standard: {
    key: 'standard',
    name: { az: 'Standart missiya — 45 dəqiqə', en: 'Standard mission — 45 minutes' },
    durationMs: 45 * 60 * 1000
  },
  training: {
    key: 'training',
    name: { az: 'Təlim rejimi — 60 dəqiqə', en: 'Training mode — 60 minutes' },
    durationMs: 60 * 60 * 1000
  }
};

module.exports = {
  VALUES,
  MISSION_KEYS,
  MISSION_TITLES,
  M1_STATIONS,
  M1_BY_SEAT,
  M1_SOLUTION_ORDER,
  M1_SOLUTION_CODE,
  M1_INITIAL_ORDER,
  M2_KEYS_BY_SEAT,
  M2_FRAGMENTS,
  M2_OWN_KEY: m2OwnModuleKey,
  M3_NODES,
  M3_EDGES,
  M3_STANDARD_ROUTE,
  M3_SOLUTION_ROUTE,
  M3_FINAL_CODE,
  M3_PRIVATE_INFO,
  SCENARIOS
};
