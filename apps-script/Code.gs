/**
 * Huerto · Apps Script de la hoja de Google
 * ---------------------------------------------------------------
 * Hace de "puerta" entre la hoja y el exterior:
 *   - La ESP32 envía aquí su lectura diaria (POST, accion "lectura").
 *   - La app lee todos los datos (GET) y guarda cambios (POST, accion "ops").
 *
 * Instalación (ver README):
 *   1. Hoja nueva → Extensiones → Apps Script → pega este archivo.
 *   2. Ejecuta la función `configurar` una vez (acepta los permisos).
 *   3. Implementar → Nueva implementación → Aplicación web:
 *        Ejecutar como: Yo · Quién tiene acceso: Cualquier usuario.
 *   4. Copia la URL /exec y las dos claves (menú 🌱 Huerto → Ver claves).
 */

const TABLAS = {
  lecturas: ["fecha_hora", "sensor_id", "humedad", "temperatura", "bateria", "humedad_raw"],
  bancales: ["id", "nombre", "superficie_m2", "sensor_id", "notas"],
  plantaciones: ["id", "bancal_id", "cultivo", "variedad", "fecha", "metodo", "cantidad", "origen",
                 "notas", "estado", "fecha_fin"],
  tareas: ["id", "plantacion_id", "fecha", "titulo", "descripcion", "tipo", "hecha", "fecha_hecha"],
  riegos: ["id", "bancal_id", "fecha", "litros", "notas"],
  diario: ["id", "plantacion_id", "fecha", "texto"],
};
// Columnas numéricas; el resto se guarda como texto (evita que Sheets convierta fechas a su formato)
const NUMERICAS = new Set(["id", "bancal_id", "plantacion_id", "superficie_m2", "cantidad", "litros",
                           "hecha", "humedad", "temperatura", "bateria", "humedad_raw"]);
// Al borrar una fila, qué más hay que borrar o desvincular
const CASCADA = {
  plantaciones: [["tareas", "plantacion_id", "borrar"], ["diario", "plantacion_id", "borrar"]],
  bancales: [["riegos", "bancal_id", "borrar"], ["plantaciones", "bancal_id", "vaciar"]],
};

// ------------------------------------------------------------------ menú y configuración
function onOpen() {
  SpreadsheetApp.getUi().createMenu("🌱 Huerto")
    .addItem("Configurar hoja", "configurar")
    .addItem("Ver claves", "verClaves")
    .addToUi();
}

/** Crea las pestañas con sus cabeceras y genera las claves. Se puede ejecutar varias veces. */
function configurar() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(TABLAS).forEach(nombre => hoja_(ss, nombre));
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty("CLAVE_APP")) props.setProperty("CLAVE_APP", claveNueva_());
  if (!props.getProperty("CLAVE_ESP32")) props.setProperty("CLAVE_ESP32", claveNueva_());
  const hoja1 = ss.getSheetByName("Hoja 1") || ss.getSheetByName("Sheet1");
  if (hoja1 && hoja1.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(hoja1);
  verClaves();
}

function verClaves() {
  const props = PropertiesService.getScriptProperties();
  let url = "";
  try { url = ScriptApp.getService().getUrl() || ""; } catch (e) { /* aún sin implementar */ }
  const texto = (url
      ? "ENLACE DE CONEXIÓN PARA LA APP (cópialo entero y pégalo en la app):\n" +
        url + "?clave=" + props.getProperty("CLAVE_APP") + "\n\n"
      : "Todavía no has implementado la aplicación web (Implementar → Nueva implementación).\n\n") +
    "URL para la ESP32: " + (url || "(la verás tras implementar)") +
    "\nClave de la ESP32: " + props.getProperty("CLAVE_ESP32");
  Logger.log(texto);
  try { SpreadsheetApp.getUi().alert("Claves del huerto", texto, SpreadsheetApp.getUi().ButtonSet.OK); }
  catch (e) { /* ejecutado desde el editor: queda en el registro */ }
}

function claveNueva_() {
  return Utilities.getUuid().replace(/-/g, "");
}

function hoja_(ss, nombre) {
  let h = ss.getSheetByName(nombre);
  const cab = TABLAS[nombre];
  if (!h) h = ss.insertSheet(nombre);
  if (h.getLastRow() === 0) {
    h.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight("bold");
    h.setFrozenRows(1);
    cab.forEach((col, i) => {
      h.getRange(1, i + 1, h.getMaxRows(), 1).setNumberFormat(NUMERICAS.has(col) ? (col.endsWith("id") ? "0" : "0.##") : "@");
    });
  }
  return h;
}

// ------------------------------------------------------------------ web app
function doGet(e) {
  return responder_(() => {
    const p = e.parameter || {};
    comprobarClave_(p.clave, ["CLAVE_APP"]);
    if (p.accion === "ping") return {ok: true};
    const dias = Number(p.dias || 400);
    const desde = formatear_(new Date(Date.now() - dias * 86400000));
    const ss = SpreadsheetApp.getActive();
    const datos = {ok: true, ahora: formatear_(new Date())};
    Object.keys(TABLAS).forEach(t => {
      let filas = leer_(hoja_(ss, t), t);
      if (t === "lecturas") filas = filas.filter(f => f.fecha_hora && f.fecha_hora >= desde);
      datos[t] = filas;
    });
    return datos;
  });
}

function doPost(e) {
  return responder_(() => {
    let cuerpo;
    try { cuerpo = JSON.parse(e.postData.contents); } catch (err) { throw new Error("JSON no válido"); }
    if (cuerpo.accion === "lectura") {
      comprobarClave_(cuerpo.clave, ["CLAVE_ESP32", "CLAVE_APP"]);
      return guardarLectura_(cuerpo);
    }
    if (cuerpo.accion === "ops") {
      comprobarClave_(cuerpo.clave, ["CLAVE_APP"]);
      return aplicarOps_(cuerpo.ops || []);
    }
    throw new Error("Acción desconocida");
  });
}

