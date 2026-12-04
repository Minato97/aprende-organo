"use strict";
const $ = (s) => document.querySelector(s);
const LETRAS = "CDEFGAB";
const SEMITONO = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SOLFEO = { C: "Do", D: "Re", E: "Mi", F: "Fa", G: "Sol", A: "La", B: "Si" };
const NOMBRES_MIDI = ["Do", "Do♯", "Re", "Re♯", "Mi", "Fa", "Fa♯", "Sol", "Sol♯", "La", "La♯", "Si"];
const ARMADURAS = { C: {}, G: { F: 1 }, D: { F: 1, C: 1 }, A: { F: 1, C: 1, G: 1 }, F: { B: -1 }, Bb: { B: -1, E: -1 }, Eb: { B: -1, E: -1, A: -1 }, E: { F: 1, C: 1, G: 1, D: 1 }, Ab: { B: -1, E: -1, A: -1, D: -1 } };
// Orden de los grupos en el menú: sigue el orden de la misa
const MOMENTOS = ["Ejercicios", "Entrada", "Acto penitencial", "Señor, ten piedad", "Gloria", "Aleluya y Pascua", "Ofertorio", "Santo", "Cordero de Dios", "Comunión", "Adoración eucarística", "Salida", "Espíritu Santo", "Adviento y Navidad", "Cuaresma y Semana Santa", "Mis cantos"];
const EPS = 1e-6;

/* ---------- Almacenamiento ---------- */
function leer(clave, defecto) {
  try { return JSON.parse(localStorage.getItem(clave)) ?? defecto; } catch { return defecto; }
}
function guardar(clave, valor) {
  try { localStorage.setItem(clave, JSON.stringify(valor)); } catch { /* sin almacenamiento */ }
}
let propios = leer("organo.propios", []);
const avance = leer("organo.avance", {});
const todas = () => [...window.CANCIONES, ...propios];

/* ---------- Lectura de la notación ---------- */
function leerNota(txt) {
  const m = /^([A-G])(#|b)?([1-7])(?::([1-5]))?$/.exec(txt);
  if (!m) throw new Error(`No entiendo la nota «${txt}»`);
  const [, letra, alt, oct, dedo] = m;
  const a = alt === "#" ? 1 : alt === "b" ? -1 : 0;
  return {
    letra, alt: a, oct: +oct, dedo: dedo || "",
    midi: 12 * (+oct + 1) + SEMITONO[letra] + a,
    paso: +oct * 7 + LETRAS.indexOf(letra),
  };
}
function leerMano(texto, mano) {
  const eventos = [], compases = [];
  let t = 0, inicio = 0;
  const re = /\s*(\||\[([^\]]*)\](?:\/([\d.]+))?|([^\s|[\]]+))/y;
  const limpio = (texto || "").trim();
  let m;
  while (re.lastIndex < limpio.length) {
    const pos = re.lastIndex;
    if (!(m = re.exec(limpio))) throw new Error(`Revisa los corchetes cerca de «${limpio.slice(pos, pos + 20)}»`);
    if (m[1] === "|") { compases.push([inicio, t]); inicio = t; continue; }
    let notas, dur;
    if (m[2] !== undefined) {
      notas = m[2].trim().split(/\s+/).map(leerNota);
      dur = m[3] ? +m[3] : 1;
    } else {
      const p = /^([^/:]+)(?:\/([\d.]+))?(:[1-5])?$/.exec(m[4]);
      if (!p) throw new Error(`No entiendo «${m[4]}»`);
      notas = p[1] === "r" ? [] : [leerNota(p[1] + (p[3] || ""))];
      dur = p[2] ? +p[2] : 1;
    }
    if (!(dur > 0)) throw new Error(`Duración no válida en «${m[1]}»`);
    eventos.push({ t, dur, notas, mano, compas: compases.length });
    t += dur;
  }
  if (t > inicio) compases.push([inicio, t]);
  return { eventos, compases };
}
function preparar(c) {
  const d = leerMano(c.derecha, "der"), i = leerMano(c.izquierda, "izq");
  const base = d.compases.length >= i.compases.length ? d : i;
  if (!base.eventos.length) throw new Error("Escribe al menos una nota.");
  if (d.eventos.length && i.eventos.length) {
    if (d.compases.length !== i.compases.length)
      throw new Error(`La derecha tiene ${d.compases.length} compases y la izquierda ${i.compases.length}.`);
    d.compases.forEach(([a, b], n) => {
      const [x, y] = i.compases[n];
      if (Math.abs(a - x) > EPS || Math.abs(b - y) > EPS)
        throw new Error(`En el compás ${n + 1} la derecha suma ${b - a} tiempos y la izquierda ${y - x}.`);
    });
  }
  digitar(d.eventos);
  digitar(i.eventos);
  return { ...c, eventos: [...d.eventos, ...i.eventos], compases: base.compases };
}

