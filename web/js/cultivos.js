// Catálogo de cultivos: necesidades de riego, fases y pasos tras plantar.
//
// Humedad en % según el sensor capacitivo calibrado (0 = seco al aire, 100 = en agua).
// Son puntos de partida razonables: ajústalos a tu suelo con la experiencia.
// Cada paso: día relativo a la plantación y métodos a los que aplica (null = todos).
// Métodos: semillero (bandeja para trasplantar después), directa (semilla en el bancal),
// trasplante (plantón ya hecho), bulbo (dientes, bulbillos, tubérculos o estolones).

const METODOS = {
  "semillero": "Siembra en semillero",
  "directa": "Siembra directa",
  "trasplante": "Trasplante de plantón",
  "bulbo": "Diente / bulbo / tubérculo"
};

// Fases: fracción del ciclo en la que acaba cada una
const FASES = [
  ["germinacion", "Germinación / arraigo", 0.12],
  ["crecimiento", "Crecimiento vegetativo", 0.45],
  ["produccion", "Floración / producción", 0.90],
  ["maduracion", "Maduración / final", 1.00],
];

const CULTIVOS = {
  "tomate": {
    "nombre": "Tomate",
    "familia": "Solanáceas",
    "hum_min": 45,
    "hum_optima": 65,
    "litros_m2": 5,
    "intervalo_dias": 3,
    "temp_germinacion": 16,
    "dias_germinacion": 8,
    "dias_semillero": 45,
    "dias_cosecha": 130,
    "metodos": [
      "semillero",
      "trasplante"
    ],
    "marco": "50 cm entre plantas, 80-100 cm entre líneas",
    "profundidad": "0,5 cm en semillero; trasplantar enterrando parte del tallo",
    "epoca": "Semillero feb-mar; trasplante abr-may (sin heladas)",
    "asociaciones": "Bien: albahaca, cebolla, zanahoria, lechuga. Mal: patata, hinojo",
    "consejos": "Riego regular y al pie: los cambios bruscos de humedad causan frutos rajados y podredumbre apical. No mojar las hojas.",
    "pasos": [
      {
        "dia": 0,
        "titulo": "Siembra en semillero",
        "descripcion": "Semillas a 0,5 cm en sustrato fino, mantener a 20-25 °C y húmedo.",
        "tipo": "siembra",
        "metodos": [
          "semillero"
        ]
      },
      {
        "dia": 10,
        "titulo": "Comprobar germinación",
        "descripcion": "Retirar tapa/plástico al nacer y dar mucha luz para que no se ahílen.",
        "tipo": "revision",
        "metodos": [
          "semillero"
        ]
      },
      {
        "dia": 30,
        "titulo": "Endurecer plantones",
        "descripcion": "Sacar unas horas al exterior cada día durante una semana.",
        "tipo": "cuidado",
        "metodos": [
          "semillero"
        ]
      },
      {
        "dia": 45,
        "titulo": "Trasplantar al bancal",
        "descripcion": "Cuando tengan 4-6 hojas y no haya heladas. Enterrar el tallo hasta las primeras hojas.",
        "tipo": "trasplante",
        "metodos": [
          "semillero"
        ]
      },
      {
        "dia": 0,
        "titulo": "Trasplante y riego de asiento",
        "descripcion": "Enterrar el tallo hasta las primeras hojas y regar abundante.",
        "tipo": "trasplante",
        "metodos": [
          "trasplante"
        ]
      },
      {
        "dia": 7,
        "titulo": "Poner tutores",
        "descripcion": "Caña o cuerda antes de que la planta caiga.",
        "tipo": "cuidado",
        "metodos": [
          "trasplante"
        ]
      },
      {
        "dia": 52,
        "titulo": "Poner tutores",
        "descripcion": "Caña o cuerda antes de que la planta caiga.",
        "tipo": "cuidado",
        "metodos": [
          "semillero"
        ]
      },
      {
        "dia": 25,
        "titulo": "Empezar a quitar chupones",
        "descripcion": "Eliminar los brotes axilares cada semana (variedades de crecimiento indeterminado).",
        "tipo": "poda",
        "metodos": [
          "trasplante"
        ]
      },
      {
        "dia": 70,
        "titulo": "Empezar a quitar chupones",
        "descripcion": "Eliminar los brotes axilares cada semana (variedades de crecimiento indeterminado).",
        "tipo": "poda",
        "metodos": [
          "semillero"
        ]
      },
      {
        "dia": 30,
        "titulo": "Acolchado",
        "descripcion": "Paja u hojas secas al pie para mantener humedad constante.",
        "tipo": "cuidado",
        "metodos": [
          "trasplante"
        ]
      },
      {
        "dia": 40,
        "titulo": "Abonado de floración",
        "descripcion": "Compost o abono rico en potasio al empezar a florecer.",
        "tipo": "abonado",
        "metodos": [
          "trasplante"
        ]
      },
      {
        "dia": 85,
        "titulo": "Abonado de floración",
        "descripcion": "Compost o abono rico en potasio al empezar a florecer.",
        "tipo": "abonado",
        "metodos": [
          "semillero"
        ]
      },
      {
        "dia": 50,
        "titulo": "Vigilar mildiu y polilla",
        "descripcion": "Revisar envés de hojas; quitar hojas bajas que toquen el suelo.",
        "tipo": "revision",
        "metodos": null
      }
    ]
  },
  "pimiento": {
    "nombre": "Pimiento",
    "familia": "Solanáceas",
    "hum_min": 50,
    "hum_optima": 68,
    "litros_m2": 4,
    "intervalo_dias": 3,
    "temp_germinacion": 18,
    "dias_germinacion": 12,
    "dias_semillero": 60,
    "dias_cosecha": 150,
    "metodos": [
      "semillero",
      "trasplante"
    ],
    "marco": "40-50 cm entre plantas, 70 cm entre líneas",
    "profundidad": "0,5 cm en semillero",
    "epoca": "Semillero ene-mar con calor; trasplante may",
    "asociaciones": "Bien: albahaca, cebolla, zanahoria. Mal: judía, hinojo",
    "consejos": "Muy sensible a la falta de agua en floración (tira las flores). Necesita suelo caliente.",
    "pasos": [
      {
        "dia": 0,
        "titulo": "Siembra en semillero",
        "descripcion": "Necesita 22-28 °C para germinar; usar cama caliente si es posible.",
        "tipo": "siembra",
        "metodos": [
          "semillero"
        ]
      },
      {
        "dia": 14,
        "titulo": "Comprobar germinación",
        "descripcion": "Puede tardar hasta 3 semanas con frío.",
        "tipo": "revision",
        "metodos": [
          "semillero"
        ]
      },
      {
        "dia": 45,
        "titulo": "Endurecer plantones",
        "descripcion": "Exposición progresiva al exterior.",
        "tipo": "cuidado",
        "metodos": [
          "semillero"
        ]
      },
      {
        "dia": 60,
        "titulo": "Trasplantar al bancal",
        "descripcion": "Con suelo por encima de 15 °C.",
        "tipo": "trasplante",
        "metodos": [
          "semillero"
        ]
      },
      {
        "dia": 0,
        "titulo": "Trasplante y riego de asiento",
        "descripcion": "Regar abundante tras plantar.",
        "tipo": "trasplante",
        "metodos": [
          "trasplante"
        ]
      },
      {
        "dia": 20,
        "titulo": "Entutorar",
        "descripcion": "Una caña ligera evita que se tumbe con la carga.",
        "tipo": "cuidado",
        "metodos": [
          "trasplante"
        ]
      },
      {
        "dia": 80,
        "titulo": "Entutorar",
        "descripcion": "Una caña ligera evita que se tumbe con la carga.",
        "tipo": "cuidado",
        "metodos": [
          "semillero"
        ]
      },
      {
        "dia": 35,
        "titulo": "Abonado de floración",
        "descripcion": "Compost o abono potásico.",
        "tipo": "abonado",
        "metodos": [
          "trasplante"
        ]
      },
      {
        "dia": 95,
        "titulo": "Abonado de floración",
        "descripcion": "Compost o abono potásico.",
        "tipo": "abonado",
        "metodos": [
          "semillero"
        ]
      },
      {
        "dia": 45,
        "titulo": "Vigilar pulgón y araña roja",
        "descripcion": "Revisar brotes tiernos y envés.",
        "tipo": "revision",
        "metodos": null
      }
    ]
  },
  "berenjena": {
    "nombre": "Berenjena",
    "familia": "Solanáceas",
    "hum_min": 50,
    "hum_optima": 68,
    "litros_m2": 5,
    "intervalo_dias": 3,
    "temp_germinacion": 20,
    "dias_germinacion": 12,
    "dias_semillero": 60,
    "dias_cosecha": 150,
    "metodos": [
      "semillero",
      "trasplante"
    ],
    "marco": "60 cm entre plantas, 80 cm entre líneas",
    "profundidad": "0,5-1 cm en semillero",
    "epoca": "Semillero feb-mar con calor; trasplante may",
    "asociaciones": "Bien: judía, pimiento. Mal: patata",
    "consejos": "La más exigente en calor de las solanáceas. Cosechar con la piel brillante.",
    "pasos": [
      {
        "dia": 0,
        "titulo": "Siembra en semillero",
        "descripcion": "Necesita 25 °C para germinar bien.",
        "tipo": "siembra",
        "metodos": [
          "semillero"
        ]
      },
      {
        "dia": 60,
        "titulo": "Trasplantar al bancal",
        "descripcion": "Con suelo caliente (>15 °C).",
        "tipo": "trasplante",
        "metodos": [
          "semillero"
        ]
      },
      {
        "dia": 0,
        "titulo": "Trasplante y riego de asiento",
        "descripcion": "Regar abundante tras plantar.",
        "tipo": "trasplante",
        "metodos": [
          "trasplante"
        ]
      },
      {
        "dia": 30,
        "titulo": "Acolchado y abonado",
        "descripcion": "Paja al pie y compost.",
        "tipo": "abonado",
        "metodos": [
          "trasplante"
        ]
      },
      {
        "dia": 90,
        "titulo": "Acolchado y abonado",
        "descripcion": "Paja al pie y compost.",
        "tipo": "abonado",
        "metodos": [
          "semillero"
        ]
      },
      {
        "dia": 40,
        "titulo": "Vigilar escarabajo y araña roja",
        "descripcion": "Retirar a mano los escarabajos.",
        "tipo": "revision",
        "metodos": null
      }
    ]
  },
  "calabacin": {
    "nombre": "Calabacín",
    "familia": "Cucurbitáceas",
    "hum_min": 50,
    "hum_optima": 70,
    "litros_m2": 6,
    "intervalo_dias": 2,
    "temp_germinacion": 15,
    "dias_germinacion": 7,
    "dias_semillero": 25,
    "dias_cosecha": 60,
    "metodos": [
      "directa",
      "semillero",
      "trasplante"
    ],
    "marco": "1 m entre plantas",
    "profundidad": "2-3 cm, 2-3 semillas por golpe",
    "epoca": "Abr-jul",
    "asociaciones": "Bien: maíz, judía, capuchina. Mal: patata",
    "consejos": "Mucha agua en producción. Cosechar pequeño (15-20 cm) y a menudo.",
    "pasos": [
      {
        "dia": 0,
        "titulo": "Siembra",
        "descripcion": "2-3 semillas por golpe a 2-3 cm.",
        "tipo": "siembra",
        "metodos": [
          "directa",
          "semillero"
        ]
      },
      {
        "dia": 10,
        "titulo": "Aclarar",
        "descripcion": "Dejar la planta más fuerte de cada golpe.",
        "tipo": "cuidado",
        "metodos": [
          "directa"
        ]
      },
      {
        "dia": 25,
        "titulo": "Trasplantar al bancal",
        "descripcion": "Con 2-3 hojas verdaderas.",
        "tipo": "trasplante",
        "metodos": [
          "semillero"
        ]
      },
      {
        "dia": 0,
        "titulo": "Trasplante y riego de asiento",
        "descripcion": "Regar abundante.",
        "tipo": "trasplante",
        "metodos": [
          "trasplante"
        ]
      },
      {
        "dia": 30,
        "titulo": "Acolchado y abonado",
        "descripcion": "Compost alrededor y paja.",
        "tipo": "abonado",
        "metodos": null
      },
      {
        "dia": 35,
        "titulo": "Vigilar oídio",
        "descripcion": "Polvo blanco en hojas: retirar hojas afectadas, regar al pie.",
        "tipo": "revision",
        "metodos": null
      },
      {
        "dia": 45,
        "titulo": "Empezar a cosechar",
        "descripcion": "Revisar cada 2 días; frutos de 15-20 cm.",
        "tipo": "cosecha",
        "metodos": null
      }
    ]
  },
  "pepino": {
    "nombre": "Pepino",
    "familia": "Cucurbitáceas",
    "hum_min": 55,
    "hum_optima": 72,
    "litros_m2": 5,
    "intervalo_dias": 2,
    "temp_germinacion": 16,
    "dias_germinacion": 7,
    "dias_semillero": 25,
    "dias_cosecha": 70,
    "metodos": [
      "directa",
      "semillero",
      "trasplante"
    ],
    "marco": "40-50 cm entre plantas, con espaldera",
    "profundidad": "2 cm",
    "epoca": "Abr-jun",
    "asociaciones": "Bien: lechuga, judía, maíz. Mal: patata, aromáticas fuertes",
    "consejos": "Falta de agua = pepinos amargos. Riego frecuente y constante.",
    "pasos": [
      {
        "dia": 0,
        "titulo": "Siembra",
        "descripcion": "2 semillas por golpe a 2 cm.",
        "tipo": "siembra",
        "metodos": [
          "directa",
          "semillero"
        ]
      },
      {
        "dia": 25,
        "titulo": "Trasplantar al bancal",
        "descripcion": "Con 2-3 hojas verdaderas.",
        "tipo": "trasplante",
        "metodos": [
          "semillero"
        ]
      },
      {
        "dia": 0,
        "titulo": "Trasplante y riego de asiento",
        "descripcion": "Regar abundante.",
        "tipo": "trasplante",
        "metodos": [
          "trasplante"
        ]
      },
      {
        "dia": 20,
        "titulo": "Guiar en espaldera",
        "descripcion": "Atar los tallos a la malla o cuerdas.",
        "tipo": "cuidado",
        "metodos": null
      },
      {
        "dia": 35,
        "titulo": "Abonado",
        "descripcion": "Compost o abono líquido.",
        "tipo": "abonado",
        "metodos": null
      },
      {
        "dia": 50,
        "titulo": "Empezar a cosechar",
        "descripcion": "Recoger antes de que amarilleen.",
        "tipo": "cosecha",
        "metodos": null
      }
    ]
  },
  "melon": {
    "nombre": "Melón",
    "familia": "Cucurbitáceas",
    "hum_min": 45,
    "hum_optima": 65,
    "litros_m2": 5,
    "intervalo_dias": 3,
    "temp_germinacion": 18,
    "dias_germinacion": 7,
    "dias_semillero": 25,
    "dias_cosecha": 110,
    "metodos": [
      "directa",
      "semillero",
      "trasplante"
    ],
    "marco": "1-1,5 m entre plantas",
    "profundidad": "2-3 cm",
    "epoca": "Abr-may",
    "asociaciones": "Bien: maíz, rábano. Mal: patata",
    "consejos": "Reducir el riego en la maduración: frutos más dulces y sin rajarse.",
    "pasos": [
      {
        "dia": 0,
        "titulo": "Siembra",
        "descripcion": "3 semillas por golpe.",
        "tipo": "siembra",
        "metodos": [
          "directa",
          "semillero"
        ]
      },
      {
        "dia": 25,
        "titulo": "Trasplantar al bancal",
        "descripcion": "Con suelo caliente.",
        "tipo": "trasplante",
        "metodos": [
          "semillero"
        ]
      },
      {
        "dia": 0,
        "titulo": "Trasplante y riego de asiento",
        "descripcion": "Regar abundante.",
        "tipo": "trasplante",
        "metodos": [
          "trasplante"
        ]
      },
      {
        "dia": 30,
        "titulo": "Despuntar",
        "descripcion": "Pinzar el tallo principal tras 4-5 hojas para forzar ramas productivas.",
        "tipo": "poda",
        "metodos": null
      },
      {
        "dia": 75,
        "titulo": "Reducir riego",
        "descripcion": "Inicio de maduración: espaciar riegos.",
        "tipo": "riego",
        "metodos": null
      },
      {
        "dia": 95,
        "titulo": "Comprobar madurez",
        "descripcion": "El pedúnculo se agrieta y huele dulce.",
        "tipo": "cosecha",
        "metodos": null
      }
    ]
  },
  "lechuga": {
    "nombre": "Lechuga",
    "familia": "Compuestas",
    "hum_min": 55,
    "hum_optima": 72,
    "litros_m2": 3,
    "intervalo_dias": 2,
    "temp_germinacion": 8,
    "dias_germinacion": 6,
    "dias_semillero": 30,
    "dias_cosecha": 75,
    "metodos": [
      "semillero",
      "directa",
      "trasplante"
    ],
    "marco": "25-30 cm entre plantas",
    "profundidad": "Superficial (necesita luz para germinar)",
    "epoca": "Casi todo el año; en verano variedades resistentes a la subida a flor",
    "asociaciones": "Bien: zanahoria, rábano, fresa, cebolla. Mal: perejil",
    "consejos": "Raíz superficial: riegos cortos y frecuentes. Por encima de 25 °C germina mal.",
    "pasos": [
      {
        "dia": 0,
        "titulo": "Siembra",
        "descripcion": "Semilla en superficie, apenas cubierta.",
        "tipo": "siembra",
        "metodos": [
          "semillero",
          "directa"
        ]
      },
      {
        "dia": 15,
        "titulo": "Aclarar",
        "descripcion": "Dejar una planta cada 25-30 cm.",
        "tipo": "cuidado",
        "metodos": [
          "directa"
        ]
      },
      {
        "dia": 30,
        "titulo": "Trasplantar al bancal",
        "descripcion": "Con 4-5 hojas, sin enterrar el cuello.",
        "tipo": "trasplante",
        "metodos": [
          "semillero"
        ]
      },
      {
        "dia": 0,
        "titulo": "Trasplante y riego de asiento",
        "descripcion": "Sin enterrar el cuello de la planta.",
        "tipo": "trasplante",
        "metodos": [
          "trasplante"
        ]
      },
      {
        "dia": 10,
        "titulo": "Vigilar babosas",
        "descripcion": "Sobre todo tras lluvia o riego por la tarde.",
        "tipo": "revision",
        "metodos": null
      },
      {
        "dia": 20,
        "titulo": "Escarda",
        "descripcion": "Quitar hierbas que compiten.",
        "tipo": "cuidado",
        "metodos": null
      },
      {
        "dia": 40,
        "titulo": "Planificar siembra escalonada",
        "descripcion": "Sembrar otra tanda para tener lechugas continuas.",
        "tipo": "siembra",
        "metodos": null
      }
    ]
  },
  "espinaca": {
    "nombre": "Espinaca",
    "familia": "Amarantáceas",
    "hum_min": 50,
    "hum_optima": 70,
    "litros_m2": 3,
    "intervalo_dias": 3,
    "temp_germinacion": 5,
    "dias_germinacion": 10,
    "dias_semillero": 0,
    "dias_cosecha": 55,
    "metodos": [
      "directa"
    ],
    "marco": "10-15 cm entre plantas, 30 cm entre líneas",
    "profundidad": "1-2 cm",
    "epoca": "Sep-mar (cultivo de frío)",
    "asociaciones": "Bien: fresa, rábano, guisante",
    "consejos": "Con calor y días largos sube a flor. Ideal para otoño-invierno.",
    "pasos": [
      {
        "dia": 0,
        "titulo": "Siembra directa",
        "descripcion": "En líneas a 1-2 cm.",
        "tipo": "siembra",
        "metodos": null
      },
      {
        "dia": 18,
        "titulo": "Aclarar",
        "descripcion": "Dejar 10-15 cm entre plantas.",
        "tipo": "cuidado",
        "metodos": null
      },
      {
        "dia": 35,
        "titulo": "Cosechar hojas exteriores",
        "descripcion": "Recolección escalonada.",
        "tipo": "cosecha",
        "metodos": null
      }
    ]
  },
  "acelga": {
    "nombre": "Acelga",
    "familia": "Amarantáceas",
    "hum_min": 45,
    "hum_optima": 65,
    "litros_m2": 4,
    "intervalo_dias": 3,
    "temp_germinacion": 8,
    "dias_germinacion": 10,
    "dias_semillero": 30,
    "dias_cosecha": 70,
    "metodos": [
      "directa",
      "semillero",
      "trasplante"
    ],
    "marco": "30-40 cm entre plantas",
    "profundidad": "2 cm",
    "epoca": "Feb-sep",
    "asociaciones": "Bien: lechuga, cebolla, judía",
    "consejos": "Muy agradecida. Cortar hojas exteriores y rebrota durante meses.",
    "pasos": [
      {
        "dia": 0,
        "titulo": "Siembra",
        "descripcion": "Cada 'semilla' es un glomérulo con varias: aclarar después.",
        "tipo": "siembra",
        "metodos": [
          "directa",
          "semillero"
        ]
      },
      {
        "dia": 20,
        "titulo": "Aclarar",
        "descripcion": "Dejar una planta por golpe.",
        "tipo": "cuidado",
        "metodos": [
          "directa"
        ]
      },
      {
        "dia": 30,
        "titulo": "Trasplantar al bancal",
        "descripcion": "",
        "tipo": "trasplante",
        "metodos": [
          "semillero"
        ]
      },
      {
        "dia": 0,
        "titulo": "Trasplante y riego de asiento",
        "descripcion": "",
        "tipo": "trasplante",
        "metodos": [
          "trasplante"
        ]
      },
      {
        "dia": 50,
        "titulo": "Primera cosecha de hojas",
        "descripcion": "Cortar hojas exteriores a ras.",
        "tipo": "cosecha",
        "metodos": null
      }
    ]
  },
  "zanahoria": {
    "nombre": "Zanahoria",
    "familia": "Umbelíferas",
    "hum_min": 45,
    "hum_optima": 62,
    "litros_m2": 3,
    "intervalo_dias": 3,
    "temp_germinacion": 8,
    "dias_germinacion": 18,
    "dias_semillero": 0,
    "dias_cosecha": 100,
    "metodos": [
      "directa"
    ],
    "marco": "5 cm entre plantas, 25 cm entre líneas",
    "profundidad": "1 cm, suelo suelto sin piedras",
    "epoca": "Feb-jul",
    "asociaciones": "Bien: cebolla, puerro, lechuga, tomate. Mal: eneldo",
    "consejos": "Mantener la superficie húmeda hasta que nazca (tarda). Luego riegos espaciados y profundos.",
    "pasos": [
      {
        "dia": 0,
        "titulo": "Siembra directa",
        "descripcion": "Mezclar semilla con arena para repartirla; cubrir 1 cm.",
        "tipo": "siembra",
        "metodos": null
      },
      {
        "dia": 1,
        "titulo": "Mantener superficie húmeda",
        "descripcion": "No dejar que se forme costra hasta que nazca (2-3 semanas).",
        "tipo": "riego",
        "metodos": null
      },
      {
        "dia": 25,
        "titulo": "Primer aclareo",
        "descripcion": "Dejar 2-3 cm entre plantas.",
        "tipo": "cuidado",
        "metodos": null
      },
      {
        "dia": 45,
        "titulo": "Segundo aclareo",
        "descripcion": "Dejar 5 cm; las aclaradas se comen.",
        "tipo": "cuidado",
        "metodos": null
      },
      {
        "dia": 50,
        "titulo": "Aporcar",
        "descripcion": "Cubrir el cuello para que no verdee.",
        "tipo": "cuidado",
        "metodos": null
      }
    ]
  },
  "rabano": {
    "nombre": "Rábano",
    "familia": "Crucíferas",
    "hum_min": 50,
    "hum_optima": 68,
    "litros_m2": 2,
    "intervalo_dias": 2,
    "temp_germinacion": 5,
    "dias_germinacion": 4,
    "dias_semillero": 0,
    "dias_cosecha": 30,
    "metodos": [
      "directa"
    ],
    "marco": "3-5 cm entre plantas",
    "profundidad": "1 cm",
    "epoca": "Casi todo el año salvo pleno verano",
    "asociaciones": "Bien: lechuga, zanahoria, espinaca",
    "consejos": "Riego constante; si se seca, sale picante y hueco.",
    "pasos": [
      {
        "dia": 0,
        "titulo": "Siembra directa",
        "descripcion": "En línea a 1 cm.",
        "tipo": "siembra",
        "metodos": null
      },
      {
        "dia": 8,
        "titulo": "Aclarar",
        "descripcion": "Dejar 3-5 cm entre plantas.",
        "tipo": "cuidado",
        "metodos": null
      },
      {
        "dia": 25,
        "titulo": "Cosechar",
        "descripcion": "No dejarlos pasar o se ahuecan.",
        "tipo": "cosecha",
        "metodos": null
      }
    ]
  },
  "cebolla": {
    "nombre": "Cebolla",
    "familia": "Aliáceas",
    "hum_min": 40,
    "hum_optima": 60,
    "litros_m2": 3,
    "intervalo_dias": 4,
    "temp_germinacion": 8,
    "dias_germinacion": 12,
    "dias_semillero": 60,
    "dias_cosecha": 180,
    "metodos": [
      "semillero",
      "trasplante",
      "bulbo"
    ],
    "marco": "10-15 cm entre plantas, 25-30 cm entre líneas",
    "profundidad": "Plantón poco enterrado; bulbillo con la punta fuera",
    "epoca": "Semillero oct-feb; trasplante feb-abr",
    "asociaciones": "Bien: zanahoria, lechuga, tomate, fresa. Mal: judía, guisante",
    "consejos": "Dejar de regar cuando las hojas empiecen a doblarse para que cure bien.",
    "pasos": [
      {
        "dia": 0,
        "titulo": "Siembra en semillero",
        "descripcion": "Densa, a 1 cm.",
        "tipo": "siembra",
        "metodos": [
          "semillero"
        ]
      },
      {
        "dia": 60,
        "titulo": "Trasplantar al bancal",
        "descripcion": "Con grosor de lápiz; recortar raíces y hojas a la mitad.",
        "tipo": "trasplante",
        "metodos": [
          "semillero"
        ]
      },
      {
        "dia": 0,
        "titulo": "Plantación",
        "descripcion": "Plantón o bulbillo poco enterrado.",
        "tipo": "trasplante",
        "metodos": [
          "trasplante",
          "bulbo"
        ]
      },
      {
        "dia": 30,
        "titulo": "Escarda",
        "descripcion": "No tolera competencia de hierbas.",
        "tipo": "cuidado",
        "metodos": null
      },
      {
        "dia": 120,
        "titulo": "Reducir riego",
        "descripcion": "Al engordar el bulbo, espaciar riegos.",
        "tipo": "riego",
        "metodos": null
      },
      {
        "dia": 160,
        "titulo": "Cortar riego",
        "descripcion": "Cuando se doblan las hojas, dejar de regar.",
        "tipo": "riego",
        "metodos": null
      }
    ]
  },
  "ajo": {
    "nombre": "Ajo",
    "familia": "Aliáceas",
    "hum_min": 35,
    "hum_optima": 55,
    "litros_m2": 2,
    "intervalo_dias": 6,
    "temp_germinacion": 4,
    "dias_germinacion": 15,
    "dias_semillero": 0,
    "dias_cosecha": 210,
    "metodos": [
      "bulbo"
    ],
    "marco": "10-15 cm entre dientes, 25-30 cm entre líneas",
    "profundidad": "3-5 cm, punta hacia arriba",
    "epoca": "Oct-dic (ajo blanco); ene-feb (morado tardío)",
    "asociaciones": "Bien: fresa, tomate, zanahoria. Mal: judía, guisante",
    "consejos": "Poco riego: el exceso pudre el diente. Cortar riego un mes antes de cosechar.",
    "pasos": [
      {
        "dia": 0,
        "titulo": "Plantar dientes",
        "descripcion": "Dientes exteriores y sanos, punta arriba a 3-5 cm.",
        "tipo": "siembra",
        "metodos": null
      },
      {
        "dia": 45,
        "titulo": "Escarda",
        "descripcion": "Mantener libre de hierbas.",
        "tipo": "cuidado",
        "metodos": null
      },
      {
        "dia": 120,
        "titulo": "Vigilar roya",
        "descripcion": "Manchas naranjas en hojas: espaciar riegos, no mojar hojas.",
        "tipo": "revision",
        "metodos": null
      },
      {
        "dia": 150,
        "titulo": "Abonado ligero",
        "descripcion": "Compost bien hecho; nada de estiércol fresco.",
        "tipo": "abonado",
        "metodos": null
      },
      {
        "dia": 180,
        "titulo": "Cortar riego",
        "descripcion": "Cuando las hojas empiezan a secar.",
        "tipo": "riego",
        "metodos": null
      },
      {
        "dia": 205,
        "titulo": "Cosechar y curar",
        "descripcion": "Con la mitad de las hojas secas; secar a la sombra 2-3 semanas.",
        "tipo": "cosecha",
        "metodos": null
      }
    ]
  },
  "judia": {
    "nombre": "Judía verde",
    "familia": "Leguminosas",
    "hum_min": 45,
    "hum_optima": 65,
    "litros_m2": 4,
    "intervalo_dias": 3,
    "temp_germinacion": 12,
    "dias_germinacion": 8,
    "dias_semillero": 0,
    "dias_cosecha": 75,
    "metodos": [
      "directa"
    ],
    "marco": "Golpes cada 40 cm con 3-4 semillas",
    "profundidad": "3 cm",
    "epoca": "Abr-jul",
    "asociaciones": "Bien: maíz, calabaza, zanahoria, pepino. Mal: cebolla, ajo",
    "consejos": "No necesita abonado nitrogenado (fija nitrógeno). Más agua en floración.",
    "pasos": [
      {
        "dia": 0,
        "titulo": "Siembra directa",
        "descripcion": "3-4 semillas por golpe a 3 cm. No remojar en exceso.",
        "tipo": "siembra",
        "metodos": null
      },
      {
        "dia": 15,
        "titulo": "Poner cañas/espaldera",
        "descripcion": "Para variedades de enrame.",
        "tipo": "cuidado",
        "metodos": null
      },
      {
        "dia": 25,
        "titulo": "Aporcar",
        "descripcion": "Arrimar tierra al pie.",
        "tipo": "cuidado",
        "metodos": null
      },
      {
        "dia": 55,
        "titulo": "Empezar a cosechar",
        "descripcion": "Vainas tiernas antes de marcar el grano.",
        "tipo": "cosecha",
        "metodos": null
      }
    ]
  },
  "haba": {
    "nombre": "Haba",
    "familia": "Leguminosas",
    "hum_min": 40,
    "hum_optima": 60,
    "litros_m2": 3,
    "intervalo_dias": 5,
    "temp_germinacion": 5,
    "dias_germinacion": 12,
    "dias_semillero": 0,
    "dias_cosecha": 150,
    "metodos": [
      "directa"
    ],
    "marco": "Golpes cada 25-30 cm, 60 cm entre líneas",
    "profundidad": "4-5 cm",
    "epoca": "Oct-dic",
    "asociaciones": "Bien: patata, lechuga, espinaca. Mal: ajo, cebolla",
    "consejos": "Cultivo de invierno; la lluvia suele bastar. Despuntar ante el pulgón negro.",
    "pasos": [
      {
        "dia": 0,
        "titulo": "Siembra directa",
        "descripcion": "2 semillas por golpe a 4-5 cm.",
        "tipo": "siembra",
        "metodos": null
      },
      {
        "dia": 40,
        "titulo": "Aporcar",
        "descripcion": "Protege del frío y del viento.",
        "tipo": "cuidado",
        "metodos": null
      },
      {
        "dia": 110,
        "titulo": "Despuntar",
        "descripcion": "Cortar la punta cuando hay vainas para frenar el pulgón.",
        "tipo": "poda",
        "metodos": null
      },
      {
        "dia": 130,
        "titulo": "Empezar a cosechar",
        "descripcion": "Vainas llenas y aún verdes.",
        "tipo": "cosecha",
        "metodos": null
      }
    ]
  },
  "guisante": {
    "nombre": "Guisante",
    "familia": "Leguminosas",
    "hum_min": 45,
    "hum_optima": 62,
    "litros_m2": 3,
    "intervalo_dias": 4,
    "temp_germinacion": 5,
    "dias_germinacion": 10,
    "dias_semillero": 0,
    "dias_cosecha": 110,
    "metodos": [
      "directa"
    ],
    "marco": "5 cm entre semillas en líneas a 50 cm",
    "profundidad": "3-4 cm",
    "epoca": "Oct-feb",
    "asociaciones": "Bien: zanahoria, rábano, lechuga. Mal: ajo, cebolla",
    "consejos": "Necesita soporte. Más agua en floración y llenado de vainas.",
    "pasos": [
      {
        "dia": 0,
        "titulo": "Siembra directa",
        "descripcion": "En línea, una semilla cada 5 cm.",
        "tipo": "siembra",
        "metodos": null
      },
      {
        "dia": 20,
        "titulo": "Poner soporte",
        "descripcion": "Malla, ramas o cuerdas.",
        "tipo": "cuidado",
        "metodos": null
      },
      {
        "dia": 90,
        "titulo": "Empezar a cosechar",
        "descripcion": "Vainas llenas pero tiernas.",
        "tipo": "cosecha",
        "metodos": null
      }
    ]
  },
  "patata": {
    "nombre": "Patata",
    "familia": "Solanáceas",
    "hum_min": 45,
    "hum_optima": 65,
    "litros_m2": 4,
    "intervalo_dias": 4,
    "temp_germinacion": 8,
    "dias_germinacion": 20,
    "dias_semillero": 0,
    "dias_cosecha": 110,
    "metodos": [
      "bulbo"
    ],
    "marco": "30-35 cm entre plantas, 70 cm entre líneas",
    "profundidad": "10-12 cm",
    "epoca": "Feb-abr",
    "asociaciones": "Bien: haba, judía, col. Mal: tomate, calabacín, pepino",
    "consejos": "Agua crítica desde la floración (engorde del tubérculo). Aporcar para que no verdeen.",
    "pasos": [
      {
        "dia": 0,
        "titulo": "Plantar tubérculos",
        "descripcion": "Patata de siembra con 2-3 ojos, a 10-12 cm.",
        "tipo": "siembra",
        "metodos": null
      },
      {
        "dia": 30,
        "titulo": "Primer aporcado",
        "descripcion": "Cuando las matas tengan 15-20 cm.",
        "tipo": "cuidado",
        "metodos": null
      },
      {
        "dia": 50,
        "titulo": "Segundo aporcado",
        "descripcion": "",
        "tipo": "cuidado",
        "metodos": null
      },
      {
        "dia": 45,
        "titulo": "Vigilar escarabajo",
        "descripcion": "Retirar adultos y puestas (envés) a mano.",
        "tipo": "revision",
        "metodos": null
      },
      {
        "dia": 60,
        "titulo": "Riego regular en floración",
        "descripcion": "Momento crítico para el engorde.",
        "tipo": "riego",
        "metodos": null
      },
      {
        "dia": 100,
        "titulo": "Cortar riego",
        "descripcion": "Cuando la mata amarillea.",
        "tipo": "riego",
        "metodos": null
      }
    ]
  },
  "fresa": {
    "nombre": "Fresa",
    "familia": "Rosáceas",
    "hum_min": 50,
    "hum_optima": 68,
    "litros_m2": 3,
    "intervalo_dias": 2,
    "temp_germinacion": 10,
    "dias_germinacion": 14,
    "dias_semillero": 0,
    "dias_cosecha": 240,
    "metodos": [
      "trasplante",
      "bulbo"
    ],
    "marco": "30 cm entre plantas",
    "profundidad": "Corona a ras de suelo (ni enterrada ni al aire)",
    "epoca": "Plantar oct-nov o feb-mar",
    "asociaciones": "Bien: ajo, cebolla, lechuga, espinaca",
    "consejos": "Acolchar para que los frutos no toquen el suelo. Raíz superficial.",
    "pasos": [
      {
        "dia": 0,
        "titulo": "Plantación",
        "descripcion": "Corona a ras de suelo y riego de asiento.",
        "tipo": "trasplante",
        "metodos": null
      },
      {
        "dia": 30,
        "titulo": "Acolchado",
        "descripcion": "Paja bajo las plantas.",
        "tipo": "cuidado",
        "metodos": null
      },
      {
        "dia": 60,
        "titulo": "Cortar estolones",
        "descripcion": "Salvo que quieras nuevas plantas.",
        "tipo": "poda",
        "metodos": null
      },
      {
        "dia": 150,
        "titulo": "Abonado de floración",
        "descripcion": "Compost o abono potásico.",
        "tipo": "abonado",
        "metodos": null
      }
    ]
  },
  "albahaca": {
    "nombre": "Albahaca",
    "familia": "Labiadas",
    "hum_min": 45,
    "hum_optima": 62,
    "litros_m2": 2,
    "intervalo_dias": 2,
    "temp_germinacion": 18,
    "dias_germinacion": 8,
    "dias_semillero": 30,
    "dias_cosecha": 70,
    "metodos": [
      "semillero",
      "trasplante",
      "directa"
    ],
    "marco": "25 cm entre plantas",
    "profundidad": "Superficial",
    "epoca": "Abr-jun",
    "asociaciones": "Bien: tomate, pimiento",
    "consejos": "Pinzar flores para alargar la producción de hojas.",
    "pasos": [
      {
        "dia": 0,
        "titulo": "Siembra",
        "descripcion": "Superficial, con calor.",
        "tipo": "siembra",
        "metodos": [
          "semillero",
          "directa"
        ]
      },
      {
        "dia": 30,
        "titulo": "Trasplantar al bancal",
        "descripcion": "Junto a los tomates.",
        "tipo": "trasplante",
        "metodos": [
          "semillero"
        ]
      },
      {
        "dia": 0,
        "titulo": "Trasplante y riego de asiento",
        "descripcion": "",
        "tipo": "trasplante",
        "metodos": [
          "trasplante"
        ]
      },
      {
        "dia": 40,
        "titulo": "Pinzar puntas y flores",
        "descripcion": "Repetir cada pocas semanas.",
        "tipo": "poda",
        "metodos": null
      }
    ]
  }
};

