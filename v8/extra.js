// ===== V8: mapa por imagen, Abismo, Cielo y jefes peligrosos =====

// ---------- El mapa sale de assets/mapa.png (1 punto = 1 casilla) ----------
const TIPOS = { pasto: [92,170,70], bosque: [35,105,50], camino: [160,160,160], agua: [50,110,220],
  monte: [90,60,40], lava: [230,60,20], nieve: [230,238,245], arena: [220,190,110],
  pantano: [80,100,60], ceniza: [120,85,80], puente: [190,140,80] };
const terreno = [];
const MUROS_MAPA = ["agua", "monte", "lava"];
const tipoEn = (x, y) => terreno[y * W + x];

function leerMapa() {
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  g.imageSmoothingEnabled = false;
  g.drawImage(img.mapa, 0, 0, W, H);
  const p = g.getImageData(0, 0, W, H).data;
  for (let i = 0; i < W * H; i++) {
    let mejor = "pasto", dist = 1e9;
    for (const [nombre, [r, v, a]] of Object.entries(TIPOS)) {
      const d = (p[i*4] - r) ** 2 + (p[i*4+1] - v) ** 2 + (p[i*4+2] - a) ** 2;
      if (d < dist) { dist = d; mejor = nombre; }
    }
    terreno[i] = mejor;
  }
}

// ---------- Portales a las otras capas ----------
const ABISMO = { nombre: "Grieta del Abismo", x: 165, y: 150, nivel: 6, w: 60, h: 56, capa: "abismo",
  jefe: ["TITÁN DE LAVA", "titan", 22000, 90, 75, 15000, 90000, 170] };
const CIELO = { nombre: "Teletransporte al Cielo", x: 33, y: 31, nivel: 10, w: 60, h: 56, capa: "cielo",
  jefe: ["DRAGÓN CELESTIAL", "drag_hielo", 28000, 100, 110, 22000, 150000, 160] };
GUARIDAS.push(ABISMO, CIELO);

function aplicarMapa() {
  leerMapa();
  const libres = [...GUARIDAS.map(g => [g.x, g.y]), [30, 47]];
  const cerca = (x, y) => libres.some(([a, b]) => Math.abs(x - a) <= 3 && Math.abs(y - b) <= 3);
  caminos.clear();
  for (let i = 4; i < 46; i++)
    for (const k of [i + ",25", i + ",26", "25," + i, "26," + i])
      if (enPueblo(+k.split(",")[0], +k.split(",")[1])) caminos.add(k);
  // quita los árboles que estorban
  const conArbol = new Set();
  for (let i = objetos.length - 1; i >= 0; i--) {
    const o = objetos[i];
    if (o.tipo !== "arbol") continue;
    const x = Math.floor(o.px / T), y = o.y / T - 1;
    if (x === 0 || y === 0 || x === W - 1 || y === H - 1) continue;
    const t = tipoEn(x, y);
    if (MUROS_MAPA.includes(t) || ["camino", "puente", "arena"].includes(t) || cerca(x, y)) {
      objetos.splice(i, 1); solidos.delete(x + "," + y);
    } else {
      conArbol.add(x + "," + y);
      if (t === "ceniza") { o.c = 3; o.f = 1; }
      if (t === "nieve") { o.c = 1; o.f = 1; }
    }
  }
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      if (x >= 15 && x <= 35 && y >= 16 && y <= 34) continue;
      const t = tipoEn(x, y), k = x + "," + y;
      if (t === "camino" || t === "puente") caminos.add(k);
      if (cerca(x, y)) continue;
      if (MUROS_MAPA.includes(t)) bloquear(x, y);
      else if (t === "bosque" && !conArbol.has(k) && azar(x + 3, y + 7) < 0.14) {
        objetos.push({ tipo: "arbol", px: x * T + T / 2, y: (y + 1) * T, c: azar(y, x) < 0.5 ? 0 : 1, f: azar(y, x) < 0.5 ? 0 : 1 });
        bloquear(x, y);
      }
    }
}

// ---------- Monstruos nuevos, cada uno con su imagen ----------
const ARTE8 = ["drag_hielo", "drag_sombra", "drag_hueso", "harpia", "fenix", "salamandra", "bat_fuego",
  "titan", "demonio", "gusano"].map(n => "mob_" + n);
