// Motor de recomendación de riego.
//
// Por cada bancal combina:
//   * la última lectura del sensor (humedad % y temperatura del suelo °C),
//   * la tendencia de secado de los últimos días (cuánta humedad pierde al día),
//   * los cultivos activos del bancal y la fase en la que está cada uno.
// Manda el cultivo más exigente del bancal (umbral de humedad más alto).
//
// Las fechas son textos "AAAA-MM-DD".

if (typeof CULTIVOS === "undefined" && typeof require !== "undefined") {
  Object.assign(globalThis, require("./cultivos.js"));
}

// Coeficiente de demanda de agua según la fase (similar al Kc de la FAO)
const FACTOR_FASE = {germinacion: 0.6, crecimiento: 0.85, produccion: 1.0, maduracion: 0.7};
// En germinación/arraigo la superficie no debe secarse: subimos el umbral
const EXTRA_UMBRAL_GERMINACION = 5;
const DIAS_LECTURA_VALIDA = 2;

// ---- utilidades de fechas (sin zonas horarias: días de calendario)
const DIA_MS = 86400000;
const aDia = iso => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / DIA_MS;
const deDia = n => new Date(n * DIA_MS).toISOString().slice(0, 10);
const diasEntre = (a, b) => aDia(b) - aDia(a);
const sumarDias = (iso, n) => deDia(aDia(iso) + n);
function hoyLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const redondea = (x, dec = 1) => Math.round(x * 10 ** dec) / 10 ** dec;

/** Más calor en el suelo = más evaporación y transpiración. */
function factorTemperatura(t) {
  if (t === null || t === undefined || Number.isNaN(t)) return 1.0;
  if (t < 10) return 0.5;
  if (t < 15) return 0.75;
  if (t < 22) return 1.0;
  if (t < 28) return 1.25;
  return 1.5;
}

/** Combina las necesidades de las plantaciones activas de un bancal. */
function necesidadesBancal(plantaciones, hoy) {
  const activas = [];
  for (const p of plantaciones) {
    const c = CULTIVOS[p.cultivo];
    if (!c) continue;
    const dias = diasEntre(p.fecha, hoy);
    if (dias < 0) continue;  // plantación futura
    const [f, nombreFase] = faseCultivo(p.cultivo, p.metodo, dias);
    if (f === "semillero") continue;  // aún no está en el bancal: se riega a mano en bandeja
    const humMin = c.hum_min + (f === "germinacion" ? EXTRA_UMBRAL_GERMINACION : 0);
    activas.push({
      plantacion_id: p.id, cultivo: p.cultivo, nombre: c.nombre, fase: f, nombre_fase: nombreFase,
      hum_min: humMin,
      hum_optima: Math.max(c.hum_optima, humMin + 10),
      litros_m2: c.litros_m2 * (FACTOR_FASE[f] ?? 1.0),
      intervalo_dias: c.intervalo_dias,
    });
  }
  if (!activas.length) return null;
  const mandante = activas.reduce((m, a) =>
    (a.hum_min > m.hum_min || (a.hum_min === m.hum_min && a.litros_m2 > m.litros_m2)) ? a : m);
  return {
    hum_min: mandante.hum_min,
    hum_optima: Math.max(...activas.map(a => a.hum_optima)),
    litros_m2: Math.max(...activas.map(a => a.litros_m2)),
    intervalo_dias: Math.min(...activas.map(a => a.intervalo_dias)),
    cultivo_mandante: mandante.nombre,
    cultivos: activas,
  };
}

