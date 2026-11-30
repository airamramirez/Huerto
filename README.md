# 🌱 Gestor del huerto

Una app para el iPhone que te dice cuándo y cuánto regar cada bancal. Usa las lecturas diarias de humedad y temperatura del suelo de una ESP32. Además sirve para apuntar lo que plantas, ver los pasos a seguir y llevar el calendario de riegos y tareas.

**No necesita ningún servidor encendido.** Los datos se guardan en una hoja de Google tuya:

```
 ESP32 ──(1 lectura al día)──►  Apps Script  ──►  Hoja de Google  ◄──(lee y guarda)──  App en el iPhone
                               (Code.gs)         (tus datos)                         (GitHub Pages)
```

- **Hoja de Google:** tiene una pestaña por tipo de dato (`lecturas`, `bancales`, `plantaciones`, `tareas`, `riegos` y `diario`). Puedes abrirla y consultarla cuando quieras.
- **Apps Script** (`apps-script/Code.gs`): es la puerta de entrada a la hoja. Usa dos claves: la de la ESP32 solo puede añadir lecturas; la de la app puede leer y modificar todo.
- **App** (`web/`): una web que se instala en la pantalla de inicio. Los cálculos de riego se hacen en el propio móvil. Si en el huerto no hay cobertura, sigue funcionando con los últimos datos y envía tus cambios cuando vuelve la conexión.

## Qué hace la app

- **Hoy:** para cada bancal, si toca regar hoy, mañana o no, y cuántos litros. Debajo, las tareas de la semana.
- **Plantaciones:** apuntas el cultivo, la variedad, cómo lo plantas (semillero, siembra directa, plantón o bulbo), la fecha, el bancal y la cantidad. Se generan solos los pasos a seguir y la cosecha estimada. Cada plantación tiene un diario.
- **Calendario:** riegos previstos, riegos hechos, tareas y cosechas.
- **Sensor:** gráficas y tabla de lecturas.
- **Bancales:** superficie, sensor asignado e historial de riegos.
- **Guía:** fichas de 19 cultivos.

---

## Instalación (unos 15 minutos, una sola vez)

### 1. La hoja y su script

1. Crea una hoja nueva: <https://sheets.new>. Ponle un nombre, por ejemplo «Huerto».
2. Ve a **Extensiones → Apps Script**. Borra lo que haya, pega el contenido de `apps-script/Code.gs` y guarda con 💾.
3. Arriba, en el selector de funciones, elige **`configurar`** y pulsa **▶ Ejecutar**.
   Google pedirá permisos. Saldrá un aviso de «Google no ha verificado esta aplicación»: es normal, porque el script es tuyo.
   Pulsa *Configuración avanzada → Ir a … (no seguro) → Permitir*.
   La función crea las pestañas y genera las dos claves.
4. Pulsa **Implementar → Nueva implementación**. En el engranaje elige **Aplicación web** y configura:
   - *Ejecutar como:* **Yo**
   - *Quién tiene acceso:* **Cualquier usuario**

   Pulsa **Implementar**. («Cualquier usuario» significa que se puede llamar a la URL, pero sin la clave no se lee ni se escribe nada.)
5. Vuelve a la hoja y recárgala. Aparece el menú **🌱 Huerto → Ver claves**, con:
   - el **enlace de conexión** para la app;
   - la **URL** y la **clave** para la ESP32.

> **Trata el enlace de conexión como una contraseña:** quien lo tenga puede ver y cambiar los datos del huerto.
> Para cambiar las claves, ve en Apps Script a *Configuración del proyecto → Propiedades del script*, borra `CLAVE_APP` y `CLAVE_ESP32`, y ejecuta `configurar` otra vez.
>
> **Si algún día modificas `Code.gs`**, usa *Implementar → Gestionar implementaciones → ✏️ → Versión: nueva*. Así la URL no cambia.

### 2. Publicar la app (GitHub Pages, gratis)

El repositorio incluye un flujo de GitHub Actions (`.github/workflows/pages.yml`). Cada vez que subes un cambio a `main`, pasa las pruebas y publica la carpeta `web/`.