nombres.push(...ARTE8);
ARTE8.forEach(n => cargar(n));
Object.assign(SUELTA, { drag_hielo: 10, drag_sombra: 10, drag_hueso: 6, harpia: 1, fenix: 14, salamandra: 7,
  bat_fuego: 1, titan: 14, demonio: 14, gusano: 7 });

// ---------- Cada zona tiene sus propios monstruos ----------
const stats = nombre => BICHOS.find(b => b[1] === nombre);
function manada(sprite, fuerza, donde, cuantos) {
  const [nombre, , vida, dano, vel, xp, cobre, , , , tam] = stats(sprite);
  for (let i = 0, k = 0; i < cuantos && k < 4000; k++) {
    const x = 2 + Math.floor(Math.random() * (W - 4)), y = 2 + Math.floor(Math.random() * (H - 4));
    if (!donde(x, y) || !libre(x * T + 16, y * T + 16)) continue;
    bicho(nombre, sprite, Math.round(vida * fuerza), Math.round(dano * fuerza), vel,
      Math.round(xp * fuerza), Math.round(cobre * fuerza), tam, x + 0.5, y + 0.5);
    i++;
  }
}
const lejosPueblo = (x, y) => Math.hypot(x - 25, y - 25) > 13 && GUARIDAS.every(g => Math.hypot(x - g.x, y - g.y) > 7);
const zona = (tipo, filtro) => (x, y) => lejosPueblo(x, y) && tipoEn(x, y) === tipo && (!filtro || filtro(x, y));

function poblar() {
  monstruos.length = 0;
  const pradera = zona("pasto", (x, y) => x < 70 && y < 60);
  const campo = zona("pasto", (x, y) => x >= 70 || y >= 60);
  for (const s of ["slime_small", "rat_small"]) manada(s, 1, pradera, 12);
  manada("bat_small", 1, pradera, 8);
  manada("rat_giant", 1, pradera, 6);
  for (const s of ["wolf", "boar", "bear", "spider"]) manada(s, 1, zona("bosque"), 9);
  manada("wolf", 1.2, campo, 10); manada("boar", 1.2, campo, 8); manada("skeleton", 1.2, campo, 8);
  for (const s of ["hongo", "dark_slime", "espectro"]) manada(s, 1.2, zona("pantano"), 9);
  for (const s of ["skeleton", "golem", "spider"]) manada(s, 1.6, zona("arena"), 8);
  for (const s of ["bear", "espectro", "golem"]) manada(s, 2, zona("nieve"), 8);
  for (const s of ["golem_lava", "dark_slime", "skeleton"]) manada(s, 2.3, zona("ceniza"), 8);
}

const crear8 = crearMonstruos;
let mapaListo = false;
crearMonstruos = () => {
  crear8();
  if (!mapaListo) { aplicarMapa(); mapaListo = true; }
  poblar();
};

// ---------- Capas: Abismo (lava) y Cielo (islas) ----------
const suelos = new Map(); // "x,y" -> "lava" o "vacio"
function nuevo(nombre, sprite, vida, dano, vel, xp, cobre, tam, x, y, extra) {
  bicho(nombre, sprite, vida, dano, vel, xp, cobre, tam, x, y);
  Object.assign(monstruos[monstruos.length - 1], extra);
}
function esparcir(n, datos, extra) {
  for (let i = 0, k = 0; i < n && k < 800; k++) {
    const x = 3 + Math.random() * 54, y = 12 + Math.random() * 34;
    if (!libre(x * T, y * T)) continue;
    nuevo(...datos, x, y, extra);
    i++;
  }
}
function tapar(x, y, tipo) { suelos.set(x + "," + y, tipo); bloquear(x, y); }

