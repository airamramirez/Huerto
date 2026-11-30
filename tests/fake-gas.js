// Imitación mínima del entorno de Google Apps Script para probar Code.gs sin Google.
// Reproduce el comportamiento de Sheets que más problemas da: un texto con pinta de
// fecha escrito en una columna que no tiene formato de texto se convierte en Date.
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const crypto = require("crypto");

const TZ = "Europe/Madrid";

function formatDate(fecha, tz, patron) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).formatToParts(fecha).map(x => [x.type, x.value]));
  return patron.replace("yyyy", p.year).replace("MM", p.month).replace("dd", p.day)
    .replace("'T'", "T").replace("HH", p.hour).replace("mm", p.minute).replace("ss", p.second);
}

class Hoja {
  constructor(nombre) { this.nombre = nombre; this.filas = []; this.formatos = {}; }
  getName() { return this.nombre; }
  getLastRow() { return this.filas.length; }
  getMaxRows() { return 1000; }
  setFrozenRows() {}
  convertir(col, v) {
    if (this.formatos[col] === "@") return v === "" ? "" : String(v);
    if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v)) return new Date(v.length === 10 ? v + "T00:00:00" : v);
    return v;
  }
  escribir(r, c, v) {
    while (this.filas.length < r) this.filas.push([]);
    const fila = this.filas[r - 1];
    while (fila.length < c) fila.push("");
    fila[c - 1] = this.convertir(c, v);
  }
  appendRow(vals) { const r = this.filas.length + 1; vals.forEach((v, i) => this.escribir(r, i + 1, v)); }
  deleteRow(r) { this.filas.splice(r - 1, 1); }
  getRange(r, c, nr = 1, nc = 1) {
    const h = this;
    return {
      getValues: () => Array.from({length: nr}, (_, i) => Array.from({length: nc},
        (_, j) => (h.filas[r - 1 + i] || [])[c - 1 + j] ?? "")),
      setValues(vals) { vals.forEach((f, i) => f.forEach((v, j) => h.escribir(r + i, c + j, v))); return this; },
      setValue(v) { h.escribir(r, c, v); return this; },
      setNumberFormat(fmt) { for (let j = 0; j < nc; j++) h.formatos[c + j] = fmt; return this; },
      setFontWeight() { return this; },
    };
  }
}

function crearEntorno() {
  const hojas = [new Hoja("Hoja 1")];
  const props = new Map();
  const ss = {
    getSheetByName: n => hojas.find(h => h.nombre === n) || null,
    insertSheet: n => { const h = new Hoja(n); hojas.push(h); return h; },
    getSheets: () => hojas,
    deleteSheet: h => hojas.splice(hojas.indexOf(h), 1),
    getSpreadsheetTimeZone: () => TZ,
  };
  const ctx = vm.createContext({
    SpreadsheetApp: {getActive: () => ss, getUi: () => { throw new Error("sin interfaz"); }},
    PropertiesService: {getScriptProperties: () => ({
      getProperty: k => props.get(k) ?? null, setProperty: (k, v) => props.set(k, v)})},
    LockService: {getScriptLock: () => ({waitLock() {}, releaseLock() {}})},
    ContentService: {
      MimeType: {JSON: "application/json"},
      createTextOutput: s => ({contenido: s, setMimeType() { return this; }}),
    },
    Utilities: {formatDate, getUuid: () => crypto.randomUUID()},
    Session: {getScriptTimeZone: () => TZ},
    ScriptApp: {getService: () => ({getUrl: () => "https://script.google.com/macros/s/FALSO/exec"})},
    Logger: {log() {}},
    console,
  });
  const codigo = fs.readFileSync(path.join(__dirname, "..", "apps-script", "Code.gs"), "utf8");
  const gas = vm.runInContext(codigo + "\n;({doGet, doPost, configurar});", ctx);
  gas.configurar();
  const llamar = (r) => JSON.parse(r.contenido);
  return {
    hojas, ss, props,
    claveApp: props.get("CLAVE_APP"), claveEsp32: props.get("CLAVE_ESP32"),
    get: (params) => llamar(gas.doGet({parameter: params})),
    post: (cuerpo) => llamar(gas.doPost({postData: {contents: typeof cuerpo === "string" ? cuerpo : JSON.stringify(cuerpo)}})),
    /** fetch() falso que envía las peticiones de la app al script */
    fetch: async (url, opts = {}) => {
      const u = new URL(url, "http://x");
      const res = (opts.method || "GET") === "POST" ? llamar(gas.doPost({postData: {contents: opts.body}}))
        : llamar(gas.doGet({parameter: Object.fromEntries(u.searchParams)}));
      return {ok: true, json: async () => res};
    },
  };
}

module.exports = {crearEntorno};
