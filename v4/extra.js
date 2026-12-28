// ===== V4: carga, portada, barricada, aldea, botín y misiones =====
document.head.insertAdjacentHTML("beforeend", `<style>
#carga{position:fixed;inset:0;z-index:9;background:#0c0a18 url(../assets/portada.jpg) center/cover;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;padding-bottom:12vh;text-shadow:0 2px 4px #000;font-weight:bold}
#carga div{width:75%;height:18px;border:3px solid #e8c36a;border-radius:10px;background:#000a;overflow:hidden;margin:8px}
#carga i{display:block;height:100%;width:0;background:#e8a62e}
#panel.portada{background:url(../assets/portada.jpg) center/cover}
.portada .caja{background:none;border:0;margin-top:52vh}
.portada h1{position:absolute;top:8px;left:0;right:0;font-size:38px;text-shadow:0 3px 0 #6b3d0c,0 0 12px #000}
.portada canvas{display:none}
#mochila{right:6px;top:58px;width:44px;height:44px;font-size:20px}
.ico{width:44px;height:44px}
</style>`);
document.body.insertAdjacentHTML("beforeend",
  '<button id="mochila" class="redondo">🎒</button><div id="carga"><span></span><div><i></i></div></div>');

// ---------- Barra de carga ----------
cargar("items");
cargar("tiles_props");
const reloj = setInterval(() => {
  const total = new Set(nombres).size + 2, listo = Object.keys(img).length;
  const pct = Math.floor(100 * listo / total);
  $("carga").querySelector("i").style.width = pct + "%";
  $("carga").querySelector("span").textContent = "Cargando Aetheria... " + pct + "%";
  if (listo >= total) { clearInterval(reloj); $("carga").remove(); }
}, 100);

// ---------- Portada ----------
const verBase = ver, portadaBase = portada;
ver = titulo => { panel.classList.remove("portada"); return verBase(titulo); };
portada = () => { portadaBase(); panel.classList.add("portada"); };

// ---------- Barricada ----------
const MURO = { x0: 15, x1: 35, y0: 16, y1: 34 };
function colocar(x, y, datos) {
  for (let i = objetos.length - 1; i >= 0; i--) {
    const o = objetos[i];
    if (o.tipo === "arbol" && Math.floor(o.px / T) === x && o.y === (y + 1) * T) objetos.splice(i, 1);
  }
  bloquear(x, y);
  objetos.push(Object.assign({ tipo: "casa", px: x * T, py: y * T, y: (y + 1) * T }, datos));
}
for (let x = MURO.x0; x <= MURO.x1; x++)
  for (let y = MURO.y0; y <= MURO.y1; y++) {
    const borde = x === MURO.x0 || x === MURO.x1 || y === MURO.y0 || y === MURO.y1;
    const puerta = x === 25 || x === 26 || y === 25 || y === 26;
    if (borde && !puerta) colocar(x, y, { muro: true });
  }

// ---------- Adornos: recorte [x, y, ancho, alto] de tiles_props ----------
const COSAS = { barril: [5, 4, 48, 17], caja: [208, 4, 45, 17], saco: [313, 5, 44, 16],
  farol: [315, 24, 35, 25], fuente: [3, 76, 59, 22], pozo: [148, 76, 57, 24], yunque: [6, 187, 56, 18] };
for (const [x, y, cosa] of [[22, 23, "barril"], [17, 23, "yunque"], [33, 23, "caja"], [33, 24, "saco"],
  [23, 23, "farol"], [28, 23, "farol"], [23, 30, "farol"], [28, 30, "farol"], [22, 20, "pozo"],
  [28, 20, "fuente"], [16, 33, "barril"], [34, 33, "caja"], [16, 17, "saco"], [34, 17, "barril"]])
  colocar(x, y, { cosa });

// ---------- Muros, adornos y casas nuevas ----------
const teja = (col, fila, x, y, w, h) => ctx.drawImage(img.tiles_roof, col, fila, 35, 25, x, y, w, h);
dibujarCasa = o => {
  if (o.muro) return ctx.drawImage(img.tiles_wall, 4, 3, 35, 25, o.px, o.py - 8, T + 0.5, T + 8);
  if (o.cosa) {
    if (img.tiles_props) ctx.drawImage(img.tiles_props, ...COSAS[o.cosa], o.px - 2, o.py + 2, 36, 28);
    return;
  }
  const y = [3, 66, 130, 194][o.color];
  for (let i = 0; i < 4; i++)
    for (let j = 1; j < 3; j++)
      ctx.drawImage(img.tiles_wall, 5, 4, 33, 23, o.px + i * T, o.py + j * T, T, T);
  for (let i = 0; i < 4; i++) {
    teja(3, y, o.px + i * T - 1, o.py - 14, T + 2, 28);
    teja(3, y, o.px + i * T - 1, o.py + 10, T + 2, 28);
  }
  teja(239, y, o.px + 36, o.py + 8, 56, 40);
  ctx.fillStyle = "#4a2c17";
  ctx.fillRect(o.px + 52, o.py + 68, 24, 28);
  for (const dx of [12, 98]) {
    ctx.fillStyle = "#2b1a0e"; ctx.fillRect(o.px + dx, o.py + 56, 18, 18);
    ctx.fillStyle = "#ffd86b"; ctx.fillRect(o.px + dx + 3, o.py + 59, 12, 12);
  }
};

