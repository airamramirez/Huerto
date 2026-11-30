// Capa de datos de la app.
//
// La fuente de verdad es la hoja de Google (a través del Apps Script). La app guarda en el
// móvil una copia de los datos y una cola de cambios pendientes: así funciona sin cobertura
// y envía los cambios cuando vuelve la conexión. Cada cambio es un "guardar por id" o un
// "borrar por id", así que reintentarlo nunca duplica nada.
//
// Para no reescribir la interfaz, `api(url, opciones)` imita las rutas del antiguo servidor
// (/api/resumen, /api/plantaciones/…) y las resuelve aquí mismo.

if (typeof CULTIVOS === "undefined" && typeof require !== "undefined") {
  Object.assign(globalThis, require("./cultivos.js"), require("./riego.js"));
}

const TABLAS = ["bancales", "plantaciones", "tareas", "riegos", "diario", "lecturas"];
const CASCADA = {
  plantaciones: [["tareas", "plantacion_id", "borrar"], ["diario", "plantacion_id", "borrar"]],
  bancales: [["riegos", "bancal_id", "borrar"], ["plantaciones", "bancal_id", "vaciar"]],
};

// ------------------------------------------------------------------ almacenamiento local
const almacen = {
  leer(k, def) {
    try { const v = globalThis.localStorage?.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; }
  },
  escribir(k, v) {
    try { globalThis.localStorage?.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento: sólo memoria */ }
  },
};

const Datos = {
  config: almacen.leer("huerto_config", null),          // {url, clave}
  estado: almacen.leer("huerto_datos", null),            // copia de las tablas
  pendientes: almacen.leer("huerto_pendientes", []),     // cola de cambios sin enviar
  ultimaSync: almacen.leer("huerto_ultima_sync", null),
  sinConexion: false,
  fetch: (...a) => fetch(...a),
  hoy: () => hoyLocal(),

  configurado() { return !!(this.config && (this.config.demo || (this.config.url && this.config.clave))); },

  desconectar() {
    this.config = null; this.estado = null; this.pendientes = []; this.ultimaSync = null;
    for (const k of ["huerto_config", "huerto_datos", "huerto_pendientes", "huerto_ultima_sync"]) {
      try { globalThis.localStorage?.removeItem(k); } catch (e) { /* nada */ }
    }
  },

  guardarConfig(url, clave) {
    this.config = {url: url.trim(), clave: clave.trim()};
    almacen.escribir("huerto_config", this.config);
  },

  vacio() { return Object.fromEntries(TABLAS.map(t => [t, []])); },

  persistir() {
    almacen.escribir("huerto_datos", this.estado);
    almacen.escribir("huerto_pendientes", this.pendientes);
  },

  /** Comprueba la URL y la clave antes de guardarlas. */
  async probar(url, clave) {
    const r = await this.fetch(`${url.trim()}?accion=ping&clave=${encodeURIComponent(clave.trim())}`);
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || "Respuesta no válida");
    return true;
  },

  /** Envía los cambios pendientes y descarga los datos de la hoja. */
  async sincronizar() {
    if (!this.configurado()) throw new Error("Falta configurar la hoja");
    if (this.config.demo) { this.sinConexion = false; return true; }  // modo ejemplo: todo es local
    try {
      await this.enviarPendientes();
      const r = await this.fetch(`${this.config.url}?clave=${encodeURIComponent(this.config.clave)}&dias=400`);
      const j = await r.json();
      if (!j.ok) throw new Error(j.error || "Error de la hoja");
      this.estado = Object.fromEntries(TABLAS.map(t => [t, j[t] || []]));
      // Cambios hechos mientras se descargaba: se vuelven a aplicar encima
      for (const op of this.pendientes) this.aplicarLocal(op);
      this.ultimaSync = new Date().toISOString();
      almacen.escribir("huerto_ultima_sync", this.ultimaSync);
      this.sinConexion = false;
      this.persistir();
      return true;
    } catch (e) {
      if (e.message === "Clave incorrecta") throw e;
      this.sinConexion = true;
      if (!this.estado) this.estado = this.vacio();
      return false;
    }
  },

  async enviarPendientes() {
    if (!this.pendientes.length || !this.configurado()) return;
    if (this.config.demo) { this.pendientes = []; this.persistir(); return; }
    const lote = this.pendientes.slice();
    // text/plain evita la petición previa CORS, que Apps Script no admite
    const r = await this.fetch(this.config.url, {
      method: "POST", headers: {"Content-Type": "text/plain;charset=utf-8"},
      body: JSON.stringify({accion: "ops", clave: this.config.clave, ops: lote}),
    });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || "Error al guardar en la hoja");
    this.pendientes = this.pendientes.slice(lote.length);
    this.persistir();
  },

  /** Aplica cambios en local, los encola y trata de enviarlos sin bloquear la interfaz. */
  cambiar(ops) {
    for (const op of ops) this.aplicarLocal(op);
    this.pendientes.push(...ops);
    this.persistir();
    this._envio = (this._envio || Promise.resolve())
      .then(() => this.enviarPendientes())
      .then(() => { this.sinConexion = false; })
      .catch(() => { this.sinConexion = true; });
    return this._envio;
  },

  aplicarLocal(op) {
    const tabla = this.estado[op.tabla];
    if (op.tipo === "guardar") {
      if (op.tabla === "lecturas") { tabla.push({...op.fila}); return; }
      const i = tabla.findIndex(f => String(f.id) === String(op.fila.id));
      if (i >= 0) tabla[i] = {...tabla[i], ...op.fila};
      else tabla.push({...op.fila});
    } else if (op.tipo === "borrar") {
      this.estado[op.tabla] = tabla.filter(f => String(f.id) !== String(op.id));
      for (const [t, col, modo] of CASCADA[op.tabla] || []) {
        if (modo === "borrar") this.estado[t] = this.estado[t].filter(f => String(f[col]) !== String(op.id));
        else this.estado[t].forEach(f => { if (String(f[col]) === String(op.id)) f[col] = null; });
      }
    }
  },
};