function construir(capa) {
  suelos.clear();
  if (capa === "abismo") {
    for (const [cx, cy, r] of [[12,14,5],[46,13,6],[30,25,5],[10,34,6],[50,32,5],[20,45,4],[42,44,5]])
      for (let x = cx - r; x <= cx + r; x++)
        for (let y = cy - r; y <= cy + r; y++)
          if (Math.hypot(x - cx, y - cy) < r) tapar(x, y, "lava");
    esparcir(8, ["Gólem de lava", "golem_lava", 1500, 70, 45, 900, 600, 76]);
    esparcir(10, ["Salamandra", "salamandra", 800, 60, 90, 600, 300, 68], { tira: "#ff7a1a" });
    esparcir(12, ["Murciélago ígneo", "bat_fuego", 450, 50, 110, 400, 200, 56], { vuela: true });
    esparcir(5, ["Demonio", "demonio", 1800, 80, 75, 1300, 900, 88], { vuela: true, tira: "#ff4a1a" });
    esparcir(6, ["Gusano de magma", "gusano", 1300, 75, 1, 900, 500, 80], { tira: "#ffb02e" });
    esparcir(7, ["Espectro abisal", "espectro", 900, 65, 70, 700, 350, 60], { tira: "#8a5cff", vuela: true });
  } else {
    const islas = [[30,49,9],[14,38,8],[46,38,8],[30,27,9],[11,19,7],[49,19,7],[30,9,9]];
    const puentes = [[30,49,14,38],[30,49,46,38],[14,38,30,27],[46,38,30,27],[30,27,11,19],[30,27,49,19],[30,27,30,9]];
    const firme = new Set();
    for (const [cx, cy, r] of islas)
      for (let x = cx - r; x <= cx + r; x++)
        for (let y = cy - r; y <= cy + r; y++) if (Math.hypot(x - cx, y - cy) < r) firme.add(x + "," + y);
    for (const [ax, ay, bx, by] of puentes)
      for (let i = 0; i <= 40; i++) {
        const x = Math.round(ax + (bx - ax) * i / 40), y = Math.round(ay + (by - ay) * i / 40);
        for (const k of [x + "," + y, (x+1) + "," + y, x + "," + (y+1), (x+1) + "," + (y+1)]) firme.add(k);
      }
    for (let x = 1; x < 59; x++) for (let y = 1; y < 55; y++) if (!firme.has(x + "," + y)) tapar(x, y, "vacio");
    const v = { vuela: true };
    esparcir(6, ["Dragón de escarcha", "drag_hielo", 1800, 75, 80, 1400, 900, 92], { vuela: true, tira: "#8fe3ff" });
    esparcir(5, ["Dragón sombrío", "drag_sombra", 2200, 85, 70, 1700, 1100, 94], { vuela: true, tira: "#c06bff" });
    esparcir(4, ["Dragón de hueso", "drag_hueso", 2600, 90, 60, 2000, 1400, 96], { vuela: true, tira: "#e8e8d0" });
    esparcir(10, ["Arpía", "harpia", 700, 60, 115, 600, 300, 68], v);
    esparcir(6, ["Fénix", "fenix", 1100, 70, 100, 900, 600, 80], { vuela: true, tira: "#ff9a2e" });
  }
}

const entrar8 = entrarGuarida;
entrarGuarida = g => {
  entrar8(g);
  orbes.length = 0;
  if (g.capa) construir(g.capa);
};

// ---------- Jefes: persiguen, embisten y lanzan orbes ----------
const orbes = [];
const protege = () => escudo > 0 ? 0 : 1 - bono("cabeza");
function danar(d) {
  d = Math.ceil(d * protege());
  if (!d) return;
  yo.vida -= d;
  texto(yo.x, yo.y - 35, "-" + d, "#ff6b6b");
}
function disparar(m, angulo, vel, parte, color) {
  orbes.push({ x: m.x, y: m.y - 20, vx: Math.cos(angulo) * vel, vy: Math.sin(angulo) * vel,
    dano: Math.max(m.dano0 * 0.55, vidaMax() * parte), color, t: 3 });
}
function preparar8(m) {
  if (m.dano0 !== undefined) return;
  m.jefe = m.tam >= 100;
  m.dano0 = m.dano; m.ox = m.casaX; m.oy = m.casaY;
  m.reloj = 2; m.turno = 0; m.carga = 0; m.aviso = 0;
  if (m.jefe) { m.max = m.vida = m.max * (guarida && guarida.capa ? 1 : 2); m.vel = m.velBase = Math.max(105, m.velBase || m.vel); }
}