function mediana(xs) {
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/**
 * Estima cuántos puntos de humedad pierde el suelo al día.
 * lecturas: [[fecha, humedad], ...] ordenadas. Usa la media diaria y descarta subidas (riego/lluvia).
 */
function perdidaDiaria(lecturas) {
  const porDia = new Map();
  for (const [d, h] of lecturas) {
    if (!porDia.has(d)) porDia.set(d, []);
    porDia.get(d).push(h);
  }
  const medias = [...porDia.keys()].sort().map(d => [d, porDia.get(d).reduce((a, b) => a + b, 0) / porDia.get(d).length]);
  const bajadas = [];
  for (let i = 1; i < medias.length; i++) {
    const [d1, h1] = medias[i - 1], [d2, h2] = medias[i];
    const salto = diasEntre(d1, d2);
    if (salto <= 0 || salto > 3) continue;
    const caida = (h1 - h2) / salto;
    if (caida > 0) bajadas.push(caida);
  }
  return bajadas.length < 2 ? null : mediana(bajadas);
}

/**
 * Recomendación de riego de un bancal.
 * bancal: {superficie_m2}; plantaciones: [{id, cultivo, metodo, fecha}];
 * lecturas: [{fecha, humedad, temperatura}] ordenadas; riegos: [fecha, ...].
 */
function recomendar(bancal, plantaciones, lecturas, riegos, hoy = hoyLocal(), diasPlan = 14) {
  const sup = Number(bancal.superficie_m2) || 1.0;
  const nec = necesidadesBancal(plantaciones, hoy);
  const res = {estado: "sin_cultivos", mensaje: "No hay cultivos activos en el bancal.",
               avisos: [], plan: [], necesidades: nec, lectura: null};
  if (!nec) return res;

  const ultima = lecturas.length ? lecturas[lecturas.length - 1] : null;
  const ultimoRiego = riegos.length ? [...riegos].sort().pop() : null;
  const temp = ultima ? ultima.temperatura : null;
  const fTemp = factorTemperatura(temp);
  res.lectura = ultima;

  // Pérdida diaria: medida por el sensor o estimada a partir del intervalo típico del cultivo
  const medida = perdidaDiaria(lecturas.filter(l => l.humedad !== null && l.humedad !== undefined)
    .map(l => [l.fecha, l.humedad]));
  const estimada = (nec.hum_optima - nec.hum_min) / nec.intervalo_dias * fTemp;
  const perdida = Math.max(medida ?? estimada, 0.5);
  res.perdida_diaria = redondea(perdida);
  res.perdida_medida = medida !== null;

  let humHoy;
  const lecturaValida = ultima && diasEntre(ultima.fecha, hoy) <= DIAS_LECTURA_VALIDA;
  if (lecturaValida && ultima.humedad !== null && ultima.humedad !== undefined) {
    let hum = ultima.humedad, diasPasados;
    // Si se ha regado después de la lectura, asumimos que el suelo está en su óptimo
    if (ultimoRiego && ultimoRiego > ultima.fecha) {
      hum = nec.hum_optima;
      diasPasados = diasEntre(ultimoRiego, hoy);
    } else {
      diasPasados = diasEntre(ultima.fecha, hoy);
    }
    humHoy = hum - perdida * diasPasados;
  } else {
    res.avisos.push("Sin lecturas recientes del sensor: el plan se basa en el último riego y en el intervalo típico.");
    humHoy = ultimoRiego ? nec.hum_optima - perdida * diasEntre(ultimoRiego, hoy)
                         : nec.hum_min;  // sin información: mejor revisar y regar
  }
  res.humedad_estimada_hoy = redondea(humHoy);

  const litros = h => {
    const rango = Math.max(nec.hum_optima - nec.hum_min, 1);
    const deficit = Math.min(Math.max((nec.hum_optima - h) / rango, 0.5), 1.5);
    return redondea(nec.litros_m2 * fTemp * deficit * sup);
  };
  const diasHastaMin = (humHoy - nec.hum_min) / perdida;

  if (humHoy >= nec.hum_optima + 15) {
    res.estado = "exceso";
    res.mensaje = "Suelo muy húmedo: no regar. Revisa el drenaje si se repite.";
  } else if (humHoy <= nec.hum_min) {
    res.estado = "regar_hoy";
    res.mensaje = `Regar hoy: humedad ${Math.round(humHoy)}% por debajo del mínimo (${nec.hum_min}%) para ${nec.cultivo_mandante}.`;
  } else if (diasHastaMin < 1) {
    res.estado = "regar_hoy";
    res.mensaje = `Regar hoy: llegará al mínimo (${nec.hum_min}%) antes de mañana.`;
  } else if (diasHastaMin < 2) {
    res.estado = "regar_manana";
    res.mensaje = "Previsión: regar mañana.";
  } else {
    res.estado = "ok";
    res.mensaje = `Humedad correcta. Próximo riego en unos ${Math.floor(diasHastaMin)} días.`;
  }
  res.litros_recomendados = litros(Math.min(humHoy, nec.hum_min));
  res.litros_m2 = redondea(res.litros_recomendados / sup);

  // Avisos por temperatura
  if (temp !== null && temp !== undefined) {
    if (temp < 4) res.avisos.push("Suelo casi helado: riega poco y a mediodía; protege con acolchado o manta térmica.");
    else if (temp < 8) res.avisos.push("Suelo frío: el agua se evapora poco, no riegues en exceso.");
    if (temp >= 28) res.avisos.push("Suelo muy caliente: riega al amanecer o al atardecer y acolcha.");
    for (const a of nec.cultivos) {
      const c = CULTIVOS[a.cultivo];
      if (a.fase === "germinacion" && temp < c.temp_germinacion) {
        res.avisos.push(`${c.nombre}: el suelo (${Math.round(temp)} °C) está por debajo de su temperatura de ` +
                        `germinación (${c.temp_germinacion} °C); nacerá lento o fallará.`);
      }
    }
  }

  // Plan de los próximos días: simulación simple del secado del suelo
  let h = humHoy;
  for (let i = 0; i < diasPlan; i++) {
    // Regar el día en que, si no se riega, bajaría del mínimo antes del día siguiente
    if (h - perdida < nec.hum_min) {
      res.plan.push({fecha: sumarDias(hoy, i), litros: litros(h)});
      h = nec.hum_optima;
    }
    h -= perdida;
  }
  return res;
}

if (typeof module !== "undefined") {
  module.exports = {recomendar, necesidadesBancal, perdidaDiaria, factorTemperatura,
                    diasEntre, sumarDias, hoyLocal};
}
