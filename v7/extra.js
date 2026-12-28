// ===== V7: mundo abierto, guaridas con jefe y el volcán del dragón =====
const NIVEL_VOLCAN = 10; // para el juego final, cambia este número a 50

const SPRITES7 = ["mob_chimera", "mob_eagle", "mob_vampire_bat"];
nombres.push(...SPRITES7);
SPRITES7.forEach(n => cargar(n));

// ---------- Caminos (siempre los mismos) ----------
function camino(x1, y1, x2, y2) {
  const pasos = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
  for (let i = 0; i <= pasos; i++) {
    const x = Math.round(x1 + (x2 - x1) * i / pasos), y = Math.round(y1 + (y2 - y1) * i / pasos);
    for (let dx = 0; dx < 2; dx++)
      for (let dy = 0; dy < 2; dy++) caminos.add((x + dx) + "," + (y + dy));
  }
}
camino(45, 25, 160, 25);   // al este: la nieve
camino(25, 45, 25, 160);   // al sur: el pantano
camino(45, 45, 100, 100);  // al centro
camino(100, 100, 175, 175); // al volcán
camino(100, 25, 100, 100);
camino(25, 100, 100, 100);

// ---------- Lugares con jefe: entrada en el mapa (x, y) ----------
const GUARIDAS = [
  { nombre: "Nido de la Quimera", x: 160, y: 25, nivel: 5, w: 22, h: 18,
    jefe: ["QUIMERA", "chimera", 4000, 55, 65, 3500, 15000, 110] },
  { nombre: "Cumbre del Águila", x: 25, y: 160, nivel: 7, w: 22, h: 18,
    jefe: ["ÁGUILA REAL", "eagle", 4500, 60, 100, 4200, 18000, 100] },
  { nombre: "Cripta del Vampiro", x: 100, y: 100, nivel: 8, w: 22, h: 18,
    jefe: ["SEÑOR VAMPIRO", "vampire_bat", 5500, 65, 90, 5000, 22000, 104] },
  { nombre: "Volcán del Dragón", x: 176, y: 176, nivel: NIVEL_VOLCAN, w: 34, h: 28, volcan: true,
    jefe: ["DRAGÓN ANCESTRAL", "dragon", 9000, 80, 122, 12000, 80000, 140] }
];

// Deja libre cada entrada y coloca la cueva
function despejar(cx, cy, r) {
  for (let i = objetos.length - 1; i >= 0; i--) {
    const o = objetos[i];
    if (o.tipo !== "arbol") continue;
    const x = Math.floor(o.px / T), y = o.y / T - 1;
    if (Math.abs(x - cx) <= r && Math.abs(y - cy) <= r) { objetos.splice(i, 1); solidos.delete(x + "," + y); }
  }
}
for (let i = objetos.length - 1; i >= 0; i--) {
  const o = objetos[i];
  if (o.tipo !== "arbol") continue;
  const x = Math.floor(o.px / T), y = o.y / T - 1;
  if (caminos.has(x + "," + y)) { objetos.splice(i, 1); solidos.delete(x + "," + y); }
}
for (const g of GUARIDAS) {
  despejar(g.x, g.y, 4);
  for (let x = g.x - 2; x < g.x + 2; x++)
    for (let y = g.y - 4; y < g.y - 1; y++) bloquear(x, y);
  objetos.push({ tipo: "casa", entrada: true, px: (g.x - 2) * T, py: (g.y - 4) * T, y: g.y * T });
}

// ---------- Criaturas repartidas por el mundo ----------
const MANADAS = [ // imagen en BICHOS, centro x, centro y, cuántos
  ["wolf", 70, 18, 7], ["boar", 90, 35, 6], ["bear", 125, 18, 5], ["golem", 145, 33, 4],
  ["bat_small", 18, 70, 7], ["rat_giant", 35, 90, 6], ["spider", 18, 120, 7], ["dark_slime", 35, 140, 6],
  ["skeleton", 70, 80, 7], ["bear", 110, 75, 5], ["wolf", 60, 110, 7], ["skeleton", 125, 115, 8],
  ["golem", 145, 155, 6], ["dark_slime", 160, 135, 6], ["spider", 135, 170, 6]
];
const crearBase = crearMonstruos;
crearMonstruos = () => {
  crearBase();
  const dragonViejo = monstruos.findIndex(m => m.sprite === "dragon");
  if (dragonViejo >= 0) monstruos.splice(dragonViejo, 1);
  for (const [sprite, cx, cy, n] of MANADAS) {
    const [nombre, , vida, dano, vel, xp, cobre, , , , tam] = BICHOS.find(b => b[1] === sprite);
    for (let i = 0, k = 0; i < n && k < 200; k++) {
      const x = cx + Math.random() * 12 - 6, y = cy + Math.random() * 12 - 6;
      if (!libre(x * T, y * T)) continue;
      bicho(nombre, sprite, vida, dano, vel, xp, cobre, tam, x, y);
      i++;
    }
  }
};
SUELTA.chimera = SUELTA.eagle = SUELTA.vampire_bat = 15;