function pelear(m, dt) {
  const dist = Math.hypot(yo.x - m.x, yo.y - m.y), rumbo = Math.atan2(yo.y - m.y, yo.x - m.x);
  if (dist > 420 && m.vida >= m.max) { m.casaX = m.ox; m.casaY = m.oy; return; }
  if (m.jefe) { m.casaX = yo.x; m.casaY = yo.y; }
  const furioso = m.jefe && m.vida < m.max * 0.4;
  if (m.carga > 0) {
    m.carga -= dt;
    const nx = m.x + Math.cos(m.rumbo) * 330 * dt, ny = m.y + Math.sin(m.rumbo) * 330 * dt;
    if (libre(nx, ny)) { m.x = nx; m.y = ny; }
    if (!m.golpeo && dist < 46) { m.golpeo = true; danar(Math.max(m.dano0, vidaMax() * 0.16)); sacudida = 0.4; }
    return;
  }
  if (m.aviso > 0) {
    m.aviso -= dt;
    if (m.aviso <= 0) { m.carga = 0.6; m.golpeo = false; }
    return;
  }
  m.reloj -= dt;
  if (m.reloj > 0) return;
  if (!m.jefe) {
    m.reloj = 2.4;
    if (dist < 260) disparar(m, rumbo, 190, 0.05, m.tira);
    return;
  }
  m.reloj = furioso ? 1.2 : 1.9;
  m.turno = (m.turno + 1) % 4;
  const color = furioso ? "#ff2a2a" : "#ff9a2e";
  if (m.turno === 3) {
    m.aviso = 0.7; m.rumbo = rumbo;
    texto(m.x, m.y - m.tam, "¡EMBESTIDA!", "#ff4444");
    sonido(90, 200, 0.6, "sawtooth");
  } else if (m.turno === 2) {
    for (let i = 0; i < 12; i++) disparar(m, i * Math.PI / 6 + Math.random() * 0.2, 165, 0.055, color);
  } else
    for (const a of furioso ? [-0.5, -0.25, 0, 0.25, 0.5] : [-0.3, 0, 0.3]) disparar(m, rumbo + a, 230, 0.055, color);
}

const actualizar8 = actualizar;
actualizar = dt => {
  const seguro = enPueblo(yo.x / T, yo.y / T), antes = [yo.x, yo.y];
  for (const m of monstruos) {
    preparar8(m);
    // por muy buen equipo que tengas, todo golpe duele algo
    m.danoBase = Math.ceil(Math.max(m.dano0, vidaMax() * (m.jefe ? 0.06 : 0.015)));
    if (m.muerto) { m.casaX = m.ox; m.casaY = m.oy; orbesDe(m); continue; }
    if (!seguro && (m.jefe || m.tira)) pelear(m, dt);
  }
  actualizar8(dt);
  // los que vuelan cruzan huecos y lava
  for (const m of monstruos) {
    if (!m.vuela || m.muerto || !m.vel) continue;
    const d = Math.hypot(yo.x - m.x, yo.y - m.y);
    if (d > 60 && d < 220) {
      const nx = m.x + (yo.x - m.x) / d * m.vel * dt, ny = m.y + (yo.y - m.y) / d * m.vel * dt;
      if (!libre(nx, ny)) { m.x = nx; m.y = ny; }
    }
  }
  if (Math.hypot(yo.x - antes[0], yo.y - antes[1]) > 200) orbes.length = 0;
  for (let i = orbes.length - 1; i >= 0; i--) {
    const o = orbes[i];
    o.x += o.vx * dt; o.y += o.vy * dt; o.t -= dt;
    const toca = Math.hypot(o.x - yo.x, o.y - (yo.y - 14)) < 17;
    if (toca) danar(o.dano);
    if (toca || o.t <= 0) orbes.splice(i, 1);
  }
};
function orbesDe(m) { if (m.jefe && m.muerto > 89) orbes.length = 0; }

// ---------- Suelo de cada lugar ----------
const trozo = (hoja, sx, sy, sw, sh, x, y) => ctx.drawImage(img[hoja], sx, sy, sw, sh, x * T, y * T, T + 0.5, T + 0.5);
const roca = (fila, x, y) => img.cueva && trozo("cueva", Math.floor(azar(x, y) * 4) * 128 + 5, fila * 128 + 5, 118, 118, x, y);
const tinte = (color, x, y) => { ctx.fillStyle = color; ctx.fillRect(x * T, y * T, T + 0.5, T + 0.5); };

