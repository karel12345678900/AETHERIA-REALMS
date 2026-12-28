// ===== JUEGO: héroe, monstruos y combate =====
const $ = id => document.getElementById(id);
const CLAVE = "aetheria_v3", inicio = { x: 25 * T + 16, y: 25 * T + 16 };
let yo = null, pausa = true, joy = null, sacudida = 0, hudAntes = "";
const textos = [], balas = [], monstruos = [], teclas = {};

const nuevoHeroe = clase => ({ clase, nivel: 1, xp: 0, cobre: 100, arma: -1, armadura: -1, pociones: 3,
  elixir: 0, tinte: 0, aura: 0, tintes: [0], auras: [0] });
const vidaMax = () => CLASES[yo.clase].vida + (yo.nivel - 1) * 18 + (VIDA_ARMADURA[yo.armadura] || 0);
const ataque = () => CLASES[yo.clase].atk + (yo.nivel - 1) * 2 + (PODER_ARMA[yo.arma] || 0) + yo.elixir * 3;

function preparar(datos) {
  yo = Object.assign({}, datos, { x: inicio.x, y: inicio.y, dir: 0, paso: 0, golpe: 0, recarga: 0 });
  yo.vida = vidaMax();
}
function guardar() {
  const d = {};
  for (const k in nuevoHeroe("guardian")) d[k] = yo[k];
  try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch (e) {}
}
function leer() {
  try { return JSON.parse(localStorage.getItem(CLAVE)); } catch (e) { return null; }
}

function crearMonstruos() {
  for (const [nombre, sprite, vida, dano, vel, xp, cobre, n, cx, cy, tam] of BICHOS) {
    for (let i = 0, intentos = 0; i < n && intentos < 500; intentos++) {
      const x = (cx + Math.random() * 8 - 4) * T, y = (cy + Math.random() * 8 - 4) * T;
      if (!libre(x, y) || enPueblo(x / T, y / T)) continue;
      monstruos.push({ nombre, sprite, max: vida, vida, dano, vel, xp, cobre, tam, x, y,
        casaX: x, casaY: y, dir: 0, paso: 0, espera: 0, muerto: 0 });
      i++;
    }
  }
}

const texto = (x, y, t, color) => textos.push({ x, y, t, color, vida: 1 });
const fila = (vx, vy) => Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? 1 : 2) : (vy < 0 ? 3 : 0);
const cercanos = r => monstruos.filter(m => !m.muerto && Math.hypot(m.x - yo.x, m.y - yo.y) < r)
  .sort((a, b) => Math.hypot(a.x - yo.x, a.y - yo.y) - Math.hypot(b.x - yo.x, b.y - yo.y));

function herir(m, dano) {
  if (m.muerto) return;
  m.vida -= dano;
  texto(m.x, m.y - m.tam / 2, dano, "#fff");
  if (m.vida > 0) return;
  m.muerto = m.tam > 100 ? 90 : 12;
  const premio = Math.round(m.cobre * (1 + Math.random() * 0.6));
  yo.cobre += premio;
  yo.xp += m.xp;
  texto(m.x, m.y - 45, "+" + dinero(premio), "#ffd23c");
  while (yo.xp >= yo.nivel * 100) {
    yo.xp -= yo.nivel * 100;
    yo.nivel++;
    yo.vida = vidaMax();
    texto(yo.x, yo.y - 55, "¡NIVEL " + yo.nivel + "!", "#7dff7d");
  }
  guardar();
}

function atacar() {
  if (pausa || yo.golpe > 0) return;
  yo.golpe = 0.5;
  const c = CLASES[yo.clase], m = cercanos(c.alcance)[0];
  if (!m) return;
  yo.dir = fila(m.x - yo.x, m.y - yo.y);
  const dano = ataque() + Math.floor(Math.random() * 6);
  if (c.alcance > 60) balas.push({ x: yo.x, y: yo.y - 16, m, dano, color: c.color });
  else herir(m, dano);
}

function habilidad() {
  if (pausa || yo.recarga > 0) return;
  yo.recarga = 8;
  yo.golpe = 0.5;
  sacudida = 0.3;
  texto(yo.x, yo.y - 55, "¡PODER!", CLASES[yo.clase].color);
  for (const m of cercanos(130))
    balas.push({ x: yo.x, y: yo.y - 16, m, dano: ataque() * 2, color: CLASES[yo.clase].color });
  if (yo.clase === "healer" || yo.clase === "necromancer")
    yo.vida = Math.min(vidaMax(), yo.vida + vidaMax() * 0.4);
}

function pocion() {
  if (pausa || yo.pociones < 1 || yo.vida >= vidaMax()) return;
  yo.pociones--;
  yo.vida = Math.min(vidaMax(), yo.vida + vidaMax() * 0.5);
  texto(yo.x, yo.y - 45, "+vida", "#7dff7d");
  guardar();
}