/** Días desde la plantación hasta el final del ciclo. */
function diasCiclo(clave, metodo) {
  const c = CULTIVOS[clave];
  let dias = c.dias_cosecha;
  if (metodo === "trasplante") dias -= c.dias_semillero || 0;
  return Math.max(dias, 20);
}

/** Devuelve [claveFase, nombreFase, fracciónDelCiclo]. */
function faseCultivo(clave, metodo, dias) {
  const total = diasCiclo(clave, metodo);
  const c = CULTIVOS[clave];
  // Si viene de semillero, mientras no se trasplanta la planta está fuera del bancal
  if (metodo === "semillero" && dias < (c.dias_semillero || 0)) {
    return ["semillero", "En semillero (fuera del bancal)", dias / total];
  }
  const frac = Math.max(0, dias / total);
  for (const [k, nombre, limite] of FASES) if (frac <= limite) return [k, nombre, frac];
  return ["maduracion", "Ciclo completado / cosecha", frac];
}

/** Pasos aplicables al método, ordenados por día, con la cosecha estimada al final. */
function pasosPara(clave, metodo) {
  const c = CULTIVOS[clave];
  const res = c.pasos
    .filter(p => p.metodos === null || p.metodos.includes(metodo))
    .map(({dia, titulo, descripcion, tipo}) => ({dia, titulo, descripcion, tipo}));
  res.push({dia: diasCiclo(clave, metodo), titulo: "Cosecha estimada",
    descripcion: "Fecha orientativa: depende de la variedad y del clima.", tipo: "cosecha"});
  // orden estable por día
  return res.map((p, i) => [p, i]).sort((a, b) => a[0].dia - b[0].dia || a[1] - b[1]).map(x => x[0]);
}

if (typeof module !== "undefined") module.exports = {METODOS, FASES, CULTIVOS, diasCiclo, faseCultivo, pasosPara};
