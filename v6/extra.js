// ===== V6: tres hechizos, ataques de jefe y equipo con rarezas =====
document.head.insertAdjacentHTML("beforeend", `<style>
#h1{right:108px;bottom:102px;width:56px;height:56px}
#h2{right:182px;bottom:30px;width:56px;height:56px}
#hablar{bottom:205px}
</style>`);
document.body.insertAdjacentHTML("beforeend", '<button id="h1" class="redondo"></button><button id="h2" class="redondo"></button>');

// ---------- Hechizos: nombre, icono, nivel, espera y qué hace ----------
const golpear = (lista, mult) => lista.forEach(m => {
  efecto("golpe", m.x, m.y - 16, 60);
  herir(m, Math.round(ataque() * mult));
});
let escudo = 0;
const HECHIZOS = {
  fuego: ["Bola de fuego", 4, 1, 5, "Gran daño a un enemigo", t => golpear(t.slice(0, 1), 3)],
  cura: ["Curación", 8, 1, 12, "Recupera 40% de vida", () => curar(0.4)],
  raices: ["Raíces", 13, 3, 10, "Inmoviliza a los cercanos", t => { t.forEach(m => m.hielo = 4); golpear(t, 0.5); }],
  rayo: ["Rayo", 6, 5, 9, "Golpea a tres enemigos", t => golpear(t.slice(0, 3), 2)],
  escudo: ["Escudo divino", 1, 7, 18, "4 segundos sin daño", () => { escudo = 4; efecto("luz", yo.x, yo.y - 16, 90); }],
  meteoro: ["Meteoro", 7, 10, 15, "Explosión en área", t => golpear(t, 2.5)]
};
const SIN_OBJETIVO = ["cura", "escudo"];
const esperas = {};

function lanzar(ranura) {
  if (!yo || pausa) return;
  const id = (yo.hechizos || ["fuego", "cura"])[ranura], h = HECHIZOS[id];
  if (esperas[id] > 0) return;
  const blancos = cercanos(150);
  if (!blancos.length && !SIN_OBJETIVO.includes(id)) return;
  esperas[id] = h[3];
  texto(yo.x, yo.y - 58, h[0], "#8fe3ff");
  sonido(500, 1000, 0.25, "triangle");
  h[5](blancos);
}
["h1", "h2"].forEach((b, i) => $(b).addEventListener("pointerdown", e => { e.preventDefault(); lanzar(i); }));

function libro() {
  const p = ver("Libro de hechizos");
  const puestos = yo.hechizos || ["fuego", "cura"];
  for (const id in HECHIZOS) {
    const [nombre, icono, nivel, espera, ayudaTexto] = HECHIZOS[id];
    const usando = puestos.includes(id);
    const d = linea(p, nombre, ayudaTexto + "<br>Nivel " + nivel + " · espera " + espera + "s",
      usando ? "Puesto" : "Usar", () => {
        yo.hechizos = [id, puestos[0]];
        guardar();
        libro();
      }, usando || yo.nivel < nivel);
    const c = recorte("habilidades", icono, true);
    c.className = "ico";
    d.prepend(c);
  }
  boton(p, "Cerrar", cerrar);
}

// ---------- Equipo con rarezas: se pone solo si es mejor ----------
const RAREZAS = [["Común", "#ffffff", 1], ["Raro", "#5ac8ff", 5], ["Épico", "#c06bff", 20], ["Legendario", "#ffb02e", 80]];
const PIEZAS = {
  manos: { nombre: "Guanteletes", icono: 14, efecto: "daño", bono: [6, 12, 22, 40] },
  cabeza: { nombre: "Yelmo", icono: 9, efecto: "defensa", bono: [6, 12, 20, 32] }
};
const bono = sitio => {
  const r = (yo.piezas || {})[sitio];
  return r === undefined ? 0 : PIEZAS[sitio].bono[r] / 100;
};
function soltarPieza(x, y, deJefe) {
  const n = Math.random();
  const r = deJefe ? (n < 0.3 ? 3 : 2) : n < 0.02 ? 3 : n < 0.1 ? 2 : n < 0.35 ? 1 : 0;
  const sitio = Math.random() < 0.5 ? "manos" : "cabeza";
  const nombre = PIEZAS[sitio].nombre + " " + RAREZAS[r][0];
  yo.piezas = yo.piezas || {};
  if (yo.piezas[sitio] === undefined || r > yo.piezas[sitio]) {
    yo.piezas[sitio] = r;
    texto(x, y - 80, "¡" + nombre + "!", RAREZAS[r][1]);
    sonido(600, 1400, 0.4, "triangle");
  } else {
    const valor = RAREZAS[r][2] * 60;
    yo.cobre += valor;
    texto(x, y - 80, nombre + " vendido: " + dinero(valor), RAREZAS[r][1]);
  }
  guardar();
}

