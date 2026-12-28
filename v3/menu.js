// ===== MENÚS: portada, héroes, vestuario y tiendas =====
const panel = $("panel");

function ver(titulo) {
  pausa = true;
  joy = null;
  panel.style.display = "block";
  panel.innerHTML = '<div class="caja"><h2>' + titulo + "</h2></div>";
  panel.scrollTop = 0;
  return panel.firstChild;
}
function cerrar() { panel.style.display = "none"; pausa = false; }

function boton(donde, t, accion, apagado) {
  const b = document.createElement("button");
  b.className = "boton";
  b.textContent = t;
  b.disabled = !!apagado;
  b.onclick = accion;
  donde.appendChild(b);
}
function linea(donde, titulo, detalle, t, accion, apagado) {
  const d = document.createElement("div");
  d.className = "fila";
  d.innerHTML = "<div><b>" + titulo + "</b><br>" + detalle + "</div>";
  boton(d, t, accion, apagado);
  donde.appendChild(d);
  return d;
}
function retrato(clase, tinte) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  c.style.width = c.style.height = "96px";
  const g = c.getContext("2d");
  if (tinte) g.filter = "hue-rotate(" + tinte + "deg)";
  g.drawImage(img["walk_" + clase], 0, 0, 128, 128, 0, 0, 128, 128);
  return c;
}

function portada() {
  const p = ver(""), partida = leer();
  p.firstChild.outerHTML = "<h1>AETHERIA<br>REALMS</h1>";
  if (partida) {
    p.appendChild(retrato(partida.clase, TINTES[partida.tinte][1]));
    boton(p, "▶ Continuar (nivel " + partida.nivel + ")", () => { preparar(partida); cerrar(); });
  }
  boton(p, "⚔️ Nuevo héroe", heroes);
  if (partida) boton(p, "👕 Vestuario", () => { preparar(partida); vestuario(); });
  boton(p, "❓ Cómo jugar", ayuda);
}

function heroes() {
  const p = ver("Elige tu héroe");
  for (const id in CLASES) {
    const c = CLASES[id];
    const d = linea(p, c.nombre, "Vida " + c.vida + " · Ataque " + c.atk + "<br>" +
      (c.alcance > 60 ? "A distancia" : "Cuerpo a cuerpo"), "Elegir", () => {
      if (leer() && !confirm("Se borrará tu héroe anterior. ¿Seguir?")) return;
      preparar(nuevoHeroe(id));
      guardar();
      cerrar();
    });
    d.prepend(retrato(id));
  }
  boton(p, "Volver", portada);
}

function ayuda() {
  const p = ver("Cómo jugar");
  p.insertAdjacentHTML("beforeend", "<p>Arrastra el dedo para caminar.<br>⚔️ atacar · ✨ poder especial · 🧪 poción" +
    "<br>Habla con la gente del pueblo para comprar y vender.<br>El dragón vive al suroeste. 🐉</p>");
  boton(p, "Volver", portada);
}

function comprar(precio, accion, refrescar) {
  if (yo.cobre < precio) return;
  yo.cobre -= precio;
  accion();
  guardar();
  refrescar();
}

function vestuario() {
  const p = ver("Vestuario");
  p.appendChild(retrato(yo.clase, TINTES[yo.tinte][1]));
  p.insertAdjacentHTML("beforeend", "<p>🪙 " + dinero(yo.cobre) + "</p>");
  for (const [lista, campo, tengo] of [[TINTES, "tinte", yo.tintes], [AURAS, "aura", yo.auras]]) {
    lista.forEach(([nombre, , precio], i) => {
      const mio = tengo.includes(i);
      linea(p, nombre, mio ? "En tu armario" : dinero(precio), yo[campo] === i ? "Puesto" : mio ? "Usar" : "Comprar",
        () => {
          if (mio) { yo[campo] = i; guardar(); vestuario(); }
          else comprar(precio, () => { tengo.push(i); yo[campo] = i; }, vestuario);
        }, yo[campo] === i || (!mio && yo.cobre < precio));
    });
  }
  boton(p, "Volver", portada);
}