/* ---------- Digitación sugerida para notas sueltas sin dedo ---------- */
function costoPaso(f, g, semitonos, mano) {
  const d = mano === "der" ? semitonos : -semitonos; // en la izquierda el teclado es un espejo
  if (d === 0) return f === g ? 0 : 1.5;
  if (f === g) return 4 + Math.abs(d) / 3; // mismo dedo en otra tecla: rompe el ligado
  const dedos = g - f;
  if (d > 0 === dedos > 0) return Math.abs(Math.abs(d) - Math.abs(dedos) * 1.8) * (Math.abs(d) > Math.abs(dedos) * 4 ? 2 : 1);
  const pasoPulgar = (d > 0 && g === 1 && f > 1 && f < 5) || (d < 0 && f === 1 && g > 1 && g < 5);
  return pasoPulgar && Math.abs(d) <= 4 ? 1.5 + Math.abs(d) * .3 : 9 + Math.abs(d);
}
function digitar(eventos) {
  const notas = eventos.filter((e) => e.notas.length === 1).map((e) => ({ n: e.notas[0], mano: e.mano }));
  if (!notas.length || notas.every((x) => x.n.dedo)) return;
  const filas = [];
  notas.forEach(({ n, mano }, i) => {
    const opciones = n.dedo ? [+n.dedo] : [1, 2, 3, 4, 5];
    filas.push(opciones.map((g) => {
      const base = (n.alt && (g === 1 || g === 5) ? 1.5 : 0) + (g === 4 ? .3 : 0);
      if (!i) return { g, costo: base, antes: null };
      let mejor = null;
      for (const p of filas[i - 1]) {
        const costo = p.costo + base + costoPaso(p.g, g, n.midi - notas[i - 1].n.midi, mano);
        if (!mejor || costo < mejor.costo) mejor = { g, costo, antes: p };
      }
      return mejor;
    }));
  });
  let paso = filas.at(-1).reduce((a, b) => (b.costo < a.costo ? b : a));
  for (let i = notas.length - 1; i >= 0; i--, paso = paso.antes) notas[i].n.dedo = String(paso.g);
}

