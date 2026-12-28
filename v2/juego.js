// ===== JUEGO: jugador, monstruos, combate =====
const msg = document.getElementById("msg"), hud = document.getElementById("hud");
const inicio = { x: 25 * T + 16, y: 25 * T + 16 };
const yo = { x: inicio.x, y: inicio.y, dir: 0, paso: 0, vida: 100, max: 100, nivel: 1, xp: 0, golpe: 0 };

const especies = {
  slime: { img: "mob_slime_small", vida: 30, dano: 4, vel: 35, xp: 15 },
  rata: { img: "mob_rat_small", vida: 45, dano: 6, vel: 60, xp: 25 },
  lobo: { img: "mob_wolf", vida: 90, dano: 12, vel: 75, xp: 60 }
};

const monstruos = [];
function crear(tipo, cx, cy, cantidad) {
  let n = 0;
  while (n < cantidad) {
    const x = (cx + Math.random() * 10 - 5) * T, y = (cy + Math.random() * 10 - 5) * T;
    if (!libre(x, y)) continue;
    monstruos.push({ tipo, e: especies[tipo], x, y, casaX: x, casaY: y, vida: especies[tipo].vida,
      dir: 0, paso: 0, espera: 0, muerto: 0 });
    n++;
  }
}
crear("slime", 10, 25, 7);
crear("rata", 40, 25, 6);
crear("lobo", 25, 8, 4);

// ---------- Controles ----------
let joy = null;
const teclas = {}, textos = [];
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
addEventListener("keydown", e => { teclas[e.key] = true; if (e.key === " ") atacar(); });
addEventListener("keyup", e => teclas[e.key] = false);
document.getElementById("atk").addEventListener("pointerdown", e => { e.preventDefault(); atacar(); });

const texto = (x, y, t, color) => textos.push({ x, y, t, color, vida: 0.8 });
const fila = (vx, vy) => Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? 1 : 2) : (vy < 0 ? 3 : 0);

function atacar() {
  if (yo.golpe > 0) return;
  yo.golpe = 0.4;
  let obj = null, cerca = 55;
  for (const m of monstruos) {
    const d = Math.hypot(m.x - yo.x, m.y - yo.y);
    if (!m.muerto && d < cerca) { obj = m; cerca = d; }
  }
  if (!obj) return;
  yo.dir = fila(obj.x - yo.x, obj.y - yo.y);
  const dano = 10 + yo.nivel * 2 + Math.floor(Math.random() * 6);
  obj.vida -= dano;
  texto(obj.x, obj.y - 30, dano, "#fff");
  if (obj.vida > 0) return;
  obj.muerto = 8; // reaparece en 8 segundos
  yo.xp += obj.e.xp;
  texto(obj.x, obj.y - 45, "+" + obj.e.xp + " XP", "#ffe14a");
  while (yo.xp >= yo.nivel * 100) {
    yo.xp -= yo.nivel * 100;
    yo.nivel++;
    yo.max += 20;
    yo.vida = yo.max;
    texto(yo.x, yo.y - 50, "¡NIVEL " + yo.nivel + "!", "#7dff7d");
  }
}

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
    if (libre(yo.x + vx * 120 * dt, yo.y)) yo.x += vx * 120 * dt;
    if (libre(yo.x, yo.y + vy * 120 * dt)) yo.y += vy * 120 * dt;
    yo.dir = fila(vx, vy);
    yo.paso += dt * 8;
  } else yo.paso = 0;
  yo.golpe = Math.max(0, yo.golpe - dt);

  const seguro = enPueblo(yo.x / T, yo.y / T);
  if (seguro) yo.vida = Math.min(yo.max, yo.vida + 10 * dt);

  for (const m of monstruos) {
    if (m.muerto) {
      m.muerto = Math.max(0, m.muerto - dt);
      if (!m.muerto) { m.vida = m.e.vida; m.x = m.casaX; m.y = m.casaY; }
      continue;
    }
    m.espera -= dt;
    const dist = Math.hypot(yo.x - m.x, yo.y - m.y);
    const persigue = !seguro && dist < 130;
    const tx = persigue ? yo.x : m.casaX, ty = persigue ? yo.y : m.casaY;
    const lejos = Math.hypot(tx - m.x, ty - m.y);
    if (lejos > (persigue ? 24 : 3)) {
      const mx = (tx - m.x) / lejos, my = (ty - m.y) / lejos, v = m.e.vel * dt;
      if (libre(m.x + mx * v, m.y)) m.x += mx * v;
      if (libre(m.x, m.y + my * v)) m.y += my * v;
      m.dir = fila(mx, my);
    }
    m.paso += dt * 6;
    if (persigue && dist < 30 && m.espera <= 0) {
      m.espera = 1.2;
      yo.vida -= m.e.dano;
      texto(yo.x, yo.y - 35, "-" + m.e.dano, "#ff6b6b");
    }
  }

  if (yo.vida <= 0) {
    yo.x = inicio.x; yo.y = inicio.y; yo.vida = yo.max;
    texto(yo.x, yo.y - 50, "Has caído. Vuelves al pueblo", "#ff6b6b");
  }
  for (const t of textos) { t.y -= 25 * dt; t.vida -= dt; }
  while (textos.length && textos[0].vida <= 0) textos.shift();

  const p = npcs.find(n => Math.hypot(n.x * T + 16 - yo.x, n.y * T + 16 - yo.y) < 50);
  msg.textContent = p ? p.nombre + ": " + p.texto : seguro ? "Pueblo (zona segura)" : "";
  hud.textContent = "❤️ " + Math.ceil(yo.vida) + "/" + yo.max + "   Nivel " + yo.nivel +
    "   XP " + yo.xp + "/" + yo.nivel * 100;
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