// ---------- Controles ----------
canvas.addEventListener("pointerdown", e => {
  if (!joy) joy = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
});
addEventListener("pointermove", e => {
  if (!joy || e.pointerId !== joy.id) return;
  let dx = e.clientX - joy.x, dy = e.clientY - joy.y;
  const d = Math.hypot(dx, dy);
  if (d > 50) { dx *= 50 / d; dy *= 50 / d; }
  joy.dx = dx; joy.dy = dy;
});
const soltar = e => { if (joy && e.pointerId === joy.id) joy = null; };
addEventListener("pointerup", soltar);
addEventListener("pointercancel", soltar);
addEventListener("keydown", e => teclas[e.key] = true);
addEventListener("keyup", e => teclas[e.key] = false);
for (const [id, f] of [["atk", atacar], ["hab", habilidad], ["poc", pocion]])
  $(id).addEventListener("pointerdown", e => { e.preventDefault(); f(); });

// ---------- Lógica ----------
function actualizar(dt) {
  let vx = 0, vy = 0;
  if (joy && Math.hypot(joy.dx, joy.dy) > 8) { vx = joy.dx / 50; vy = joy.dy / 50; }
  if (teclas.ArrowLeft) vx = -1;
  if (teclas.ArrowRight) vx = 1;
  if (teclas.ArrowUp) vy = -1;
  if (teclas.ArrowDown) vy = 1;
  const d = Math.hypot(vx, vy);
  if (d > 0) {
    if (d > 1) { vx /= d; vy /= d; }
    if (libre(yo.x + vx * 130 * dt, yo.y)) yo.x += vx * 130 * dt;
    if (libre(yo.x, yo.y + vy * 130 * dt)) yo.y += vy * 130 * dt;
    yo.dir = fila(vx, vy);
    yo.paso += dt * 8;
  } else yo.paso = 0;
  yo.golpe = Math.max(0, yo.golpe - dt);
  yo.recarga = Math.max(0, yo.recarga - dt);
  sacudida = Math.max(0, sacudida - dt);
  const seguro = enPueblo(yo.x / T, yo.y / T);
  if (seguro) yo.vida = Math.min(vidaMax(), yo.vida + 12 * dt);

  for (const m of monstruos) {
    if (m.muerto) {
      m.muerto = Math.max(0, m.muerto - dt);
      if (!m.muerto) { m.vida = m.max; m.x = m.casaX; m.y = m.casaY; }
      continue;
    }
    m.espera -= dt;
    const dist = Math.hypot(yo.x - m.x, yo.y - m.y);
    const persigue = !seguro && (dist < 120 || (m.vida < m.max && dist < 250));
    const tx = persigue ? yo.x : m.casaX, ty = persigue ? yo.y : m.casaY;
    const lejos = Math.hypot(tx - m.x, ty - m.y);
    if (lejos > (persigue ? 24 : 3)) {
      const mx = (tx - m.x) / lejos, my = (ty - m.y) / lejos, v = m.vel * dt;
      if (libre(m.x + mx * v, m.y)) m.x += mx * v;
      if (libre(m.x, m.y + my * v)) m.y += my * v;
      m.dir = fila(mx, my);
    }
    m.paso += dt * 6;
    if (persigue && dist < 34 && m.espera <= 0) {
      m.espera = 1.2;
      yo.vida -= m.dano;
      texto(yo.x, yo.y - 35, "-" + m.dano, "#ff6b6b");
    }
  }

  for (let i = balas.length - 1; i >= 0; i--) {
    const b = balas[i], dx = b.m.x - b.x, dy = b.m.y - 10 - b.y, l = Math.hypot(dx, dy);
    if (l < 10) { herir(b.m, b.dano); balas.splice(i, 1); continue; }
    b.x += dx / l * Math.min(l, 320 * dt);
    b.y += dy / l * Math.min(l, 320 * dt);
  }

  if (yo.vida <= 0) {
    const perdido = Math.floor(yo.cobre * 0.1);
    yo.cobre -= perdido;
    yo.x = inicio.x; yo.y = inicio.y; yo.vida = vidaMax();
    texto(yo.x, yo.y - 55, "Caíste. Perdiste " + dinero(perdido), "#ff6b6b");
    guardar();
  }
  for (const t of textos) { t.y -= 22 * dt; t.vida -= dt; }
  while (textos.length && textos[0].vida <= 0) textos.shift();
  pintarHud(seguro);
}