let _ultimoId = 0;
/** Id numérico único (milisegundos × 1000 + aleatorio), cabe sin pérdida en la hoja. */
function nuevoId() {
  let id = Date.now() * 1000 + Math.floor(Math.random() * 1000);
  if (id <= _ultimoId) id = _ultimoId + 1;
  _ultimoId = id;
  return id;
}

// ------------------------------------------------------------------ "API" local
class ErrorApi extends Error {
  constructor(status, msg) { super(msg); this.status = status; }
}
const num = v => (v === "" || v === null || v === undefined || Number.isNaN(Number(v))) ? null : Number(v);
const vacioANull = v => (v === "" || v === undefined) ? null : v;
const nombreCultivo = c => (CULTIVOS[c] || {}).nombre || c;
const porId = (tabla, id) => Datos.estado[tabla].find(f => String(f.id) === String(id));
const nombreBancal = id => (porId("bancales", id) || {}).nombre || null;
function exigir(data, ...campos) {
  const faltan = campos.filter(k => data[k] === undefined || data[k] === null || data[k] === "");
  if (faltan.length) throw new ErrorApi(400, `Faltan campos: ${faltan.join(", ")}`);
}

function enriquecer(p, hoy) {
  const c = CULTIVOS[p.cultivo];
  const dias = diasEntre(p.fecha, hoy);
  const r = {...p, bancal: nombreBancal(p.bancal_id), nombre_cultivo: nombreCultivo(p.cultivo), dias,
             metodo_nombre: METODOS[p.metodo] || p.metodo};
  if (c) {
    const total = diasCiclo(p.cultivo, p.metodo);
    const [, nombreFase, frac] = faseCultivo(p.cultivo, p.metodo, Math.max(dias, 0));
    r.fase = p.estado === "activa" ? nombreFase : p.estado.charAt(0).toUpperCase() + p.estado.slice(1);
    r.progreso = Math.round(Math.min(Math.max(frac, 0), 1) * 100);
    r.cosecha_estimada = sumarDias(p.fecha, total);
  }
  return r;
}

function lecturasDe(sensor, desde) {
  return Datos.estado.lecturas
    .filter(l => String(l.sensor_id) === String(sensor) && l.fecha_hora >= desde)
    .sort((a, b) => a.fecha_hora < b.fecha_hora ? -1 : 1);
}

function recomendaciones(hoy, diasPlan = 14) {
  const e = Datos.estado;
  return [...e.bancales].sort((a, b) => String(a.nombre).localeCompare(String(b.nombre))).map(b => {
    const plants = e.plantaciones.filter(p => String(p.bancal_id) === String(b.id) && p.estado === "activa")
      .map(p => ({id: p.id, cultivo: p.cultivo, metodo: p.metodo, fecha: p.fecha}));
    const lecturas = b.sensor_id ? lecturasDe(b.sensor_id, sumarDias(hoy, -21))
      .map(l => ({fecha: l.fecha_hora.slice(0, 10), fecha_hora: l.fecha_hora, humedad: l.humedad, temperatura: l.temperatura})) : [];
    const riegos = e.riegos.filter(r => String(r.bancal_id) === String(b.id)).map(r => r.fecha);
    const rec = recomendar(b, plants, lecturas, riegos, hoy, diasPlan);
    rec.regado_hoy = riegos.includes(hoy);
    if (rec.regado_hoy && rec.estado === "regar_hoy") { rec.estado = "ok"; rec.mensaje = "Ya regado hoy."; }
    return {bancal: b, recomendacion: rec};
  });
}

