// ===== V5: cueva, jefe, mascota, poderes, efectos, sonido y minimapa =====
const NUEVAS = ["boss_rey_esqueleto", "cueva", "entrada_cueva", "equipo", "habilidades", "pet_lobo", "fx_effects"];
nombres.push(...NUEVAS);
NUEVAS.forEach(n => cargar(n));

// ---------- Sonido ----------
let audio = null;
addEventListener("pointerdown", () => {
  try { audio = audio || new AudioContext(); audio.resume(); } catch (e) {}
});
function sonido(f, fin, dur, tipo = "square") {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.type = tipo;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(fin, t + dur);
  g.gain.setValueAtTime(0.05, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(audio.destination);
  o.start(t);
  o.stop(t + dur);
}

// ---------- Efectos: [x, y, tamaño] de cada cuadro en fx_effects.png ----------
const FX = {
  golpe: [[32, 100, 50], [100, 100, 56], [178, 100, 66], [260, 100, 76], [355, 100, 88]],
  luz: [[45, 321, 80], [145, 321, 80], [248, 321, 80], [352, 321, 80]]
};
const efectos = [];
const efecto = (tipo, x, y, tam) => efectos.push({ tipo, x, y, tam, t: 0 });

// ---------- Cueva ----------
let enCueva = false, fuera = null;
const CUEVA = { w: 20, h: 16 };
const PUERTA = { x: 30 * T, y: 47.6 * T }, SALIDA = { x: 10 * T, y: 14 * T };
for (let x = 28; x < 32; x++)
  for (let y = 44; y < 48; y++) {
    for (let i = objetos.length - 1; i >= 0; i--)
      if (objetos[i].tipo === "arbol" && Math.floor(objetos[i].px / T) === x && objetos[i].y === (y + 1) * T)
        objetos.splice(i, 1);
    if (y < 47) bloquear(x, y); else solidos.delete(x + "," + y);
  }
objetos.push({ tipo: "casa", entrada: true, px: 28 * T, py: 43 * T, y: 47 * T });
const casaBase = dibujarCasa;
dibujarCasa = o => {
  if (!o.entrada) return casaBase(o);
  if (img.entrada_cueva) ctx.drawImage(img.entrada_cueva, o.px, o.py, 4 * T, 4 * T);
};

const rocas = new Set();
for (let x = 0; x < CUEVA.w; x++)
  for (let y = 0; y < CUEVA.h; y++) {
    const borde = x === 0 || y === 0 || x === CUEVA.w - 1 || y === CUEVA.h - 1;
    const pilar = (x === 5 || x === 14) && (y === 5 || y === 10);
    const pared = y === 7 && (x < 8 || x > 12);
    if (borde || pilar || pared) rocas.add(x + "," + y);
  }

function bicho(nombre, sprite, vida, dano, vel, xp, cobre, tam, cx, cy) {
  monstruos.push({ nombre, sprite, max: vida, vida, dano, vel, xp, cobre, tam, x: cx * T, y: cy * T,
    casaX: cx * T, casaY: cy * T, dir: 0, paso: 0, espera: 0, muerto: 0 });
}
function entrar() {
  img.mob_rey = img.boss_rey_esqueleto;
  fuera = { bichos: monstruos.splice(0), objetos: objetos.splice(0), solidos: [...solidos] };
  solidos.clear();
  rocas.forEach(r => solidos.add(r));
  for (const x of [3, 7, 13, 17]) bicho("Esqueleto", "skeleton", 220, 24, 55, 170, 70, 56, x, 9);
  for (const x of [4, 10, 16]) bicho("Murciélago", "bat_small", 90, 14, 75, 60, 20, 40, x, 12);
  for (const x of [3, 16]) bicho("Araña", "spider", 200, 27, 80, 190, 80, 52, x, 5);
  bicho("REY ESQUELETO", "rey", 2600, 42, 55, 2000, 8000, 110, 10, 3);
  enCueva = true;
  yo.x = SALIDA.x; yo.y = SALIDA.y - 20;
  balas.length = textos.length = efectos.length = 0;
  sonido(200, 60, 0.6, "sawtooth");
}
function salir(mover) {
  monstruos.splice(0, monstruos.length, ...fuera.bichos);
  objetos.splice(0, objetos.length, ...fuera.objetos);
  solidos.clear();
  fuera.solidos.forEach(s => solidos.add(s));
  enCueva = false;
  if (mover) { yo.x = PUERTA.x; yo.y = PUERTA.y; }
  balas.length = efectos.length = 0;
}

const sueloBase = dibujarSuelo;
dibujarSuelo = (camX, camY, vw, vh) => {
  if (!enCueva) return sueloBase(camX, camY, vw, vh);
  ctx.fillStyle = "#08060c";
  ctx.fillRect(camX - 20, camY - 20, vw + 40, vh + 40);
  if (!img.cueva) return;
  for (let x = 0; x < CUEVA.w; x++)
    for (let y = 0; y < CUEVA.h; y++) {
      const fila = rocas.has(x + "," + y) ? 2 : y < 7 ? 1 : 0;
      const col = Math.floor(azar(x, y) * 4);
      ctx.drawImage(img.cueva, col * 128 + 5, fila * 128 + 5, 118, 118, x * T, y * T, T + 0.5, T + 0.5);
    }
  ctx.fillStyle = "#e8c36a";
  ctx.fillRect(SALIDA.x - 14, SALIDA.y + 8, 28, 5);
};

SUELTA.rey = 15;
BOTIN[15] = ["Corona del Rey", 9000];

// ---------- Recortar iconos (quita el fondo de cuadritos) ----------
function recorte(hoja, i, limpiar) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  if (!img[hoja]) return c;
  g.drawImage(img[hoja], i % 4 * 128, Math.floor(i / 4) * 128, 128, 128, 0, 0, 128, 128);
  if (!limpiar) return c;
  const d = g.getImageData(0, 0, 128, 128), p = d.data, pila = [], visto = new Set();
  for (let n = 0; n < 128; n++) pila.push(n, 16256 + n, n * 128, n * 128 + 127);
  while (pila.length) {
    const k = pila.pop();
    if (k < 0 || k >= 16384 || visto.has(k)) continue;
    visto.add(k);
    const r = p[k * 4], v = p[k * 4 + 1], a = p[k * 4 + 2];
    if (r < 190 || Math.max(r, v, a) - Math.min(r, v, a) > 18) continue;
    p[k * 4 + 3] = 0;
    pila.push(k - 1, k + 1, k - 128, k + 128);
  }
  g.putImageData(d, 0, 0);
  return c;
}