function dibujar() {
  const zoom = Math.max(1.5, Math.min(canvas.width, canvas.height) / 320);
  const vw = canvas.width / zoom, vh = canvas.height / zoom;
  const camX = Math.max(0, Math.min(W * T - vw, yo.x - vw / 2));
  const camY = Math.max(0, Math.min(H * T - vh, yo.y - vh / 2));
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(zoom, 0, 0, zoom, -camX * zoom, -camY * zoom);
  ctx.imageSmoothingEnabled = false;
  dibujarSuelo(camX, camY, vw, vh);

  const lista = objetos.concat(monstruos.filter(m => !m.muerto), [yo]);
  const alto = o => o === yo || o.e ? o.y + 6 : o.y;
  lista.sort((a, b) => alto(a) - alto(b));
  for (const o of lista) {
    if (o === yo || o.e) {
      const hoja = o === yo ? img.walk_guardian : img[o.e.img];
      const tam = o === yo ? 56 : o.tipo === "lobo" ? 56 : 40;
      ctx.drawImage(hoja, Math.floor(o.paso) % 4 * 128, o.dir * 128, 128, 128,
        o.x - tam / 2, o.y - tam + 10, tam, tam);
      if (o.e) {
        ctx.fillStyle = "#400"; ctx.fillRect(o.x - 16, o.y - tam + 4, 32, 4);
        ctx.fillStyle = "#e33"; ctx.fillRect(o.x - 16, o.y - tam + 4, 32 * o.vida / o.e.vida, 4);
      }
    } else if (o.tipo === "casa") {
      dibujarCasa(o);
    } else if (o.tipo === "npc") {
      const x = o.p.x * T + 16;
      ctx.drawImage(img[o.p.n], x - 28, o.y - 52, 56, 56);
      escribir(o.p.nombre, x, o.y - 52, "#ffe14a");
    } else {
      ctx.drawImage(img.tiles_nature, o.c * 128, o.f * 128, 128, 128, o.px - 32, o.y - 62, 64, 64);
    }
  }
  if (yo.golpe > 0.2) {
    ctx.strokeStyle = "rgba(255,255,255,.8)";
    ctx.lineWidth = 3;
    const a = [Math.PI / 2, Math.PI, 0, -Math.PI / 2][yo.dir];
    ctx.beginPath(); ctx.arc(yo.x, yo.y - 14, 28, a - 0.9, a + 0.9); ctx.stroke();
  }
  for (const t of textos) escribir(t.t, t.x, t.y, t.color);

  if (joy) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "rgba(255,255,255,.2)";
    ctx.beginPath(); ctx.arc(joy.x, joy.y, 50, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.6)";
    ctx.beginPath(); ctx.arc(joy.x + joy.dx, joy.y + joy.dy, 22, 0, 7); ctx.fill();
  }
}

let antes = 0;
function bucle(t) {
  actualizar(Math.min(0.05, (t - antes) / 1000));
  antes = t;
  dibujar();
  requestAnimationFrame(bucle);
}

Promise.all(nombres.map(cargar))
  .then(() => requestAnimationFrame(bucle))
  .catch(n => msg.textContent = "No se pudo cargar la imagen: " + n);