/* ---------- Sonido de órgano ---------- */
let audio, salida, onda;
const voces = new Map();
function iniciarAudio() {
  if (!audio) {
    audio = new AudioContext();
    salida = audio.createDynamicsCompressor();
    salida.connect(audio.destination);
    const real = new Float32Array([0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const imag = new Float32Array([0, 1, .55, .25, .3, 0, .12, 0, .1]);
    onda = audio.createPeriodicWave(real, imag);
  }
  if (audio.state === "suspended") audio.resume();
}
function voz(midi, cuando) {
  const osc = audio.createOscillator(), g = audio.createGain();
  osc.setPeriodicWave(onda);
  osc.frequency.value = 440 * 2 ** ((midi - 69) / 12);
  g.gain.setValueAtTime(0, cuando);
  g.gain.linearRampToValueAtTime(.13, cuando + .03);
  osc.connect(g).connect(salida);
  osc.start(cuando);
  return {
    soltar(en) {
      g.gain.cancelScheduledValues(en);
      g.gain.setValueAtTime(.13, en);
      g.gain.linearRampToValueAtTime(0, en + .08);
      osc.stop(en + .1);
    },
  };
}
function tono(midi, segundos) {
  iniciarAudio();
  const ahora = audio.currentTime, v = voz(midi, ahora);
  v.soltar(ahora + segundos);
  return v;
}

/* ---------- Estado ---------- */
let cancion, pasos = [], actual = 0, mano = "ambas";
let reproduciendo = null, practicando = false;
const pulsadas = new Set(), acertadas = new Set(), sonando = new Set();
let errores = 0, aciertos = 0;

const activa = (e) => mano === "ambas" || e.mano === (mano === "derecha" ? "der" : "izq");
const rango = () => {
  const n = cancion.compases.length;
  const a = Math.min(Math.max(+$("#desde").value || 1, 1), n);
  const b = Math.min(Math.max(+$("#hasta").value || n, a), n);
  return [a - 1, b - 1];
};
function calcularPasos() {
  const [a, b] = rango();
  const tiempos = new Map();
  for (const e of cancion.eventos) {
    if (!activa(e) || !e.notas.length || e.compas < a || e.compas > b) continue;
    const k = Math.round(e.t * 1000);
    if (!tiempos.has(k)) tiempos.set(k, { t: e.t, compas: e.compas, nuevos: [] });
    tiempos.get(k).nuevos.push(e);
  }
  pasos = [...tiempos.values()].sort((x, y) => x.t - y.t);
}
// Todo lo que suena en el instante t (incluye notas que siguen sostenidas)
const sostenidos = (t) => cancion.eventos.filter((e) => activa(e) && e.t <= t + EPS && e.t + e.dur > t + EPS);

/* ---------- Partitura ---------- */
const NS = "http://www.w3.org/2000/svg";
function svg(tipo, atributos, padre, texto) {
  const el = document.createElementNS(NS, tipo);
  for (const k in atributos) el.setAttribute(k, atributos[k]);
  if (texto !== undefined) el.textContent = texto;
  padre?.appendChild(el);
  return el;
}
let posiciones = [];
function dibujar() {
  const cont = $("#partitura");
  cont.textContent = "";
  const ancho = Math.max(cont.clientWidth - 32, 600); // deja lugar para la barra de desplazamiento
  const armadura = Object.entries(ARMADURAS[cancion.tono] || {});
  const cabecera = 52 + armadura.length * 11 + (cancion.compas !== "libre" ? 22 : 0);
  const [a, b] = rango();

  // Ancho natural de cada compás según cuántos momentos distintos tiene
  const info = cancion.compases.map((_, n) => {
    const ts = [...new Set(cancion.eventos.filter((e) => e.compas === n).map((e) => e.t))].sort((x, y) => x - y);
    const fin = cancion.compases[n][1];
    const pesos = ts.map((t, i) => 26 + 18 * Math.sqrt((ts[i + 1] ?? fin) - t));
    return { ts, pesos, w: 24 + pesos.reduce((s, p) => s + p, 0) };
  });
  const filas = [[]];
  let usado = 0;
  info.forEach((m, n) => {
    if (filas.at(-1).length && usado + m.w > ancho - cabecera - 10) { filas.push([]); usado = 0; }
    filas.at(-1).push(n);
    usado += m.w;
  });

  const ALTO = 266;
  const raiz = svg("svg", { width: ancho, height: filas.length * ALTO + 10 }, cont);
  posiciones = [];
  filas.forEach((fila, f) => {
    const y0 = f * ALTO;
    const sol = y0 + 90, fa = y0 + 186; // línea inferior de cada pentagrama
    const natural = fila.reduce((s, n) => s + info[n].w, 0);
    let escala = (ancho - cabecera - 10) / natural;
    if (f === filas.length - 1) escala = Math.min(escala, 1.35);
    const fin = cabecera + natural * escala;

    for (const base of [sol, fa])
      for (let l = 0; l < 5; l++) svg("line", { x1: 8, x2: fin, y1: base - l * 10, y2: base - l * 10, class: "pent" }, raiz);
    svg("line", { x1: 8, x2: 8, y1: sol - 40, y2: fa, class: "barra" }, raiz);
    svg("text", { x: 14, y: sol - 2, class: "signo", "font-size": 44 }, raiz, "\u{1D11E}");
    svg("text", { x: 14, y: fa - 8, class: "signo", "font-size": 38 }, raiz, "\u{1D122}");
    armadura.forEach(([letra, alt], i) => {
      const orden = alt > 0 ? { F: 8, C: 5, G: 9, D: 6 } : { B: 4, E: 7, A: 3, D: 6 }; // posición en clave de Sol
      for (const base of [sol, fa + 10])
        svg("text", { x: 46 + i * 11, y: base - orden[letra] * 5 + 5, class: "signo", "font-size": 18 }, raiz, alt > 0 ? "♯" : "♭");
    });
    if (cancion.compas !== "libre" && f === 0) {
      const [num, den] = cancion.compas.split("/");
      for (const base of [sol, fa]) {
        svg("text", { x: cabecera - 16, y: base - 22, class: "signo", "font-size": 22, "font-weight": 700, "text-anchor": "middle" }, raiz, num);
        svg("text", { x: cabecera - 16, y: base - 2, class: "signo", "font-size": 22, "font-weight": 700, "text-anchor": "middle" }, raiz, den);
      }
    }

    let x = cabecera;
    for (const n of fila) {
      const m = info[n], w = m.w * escala;
      const g = svg("g", { class: n < a || n > b ? "fuera" : "" }, raiz);
      svg("text", { x: x + 2, y: y0 + 20, "font-size": 10, fill: "#9a9387" }, g, n + 1);
      let cx = x + 18 * escala;
      const alteradas = { der: {}, izq: {} };
      m.ts.forEach((t, i) => {
        const paso = m.pesos[i] * escala;
        posiciones.push({ t, x: cx, y: y0, w: paso });
        for (const e of cancion.eventos.filter((ev) => ev.compas === n && ev.t === t))
          dibujarEvento(g, e, cx, e.mano === "der" ? sol : fa, alteradas[e.mano]);
        cx += paso;
      });
      x += w;
      svg("line", { x1: x, x2: x, y1: sol - 40, y2: fa, class: "barra" }, raiz);
    }
  });
  marcar();
}
function dibujarEvento(padre, e, x, base, alteradas) {
  const der = e.mano === "der";
  const g = svg("g", { class: `nota ${e.mano}${activa(e) ? "" : " inactiva"}`, "data-t": e.t, "data-fin": e.t + e.dur }, padre);
  g.addEventListener("click", () => irATiempo(e.t));
  if (!e.notas.length) {
    svg("text", { x, y: base - 14, class: "signo", "font-size": 24 }, g,
      e.dur >= 2 ? "▬" : e.dur >= 1 ? "\u{1D13D}" : e.dur >= .5 ? "\u{1D13E}" : "\u{1D13F}");
    return;
  }
  const referencia = der ? 30 : 18; // paso diatónico de la línea inferior (Mi4 / Sol2)
  const yDe = (n) => base - (n.paso - referencia) * 5;
  const notas = [...e.notas].sort((p, q) => p.paso - q.paso);
  const ys = notas.map(yDe);
  const arriba = Math.min(...ys), abajo = Math.max(...ys);
  const haciaArriba = (arriba + abajo) / 2 > base - 20;
  const puntillo = [.375, .75, 1.5, 3, 6].some((v) => Math.abs(v - e.dur) < EPS);
  const valor = puntillo ? e.dur / 1.5 : e.dur;
  const armadura = ARMADURAS[cancion.tono] || {};

  notas.forEach((n, i) => {
    const y = ys[i];
    for (let ly = base + 10; ly <= y; ly += 10) svg("line", { x1: x - 10, x2: x + 10, y1: ly, y2: ly, class: "pent" }, g);
    for (let ly = base - 50; ly >= y; ly -= 10) svg("line", { x1: x - 10, x2: x + 10, y1: ly, y2: ly, class: "pent" }, g);
    const segunda = i > 0 && n.paso - notas[i - 1].paso === 1;
    const nx = segunda ? x + 11 : x;
    svg("ellipse", { cx: nx, cy: y, rx: 6, ry: 4.6, transform: `rotate(-20 ${nx} ${y})`, class: valor >= 2 ? "hueca" : "" }, g);
    const vigente = alteradas[n.paso] ?? armadura[n.letra] ?? 0;
    if (n.alt !== vigente) {
      svg("text", { x: x - 18, y: y + 5, class: "signo", "font-size": 16 }, g, n.alt > 0 ? "♯" : n.alt < 0 ? "♭" : "♮");
      alteradas[n.paso] = n.alt;
    }
    if (puntillo) svg("circle", { cx: nx + 11, cy: y - (y % 10 === base % 10 ? 4 : 0), r: 1.8 }, g);
  });

  if (valor < 4) {
    const sx = haciaArriba ? x + 5.5 : x - 5.5;
    const punta = haciaArriba ? arriba - 30 : abajo + 30;
    svg("line", { x1: sx, x2: sx, y1: haciaArriba ? abajo : arriba, y2: punta, class: "plica" }, g);
    const banderas = valor < .5 - EPS ? 2 : valor < 1 - EPS ? 1 : 0;
    for (let i = 0; i < banderas; i++) {
      const by = punta + (haciaArriba ? 1 : -1) * i * 7;
      svg("path", { d: `M${sx} ${by} q 9 ${haciaArriba ? 6 : -6} 7 ${haciaArriba ? 15 : -15}`, class: "bandera" }, g);
    }
  }
  // Dedos: derecha encima, izquierda debajo. En acordes se apilan igual que las notas.
  if ($("#dedos").checked) {
    const limite = der ? Math.min(base - 40, arriba - (haciaArriba ? 30 : 0)) - 8 : Math.max(base, abajo + (haciaArriba ? 0 : 30)) + 17;
    const orden = der ? notas : [...notas].reverse();
    orden.filter((n) => n.dedo).forEach((n, i) =>
      svg("text", { x, y: limite + (der ? -i : i) * 12, "text-anchor": "middle", class: "dedo" }, g, n.dedo));
  }
  if ($("#nombres").checked) {
    const y = der ? base + 30 : base - 52;
    const texto = notas.length > 1 ? "" : SOLFEO[notas[0].letra] + (notas[0].alt > 0 ? "♯" : notas[0].alt < 0 ? "♭" : "");
    if (texto) svg("text", { x, y, "text-anchor": "middle", class: "nombre" }, g, texto);
  }
}
function marcar(desplazar) {
  const raiz = $("#partitura svg");
  if (!raiz) return;
  const p = pasos[actual];
  raiz.querySelector(".cursor")?.remove();
  raiz.querySelectorAll(".nota").forEach((g) => {
    const sono = p && !g.classList.contains("inactiva") && +g.dataset.t <= p.t + EPS && +g.dataset.fin > p.t + EPS;
    g.classList.toggle("actual", !!sono);
  });
  if (!p) return;
  const pos = posiciones.find((q) => Math.abs(q.t - p.t) < EPS);
  if (!pos) return;
  const r = svg("rect", { x: pos.x - 13, y: pos.y + 22, width: 26, height: 221, rx: 6, class: "cursor" });
  raiz.prepend(r);
  if (desplazar) {
    const cont = $("#partitura");
    if (pos.y < cont.scrollTop || pos.y + 256 > cont.scrollTop + cont.clientHeight)
      cont.scrollTo({ top: pos.y, behavior: "smooth" });
  }
}

/* ---------- Teclado ---------- */
const teclas = new Map();
function crearTeclado() {
  const cont = $("#teclado");
  const desde = 36, hasta = 84; // Do2 a Do6
  const blancas = [];
  for (let m = desde; m <= hasta; m++) if (!NOMBRES_MIDI[m % 12].includes("♯")) blancas.push(m);
  const ancho = 100 / blancas.length;
  let i = 0;
  for (let m = desde; m <= hasta; m++) {
    const negra = NOMBRES_MIDI[m % 12].includes("♯");
    const el = document.createElement("div");
    el.className = `tecla ${negra ? "negra" : "blanca"}${m === 60 ? " central" : ""}`;
    el.style.left = (negra ? i * ancho - ancho * .31 : i++ * ancho) + "%";
    el.style.width = (negra ? ancho * .62 : ancho) + "%";
    el.dataset.midi = m;
    el.title = NOMBRES_MIDI[m % 12] + (Math.floor(m / 12) - 1);
    cont.appendChild(el);
    teclas.set(m, el);
  }
  cont.addEventListener("pointerdown", (ev) => {
    const el = ev.target.closest(".tecla");
    if (!el) return;
    el.releasePointerCapture?.(ev.pointerId);
    const m = +el.dataset.midi;
    pulsar(m);
    const fin = () => { soltar(m); removeEventListener("pointerup", fin); removeEventListener("pointercancel", fin); };
    addEventListener("pointerup", fin);
    addEventListener("pointercancel", fin);
  });
}
function pintarTeclado() {
  for (const [m, el] of teclas) {
    el.classList.remove("der", "izq");
    el.textContent = m % 12 === 0 ? "Do" + (m / 12 - 1) : "";
  }
  const p = pasos[actual];
  const info = { der: [], izq: [] };
  if (p) {
    for (const e of sostenidos(p.t)) {
      for (const n of e.notas) {
        const nombre = SOLFEO[n.letra] + (n.alt > 0 ? "♯" : n.alt < 0 ? "♭" : "") + n.oct;
        info[e.mano].push(nombre + (n.dedo ? ` (dedo ${n.dedo})` : ""));
        const el = teclas.get(n.midi);
        if (!el) continue;
        el.classList.add(e.mano);
        el.textContent = "";
        if (n.dedo) {
          const num = document.createElement("span");
          num.className = "num";
          num.textContent = n.dedo;
          el.appendChild(num);
        }
        el.append(SOLFEO[n.letra] + (n.alt > 0 ? "♯" : n.alt < 0 ? "♭" : ""));
      }
    }
  }
  $("#info-der").textContent = info.der.join(" · ") || "—";
  $("#info-izq").textContent = info.izq.join(" · ") || "—";
}
function mostrar(i, desplazar = true) {
  actual = Math.min(Math.max(i, 0), Math.max(pasos.length - 1, 0));
  acertadas.clear();
  marcar(desplazar);
  pintarTeclado();
}
function irATiempo(t) {
  detener();
  const i = pasos.findIndex((p) => p.t >= t - EPS);
  if (i >= 0) { mostrar(i, false); if (!practicando) oirPaso(); }
}
function oirPaso() {
  const p = pasos[actual];
  if (p) sostenidos(p.t).forEach((e) => e.notas.forEach((n) => tono(n.midi, .6)));
}
function mensaje(texto, clase = "") {
  $("#mensaje").textContent = texto;
  $("#mensaje").className = clase;
}

/* ---------- Reproducción ---------- */
function reproducir() {
  if (reproduciendo) return detener();
  terminarPractica();
  if (!pasos.length) return mensaje("No hay notas en esa selección.");
  iniciarAudio();
  if (actual >= pasos.length - 1) actual = 0;
  $("#escuchar").textContent = "■ Detener";
  const avanzar = () => {
    const p = pasos[actual];
    mostrar(actual);
    const seg = 60 / +$("#tempo").value;
    for (const e of p.nuevos) {
      const largo = Math.max(e.dur * seg - .06, .08);
      for (const n of e.notas) {
        const v = tono(n.midi, largo);
        sonando.add(v);
        setTimeout(() => sonando.delete(v), largo * 1000 + 200);
      }
    }
    const finRango = cancion.compases[rango()[1]][1];
    const sig = pasos[actual + 1]?.t ?? finRango;
    reproduciendo = setTimeout(() => {
      if (actual < pasos.length - 1) { actual++; avanzar(); }
      else if ($("#repetir").checked) { actual = 0; avanzar(); }
      else { detener(); mostrar(0); }
    }, (sig - p.t) * seg * 1000);
  };
  avanzar();
}
function detener() {
  clearTimeout(reproduciendo);
  reproduciendo = null;
  if (audio) for (const v of sonando) v.soltar(audio.currentTime);
  sonando.clear();
  $("#escuchar").textContent = "▶ Escuchar";
}

/* ---------- Práctica: espera a que toques las notas correctas ---------- */
function practica() {
  if (practicando) return terminarPractica();
  detener();
  if (!pasos.length) return mensaje("No hay notas en esa selección.");
  practicando = true;
  errores = aciertos = 0;
  $("#practicar").classList.add("activo");
  $("#practicar").textContent = "Salir de práctica";
  mostrar(0);
  mensaje("Toca las teclas marcadas");
}
function terminarPractica() {
  if (!practicando) return;
  practicando = false;
  $("#practicar").classList.remove("activo");
  $("#practicar").textContent = "Practicar";
  mensaje("");
}
function comprobar(midi) {
  const p = pasos[actual];
  const esperadas = new Set(p.nuevos.flatMap((e) => e.notas.map((n) => n.midi)));
  const sostenida = sostenidos(p.t).some((e) => e.notas.some((n) => n.midi === midi));
  if (!esperadas.has(midi)) {
    if (sostenida) return;
    errores++;
    const el = teclas.get(midi);
    el?.classList.add("error");
    setTimeout(() => el?.classList.remove("error"), 350);
    return mensaje(`Esa fue ${NOMBRES_MIDI[midi % 12]}${Math.floor(midi / 12) - 1}. Intenta otra vez.`, "mal");
  }
  acertadas.add(midi);
  // Con ratón se acepta una tecla a la vez; el acorde se completa acumulando aciertos
  if ([...esperadas].some((m) => !acertadas.has(m))) return mensaje("Bien, completa el acorde", "ok");
  aciertos++;
  if (actual < pasos.length - 1) { mostrar(actual + 1); return mensaje("¡Bien!", "ok"); }
  const nota = Math.round((100 * aciertos) / (aciertos + errores));
  const reg = registro(cancion.id);
  const completa = rango()[0] === 0 && rango()[1] === cancion.compases.length - 1 && mano === "ambas";
  if (completa) reg.mejor = Math.max(reg.mejor || 0, nota);
  if (reg.estado === "nuevo") reg.estado = "practicando";
  guardar("organo.avance", avance);
  $("#estado").value = reg.estado;
  listar();
  const repetir = $("#repetir").checked;
  if (repetir) { errores = aciertos = 0; mostrar(0); } else { terminarPractica(); mostrar(0); }
  mensaje(`¡Terminaste! Precisión: ${nota}%`, "ok");
}

/* ---------- Entradas: ratón, computadora y MIDI ---------- */
function pulsar(midi) {
  if (pulsadas.has(midi)) return;
  pulsadas.add(midi);
  iniciarAudio();
  voces.set(midi, voz(midi, audio.currentTime));
  teclas.get(midi)?.classList.add("pulsada");
  if (practicando) comprobar(midi);
}
function soltar(midi) {
  if (!pulsadas.delete(midi)) return;
  voces.get(midi)?.soltar(audio.currentTime);
  voces.delete(midi);
  teclas.get(midi)?.classList.remove("pulsada");
}
const MAPA = { KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5, KeyT: 6, KeyG: 7, KeyY: 8, KeyH: 9, KeyU: 10, KeyJ: 11, KeyK: 12 };
let octava = 4;
const enUso = new Map();
addEventListener("keydown", (ev) => {
  if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.target.matches("input:not([type=checkbox]):not([type=range]), textarea, select")) return;
  if ($("#vista-cancion").hidden) return;
  if (ev.code === "ArrowRight" || ev.code === "ArrowLeft") {
    ev.preventDefault();
    detener();
    mostrar(actual + (ev.code === "ArrowRight" ? 1 : -1));
    if (!practicando) oirPaso();
  } else if (ev.code === "KeyZ" || ev.code === "KeyX") {
    octava = Math.min(Math.max(octava + (ev.code === "KeyX" ? 1 : -1), 2), 5);
    $("#octava").textContent = "Do" + octava;
  } else if (ev.code in MAPA && !ev.repeat) {
    const midi = 12 * (octava + 1) + MAPA[ev.code];
    enUso.set(ev.code, midi);
    pulsar(midi);
  }
});
addEventListener("keyup", (ev) => {
  if (enUso.has(ev.code)) { soltar(enUso.get(ev.code)); enUso.delete(ev.code); }
});
addEventListener("blur", () => { [...pulsadas].forEach(soltar); enUso.clear(); });
$("#midi").addEventListener("click", async () => {
  if (!navigator.requestMIDIAccess) return mensaje("Este navegador no admite MIDI. Usa Chrome o Edge.", "mal");
  try {
    const acceso = await navigator.requestMIDIAccess();
    const enlazar = () => {
      const entradas = [...acceso.inputs.values()];
      entradas.forEach((en) => (en.onmidimessage = ({ data: [estado, nota, fuerza] }) => {
        const tipo = estado & 0xf0;
        if (tipo === 0x90 && fuerza > 0) pulsar(nota);
        else if (tipo === 0x80 || tipo === 0x90) soltar(nota);
      }));
      mensaje(entradas.length ? `MIDI conectado: ${entradas[0].name}` : "No encuentro ningún teclado MIDI.", entradas.length ? "ok" : "mal");
    };
    acceso.onstatechange = enlazar;
    enlazar();
  } catch { mensaje("No se pudo acceder al MIDI.", "mal"); }
});

/* ---------- Lista, selección y avance ---------- */
function registro(id) { return (avance[id] ??= { estado: "nuevo" }); }
function listar() {
  const nav = $("#lista");
  nav.textContent = "";
  const grupos = new Map();
  const nivel = +$("#filtro").value;
  const orden = (c) => { const i = MOMENTOS.indexOf(c.categoria); return i < 0 ? MOMENTOS.length : i; };
  const visibles = todas().filter((c) => !nivel || +(c.nivel || 0) === nivel);
  visibles.sort((a, b) => orden(a) - orden(b) || (a.nivel || 9) - (b.nivel || 9));
  for (const c of visibles) {
    if (!grupos.has(c.categoria)) grupos.set(c.categoria, []);
    grupos.get(c.categoria).push(c);
  }
  for (const [nombre, items] of grupos) {
    nav.appendChild(Object.assign(document.createElement("h4"), { textContent: nombre }));
    for (const c of items) {
      const r = avance[c.id];
      const b = document.createElement("button");
      b.className = cancion?.id === c.id ? "activo" : "";
      const marca = r?.estado === "dominado" ? "✔ " : r?.estado === "practicando" ? "◐ " : "○ ";
      b.appendChild(Object.assign(document.createElement("span"), { textContent: marca + c.titulo }));
      b.appendChild(Object.assign(document.createElement("small"), { textContent: r?.mejor ? r.mejor + "%" : c.nivel ? "niv. " + c.nivel : "" }));
      b.onclick = () => abrir(c.id);
      nav.appendChild(b);
    }
  }
  const cantos = todas().filter((c) => c.categoria !== "Ejercicios");
  const dom = cantos.filter((c) => avance[c.id]?.estado === "dominado").length;
  $("#resumen").innerHTML = `Cantos que domino: <b>${dom} de ${cantos.length}</b><progress max="${cantos.length || 1}" value="${dom}"></progress>`;
}
function vista(nombre) {
  detener();
  terminarPractica();
  for (const v of ["cancion", "guia", "editor"]) $("#vista-" + v).hidden = v !== nombre;
  if (nombre === "cancion") dibujar();
  if (nombre === "editor") listarPropios();
}
function abrir(id) {
  const base = todas().find((c) => c.id === id) || todas()[0];
  detener();
  terminarPractica();
  try { cancion = preparar(base); } catch (e) { alert(`${base.titulo}: ${e.message}`); return; }
  guardar("organo.ultima", cancion.id);
  $("#titulo").textContent = cancion.titulo;
  const armadura = Object.keys(ARMADURAS[cancion.tono] || {}).map((l) => SOLFEO[l] + (ARMADURAS[cancion.tono][l] > 0 ? "♯" : "♭"));
  $("#datos").textContent = [cancion.autor, "Compás " + cancion.compas, armadura.length ? "Alteraciones: " + armadura.join(", ") : "Sin alteraciones", cancion.compases.length + " compases"].filter(Boolean).join(" · ");
  $("#consejo").textContent = cancion.consejo || "";
  $("#consejo").hidden = !cancion.consejo;
  $("#estado").value = avance[cancion.id]?.estado || "nuevo";
  $("#tempo").value = $("#tempo-valor").value = cancion.tempo || 72;
  $("#desde").value = 1;
  $("#hasta").value = $("#desde").max = $("#hasta").max = cancion.compases.length;
  for (const v of ["cancion", "guia", "editor"]) $("#vista-" + v).hidden = v !== "cancion";
  calcularPasos();
  listar();
  dibujar();
  $("#partitura").scrollTop = 0;
  mostrar(0, false);
  mensaje("");
}
function recalcular() {
  detener();
  terminarPractica();
  calcularPasos();
  dibujar();
  mostrar(0);
}

/* ---------- Editor de cantos propios ---------- */
let editando = null;
const form = $("#formulario");
function listarPropios() {
  const cont = $("#mios");
  cont.textContent = propios.length ? "" : "Todavía no has agregado ninguno.";
  for (const c of propios) {
    const b = Object.assign(document.createElement("button"), { type: "button", textContent: "✎ " + c.titulo });
    b.onclick = () => {
      editando = c.id;
      for (const k of ["titulo", "categoria", "nivel", "compas", "tono", "tempo", "derecha", "izquierda"]) form.elements[k].value = c[k] ?? (k === "nivel" ? 1 : "Mis cantos");
      $("#borrar").hidden = false;
      $("#error").textContent = "";
    };
    cont.appendChild(b);
  }
}
function limpiar() {
  editando = null;
  form.reset();
  $("#borrar").hidden = true;
  $("#error").textContent = "";
}
form.addEventListener("submit", (ev) => {
  ev.preventDefault();
  const datos = Object.fromEntries(new FormData(form));
  const c = { ...datos, tempo: +datos.tempo || 72, nivel: +datos.nivel, id: editando || "propio-" + Date.now() };
  try { preparar(c); } catch (e) { $("#error").textContent = e.message; return; }
  propios = editando ? propios.map((p) => (p.id === editando ? c : p)) : [...propios, c];
  guardar("organo.propios", propios);
  limpiar();
  abrir(c.id);
});
$("#limpiar").onclick = limpiar;
$("#borrar").onclick = () => {
  if (!confirm("¿Eliminar este canto?")) return;
  propios = propios.filter((c) => c.id !== editando);
  guardar("organo.propios", propios);
  if (cancion.id === editando) { abrir(window.CANCIONES[0].id); vista("editor"); }
  limpiar();
  listarPropios();
  listar();
};
$("#exportar").onclick = () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify({ propios, avance }, null, 2)], { type: "application/json" }));
  Object.assign(document.createElement("a"), { href: url, download: "respaldo-organo.json" }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
$("#importar").onchange = async (ev) => {
  try {
    const datos = JSON.parse(await ev.target.files[0].text());
    const nuevos = (datos.propios || []).filter((c) => preparar(c) && String(c.id).startsWith("propio-"));
    propios = [...propios.filter((p) => !nuevos.some((n) => n.id === p.id)), ...nuevos];
    Object.assign(avance, datos.avance || {});
    guardar("organo.propios", propios);
    guardar("organo.avance", avance);
    listarPropios();
    listar();
    $("#error").textContent = "";
  } catch (e) { $("#error").textContent = "No pude leer el respaldo: " + e.message; }
  ev.target.value = "";
};

/* ---------- Controles ---------- */
document.querySelectorAll("[data-vista]").forEach((b) => (b.onclick = () => vista(b.dataset.vista)));
document.querySelectorAll("#manos button").forEach((b) => (b.onclick = () => {
  mano = b.dataset.mano;
  document.querySelectorAll("#manos button").forEach((o) => o.classList.toggle("activo", o === b));
  recalcular();
}));
$("#escuchar").onclick = reproducir;
$("#practicar").onclick = practica;
$("#anterior").onclick = () => { detener(); mostrar(actual - 1); if (!practicando) oirPaso(); };
$("#siguiente").onclick = () => { detener(); mostrar(actual + 1); if (!practicando) oirPaso(); };
$("#reiniciar").onclick = () => { detener(); errores = aciertos = 0; mostrar(0); };
$("#tempo").oninput = (e) => ($("#tempo-valor").value = e.target.value);
$("#desde").onchange = $("#hasta").onchange = () => {
  const [a, b] = rango();
  $("#desde").value = a + 1;
  $("#hasta").value = b + 1;
  recalcular();
};
$("#nombres").onchange = $("#dedos").onchange = () => dibujar();
$("#estado").onchange = (e) => { registro(cancion.id).estado = e.target.value; guardar("organo.avance", avance); listar(); };
// Quita el foco tras usar un control para que el teclado de la computadora siga tocando
document.addEventListener("click", (e) => e.target.closest("button, input[type=checkbox]")?.blur());
let espera;
addEventListener("resize", () => { clearTimeout(espera); espera = setTimeout(() => !$("#vista-cancion").hidden && dibujar(), 150); });

for (const m of MOMENTOS.slice(1)) $("#momento").add(new Option(m, m, m === "Mis cantos", m === "Mis cantos"));
$("#filtro").onchange = (e) => { listar(); e.target.blur(); };
crearTeclado();
abrir(leer("organo.ultima", window.CANCIONES[0].id));
