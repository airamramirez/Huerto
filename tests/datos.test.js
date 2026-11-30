const test = require("node:test");
const assert = require("node:assert/strict");
const {crearEntorno} = require("./fake-gas.js");
const {Datos, apiLocal} = require("../web/js/datos.js");
const R = require("../web/js/riego.js");

function preparar() {
  const g = crearEntorno();
  Datos.fetch = g.fetch;
  Datos.config = {url: "https://script.google.com/macros/s/X/exec", clave: g.claveApp};
  Datos.estado = null;
  Datos.pendientes = [];
  return g;
}

test("flujo completo: ESP32 → hoja → app → hoja", async () => {
  const g = preparar();
  const hoy = R.hoyLocal();
  g.post({accion: "lectura", clave: g.claveEsp32, sensor_id: "s1", humedad: 38, temperatura: 21});
  assert.equal(await Datos.sincronizar(), true);

  const {id: bid} = await apiLocal("/api/bancales", {method: "POST", body: {nombre: "B1", superficie_m2: "3", sensor_id: "s1"}});
  const {id: pid} = await apiLocal("/api/plantaciones", {method: "POST", body: {
    cultivo: "tomate", metodo: "trasplante", bancal_id: String(bid), fecha: R.sumarDias(hoy, -30)}});
  await Datos._envio;
  assert.equal(Datos.pendientes.length, 0, "los cambios se han enviado a la hoja");

  const p = await apiLocal(`/api/plantaciones/${pid}`);
  assert.ok(p.tareas.length >= 5);
  assert.equal(p.tareas[0].hecha, 1, "el paso del día 0 queda hecho");
  assert.equal(p.bancal, "B1");

  let res = await apiLocal("/api/resumen");
  assert.equal(res.bancales[0].recomendacion.estado, "regar_hoy");
  await apiLocal("/api/riegos", {method: "POST", body: {bancal_id: bid, litros: "10"}});
  res = await apiLocal("/api/resumen");
  assert.ok(res.bancales[0].recomendacion.regado_hoy);

  const cal = await apiLocal("/api/calendario");
  assert.ok(cal.eventos.some(e => e.tipo === "riego_hecho"));

  // Lo que hay en la hoja coincide con lo que ve la app tras volver a sincronizar desde cero
  await Datos._envio;
  Datos.estado = null;
  await Datos.sincronizar();
  const p2 = await apiLocal(`/api/plantaciones/${pid}`);
  assert.equal(p2.tareas.length, p.tareas.length);
  assert.equal((await apiLocal("/api/riegos"))[0].litros, 10);
});

test("sin conexión los cambios quedan en cola y se envían después", async () => {
  const g = preparar();
  await Datos.sincronizar();
  const real = Datos.fetch;
  Datos.fetch = async () => { throw new TypeError("Failed to fetch"); };
  const {id: bid} = await apiLocal("/api/bancales", {method: "POST", body: {nombre: "Sin red"}});
  await Datos._envio;
  assert.equal(Datos.pendientes.length, 1);
  assert.equal(Datos.sinConexion, true);
  assert.equal(await Datos.sincronizar(), false);
  assert.equal((await apiLocal("/api/bancales"))[0].nombre, "Sin red", "se sigue viendo en local");

  Datos.fetch = real;
  assert.equal(await Datos.sincronizar(), true);
  assert.equal(Datos.pendientes.length, 0);
  assert.equal(g.get({clave: g.claveApp}).bancales[0].id, bid);
});

test("clave incorrecta se informa en vez de tratarse como falta de conexión", async () => {
  preparar();
  Datos.config.clave = "mala";
  await assert.rejects(Datos.sincronizar(), /Clave incorrecta/);
});