// Los monstruos no pueden cruzar las puertas
const dentro = m => m.x > MURO.x0 * T && m.x < (MURO.x1 + 1) * T && m.y > MURO.y0 * T && m.y < (MURO.y1 + 1) * T;
const actualizarBase = actualizar;
actualizar = dt => {
  const antes = monstruos.map(m => [m.x, m.y]);
  actualizarBase(dt);
  monstruos.forEach((m, i) => { if (dentro(m)) [m.x, m.y] = antes[i]; });
};

// ---------- Botín: el número es la posición en items.png ----------
const BOTIN = [["Baba verde", 8], ["Ala de murciélago", 12], ["Cola de rata", 14], ["Colmillo de lobo", 40],
  ["Colmillo de jabalí", 55], ["Garra de oso", 90], ["Hueso antiguo", 110], ["Veneno de araña", 130],
  ["Piedra rúnica", 250], ["Baba sombría", 190], ["Escama de dragón", 6000], null, null,
  ["Anillo de zafiro", 1500], ["Amuleto arcano", 3500]];
const SUELTA = { slime_small: 0, bat_small: 1, rat_small: 2, rat_giant: 2, wolf: 3, boar: 4, bear: 5,
  skeleton: 6, spider: 7, golem: 8, dark_slime: 9, dragon: 10 };

const MISIONES = {
  Sanadora: { bicho: "slime_small", que: "slimes", n: 8, cobre: 150, xp: 80 },
  Mercader: { bicho: "rat_small", que: "ratas", n: 8, cobre: 300, xp: 150 },
  Herrero: { bicho: "wolf", que: "lobos", n: 6, cobre: 800, xp: 350 },
  Alquimista: { bicho: "spider", que: "arañas", n: 5, cobre: 2500, xp: 900 }
};

function ico(i) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  c.className = "ico";
  if (img.items) c.getContext("2d").drawImage(img.items, i % 4 * 128, Math.floor(i / 4) * 128, 128, 128, 0, 0, 128, 128);
  return c;
}

guardar = () => {
  const d = {};
  for (const k in nuevoHeroe("guardian")) d[k] = yo[k];
  d.bolsa = yo.bolsa || {};
  d.misiones = yo.misiones || {};
  try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch (e) {}
};

const herirBase = herir;
herir = (m, dano) => {
  const vivo = !m.muerto;
  herirBase(m, dano);
  if (!vivo || !m.muerto) return;
  yo.bolsa = yo.bolsa || {};
  const caen = [];
  if (m.sprite === "dragon" || Math.random() < 0.6) caen.push(SUELTA[m.sprite]);
  if (Math.random() < 0.03) caen.push(13);
  if (Math.random() < 0.01) caen.push(14);
  caen.forEach((i, n) => {
    yo.bolsa[i] = (yo.bolsa[i] || 0) + 1;
    texto(m.x, m.y - 60 - n * 12, BOTIN[i][0], "#8fe3ff");
  });
  for (const quien in yo.misiones || {})
    if (MISIONES[quien].bicho === m.sprite && yo.misiones[quien] < MISIONES[quien].n) {
      yo.misiones[quien]++;
      texto(yo.x, yo.y - 65, "Misión " + yo.misiones[quien] + "/" + MISIONES[quien].n, "#ffe14a");
    }
  guardar();
};

function listaBotin(p, vender, refrescar) {
  let hay = false;
  for (const i in yo.bolsa || {}) {
    if (!yo.bolsa[i]) continue;
    hay = true;
    const [nombre, valor] = BOTIN[i];
    const d = linea(p, nombre + " x" + yo.bolsa[i], "Vale " + dinero(valor) + " cada uno",
      vender ? "Vender todo" : "Guardado", () => {
        yo.cobre += valor * yo.bolsa[i];
        delete yo.bolsa[i];
        guardar();
        refrescar();
      }, !vender);
    d.prepend(ico(Number(i)));
  }
  if (!hay) p.insertAdjacentHTML("beforeend", "<p>Aún no tienes botín. ¡Sal a cazar!</p>");
}

const tiendaBase = tienda;
tienda = npc => {
  tiendaBase(npc);
  const p = panel.firstChild, cierre = p.lastChild, q = MISIONES[npc.nombre];
  yo.misiones = yo.misiones || {};
  const van = yo.misiones[npc.nombre], lista = van === q.n;
  linea(p, "📜 Misión: caza " + q.n + " " + q.que,
    "Premio: " + dinero(q.cobre) + " y " + q.xp + " XP" + (van === undefined ? "" : "<br>Llevas " + van + "/" + q.n),
    lista ? "Cobrar" : van === undefined ? "Aceptar" : "En curso", () => {
      if (lista) {
        yo.cobre += q.cobre;
        yo.xp += q.xp;
        delete yo.misiones[npc.nombre];
        while (yo.xp >= yo.nivel * 100) { yo.xp -= yo.nivel * 100; yo.nivel++; }
      } else yo.misiones[npc.nombre] = 0;
      guardar();
      tienda(npc);
    }, van !== undefined && !lista);
  if (npc.nombre === "Mercader") {
    p.insertAdjacentHTML("beforeend", "<h2>Vender botín</h2>");
    listaBotin(p, true, () => tienda(npc));
  }
  p.appendChild(cierre);
};

$("mochila").onclick = () => {
  if (!yo || pausa) return;
  const p = ver("Mochila");
  listaBotin(p, false);
  for (const quien in yo.misiones || {})
    p.insertAdjacentHTML("beforeend", "<p>📜 " + quien + ": " + yo.misiones[quien] + "/" + MISIONES[quien].n +
      " " + MISIONES[quien].que + "</p>");
  boton(p, "Cerrar", cerrar);
};