// ---------- Entrar y salir de una guarida ----------
let guarida = null, original = null;
function entrarGuarida(g) {
  original = { rocas: [...rocas], w: CUEVA.w, h: CUEVA.h, sx: SALIDA.x, sy: SALIDA.y, px: PORTAL.x };
  fuera = { bichos: monstruos.splice(0), objetos: objetos.splice(0), solidos: [...solidos] };
  CUEVA.w = g.w; CUEVA.h = g.h;
  SALIDA.x = g.w / 2 * T; SALIDA.y = (g.h - 2) * T;
  PORTAL.x = -999;
  rocas.clear();
  solidos.clear();
  for (let x = 0; x < g.w; x++)
    for (let y = 0; y < g.h; y++)
      if (x === 0 || y === 0 || x === g.w - 1 || y === g.h - 1) { rocas.add(x + "," + y); bloquear(x, y); }
  const [nombre, sprite, vida, dano, vel, xp, cobre, tam] = g.jefe;
  bicho(nombre, sprite, vida, dano, vel, xp, cobre, tam, g.w / 2, 6);
  guarida = g;
  enCueva = true;
  yo.x = SALIDA.x; yo.y = SALIDA.y - 20;
  balas.length = textos.length = efectos.length = zonas.length = 0;
  sonido(200, 50, 0.8, "sawtooth");
}
const salir7 = salir;
salir = mover => {
  const g = guarida;
  salir7(mover);
  if (!g) return;
  rocas.clear();
  original.rocas.forEach(r => rocas.add(r));
  CUEVA.w = original.w; CUEVA.h = original.h;
  SALIDA.x = original.sx; SALIDA.y = original.sy;
  PORTAL.x = original.px;
  guarida = null;
  zonas.length = 0;
  if (mover) { yo.x = g.x * T; yo.y = g.y * T + 10; }
};

const hud7 = pintarHud;
pintarHud = seguro => {
  hud7(seguro);
  const b = $("hablar");
  if (guarida) { $("msg").textContent = guarida.nombre; return; }
  if (enCueva) return;
  const g = GUARIDAS.find(g => Math.hypot(yo.x - g.x * T, yo.y - g.y * T) < 60);
  if (!g) return;
  b.style.display = "block";
  b.textContent = yo.nivel >= g.nivel ? "⚔️ Entrar" : "🔒 Nivel " + g.nivel;
  b.onclick = () => { if (yo.nivel >= g.nivel) entrarGuarida(g); };
  $("msg").textContent = g.nombre;
};

// El dragón te persigue por todo el volcán: su "casa" eres tú
const actualizar7 = actualizar;
actualizar = dt => {
  if (guarida && guarida.volcan)
    for (const m of monstruos) {
      m.casaX = m.muerto ? guarida.w / 2 * T : yo.x;
      m.casaY = m.muerto ? 6 * T : yo.y;
    }
  actualizar7(dt);
};

// ---------- Suelo: volcán y regiones de distinto color ----------
const suelo7 = dibujarSuelo;
dibujarSuelo = (camX, camY, vw, vh) => {
  suelo7(camX, camY, vw, vh);
  if (guarida && guarida.volcan && img.cueva) {
    for (let x = 0; x < CUEVA.w; x++)
      for (let y = 0; y < CUEVA.h; y++) {
        const pared = rocas.has(x + "," + y);
        ctx.drawImage(img.cueva, Math.floor(azar(x, y) * 4) * 128 + 5, (pared ? 3 : 0) * 128 + 5, 118, 118,
          x * T, y * T, T + 0.5, T + 0.5);
      }
    ctx.fillStyle = "rgba(160,30,0,.22)";
    ctx.fillRect(0, 0, CUEVA.w * T, CUEVA.h * T);
    ctx.fillStyle = "#e8c36a";
    ctx.fillRect(SALIDA.x - 14, SALIDA.y + 8, 28, 5);
  }
  if (enCueva) return;
  const regiones = [["rgba(235,245,255,.55)", 110, 0, 90, 70], ["rgba(40,70,30,.4)", 0, 110, 70, 90],
    ["rgba(120,40,10,.45)", 125, 125, 75, 75], ["rgba(215,170,80,.4)", 130, 75, 70, 45]];
  for (const [color, x, y, w, h] of regiones) {
    ctx.fillStyle = color;
    ctx.fillRect(x * T, y * T, w * T, h * T);
  }
};

// Solo se dibuja lo que está cerca, para que el teléfono no se trabe
const dibujar7 = dibujar;
dibujar = () => {
  const todos = objetos.splice(0);
  for (const o of todos) {
    const x = o.px !== undefined ? o.px : o.p.x * T;
    if (Math.abs(x - yo.x) < 500 && Math.abs(o.y - yo.y) < 700) objetos.push(o);
  }
  dibujar7();
  objetos.length = 0;
  for (const o of todos) objetos.push(o);
  if (enCueva) return;
  ctx.setTransform(1, 0, 0, 1, canvas.width - 88, 112);
  for (const g of GUARIDAS) {
    ctx.fillStyle = g.volcan ? "#ff8c1a" : "#c9f";
    ctx.fillRect(g.x * 0.4 - 2, g.y * 0.4 - 2, 5, 5);
  }
};
