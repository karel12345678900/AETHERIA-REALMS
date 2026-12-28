// ===== ARTE: armas con skin propia, habitantes de Umbría y monstruos nuevos =====

// Recorte [x, y, ancho, alto] de las 5 armas de cada clase, de la peor a la mejor
const SKINS = {
  guardian: [[19,12,201,215],[273,12,205,215],[528,12,207,215],[98,266,221,228],[390,257,243,237]],
  stalker: [[35,14,186,218],[287,12,190,220],[541,12,184,223],[97,262,261,235],[431,262,219,235]],
  rogue: [[30,7,214,241],[299,7,197,249],[548,7,206,242],[139,257,180,248],[404,256,240,249]],
  mage: [[60,7,167,245],[307,7,160,245],[559,3,179,249],[166,256,175,251],[446,256,171,251]],
  arcanist: [[42,18,186,225],[288,18,191,225],[533,7,222,239],[116,261,224,236],[408,256,235,251]],
  healer: [[67,9,221,247],[317,4,183,252],[578,4,161,252],[168,256,146,251],[407,256,160,252]],
  necromancer: [[18,9,232,238],[269,6,244,250],[523,1,223,250],[100,261,251,249],[406,256,282,255]],
  summoner: [[36,6,190,250],[303,10,195,246],[545,10,194,241],[125,256,165,250],[337,256,184,248]]
};
const NUEVOS_MOBS = [ // nombre, imagen, vida, daño, velocidad, xp, cobre, cantidad, x, y, tamaño
  ["Hongo venenoso", "hongo", 260, 28, 40, 220, 90, 0, 0, 0, 52],
  ["Espectro", "espectro", 300, 34, 70, 280, 120, 0, 0, 0, 56],
  ["Gólem de lava", "golem_lava", 800, 52, 40, 700, 400, 0, 0, 0, 76]
];
BICHOS.push(...NUEVOS_MOBS);
MANADAS.push(["hongo", 20, 150, 8], ["hongo", 45, 165, 6], ["espectro", 90, 115, 6],
  ["espectro", 112, 92, 5], ["golem_lava", 150, 172, 4], ["golem_lava", 172, 150, 4]);
SUELTA.hongo = 7;
SUELTA.espectro = 6;
SUELTA.golem_lava = 8;

const IMAGENES = [...Object.keys(SKINS).map(c => "armas_" + c), ...NUEVOS_MOBS.map(m => "mob_" + m[1]),
  "npc_runica", "npc_traficante", "npc_anciano", "npc_oraculo"];
nombres.push(...IMAGENES);
IMAGENES.forEach(n => cargar(n));

["npc_runica", "npc_traficante", "npc_anciano", "npc_oraculo"].forEach((n, i) => VECINOS[i].n = n);

// Espectros dentro de la cueva del Rey Esqueleto
const entrarBase = entrar;
entrar = () => {
  entrarBase();
  for (const x of [6, 14]) bicho("Espectro", "espectro", 300, 34, 70, 280, 120, 56, x, 4);
};

// Pinta un arma centrada en (x, y) sin deformarla
function pintarArma(g, clase, nivel, x, y, tam) {
  const hoja = img["armas_" + clase];
  if (!hoja) return;
  const [sx, sy, w, h] = SKINS[clase][nivel], k = tam / Math.max(w, h);
  g.drawImage(hoja, sx, sy, w, h, x - w * k / 2, y - h * k / 2, w * k, h * k);
}
function iconoArma(clase, nivel) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  c.className = "ico";
  c.style.width = c.style.height = "56px";
  pintarArma(c.getContext("2d"), clase, nivel, 64, 64, 124);
  return c;
}

// Iconos en el Herrero
const tiendaArte = tienda;
tienda = npc => {
  tiendaArte(npc);
  if (npc.nombre !== "Herrero") return;
  panel.querySelectorAll(".fila").forEach(d => {
    const nivel = CLASES[yo.clase].armas.indexOf(d.querySelector("b").textContent);
    if (nivel < 0) return;
    if (d.firstChild.tagName === "CANVAS") d.firstChild.remove();
    d.prepend(iconoArma(yo.clase, nivel));
  });
};

// Arma equipada en la mochila
const mochilaArte = $("mochila").onclick;
$("mochila").onclick = () => {
  if (!yo || pausa) return;
  mochilaArte();
  if (yo.arma < 0) return;
  const p = panel.firstChild;
  const d = linea(p, CLASES[yo.clase].armas[yo.arma], "+" + PODER_ARMA[yo.arma] + " de ataque", "Equipada", null, true);
  d.prepend(iconoArma(yo.clase, yo.arma));
  p.insertBefore(d, p.children[1]);
};

// El arma aparece junto al héroe cuando ataca
const dibujarArte = dibujar;
dibujar = () => {
  dibujarArte();
  if (yo.golpe <= 0 || yo.arma < 0) return;
  const zoom = Math.max(1.4, Math.min(canvas.width, canvas.height) / 330);
  const camX = Math.max(0, Math.min(W * T - canvas.width / zoom, yo.x - canvas.width / zoom / 2));
  const camY = Math.max(0, Math.min(H * T - canvas.height / zoom, yo.y - canvas.height / zoom / 2));
  const avance = 1 - yo.golpe / 0.5;
  const rumbo = [Math.PI / 2, Math.PI, 0, -Math.PI / 2][yo.dir];
  const quieta = yo.clase === "rogue" || yo.clase === "arcanist";
  const angulo = quieta ? rumbo : rumbo - 1.2 + avance * 2.4;
  const x = yo.x + Math.cos(angulo) * 26, y = yo.y - 16 + Math.sin(angulo) * 26;
  ctx.setTransform(zoom, 0, 0, zoom, -camX * zoom, -camY * zoom);
  if (yo.arma >= 2) disco(x, y, 11 + yo.arma * 2, CLASES[yo.clase].color, 0.3);
  ctx.save();
  ctx.translate(x, y);
  if (!quieta) ctx.rotate(angulo + Math.PI / 4);
  ctx.imageSmoothingEnabled = true;
  pintarArma(ctx, yo.clase, yo.arma, 0, 0, 30 + yo.arma * 3);
  ctx.restore();
};