function casillaMundo(x, y) {
  const t = enPueblo(x, y) ? (caminos.has(x + "," + y) ? "camino" : "pasto") : tipoEn(x, y);
  const hierba = () => trozo("tiles_grass", Math.floor(azar(x + 9, y + 3) * 6) * 32 + 8, 32, 17, 20, x, y);
  if (t === "camino") trozo("tiles_path", 6, 15, 24, 12, x, y);
  else if (t === "monte") roca(2, x, y);
  else if (t === "lava") roca(3, x, y);
  else if (t === "ceniza") { roca(0, x, y); tinte("rgba(90,30,15,.5)", x, y); }
  else if (t === "agua") {
    tinte("#2f6fd0", x, y);
    const ola = (Date.now() / 700 + azar(x, y) * 6) % 6;
    ctx.fillStyle = "rgba(255,255,255,.3)";
    ctx.fillRect(x * T + 6 + ola * 2, y * T + 8 + azar(y, x) * 14, 10, 2);
  } else if (t === "puente") {
    tinte("#8a5a2e", x, y);
    ctx.fillStyle = "#5b3a1b";
    for (let i = 0; i < 4; i++) ctx.fillRect(x * T, y * T + i * 8 + 6, T, 2);
  } else if (t === "nieve") {
    tinte("#e4edf5", x, y);
    ctx.fillStyle = "#c3d4e6";
    ctx.fillRect(x * T + azar(x, y) * 26, y * T + azar(y, x) * 26, 5, 3);
  } else if (t === "arena") {
    tinte("#dcbc6e", x, y);
    ctx.fillStyle = "#c29c52";
    ctx.fillRect(x * T + azar(x, y) * 24, y * T + azar(y, x) * 26, 7, 2);
  } else {
    hierba();
    if (t === "pantano") tinte("rgba(50,55,20,.5)", x, y);
    if (t === "bosque") tinte("rgba(10,45,20,.35)", x, y);
  }
}

const suelo8 = dibujarSuelo;
dibujarSuelo = (camX, camY, vw, vh) => {
  const capa = guarida && guarida.capa;
  if (enCueva && !capa) return suelo8(camX, camY, vw, vh);
  if (!capa && !mapaListo) return suelo8(camX, camY, vw, vh);
  const ancho = capa ? CUEVA.w : W, alto = capa ? CUEVA.h : H;
  ctx.fillStyle = capa === "cielo" ? "#5fa8ee" : "#08060c";
  ctx.fillRect(camX - 20, camY - 20, vw + 40, vh + 40);
  for (let x = Math.max(0, Math.floor(camX / T)); x < Math.min(ancho, Math.ceil((camX + vw) / T)); x++)
    for (let y = Math.max(0, Math.floor(camY / T)); y < Math.min(alto, Math.ceil((camY + vh) / T)); y++) {
      if (!capa) { casillaMundo(x, y); continue; }
      const k = x + "," + y, t = rocas.has(k) ? "muro" : suelos.get(k);
      if (capa === "abismo") {
        roca(t === "muro" ? 2 : t === "lava" ? 3 : 0, x, y);
        if (!t) tinte("rgba(70,10,30,.35)", x, y);
      } else if (!t) {
        tinte("#eef4ff", x, y);
        ctx.fillStyle = "#cbd9f2";
        ctx.fillRect(x * T + azar(x, y) * 22, y * T + azar(y, x) * 24, 9, 4);
        if (suelos.get(x + "," + (y + 1))) { ctx.fillStyle = "#e8c36a"; ctx.fillRect(x * T, y * T + T - 5, T, 5); }
      } else if (azar(x, y) < 0.04) disco(x * T + 16, y * T + 16, 22, "#fff", 0.6);
    }
  if (capa) { ctx.fillStyle = "#e8c36a"; ctx.fillRect(SALIDA.x - 14, SALIDA.y + 8, 28, 5); }
  else
    for (const g of [ABISMO, CIELO]) {
      const r = 18 + Math.sin(Date.now() / 200) * 3, color = g === CIELO ? "#7fe0ff" : "#ff5a1a";
      disco(g.x * T, g.y * T - 6, r + 8, color, 0.35);
      disco(g.x * T, g.y * T - 6, r, g === CIELO ? "#fff" : "#200800", 0.9);
      escribir(g === CIELO ? "Al Cielo" : "Al Abismo", g.x * T, g.y * T - 34, color);
    }
  for (const z of zonas) {
    disco(z.x, z.y, z.r, "#ff2020", 0.3);
    disco(z.x, z.y, z.r * Math.max(0, 1 - z.t / 1.3), "#ff2020", 0.45);
  }
  if (escudo > 0) disco(yo.x, yo.y - 14, 30, "#ffe66b", 0.35);
};