function responder_(fn) {
  let res;
  try { res = fn(); } catch (err) { res = {ok: false, error: String(err.message || err)}; }
  return ContentService.createTextOutput(JSON.stringify(res)).setMimeType(ContentService.MimeType.JSON);
}

function comprobarClave_(clave, permitidas) {
  const props = PropertiesService.getScriptProperties();
  const ok = clave && permitidas.some(p => props.getProperty(p) === clave);
  if (!ok) throw new Error("Clave incorrecta");
}

function formatear_(fecha) {
  const tz = SpreadsheetApp.getActive().getSpreadsheetTimeZone() || Session.getScriptTimeZone();
  return Utilities.formatDate(fecha, tz, "yyyy-MM-dd'T'HH:mm:ss");
}

// ------------------------------------------------------------------ lectura / escritura
function leer_(hoja, tabla) {
  const cab = TABLAS[tabla];
  const n = hoja.getLastRow() - 1;
  if (n <= 0) return [];
  const valores = hoja.getRange(2, 1, n, cab.length).getValues();
  return valores.filter(f => f.some(v => v !== "" && v !== null)).map(f => {
    const o = {};
    cab.forEach((col, i) => { o[col] = normalizar_(col, f[i]); });
    return o;
  });
}

function normalizar_(col, v) {
  if (v === "" || v === null || v === undefined) return null;
  if (Object.prototype.toString.call(v) === "[object Date]") {
    const s = formatear_(v);
    return col === "fecha_hora" ? s : s.slice(0, 10);
  }
  if (NUMERICAS.has(col)) {
    const num = Number(String(v).replace(",", "."));
    return Number.isNaN(num) ? null : num;
  }
  return String(v);
}

function aFila_(tabla, obj) {
  return TABLAS[tabla].map(col => {
    const v = obj[col];
    if (v === null || v === undefined || v === "") return "";
    return NUMERICAS.has(col) ? Number(v) : String(v);
  });
}

function guardarLectura_(c) {
  const num = v => (v === null || v === undefined || v === "") ? null : Number(v);
  const humedad = num(c.humedad), temperatura = num(c.temperatura);
  if ((humedad === null || Number.isNaN(humedad)) && (temperatura === null || Number.isNaN(temperatura))) {
    throw new Error("Envía al menos humedad o temperatura");
  }
  const fila = {
    fecha_hora: c.fecha_hora || formatear_(new Date()),
    sensor_id: c.sensor_id || "huerto1",
    humedad: humedad, temperatura: temperatura,
    bateria: num(c.bateria), humedad_raw: num(c.humedad_raw),
  };
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    hoja_(SpreadsheetApp.getActive(), "lecturas").appendRow(aFila_("lecturas", fila));
  } finally {
    lock.releaseLock();
  }
  return {ok: true};
}

/**
 * ops: [{tipo: "guardar", tabla, fila}, {tipo: "borrar", tabla, id}]
 * "guardar" inserta o actualiza por id (es idempotente: se puede reintentar sin duplicar).
 */
function aplicarOps_(ops) {
  const ss = SpreadsheetApp.getActive();
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    ops.forEach(op => {
      if (!TABLAS[op.tabla] || op.tabla === "lecturas" && op.tipo !== "guardar") throw new Error("Tabla no válida: " + op.tabla);
      if (op.tipo === "guardar") {
        if (op.tabla === "lecturas") { guardarLectura_(op.fila); return; }
        guardarFila_(ss, op.tabla, op.fila);
      } else if (op.tipo === "borrar") {
        borrarDonde_(ss, op.tabla, "id", op.id, "borrar");
        (CASCADA[op.tabla] || []).forEach(([t, col, modo]) => borrarDonde_(ss, t, col, op.id, modo));
      } else {
        throw new Error("Operación desconocida: " + op.tipo);
      }
    });
  } finally {
    lock.releaseLock();
  }
  return {ok: true, n: ops.length};
}

function guardarFila_(ss, tabla, obj) {
  if (obj.id === undefined || obj.id === null || obj.id === "") throw new Error("Falta id");
  const hoja = hoja_(ss, tabla);
  const cab = TABLAS[tabla];
  const n = hoja.getLastRow() - 1;
  if (n > 0) {
    const ids = hoja.getRange(2, 1, n, 1).getValues();
    for (let i = 0; i < n; i++) {
      if (String(ids[i][0]) === String(obj.id)) {
        // Actualiza sólo los campos enviados
        const actual = hoja.getRange(i + 2, 1, 1, cab.length).getValues()[0];
        const nueva = aFila_(tabla, obj);
        const fila = cab.map((col, j) => (col in obj) ? nueva[j] : actual[j]);
        hoja.getRange(i + 2, 1, 1, cab.length).setValues([fila]);
        return;
      }
    }
  }
  hoja.appendRow(aFila_(tabla, obj));
}

function borrarDonde_(ss, tabla, col, valor, modo) {
  const hoja = hoja_(ss, tabla);
  const idx = TABLAS[tabla].indexOf(col);
  const n = hoja.getLastRow() - 1;
  if (n <= 0 || idx < 0) return;
  const vals = hoja.getRange(2, idx + 1, n, 1).getValues();
  for (let i = n - 1; i >= 0; i--) {
    if (String(vals[i][0]) === String(valor)) {
      if (modo === "borrar") hoja.deleteRow(i + 2);
      else hoja.getRange(i + 2, idx + 1).setValue("");
    }
  }
}