// ---------- Un poder distinto para cada clase ----------
const PODERES = { guardian: [1, "Baluarte"], stalker: [15, "Puñalada letal"], rogue: [2, "Lluvia de flechas"],
  mage: [5, "Ventisca"], arcanist: [7, "Meteoro"], healer: [9, "Luz sagrada"],
  necromancer: [10, "Drenar vida"], summoner: [12, "Furia de la manada"] };

const curar = parte => {
  yo.vida = Math.min(vidaMax(), yo.vida + vidaMax() * parte);
  efecto("luz", yo.x, yo.y - 16, 70);
};
habilidad = () => {
  if (pausa || yo.recarga > 0) return;
  const c = yo.clase, a = ataque(), cerca = cercanos(160);
  if (!cerca.length && c !== "healer" && c !== "guardian") return;
  yo.recarga = 8;
  yo.golpe = 0.5;
  sacudida = 0.3;
  sonido(300, 900, 0.35, "sawtooth");
  texto(yo.x, yo.y - 60, PODERES[c][1], CLASES[c].color);
  const pegar = (lista, mult) => lista.forEach(m => {
    efecto("golpe", m.x, m.y - 16, 56);
    herir(m, Math.round(a * mult));
  });
  if (c === "guardian") { curar(0.3); pegar(cercanos(90), 1.5); }
  else if (c === "stalker") pegar(cerca.slice(0, 1), 4.5);
  else if (c === "rogue") pegar(cerca.slice(0, 5), 1.8);
  else if (c === "mage") { cerca.forEach(m => m.espera = 4); pegar(cerca, 1.6); }
  else if (c === "arcanist") {
    const centro = cerca[0];
    efecto("golpe", centro.x, centro.y, 130);
    pegar(monstruos.filter(m => !m.muerto && Math.hypot(m.x - centro.x, m.y - centro.y) < 80), 3);
  } else if (c === "healer") { curar(0.65); pegar(cercanos(90), 1); }
  else if (c === "necromancer") { pegar(cerca, 1.6); curar(Math.min(0.6, cerca.length * 0.15)); }
  else { furia = 8; pegar(cerca.slice(0, 3), 1.5); }
};