// Herrero: compra y mejora de equipo. Al cambiar, el viejo se vende al 30%
function equipo(p, campo, nombresEq, precios, valores, etiqueta, refrescar) {
  nombresEq.forEach((nombre, i) => {
    if (i <= yo[campo]) {
      if (i === yo[campo]) linea(p, nombre, "+" + valores[i] + " " + etiqueta, "Equipado", null, true);
      return;
    }
    const reventa = Math.floor((precios[yo[campo]] || 0) * 0.3);
    const costo = precios[i] - reventa;
    linea(p, nombre, "+" + valores[i] + " " + etiqueta + " · Nivel " + NIVELES[i] + "<br>" + dinero(costo),
      "Comprar", () => comprar(costo, () => yo[campo] = i, refrescar), yo.nivel < NIVELES[i] || yo.cobre < costo);
  });
}

function tienda(npc) {
  const p = ver(npc.nombre), otra = () => tienda(npc);
  p.insertAdjacentHTML("beforeend", "<p>🪙 " + dinero(yo.cobre) + "</p>");
  if (npc.nombre === "Herrero") {
    equipo(p, "arma", CLASES[yo.clase].armas, PRECIO_ARMA, PODER_ARMA, "ataque", otra);
    equipo(p, "armadura", ARMADURAS, PRECIO_ARMADURA, VIDA_ARMADURA, "vida", otra);
  } else if (npc.nombre === "Mercader") {
    for (const n of [1, 5]) {
      const precio = 120 * n;
      linea(p, "Poción de vida x" + n, "Cura media vida · " + dinero(precio), "Comprar",
        () => comprar(precio, () => yo.pociones += n, otra), yo.cobre < precio);
    }
    linea(p, "Vender poción", "Recibes " + dinero(36), "Vender",
      () => { yo.pociones--; yo.cobre += 36; guardar(); otra(); }, yo.pociones < 1);
  } else if (npc.nombre === "Sanadora") {
    const precio = 15 * yo.nivel;
    linea(p, "Bendición sanadora", "Vida completa · " + dinero(precio), "Sanar",
      () => comprar(precio, () => yo.vida = vidaMax(), otra), yo.cobre < precio || yo.vida >= vidaMax());
  } else {
    const precio = 2000 * (yo.elixir + 1) * (yo.elixir + 1);
    linea(p, "Elixir de Poder " + (yo.elixir + 1), "+3 ataque permanente · " + dinero(precio), "Beber",
      () => comprar(precio, () => yo.elixir++, otra), yo.cobre < precio);
  }
  boton(p, "Cerrar", cerrar);
}

$("menubtn").onclick = () => {
  const p = ver("Pausa");
  p.insertAdjacentHTML("beforeend", "<p>Ataque " + ataque() + " · Vida " + vidaMax() + "</p>");
  boton(p, "Seguir jugando", cerrar);
  boton(p, "Ir a la portada", () => { guardar(); portada(); });
};

// Recorta iconos de ui_kit.png
function icono(id, x, y, w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  c.getContext("2d").drawImage(img.ui_kit, x, y, w, h, 0, 0, w, h);
  $(id).style.backgroundImage = "url(" + c.toDataURL() + ")";
}

let antes = 0;
function bucle(t) {
  const dt = Math.min(0.05, (t - antes) / 1000);
  antes = t;
  if (yo) {
    if (!pausa) actualizar(dt);
    dibujar();
  }
  requestAnimationFrame(bucle);
}

Promise.all(nombres.map(cargar))
  .then(() => {
    icono("atk", 8, 227, 47, 44);
    $("msg").textContent = "";
    crearMonstruos();
    portada();
    requestAnimationFrame(bucle);
  })
  .catch(n => $("msg").textContent = "No se pudo cargar: " + n);
