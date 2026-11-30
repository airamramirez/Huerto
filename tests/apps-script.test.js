const test = require("node:test");
const assert = require("node:assert/strict");
const {crearEntorno} = require("./fake-gas.js");

test("configurar crea las pestañas y las claves", () => {
  const g = crearEntorno();
  assert.deepEqual(g.hojas.map(h => h.nombre).sort(),
    ["bancales", "diario", "lecturas", "plantaciones", "riegos", "tareas"]);
  assert.match(g.claveApp, /^[0-9a-f]{32}$/);
  assert.notEqual(g.claveApp, g.claveEsp32);
});

test("la ESP32 guarda lecturas; con clave mala, no", () => {
  const g = crearEntorno();
  assert.equal(g.post({accion: "lectura", clave: "mala", humedad: 50}).ok, false);
  assert.equal(g.post({accion: "lectura", clave: g.claveEsp32, sensor_id: "huerto1", humedad: 54.2, temperatura: 13.1}).ok, true);
  const datos = g.get({clave: g.claveApp});
  assert.equal(datos.lecturas.length, 1);
  assert.equal(datos.lecturas[0].humedad, 54.2);
  assert.match(datos.lecturas[0].fecha_hora, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
});

test("la clave de la ESP32 no sirve para leer ni para modificar", () => {
  const g = crearEntorno();
  assert.equal(g.get({clave: g.claveEsp32}).ok, false);
  assert.equal(g.post({accion: "ops", clave: g.claveEsp32, ops: []}).ok, false);
});

test("lectura sin datos o con JSON roto da error", () => {
  const g = crearEntorno();
  assert.equal(g.post({accion: "lectura", clave: g.claveEsp32}).ok, false);
  assert.equal(g.post("{roto").error, "JSON no válido");
});

test("guardar es idempotente, actualiza campos y conserva las fechas como texto", () => {
  const g = crearEntorno();
  const op = {tipo: "guardar", tabla: "plantaciones", fila: {id: 1764540000000123, cultivo: "ajo", fecha: "2026-11-01",
    metodo: "bulbo", estado: "activa"}};
  g.post({accion: "ops", clave: g.claveApp, ops: [op, op]});
  g.post({accion: "ops", clave: g.claveApp, ops: [{tipo: "guardar", tabla: "plantaciones",
    fila: {id: 1764540000000123, variedad: "Morado"}}]});
  const [p] = g.get({clave: g.claveApp}).plantaciones;
  assert.equal(g.get({clave: g.claveApp}).plantaciones.length, 1);
  assert.equal(p.id, 1764540000000123);
  assert.equal(p.fecha, "2026-11-01");
  assert.equal(p.variedad, "Morado");
  assert.equal(p.cultivo, "ajo");
});

test("fechas escritas a mano en la hoja (convertidas en Date por Sheets) se leen bien", () => {
  const g = crearEntorno();
  const h = g.ss.getSheetByName("riegos");
  h.formatos = {};  // como si el usuario hubiera quitado el formato de texto
  h.appendRow([5, 1, "2026-11-20", 8, ""]);
  const [r] = g.get({clave: g.claveApp}).riegos;
  assert.equal(r.fecha, "2026-11-20");
  assert.equal(r.notas, null);
});

test("borrar una plantación borra sus tareas y su diario; borrar un bancal desvincula", () => {
  const g = crearEntorno();
  const ops = (...o) => g.post({accion: "ops", clave: g.claveApp, ops: o});
  ops({tipo: "guardar", tabla: "bancales", fila: {id: 1, nombre: "B1"}},
      {tipo: "guardar", tabla: "plantaciones", fila: {id: 2, bancal_id: 1, cultivo: "ajo", fecha: "2026-11-01", metodo: "bulbo", estado: "activa"}},
      {tipo: "guardar", tabla: "plantaciones", fila: {id: 3, bancal_id: 1, cultivo: "haba", fecha: "2026-11-01", metodo: "directa", estado: "activa"}},
      {tipo: "guardar", tabla: "tareas", fila: {id: 4, plantacion_id: 2, fecha: "2026-11-02", titulo: "x", hecha: 0}},
      {tipo: "guardar", tabla: "tareas", fila: {id: 5, plantacion_id: 3, fecha: "2026-11-02", titulo: "y", hecha: 0}},
      {tipo: "guardar", tabla: "riegos", fila: {id: 6, bancal_id: 1, fecha: "2026-11-02", litros: 5}});
  ops({tipo: "borrar", tabla: "plantaciones", id: 2});
  let d = g.get({clave: g.claveApp});
  assert.deepEqual(d.tareas.map(t => t.id), [5]);
  ops({tipo: "borrar", tabla: "bancales", id: 1});
  d = g.get({clave: g.claveApp});
  assert.equal(d.riegos.length, 0);
  assert.equal(d.plantaciones[0].bancal_id, null);
});