// ---------- Mascota ----------
let furia = 0;
const lobo = { x: 0, y: 0, dir: 0, paso: 0, espera: 0 };
const tieneLobo = () => yo.mascota || yo.clase === "summoner";
function moverLobo(dt) {
  furia = Math.max(0, furia - dt);
  if (!tieneLobo()) return;
  if (Math.hypot(lobo.x - yo.x, lobo.y - yo.y) > 250) { lobo.x = yo.x - 20; lobo.y = yo.y; }
  const presa = cercanos(110)[0], meta = presa || { x: yo.x - 26, y: yo.y + 6 };
  const l = Math.hypot(meta.x - lobo.x, meta.y - lobo.y);
  if (l > 20) {
    const mx = (meta.x - lobo.x) / l, my = (meta.y - lobo.y) / l;
    lobo.x += mx * 140 * dt; lobo.y += my * 140 * dt;
    lobo.dir = fila(mx, my);
    lobo.paso += dt * 9;
  } else lobo.paso = 0;
  lobo.espera -= dt;
  if (presa && l < 30 && lobo.espera <= 0) {
    lobo.espera = furia ? 0.4 : 1.3;
    herir(presa, Math.round(ataque() * (furia ? 0.9 : 0.4)));
  }
}

const guardarBase = guardar;
guardar = () => {
  guardarBase();
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE));
    d.mascota = !!yo.mascota;
    localStorage.setItem(CLAVE, JSON.stringify(d));
  } catch (e) {}
};

// ---------- Golpes, sonido y botones ----------
const herirNivel = herir;
herir = (m, dano) => {
  if (m.muerto) return;
  const nivel = yo.nivel;
  herirNivel(m, dano);
  sonido(220, 70, 0.08);
  if (m.muerto) { efecto("golpe", m.x, m.y - 16, m.tam); sonido(500, 90, 0.18); }
  if (yo.nivel > nivel) { efecto("luz", yo.x, yo.y - 16, 90); sonido(400, 1200, 0.5, "triangle"); }
};

const hudBase = pintarHud;
pintarHud = seguro => {
  hudBase(seguro);
  const hab = $("hab");
  if (hab.dataset.clase !== yo.clase && img.habilidades) {
    hab.dataset.clase = yo.clase;
    hab.style.backgroundImage = "url(" + recorte("habilidades", PODERES[yo.clase][0], true).toDataURL() + ")";
  }
  hab.textContent = yo.recarga > 0 ? Math.ceil(yo.recarga) : "";
  const b = $("hablar"), meta = enCueva ? SALIDA : PUERTA;
  if (enCueva) $("msg").textContent = "Cueva del Rey Esqueleto";
  if (Math.hypot(yo.x - meta.x, yo.y - meta.y) < 45) {
    b.style.display = "block";
    b.textContent = enCueva ? "🚪 Salir" : "🕳️ Entrar";
    b.onclick = () => enCueva ? salir(true) : entrar();
  } else b.textContent = "💬 Hablar";
};