function tareaConContexto(t, hoy) {
  const p = porId("plantaciones", t.plantacion_id);
  return {...t, cultivo: p?.cultivo ?? null, variedad: p?.variedad ?? null, estado_plantacion: p?.estado ?? null,
          bancal: p ? nombreBancal(p.bancal_id) : null, nombre_cultivo: p ? nombreCultivo(p.cultivo) : null,
          vencida: !t.hecha && t.fecha < hoy};
}

const RUTAS = [
  // ---- lecturas y sensores
  ["GET", /^\/api\/sensores$/, () => {
    const m = new Map();
    for (const l of Datos.estado.lecturas) {
      const s = String(l.sensor_id), x = m.get(s) || {sensor_id: s, n: 0, ultima: ""};
      x.n++; if (l.fecha_hora > x.ultima) x.ultima = l.fecha_hora; m.set(s, x);
    }
    return [...m.values()];
  }],
  ["GET", /^\/api\/lecturas$/, (q) => {
    const desde = sumarDias(Datos.hoy(), -Number(q.get("dias") || 30));
    return q.get("sensor_id") ? lecturasDe(q.get("sensor_id"), desde)
      : Datos.estado.lecturas.filter(l => l.fecha_hora >= desde);
  }],
  ["POST", /^\/api\/lecturas\/manual$/, (q, b) => {
    const humedad = num(b.humedad), temperatura = num(b.temperatura);
    if (humedad === null && temperatura === null) throw new ErrorApi(400, "Envía al menos humedad o temperatura");
    const fila = {fecha_hora: (b.fecha_hora || new Date().toISOString()).slice(0, 16) + ":00",
                  sensor_id: b.sensor_id || "huerto1", humedad, temperatura, bateria: null, humedad_raw: null};
    Datos.cambiar([{tipo: "guardar", tabla: "lecturas", fila}]);
    return {ok: true};
  }],
  // ---- bancales
  ["GET", /^\/api\/bancales$/, () =>
    [...Datos.estado.bancales].sort((a, b) => String(a.nombre).localeCompare(String(b.nombre)))],
  ["POST", /^\/api\/bancales$/, (q, b) => {
    exigir(b, "nombre");
    const id = nuevoId();
    Datos.cambiar([{tipo: "guardar", tabla: "bancales", fila: {id, nombre: b.nombre,
      superficie_m2: num(b.superficie_m2) || 1, sensor_id: vacioANull(b.sensor_id), notas: vacioANull(b.notas)}}]);
    return {id};
  }],
  ["PUT", /^\/api\/bancales\/(\d+)$/, (q, b, [id]) => {
    exigir(b, "nombre");
    Datos.cambiar([{tipo: "guardar", tabla: "bancales", fila: {id: Number(id), nombre: b.nombre,
      superficie_m2: num(b.superficie_m2) || 1, sensor_id: vacioANull(b.sensor_id), notas: vacioANull(b.notas)}}]);
    return {ok: true};
  }],
  ["DELETE", /^\/api\/bancales\/(\d+)$/, (q, b, [id]) => {
    Datos.cambiar([{tipo: "borrar", tabla: "bancales", id: Number(id)}]);
    return {ok: true};
  }],
  // ---- cultivos
  ["GET", /^\/api\/cultivos$/, () => ({metodos: METODOS, cultivos: CULTIVOS})],
  ["GET", /^\/api\/cultivos\/(\w+)\/pasos$/, (q, b, [c]) => {
    if (!CULTIVOS[c]) throw new ErrorApi(404, "Cultivo desconocido");
    return pasosPara(c, q.get("metodo") || CULTIVOS[c].metodos[0]);
  }],
  // ---- plantaciones
  ["GET", /^\/api\/plantaciones$/, (q) => {
    const hoy = Datos.hoy();
    return Datos.estado.plantaciones.filter(p => !q.get("estado") || p.estado === q.get("estado"))
      .sort((a, b) => a.fecha < b.fecha ? 1 : -1).map(p => enriquecer(p, hoy));
  }],
  ["POST", /^\/api\/plantaciones$/, (q, b) => {
    exigir(b, "cultivo", "fecha", "metodo");
    if (!CULTIVOS[b.cultivo]) throw new ErrorApi(400, "Cultivo desconocido");
    if (!METODOS[b.metodo]) throw new ErrorApi(400, "Método desconocido");
    const hoy = Datos.hoy(), id = nuevoId();
    const ops = [{tipo: "guardar", tabla: "plantaciones", fila: {
      id, bancal_id: num(b.bancal_id), cultivo: b.cultivo, variedad: vacioANull(b.variedad), fecha: b.fecha,
      metodo: b.metodo, cantidad: num(b.cantidad), origen: vacioANull(b.origen), notas: vacioANull(b.notas),
      estado: "activa", fecha_fin: null}}];
    // Tareas a partir de los pasos del cultivo (el paso del día 0 es la propia plantación: si ya ocurrió, queda hecho)
    for (const paso of pasosPara(b.cultivo, b.metodo)) {
      const hecha = paso.dia === 0 && b.fecha <= hoy;
      ops.push({tipo: "guardar", tabla: "tareas", fila: {
        id: nuevoId(), plantacion_id: id, fecha: sumarDias(b.fecha, paso.dia), titulo: paso.titulo,
        descripcion: paso.descripcion, tipo: paso.tipo, hecha: hecha ? 1 : 0, fecha_hecha: hecha ? b.fecha : null}});
    }
    Datos.cambiar(ops);
    return {id};
  }],
  ["GET", /^\/api\/plantaciones\/(\d+)$/, (q, b, [id]) => {
    const p = porId("plantaciones", id);
    if (!p) throw new ErrorApi(404, "Plantación no encontrada");
    const r = enriquecer(p, Datos.hoy());
    r.tareas = Datos.estado.tareas.filter(t => String(t.plantacion_id) === String(id))
      .sort((a, b) => a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0);
    r.diario = Datos.estado.diario.filter(n => String(n.plantacion_id) === String(id))
      .sort((a, b) => a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : b.id - a.id);
    const {pasos, ...ficha} = CULTIVOS[p.cultivo] || {};
    r.ficha = ficha;
    return r;
  }],
  ["PUT", /^\/api\/plantaciones\/(\d+)$/, (q, b, [id]) => {
    const fila = {id: Number(id)};
    for (const k of ["bancal_id", "variedad", "cantidad", "origen", "notas", "estado", "fecha_fin"]) {
      if (k in b) fila[k] = ["bancal_id", "cantidad"].includes(k) ? num(b[k]) : vacioANull(b[k]);
    }
    if (["cosechada", "perdida", "retirada"].includes(fila.estado) && !fila.fecha_fin) fila.fecha_fin = Datos.hoy();
    if (Object.keys(fila).length === 1) throw new ErrorApi(400, "Nada que actualizar");
    Datos.cambiar([{tipo: "guardar", tabla: "plantaciones", fila}]);
    return {ok: true};
  }],
  ["DELETE", /^\/api\/plantaciones\/(\d+)$/, (q, b, [id]) => {
    Datos.cambiar([{tipo: "borrar", tabla: "plantaciones", id: Number(id)}]);
    return {ok: true};
  }],
  ["POST", /^\/api\/plantaciones\/(\d+)\/diario$/, (q, b, [id]) => {
    exigir(b, "texto");
    Datos.cambiar([{tipo: "guardar", tabla: "diario", fila: {id: nuevoId(), plantacion_id: Number(id),
      fecha: b.fecha || Datos.hoy(), texto: b.texto}}]);
    return {ok: true};
  }],
  // ---- tareas
  ["POST", /^\/api\/tareas$/, (q, b) => {
    exigir(b, "fecha", "titulo");
    const id = nuevoId();
    Datos.cambiar([{tipo: "guardar", tabla: "tareas", fila: {id, plantacion_id: num(b.plantacion_id), fecha: b.fecha,
      titulo: b.titulo, descripcion: vacioANull(b.descripcion), tipo: b.tipo || "otro", hecha: 0, fecha_hecha: null}}]);
    return {id};
  }],
  ["PATCH", /^\/api\/tareas\/(\d+)$/, (q, b, [id]) => {
    const fila = {id: Number(id)};
    if ("hecha" in b) { fila.hecha = b.hecha ? 1 : 0; fila.fecha_hecha = b.hecha ? Datos.hoy() : null; }
    if (b.fecha) fila.fecha = b.fecha;
    Datos.cambiar([{tipo: "guardar", tabla: "tareas", fila}]);
    return {ok: true};
  }],
  ["DELETE", /^\/api\/tareas\/(\d+)$/, (q, b, [id]) => {
    Datos.cambiar([{tipo: "borrar", tabla: "tareas", id: Number(id)}]);
    return {ok: true};
  }],
  // ---- riegos
  ["GET", /^\/api\/riegos$/, () => [...Datos.estado.riegos]
    .sort((a, b) => a.fecha < b.fecha ? 1 : -1).slice(0, 200).map(r => ({...r, bancal: nombreBancal(r.bancal_id)}))],
  ["POST", /^\/api\/riegos$/, (q, b) => {
    exigir(b, "bancal_id");
    const id = nuevoId();
    Datos.cambiar([{tipo: "guardar", tabla: "riegos", fila: {id, bancal_id: Number(b.bancal_id),
      fecha: b.fecha || Datos.hoy(), litros: num(b.litros), notas: vacioANull(b.notas)}}]);
    return {id};
  }],
  ["DELETE", /^\/api\/riegos\/(\d+)$/, (q, b, [id]) => {
    Datos.cambiar([{tipo: "borrar", tabla: "riegos", id: Number(id)}]);
    return {ok: true};
  }],
  // ---- resumen y calendario
  ["GET", /^\/api\/resumen$/, () => {
    const hoy = Datos.hoy(), limite = sumarDias(hoy, 7);
    const tareas = Datos.estado.tareas.map(t => tareaConContexto(t, hoy))
      .filter(t => !t.hecha && t.fecha <= limite && (!t.estado_plantacion || t.estado_plantacion === "activa"))
      .sort((a, b) => a.fecha < b.fecha ? -1 : 1);
    return {hoy, bancales: recomendaciones(hoy), tareas};
  }],
  ["GET", /^\/api\/calendario$/, (q) => {
    const hoy = Datos.hoy();
    const mes = q.get("mes") || hoy.slice(0, 7);
    const inicio = mes + "-01";
    const fin = sumarDias(sumarDias(inicio, 32).slice(0, 7) + "-01", -1);
    const eventos = [];
    for (const t of Datos.estado.tareas) {
      if (t.fecha < inicio || t.fecha > fin) continue;
      const x = tareaConContexto(t, hoy);
      if (x.estado_plantacion && x.estado_plantacion !== "activa" && !t.hecha) continue;
      eventos.push({fecha: t.fecha, tipo: t.tipo === "cosecha" ? "cosecha" : "tarea", id: t.id, hecha: !!t.hecha,
                    plantacion_id: t.plantacion_id, bancal: x.bancal, detalle: t.descripcion,
                    titulo: x.nombre_cultivo ? `${x.nombre_cultivo}: ${t.titulo}` : t.titulo});
    }
    for (const r of Datos.estado.riegos) {
      if (r.fecha < inicio || r.fecha > fin) continue;
      const bancal = nombreBancal(r.bancal_id);
      eventos.push({fecha: r.fecha, tipo: "riego_hecho", id: r.id, hecha: true, bancal,
                    titulo: `Regado ${bancal}${r.litros ? ` (${r.litros} L)` : ""}`});
    }
    // Riegos previstos: desde hoy en adelante y dentro del mes
    if (fin >= hoy) {
      const diasPlan = Math.min(diasEntre(hoy, fin) + 1, 62);
      for (const {bancal: b, recomendacion} of recomendaciones(hoy, diasPlan)) {
        for (const p of recomendacion.plan) {
          if (p.fecha >= inicio && p.fecha <= fin) {
            eventos.push({fecha: p.fecha, tipo: "riego_previsto", hecha: false, bancal_id: b.id, bancal: b.nombre,
                          titulo: `Regar ${b.nombre} (~${p.litros} L)`});
          }
        }
      }
    }
    eventos.sort((a, b) => a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0);
    return {mes, eventos};
  }],
];

/** Resuelve una ruta del estilo del antiguo servidor contra los datos locales. */
async function apiLocal(url, opts = {}) {
  const metodo = (opts.method || "GET").toUpperCase();
  const u = new URL(url, "http://local");
  let cuerpo = opts.body || {};
  if (typeof cuerpo === "string") cuerpo = JSON.parse(cuerpo);
  if (!Datos.estado) Datos.estado = Datos.vacio();
  for (const [m, re, fn] of RUTAS) {
    const match = m === metodo && u.pathname.match(re);
    if (match) return JSON.parse(JSON.stringify(fn(u.searchParams, cuerpo, match.slice(1))));
  }
  throw new ErrorApi(404, "Ruta no encontrada: " + metodo + " " + u.pathname);
}

if (typeof module !== "undefined") module.exports = {Datos, apiLocal, nuevoId, ErrorApi};
