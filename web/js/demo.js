// Datos de ejemplo para probar la app sin conectar ninguna hoja (sólo en este móvil).

/** Genera números pseudoaleatorios repetibles, para que la demo sea siempre igual. */
function aleatorio(semilla) {
  return () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
}

function cargarDemo(datos) {
  const hoy = datos.hoy();
  datos.config = {demo: true};
  try { localStorage.setItem("huerto_config", JSON.stringify(datos.config)); } catch (e) { /* nada */ }
  datos.estado = datos.vacio();
  datos.pendientes = [];
  datos.ultimaSync = null;
  const e = datos.estado;
  const b1 = nuevoId(), b2 = nuevoId();
  e.bancales.push({id: b1, nombre: "Bancal 1", superficie_m2: 4, sensor_id: "huerto1", notas: "Al sol todo el día"},
                  {id: b2, nombre: "Bancal sombra", superficie_m2: 2, sensor_id: "huerto2", notas: null});
  const plantas = [["ajo", "bulbo", 35, b1, "Morado", 40], ["haba", "directa", 28, b1, "Aguadulce", 20],
                   ["lechuga", "trasplante", 12, b2, "Hoja de roble", 12], ["espinaca", "directa", 20, b2, null, null],
                   ["cebolla", "semillero", 5, null, "Babosa", null]];
  for (const [cultivo, metodo, dias, bancal, variedad, cantidad] of plantas) {
    const id = nuevoId(), fecha = sumarDias(hoy, -dias);
    e.plantaciones.push({id, bancal_id: bancal, cultivo, variedad, fecha, metodo, cantidad,
                         origen: null, notas: null, estado: "activa", fecha_fin: null});
    for (const p of pasosPara(cultivo, metodo)) {
      const f = sumarDias(fecha, p.dia);
      const hecha = f < hoy && p.dia < 25;  // lo más antiguo, ya hecho
      e.tareas.push({id: nuevoId(), plantacion_id: id, fecha: f, titulo: p.titulo, descripcion: p.descripcion,
                     tipo: p.tipo, hecha: hecha ? 1 : 0, fecha_hecha: hecha ? f : null});
    }
  }
  const azar = aleatorio(7);
  for (const [sensor, bancal, inicial, perdida] of [["huerto1", b1, 62, 2.5], ["huerto2", b2, 74, 1.8]]) {
    let hum = inicial;
    for (let i = 30; i >= 0; i--) {
      const dia = sumarDias(hoy, -i);
      if (hum < 50) {
        hum += 18;
        e.riegos.push({id: nuevoId(), bancal_id: bancal, fecha: sumarDias(dia, -1), litros: 10, notas: null});
      }
      e.lecturas.push({fecha_hora: dia + "T08:00:00", sensor_id: sensor, humedad: Math.round(hum * 10) / 10,
                       temperatura: Math.round((11 + 3 * azar() - i * 0.05) * 10) / 10,
                       bateria: Math.round((4.1 - (30 - i) * 0.01) * 100) / 100, humedad_raw: null});
      hum -= perdida * (0.8 + 0.4 * azar());
    }
  }
  datos.persistir();
}

if (typeof module !== "undefined") module.exports = {cargarDemo};