const actualizarV4 = actualizar;
actualizar = dt => {
  if (enCueva && yo.x === inicio.x && yo.y === inicio.y) salir(false);
  actualizarV4(dt);
  moverLobo(dt);
  efectos.forEach(e => e.t += dt);
  for (let i = efectos.length - 1; i >= 0; i--)
    if (efectos[i].t * 12 >= FX[efectos[i].tipo].length) efectos.splice(i, 1);
};

// ---------- Lobo, efectos y minimapa en pantalla ----------
const dibujarBase = dibujar;
dibujar = () => {
  dibujarBase();
  const zoom = Math.max(1.4, Math.min(canvas.width, canvas.height) / 330);
  const vw = canvas.width / zoom, vh = canvas.height / zoom;
  const camX = Math.max(0, Math.min(W * T - vw, yo.x - vw / 2));
  const camY = Math.max(0, Math.min(H * T - vh, yo.y - vh / 2));
  ctx.setTransform(zoom, 0, 0, zoom, -camX * zoom, -camY * zoom);
  if (tieneLobo() && img.pet_lobo)
    ctx.drawImage(img.pet_lobo, Math.floor(lobo.paso) % 4 * 128, lobo.dir * 128, 128, 128,
      lobo.x - 18, lobo.y - 26, 36, 36);
  for (const e of efectos) {
    const c = FX[e.tipo][Math.floor(e.t * 12)];
    if (c && img.fx_effects)
      ctx.drawImage(img.fx_effects, c[0] - c[2] / 2, c[1] - c[2] / 2, c[2], c[2],
        e.x - e.tam / 2, e.y - e.tam / 2, e.tam, e.tam);
  }
  const ancho = enCueva ? CUEVA.w : W, k = 80 / ancho / T;
  ctx.setTransform(1, 0, 0, 1, canvas.width - 88, 112);
  ctx.fillStyle = "#000a";
  ctx.fillRect(0, 0, 80, enCueva ? 64 : 80);
  const punto = (x, y, color, r = 2) => { ctx.fillStyle = color; ctx.fillRect(x * k - r / 2, y * k - r / 2, r, r); };
  if (!enCueva) {
    ctx.strokeStyle = "#999";
    ctx.strokeRect(MURO.x0 * T * k, MURO.y0 * T * k, 20 * T * k, 18 * T * k);
    punto(PUERTA.x, PUERTA.y, "#c9f", 5);
  }
  for (const m of monstruos) if (!m.muerto) punto(m.x, m.y, m.tam > 100 ? "#ff2" : "#f44", m.tam > 100 ? 5 : 2);
  punto(yo.x, yo.y, "#fff", 4);
};

// ---------- Iconos en la tienda y mascota a la venta ----------
const ICONO_ARMA = { guardian: 0, stalker: 1, rogue: 2, mage: 3, arcanist: 4, healer: 5, necromancer: 6, summoner: 7 };
const tiendaV4 = tienda;
tienda = npc => {
  tiendaV4(npc);
  const p = panel.firstChild;
  if (npc.nombre === "Herrero")
    p.querySelectorAll(".fila").forEach(d => {
      const n = d.querySelector("b").textContent, a = ARMADURAS.indexOf(n);
      const i = a >= 0 ? [10, 11, 12, 12, 8][a] : CLASES[yo.clase].armas.includes(n) ? ICONO_ARMA[yo.clase] : -1;
      if (i < 0) return;
      const c = recorte("equipo", i);
      c.className = "ico";
      d.prepend(c);
    });
  if (npc.nombre === "Mercader" && !tieneLobo()) {
    const d = linea(p, "Cachorro de lobo", "Te sigue y muerde · " + dinero(5000), "Adoptar",
      () => comprar(5000, () => yo.mascota = true, () => tienda(npc)), yo.cobre < 5000);
    p.insertBefore(d, p.children[2]);
  }
};
