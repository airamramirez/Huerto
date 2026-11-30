// Servidor para probar la app en el navegador sin Google:
//   http://localhost:8080      → la app (carpeta web/)
//   http://127.0.0.1:8081/exec → imitación del Apps Script, en otro origen (como script.google.com)
// Imita lo que hace Google: responde a doGet/doPost con un 302 a otra URL que devuelve el JSON
// con CORS abierto, y no admite peticiones previas OPTIONS.
// Uso: node tests/servidor-prueba.js   (muestra el enlace de conexión)
const http = require("http");
const fs = require("fs");
const path = require("path");
const {crearEntorno} = require("./fake-gas.js");

const g = crearEntorno();
const WEB = path.join(__dirname, "..", "web");
const TIPOS = {".html": "text/html; charset=utf-8", ".js": "text/javascript", ".png": "image/png",
               ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json"};
const resultados = new Map();
let n = 0;

http.createServer((req, res) => {
  const ruta = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const archivo = path.join(WEB, ruta.endsWith("/") ? ruta + "index.html" : ruta);
  if (!archivo.startsWith(WEB) || !fs.existsSync(archivo)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, {"Content-Type": TIPOS[path.extname(archivo)] || "application/octet-stream"});
  fs.createReadStream(archivo).pipe(res);
}).listen(8080);

http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  if (req.method === "OPTIONS") { res.writeHead(405); return res.end(); }
  if (u.pathname === "/echo") {
    const r = resultados.get(u.searchParams.get("id"));
    res.writeHead(r ? 200 : 404, {"Content-Type": "application/json", "Access-Control-Allow-Origin": "*"});
    return res.end(r || "");
  }
  if (u.pathname !== "/exec") { res.writeHead(404); return res.end(); }
  let cuerpo = "";
  req.on("data", c => cuerpo += c);
  req.on("end", () => {
    const r = req.method === "POST" ? g.post(cuerpo) : g.get(Object.fromEntries(u.searchParams));
    const id = String(++n);
    resultados.set(id, JSON.stringify(r));
    res.writeHead(302, {Location: `http://127.0.0.1:8081/echo?id=${id}`, "Access-Control-Allow-Origin": "*"});
    res.end();
  });
}).listen(8081, () => {
  console.log("App:              http://localhost:8080/");
  console.log("Enlace conexión:  http://127.0.0.1:8081/exec?clave=" + g.claveApp);
  console.log("Clave ESP32:      " + g.claveEsp32);
});
