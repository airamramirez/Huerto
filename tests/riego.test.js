const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../web/js/cultivos.js");
const R = require("../web/js/riego.js");

const HOY = "2026-06-15";
const lect = (diasAtras, humedad, temperatura = 20) => ({fecha: R.sumarDias(HOY, -diasAtras), humedad, temperatura});
const tomate = (dias = 40) => [{id: 1, cultivo: "tomate", metodo: "trasplante", fecha: R.sumarDias(HOY, -dias)}];

test("regar hoy si está por debajo del mínimo", () => {
  const r = R.recomendar({superficie_m2: 2}, tomate(), [lect(1, 55), lect(0, 40)], [], HOY);
  assert.equal(r.estado, "regar_hoy");
  assert.equal(r.plan[0].fecha, HOY);
  assert.ok(r.litros_recomendados > 0);
});

test("no regar si el suelo está encharcado", () => {
  assert.equal(R.recomendar({superficie_m2: 2}, tomate(), [lect(0, 85)], [], HOY).estado, "exceso");
});

test("la tendencia medida predice el siguiente riego", () => {
  const r = R.recomendar({superficie_m2: 1}, tomate(), [lect(3, 68), lect(2, 64), lect(1, 60), lect(0, 56)], [], HOY);
  assert.ok(r.perdida_medida);
  assert.equal(r.perdida_diaria, 4);
  assert.equal(r.estado, "ok");
  assert.equal(r.plan[0].fecha, R.sumarDias(HOY, 2));
});

test("con calor se recomiendan más litros y avisa", () => {
  const frio = R.recomendar({superficie_m2: 1}, tomate(), [lect(0, 40, 12)], [], HOY);
  const calor = R.recomendar({superficie_m2: 1}, tomate(), [lect(0, 40, 30)], [], HOY);
  assert.ok(calor.litros_recomendados > frio.litros_recomendados);
  assert.ok(calor.avisos.some(a => a.includes("caliente")));
});

test("lo que está en semillero no cuenta en el bancal", () => {
  const p = [{cultivo: "tomate", metodo: "semillero", fecha: R.sumarDias(HOY, -10)}];
  assert.equal(R.recomendar({superficie_m2: 1}, p, [lect(0, 30)], [], HOY).estado, "sin_cultivos");
});

test("sin lecturas usa el último riego", () => {
  const r = R.recomendar({superficie_m2: 1}, tomate(), [], [R.sumarDias(HOY, -1)], HOY);
  assert.ok(r.avisos.length);
  assert.ok(["ok", "regar_manana"].includes(r.estado));
});

test("un riego posterior a la lectura cuenta como suelo húmedo", () => {
  assert.equal(R.recomendar({superficie_m2: 1}, tomate(), [lect(1, 40)], [HOY], HOY).estado, "ok");
});

test("los pasos dependen del método", () => {
  const semillero = C.pasosPara("tomate", "semillero").map(p => p.titulo);
  const trasplante = C.pasosPara("tomate", "trasplante").map(p => p.titulo);
  assert.ok(semillero.includes("Trasplantar al bancal"));
  assert.ok(!trasplante.includes("Trasplantar al bancal"));
  assert.equal(semillero.at(-1), "Cosecha estimada");
});

test("el catálogo es coherente", () => {
  for (const [k, c] of Object.entries(C.CULTIVOS)) {
    assert.ok(c.hum_min < c.hum_optima, k);
    for (const p of c.pasos) assert.ok(p.metodos === null || p.metodos.every(m => c.metodos.includes(m)), k);
  }
});

test("las fechas cruzan bien el cambio de hora", () => {
  assert.equal(R.sumarDias("2026-03-28", 2), "2026-03-30");
  assert.equal(R.diasEntre("2026-10-24", "2026-10-26"), 2);
});