const herirV6 = herir;
herir = (m, dano) => {
  const vivo = !m.muerto;
  herirV6(m, Math.round(dano * (1 + bono("manos"))));
  if (vivo && m.muerto && (m.tam > 100 || Math.random() < 0.08)) soltarPieza(m.x, m.y, m.tam > 100);
};

const guardarV6 = guardar;
guardar = () => {
  guardarV6();
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE));
    d.hechizos = yo.hechizos;
    d.piezas = yo.piezas;
    localStorage.setItem(CLAVE, JSON.stringify(d));
  } catch (e) {}
};

// ---------- Jefes: círculos rojos que hay que esquivar ----------
const zonas = [];
let reloj6 = 0;
const actualizarV6 = actualizar;
actualizar = dt => {
  escudo = Math.max(0, escudo - dt);
  for (const id in esperas) esperas[id] = Math.max(0, esperas[id] - dt);
  const protege = escudo > 0 ? 0 : 1 - bono("cabeza");
  for (const m of monstruos) {
    m.danoBase = m.danoBase || m.dano;
    m.velBase = m.velBase || m.vel;
    m.dano = Math.ceil(m.danoBase * protege);
    m.hielo = Math.max(0, (m.hielo || 0) - dt);
    m.vel = m.hielo ? 0 : m.velBase;
  }
  reloj6 -= dt;
  const jefe = monstruos.find(m => !m.muerto && m.tam > 100 && Math.hypot(m.x - yo.x, m.y - yo.y) < 240);
  if (jefe && reloj6 <= 0) {
    reloj6 = 4;
    const dano = Math.round(jefe.danoBase * 1.8);
    zonas.push({ x: yo.x, y: yo.y, r: 55, t: 1.3, dano });
    for (let i = 0; i < 3; i++)
      zonas.push({ x: yo.x + Math.random() * 220 - 110, y: yo.y + Math.random() * 220 - 110, r: 38, t: 1.3, dano });
    sonido(120, 80, 0.5, "sawtooth");
  }
  for (let i = zonas.length - 1; i >= 0; i--) {
    const z = zonas[i];
    z.t -= dt;
    if (z.t > 0) continue;
    efecto("golpe", z.x, z.y, z.r * 2.4);
    sacudida = 0.3;
    if (Math.hypot(yo.x - z.x, yo.y - z.y) < z.r) {
      const d = Math.ceil(z.dano * protege);
      yo.vida -= d;
      texto(yo.x, yo.y - 35, "-" + d, "#ff6b6b");
    }
    zonas.splice(i, 1);
  }
  const antes = [yo.x, yo.y];
  actualizarV6(dt);
  if (Math.hypot(yo.x - antes[0], yo.y - antes[1]) > 200) zonas.length = 0;
};

// Las zonas se pintan en el suelo
const sueloV6 = dibujarSuelo;
dibujarSuelo = (camX, camY, vw, vh) => {
  sueloV6(camX, camY, vw, vh);
  for (const z of zonas) {
    disco(z.x, z.y, z.r, "#ff2020", 0.3);
    disco(z.x, z.y, z.r * Math.max(0, 1 - z.t / 1.3), "#ff2020", 0.45);
  }
  if (escudo > 0) disco(yo.x, yo.y - 14, 30, "#ffe66b", 0.35);
};

// ---------- Botones y menús ----------
const hudV6 = pintarHud;
pintarHud = seguro => {
  hudV6(seguro);
  const puestos = yo.hechizos || ["fuego", "cura"];
  ["h1", "h2"].forEach((b, i) => {
    const id = puestos[i], el = $(b);
    if (el.dataset.id !== id && img.habilidades) {
      el.dataset.id = id;
      el.style.backgroundImage = "url(" + recorte("habilidades", HECHIZOS[id][1], true).toDataURL() + ")";
    }
    el.textContent = esperas[id] > 0 ? Math.ceil(esperas[id]) : "";
  });
};

const pausaBase = $("menubtn").onclick;
$("menubtn").onclick = () => {
  pausaBase();
  boton(panel.firstChild, "📖 Hechizos", libro);
};
const mochilaBase = $("mochila").onclick;
$("mochila").onclick = () => {
  if (!yo || pausa) return;
  mochilaBase();
  const p = panel.firstChild, cierre = p.lastChild;
  p.insertAdjacentHTML("beforeend", "<h2>Equipo especial</h2>");
  for (const sitio in PIEZAS) {
    const r = (yo.piezas || {})[sitio], q = PIEZAS[sitio];
    const d = linea(p, q.nombre + (r === undefined ? "" : " " + RAREZAS[r][0]),
      r === undefined ? "Aún no tienes" : "+" + q.bono[r] + "% de " + q.efecto, "Puesto", null, true);
    const c = recorte("equipo", q.icono);
    c.className = "ico";
    d.prepend(c);
  }
  p.appendChild(cierre);
};
