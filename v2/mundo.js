// ===== MUNDO: imágenes, mapa y pueblo =====
const T = 32, W = 50, H = 50;
const canvas = document.getElementById("c"), ctx = canvas.getContext("2d");
const img = {};
const nombres = ["tiles_grass", "tiles_path", "tiles_wall", "tiles_roof", "tiles_nature",
  "walk_guardian", "mob_slime_small", "mob_rat_small", "mob_wolf",
  "npc_blacksmith", "npc_merchant", "npc_healer", "npc_alchemist"];

function cargar(n) {
  return new Promise((ok, mal) => {
    const i = new Image();
    i.onload = () => { img[n] = i; ok(); };
    i.onerror = () => mal(n);
    i.src = "../assets/" + n + ".png";
  });
}

const azar = (x, y) => Math.abs(Math.sin(x * 127.1 + y * 311.7) * 43758.5453) % 1;
const solidos = new Set(), objetos = [], caminos = new Set();
const bloquear = (x, y) => solidos.add(x + "," + y);
const enPueblo = (x, y) => x >= 16 && x <= 34 && y >= 17 && y <= 33;

// caminos en cruz
for (let i = 4; i < 46; i++) {
  caminos.add(i + ",25"); caminos.add(i + ",26");
  caminos.add("25," + i); caminos.add("26," + i);
}

// casas: x, y, color del techo (0 rojo, 1 azul, 2 verde, 3 morado)
const casas = [[18, 19, 0], [29, 19, 1], [18, 28, 2], [29, 28, 3]];
for (const [x, y, color] of casas) {
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) bloquear(x + i, y + j);
  objetos.push({ tipo: "casa", px: x * T, py: y * T, y: (y + 3) * T, color });
}

const npcs = [
  { n: "npc_blacksmith", nombre: "Herrero", x: 20, y: 23, texto: "Pronto forjaré armas para ti." },
  { n: "npc_merchant", nombre: "Mercader", x: 31, y: 23, texto: "Pronto abriré mi tienda." },
  { n: "npc_healer", nombre: "Sanadora", x: 23, y: 28, texto: "Que la luz te sane." },
  { n: "npc_alchemist", nombre: "Alquimista", x: 28, y: 28, texto: "Estoy preparando pociones." }
];
for (const p of npcs) {
  bloquear(p.x, p.y);
  objetos.push({ tipo: "npc", p, y: (p.y + 1) * T });
}

// árboles, rocas y borde del mapa
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const borde = x === 0 || y === 0 || x === W - 1 || y === H - 1;
  if (!borde && (enPueblo(x, y) || caminos.has(x + "," + y) || azar(x, y) > 0.07)) continue;
  const tipos = [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1], [1, 3]];
  const t = borde ? [0, 1] : tipos[Math.floor(azar(y, x) * tipos.length)];
  objetos.push({ tipo: "arbol", px: x * T + T / 2, y: (y + 1) * T, c: t[0], f: t[1] });
  bloquear(x, y);
}

const libre = (x, y) => [[-8, -6], [8, -6], [-8, 4], [8, 4]].every(
  ([dx, dy]) => !solidos.has(Math.floor((x + dx) / T) + "," + Math.floor((y + dy) / T)));

function dibujarSuelo(camX, camY, vw, vh) {
  const x0 = Math.max(0, Math.floor(camX / T)), x1 = Math.min(W, Math.ceil((camX + vw) / T));
  const y0 = Math.max(0, Math.floor(camY / T)), y1 = Math.min(H, Math.ceil((camY + vh) / T));
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    if (caminos.has(x + "," + y)) {
      ctx.drawImage(img.tiles_path, 6, 15, 24, 12, x * T, y * T, T + 0.5, T + 0.5);
    } else {
      const col = Math.floor(azar(x + 9, y + 3) * 6);
      ctx.drawImage(img.tiles_grass, col * 32 + 8, 32, 17, 20, x * T, y * T, T + 0.5, T + 0.5);
    }
  }
}

function dibujarCasa(o) {
  const techoY = [3, 66, 130, 194][o.color];
  for (let i = 0; i < 4; i++) {
    for (let j = 1; j < 3; j++)
      ctx.drawImage(img.tiles_wall, 5, 4, 33, 23, o.px + i * T, o.py + j * T, T, T);
    ctx.drawImage(img.tiles_roof, 4, techoY + 1, 34, 23, o.px + i * T, o.py - 6, T, T + 8);
  }
  ctx.fillStyle = "#4a2c17";
  ctx.fillRect(o.px + 52, o.py + 68, 24, 28);
  ctx.fillStyle = "#e8b84a";
  ctx.fillRect(o.px + 70, o.py + 82, 3, 3);
}
