// ===== DATOS: clases, objetos, monstruos =====
// Dinero: 100 cobre = 1 plata, 100 plata = 1 oro
const dinero = c => {
  const o = Math.floor(c / 10000), p = Math.floor(c / 100) % 100;
  return (o ? o + " oro " : "") + (p ? p + " plata " : "") + (c % 100 || c === 0 ? c % 100 + " cobre" : "");
};

const CLASES = {
  guardian: { nombre: "Guardián", vida: 160, atk: 12, alcance: 55, color: "#ffffff",
    armas: ["Espada del Recluta", "Hoja del Centinela", "Filo de Valdoria", "Juramento de Acero", "Aurora, la Última Muralla"] },
  stalker: { nombre: "Acechador", vida: 115, atk: 17, alcance: 55, color: "#ff5a3c",
    armas: ["Daga Mellada", "Colmillo Nocturno", "Susurro Carmesí", "Garras del Eclipse", "Beso de la Viuda"] },
  rogue: { nombre: "Arquero", vida: 110, atk: 14, alcance: 160, color: "#d9f2a0",
    armas: ["Arco de Fresno", "Arco del Cazador", "Lamento del Bosque", "Halcón de Plata", "Cuerda del Destino"] },
  mage: { nombre: "Mago", vida: 90, atk: 18, alcance: 150, color: "#5ac8ff",
    armas: ["Vara de Aprendiz", "Báculo de Escarcha", "Cetro de la Tormenta", "Ojo del Firmamento", "Báculo de Aetheria"] },
  arcanist: { nombre: "Arcanista", vida: 95, atk: 17, alcance: 140, color: "#ff9a2e",
    armas: ["Foco Agrietado", "Orbe de Brasas", "Grimorio Ígneo", "Corazón del Volcán", "Llama Primordial"] },
  healer: { nombre: "Clériga", vida: 125, atk: 11, alcance: 130, color: "#ffe66b",
    armas: ["Bastón de Novicia", "Cetro del Alba", "Luz de Serafín", "Reliquia Bendita", "Aliento Celestial"] },
  necromancer: { nombre: "Nigromante", vida: 105, atk: 15, alcance: 135, color: "#c06bff",
    armas: ["Hoz Oxidada", "Guadaña Sepulcral", "Segadora de Ánimas", "Lamento del Abismo", "Corona de Huesos"] },
  summoner: { nombre: "Invocador", vida: 115, atk: 14, alcance: 135, color: "#7dff7d",
    armas: ["Rama Susurrante", "Silbato Espiritual", "Tótem de la Manada", "Cayado Ancestral", "Voz del Mundo Verde"] }
};

const NIVELES = [1, 4, 8, 14, 20];
const PRECIO_ARMA = [250, 1400, 5500, 18000, 65000];
const PODER_ARMA = [4, 10, 19, 32, 52];
const ARMADURAS = ["Jubón de Cuero", "Cota de Malla", "Coraza del León", "Placas de Mithril", "Égida del Dragón"];
const PRECIO_ARMADURA = [300, 1600, 6000, 21000, 75000];
const VIDA_ARMADURA = [20, 55, 120, 220, 380];

// nombre, imagen, vida, daño, velocidad, xp, cobre mínimo, cantidad, centro x, centro y, tamaño
const BICHOS = [
  ["Slime", "slime_small", 30, 4, 35, 15, 4, 6, 11, 22, 40],
  ["Murciélago", "bat_small", 40, 6, 70, 22, 6, 4, 11, 30, 40],
  ["Rata", "rat_small", 50, 7, 60, 28, 8, 6, 39, 23, 40],
  ["Rata gigante", "rat_giant", 85, 10, 55, 45, 14, 3, 40, 31, 52],
  ["Lobo", "wolf", 100, 13, 75, 65, 22, 5, 22, 10, 56],
  ["Jabalí", "boar", 140, 15, 60, 85, 30, 4, 32, 9, 56],
  ["Oso", "bear", 230, 20, 50, 130, 50, 3, 22, 40, 68],
  ["Esqueleto", "skeleton", 200, 24, 55, 160, 65, 4, 32, 41, 56],
  ["Araña", "spider", 180, 27, 80, 180, 75, 4, 41, 9, 52],
  ["Gólem", "golem", 420, 34, 35, 300, 140, 3, 9, 9, 72],
  ["Slime oscuro", "dark_slime", 320, 32, 45, 260, 110, 3, 41, 41, 56],
  ["DRAGÓN", "dragon", 1600, 55, 60, 1500, 4000, 1, 9, 40, 120]
];

const TINTES = [["Original", 0, 0], ["Esmeralda", 100, 800], ["Real", 220, 2500], ["Carmesí", 310, 6000]];
const AURAS = [["Sin aura", null, 0], ["Aura de hielo", "#5ac8ff", 3000],
  ["Aura sombría", "#b45cff", 9000], ["Aura dorada", "#ffd23c", 30000]];

for (const [, sprite] of BICHOS) nombres.push("mob_" + sprite);
for (const c in CLASES) nombres.push("walk_" + c, "attack_" + c);
nombres.push("ui_kit");