1. En el repositorio ve a **Settings → Pages** y, en *Source*, elige **GitHub Actions**. Solo hay que hacerlo una vez.
2. Tras cada cambio, en un par de minutos la app estará en `https://airamramirez.github.io/Huerto/`.

Sirve cualquier alojamiento de webs estáticas con `https`, como Netlify o Cloudflare Pages. La app no contiene datos ni claves.

### 3. En el iPhone

1. Abre la dirección de la app en **Safari**. Tiene que ser Safari, no Chrome.
2. Pulsa **Compartir → Añadir a pantalla de inicio**.
3. Abre la app **desde el icono** y pega el **enlace de conexión** en Ajustes.
   Para pasarlo del ordenador al iPhone puedes usar Notas, AirDrop o un correo a ti mismo.
   Hay que pegarlo dentro de la app instalada, porque iOS no comparte lo guardado en Safari con las apps de la pantalla de inicio.

¿Quieres verla antes de montar nada? En Ajustes, pulsa **Probar con datos de ejemplo**.

### 4. La ESP32

Sketch: `esp32/huerto_sensor/huerto_sensor.ino`.

1. En el IDE de Arduino, instala las placas **esp32** de Espressif y las librerías **OneWire**, **DallasTemperature** y **ArduinoJson** (v7).
2. Rellena `WIFI_SSID`, `WIFI_PASS`, `URL_HOJA` y `CLAVE_ESP32` (salen de *🌱 Huerto → Ver claves*) y `SENSOR_ID`.
3. **Calibra** el sensor capacitivo: pon `CALIBRANDO = true`, anota el valor RAW con el sensor al aire (`RAW_SECO`) y metido en agua (`RAW_AGUA`), y vuelve a ponerlo en `false`.
4. En la app, crea un bancal y pon en él el mismo `SENSOR_ID`.

La placa mide, escribe una fila en la pestaña `lecturas` y duerme 24 horas. Si el envío falla, reintenta al cabo de una hora. En el monitor serie verás `HTTP 200 {"ok":true}` cuando todo va bien.

Conexiones:

| Componente | Pin ESP32 |
|---|---|
| Sensor capacitivo AOUT | GPIO34 |
| Sensor capacitivo VCC | GPIO25 (solo se alimenta al medir) |
| DS18B20 DATA (+ 4,7 kΩ a 3,3 V) | GPIO4 |
| Batería (divisor 100k/100k), opcional | GPIO35 |

---

## Cómo calcula el riego (`web/js/riego.js`)

1. Toma los cultivos activos del bancal y la **fase** de cada uno (germinación, crecimiento, producción o maduración). Las plantas que siguen en semillero no cuentan.
   Manda el cultivo más exigente. En la germinación sube el umbral de humedad un 5 % para que la superficie no se seque.
2. Mide la **pérdida de humedad diaria** con las lecturas de los últimos días, sin contar las subidas por riego o lluvia.
   Si aún no hay datos suficientes, la estima con el intervalo típico del cultivo.
3. Con la última lectura y esa pérdida calcula si hoy o mañana bajará del mínimo, y simula los próximos días para el **calendario de riego**.
4. Calcula los **litros** a partir de los L/m² del cultivo, ajustados por la fase, por la temperatura del suelo, por el déficit de humedad y por la superficie del bancal.
5. Da **avisos** cuando el suelo está casi helado, cuando está muy caliente o cuando está demasiado frío para que germine lo sembrado.

Los umbrales de humedad de `web/js/cultivos.js` son orientativos y dependen de tu suelo y de la calibración del sensor.
Ajústalos cuando veas cómo responde tu tierra. Si cambias archivos de la app, sube la versión de `CACHE` en `web/sw.js` para que los móviles se actualicen.

## Desarrollo

```bash
npm test              # pruebas del riego, del Apps Script (con una hoja simulada) y de la sincronización
npm run prueba        # app en http://localhost:8080 con una hoja de Google simulada (muestra el enlace de conexión)
```

No hace falta instalar dependencias: solo Node 18 o superior.