const dibujar8 = dibujar;
dibujar = () => {
  dibujar8();
  const zoom = Math.max(1.4, Math.min(canvas.width, canvas.height) / 330);
  const camX = Math.max(0, Math.min(W * T - canvas.width / zoom, yo.x - canvas.width / zoom / 2));
  const camY = Math.max(0, Math.min(H * T - canvas.height / zoom, yo.y - canvas.height / zoom / 2));
  ctx.setTransform(zoom, 0, 0, zoom, -camX * zoom, -camY * zoom);
  for (const m of monstruos) if (!m.muerto && m.aviso > 0) {
    ctx.strokeStyle = "rgba(255,40,40,.6)"; ctx.lineWidth = 26;
    ctx.beginPath(); ctx.moveTo(m.x, m.y);
    ctx.lineTo(m.x + Math.cos(m.rumbo) * 200, m.y + Math.sin(m.rumbo) * 200); ctx.stroke();
  }
  for (const o of orbes) { disco(o.x, o.y, 11, o.color, 0.45); disco(o.x, o.y, 6, o.color, 1); disco(o.x, o.y, 2, "#fff", 1); }
};

// ---------- Poción con espera y botón del mapa ----------
const hud8 = pintarHud;
pintarHud = seguro => {
  hud8(seguro);
  const falta = Math.ceil(((window.esperaPocion || 0) - Date.now()) / 1000);
  if (falta > 0) $("poc").textContent = "⏳" + falta;
};
function verMapa() {
  const p = ver("Mapa de Aetheria");
  const c = document.createElement("canvas");
  c.width = c.height = 600;
  c.style.width = "100%";
  const g = c.getContext("2d");
  g.imageSmoothingEnabled = false;
  g.drawImage(img.mapa, 0, 0, 600, 600);
  g.font = "bold 18px sans-serif";
  g.textAlign = "center";
  const marca = (t, x, y, color) => {
    g.fillStyle = "#000b"; g.fillRect(x * 3 - 46, y * 3 - 14, 92, 22);
    g.fillStyle = color; g.fillText(t, x * 3, y * 3 + 3);
  };
  for (const [t, x, y] of [["Aldea", 25, 22], ["Cueva", 30, 47], ["Quimera", 160, 25], ["Águila", 26, 161],
    ["Vampiro", 100, 100], ["Volcán", 176, 176], ["Abismo", 165, 148]]) marca(t, x, y, "#ffe14a");
  if (!enCueva) marca("● TÚ", yo.x / T, yo.y / T + 7, "#7dff7d");
  p.appendChild(c);
  boton(p, "Cerrar", cerrar);
}
const pausa8 = $("menubtn").onclick;
$("menubtn").onclick = () => {
  pausa8();
  boton(panel.firstChild, "🗺️ Mapa", verMapa);
};

// ---------- Dentro de cuevas no hay vecinos, y aviso del jefe caído ----------
const hudArreglo = pintarHud;
pintarHud = seguro => {
  hudArreglo(seguro);
  if (!enCueva || enUmbria) return;
  const cerca = p => Math.hypot(yo.x - p.x, yo.y - p.y) < 45;
  if (!cerca(SALIDA) && !cerca(PORTAL)) $("hablar").style.display = "none";
  const jefe = guarida && monstruos.find(m => m.jefe && m.muerto);
  if (jefe) $("msg").textContent = "Jefe derrotado · vuelve en " + Math.ceil(jefe.muerto) + " s";
};

// ---------- Portales de pago: Cielo y Abismo ----------
const PRECIO_PORTAL = 50; // en cobre; cambia este número cuando quieras
ABISMO.nombre = "El Abismo";
CIELO.nombre = "El Cielo";
const hudPortal = pintarHud;
pintarHud = seguro => {
  hudPortal(seguro);
  if (enCueva) return;
  const g = [ABISMO, CIELO].find(g => Math.hypot(yo.x - g.x * T, yo.y - g.y * T) < 60);
  if (!g) return;
  const b = $("hablar");
  b.textContent = yo.nivel < g.nivel ? "🔒 Nivel " + g.nivel :
    yo.cobre < PRECIO_PORTAL ? "Necesitas " + PRECIO_PORTAL + " cobre" : "🌀 Portal · " + PRECIO_PORTAL + " cobre";
  b.onclick = () => {
    if (yo.nivel < g.nivel || yo.cobre < PRECIO_PORTAL) return;
    yo.cobre -= PRECIO_PORTAL;
    guardar();
    entrarGuarida(g);
  };
};