function pintarHud(seguro) {
  const barra = (v, m, color, t) => '<div class="barra"><i style="width:' + 100 * v / m +
    '%;background:' + color + '"></i><span>' + t + "</span></div>";
  const html = "<b>" + CLASES[yo.clase].nombre + " · Nivel " + yo.nivel + "</b>" +
    barra(yo.vida, vidaMax(), "#d33", Math.ceil(yo.vida) + " / " + vidaMax()) +
    barra(yo.xp, yo.nivel * 100, "#73c", "XP " + yo.xp + " / " + yo.nivel * 100) +
    "🪙 " + dinero(yo.cobre);
  if (html !== hudAntes) $("hud").innerHTML = hudAntes = html;
  const p = npcs.find(n => Math.hypot(n.x * T + 16 - yo.x, n.y * T + 16 - yo.y) < 50);
  $("hablar").style.display = p ? "block" : "none";
  $("hablar").onclick = () => tienda(p);
  $("msg").textContent = seguro ? "Pueblo (zona segura)" : "";
  $("poc").textContent = "🧪" + yo.pociones;
  $("hab").textContent = yo.recarga > 0 ? Math.ceil(yo.recarga) : "✨";
}

// ---------- Dibujo ----------
function ajustar() { canvas.width = innerWidth; canvas.height = innerHeight; }
addEventListener("resize", ajustar);
ajustar();

function escribir(t, x, y, color) {
  ctx.font = "bold 10px sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#000";
  ctx.fillText(t, x + 1, y + 1);
  ctx.fillStyle = color;
  ctx.fillText(t, x, y);
}
function disco(x, y, r, color, alfa) {
  ctx.globalAlpha = alfa;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.globalAlpha = 1;
}

function dibujarHeroe() {
  const aura = AURAS[yo.aura][1];
  disco(yo.x, yo.y + 4, 12, "#000", 0.3);
  if (aura) disco(yo.x, yo.y - 12, 24 + Math.sin(Date.now() / 200) * 3, aura, 0.3);
  const pega = yo.golpe > 0;
  const hoja = img[(pega ? "attack_" : "walk_") + yo.clase];
  const cuadro = pega ? Math.min(3, Math.floor((0.5 - yo.golpe) * 8)) : Math.floor(yo.paso) % 4;
  ctx.save();
  if (TINTES[yo.tinte][1]) ctx.filter = "hue-rotate(" + TINTES[yo.tinte][1] + "deg)";
  ctx.translate(yo.x, yo.y);
  if (pega && yo.dir === 1) ctx.scale(-1, 1);
  ctx.drawImage(hoja, cuadro * 128, pega ? 0 : yo.dir * 128, 128, 128, -28, -46, 56, 56);
  ctx.restore();
}

function dibujar() {
  const zoom = Math.max(1.4, Math.min(canvas.width, canvas.height) / 330);
  const vw = canvas.width / zoom, vh = canvas.height / zoom, s = sacudida * 12;
  const camX = Math.max(0, Math.min(W * T - vw, yo.x - vw / 2)) + (Math.random() - 0.5) * s;
  const camY = Math.max(0, Math.min(H * T - vh, yo.y - vh / 2)) + (Math.random() - 0.5) * s;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(zoom, 0, 0, zoom, -camX * zoom, -camY * zoom);
  ctx.imageSmoothingEnabled = false;
  dibujarSuelo(camX, camY, vw, vh);

  const lista = objetos.concat(monstruos.filter(m => !m.muerto), [yo]);
  const alto = o => o === yo || o.sprite ? o.y + 6 : o.y;
  lista.sort((a, b) => alto(a) - alto(b));
  for (const o of lista) {
    if (o === yo) dibujarHeroe();
    else if (o.sprite) {
      disco(o.x, o.y + 4, o.tam / 4, "#000", 0.3);
      ctx.drawImage(img["mob_" + o.sprite], Math.floor(o.paso) % 4 * 128, o.dir * 128, 128, 128,
        o.x - o.tam / 2, o.y - o.tam + 10, o.tam, o.tam);
      ctx.fillStyle = "#400"; ctx.fillRect(o.x - 16, o.y - o.tam + 6, 32, 4);
      ctx.fillStyle = "#e33"; ctx.fillRect(o.x - 16, o.y - o.tam + 6, 32 * Math.max(0, o.vida) / o.max, 4);
      if (Math.hypot(o.x - yo.x, o.y - yo.y) < 100) escribir(o.nombre, o.x, o.y - o.tam + 2, "#fff");
    } else if (o.tipo === "casa") dibujarCasa(o);
    else if (o.tipo === "npc") {
      const x = o.p.x * T + 16;
      ctx.drawImage(img[o.p.n], x - 28, o.y - 52, 56, 56);
      escribir(o.p.nombre, x, o.y - 52, "#ffe14a");
    } else ctx.drawImage(img.tiles_nature, o.c * 128, o.f * 128, 128, 128, o.px - 32, o.y - 62, 64, 64);
  }
  for (const b of balas) { disco(b.x, b.y, 8, b.color, 0.4); disco(b.x, b.y, 4, b.color, 1); }
  for (const t of textos) escribir(t.t, t.x, t.y, t.color);
  if (joy) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    disco(joy.x, joy.y, 50, "#fff", 0.2);
    disco(joy.x + joy.dx, joy.y + joy.dy, 22, "#fff", 0.6);
  }
}
