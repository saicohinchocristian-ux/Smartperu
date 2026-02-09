const http = require('http');
const fs = require('fs');
const { URL } = require('url');

// Sesiones temporales
let sesiones = {};

const server = http.createServer((req, res) => {
  const myURL = new URL(req.url, `http://${req.headers.host}`);
  const pathname = myURL.pathname;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');

  // ======================
  // INICIO
  // ======================
  if (pathname === '/') {
    res.end(`
      <h1>SmartPeru ??</h1>
      <h3>Login con código</h3>

      <form action="/enviar-codigo" method="GET">
        <label>Celular:</label><br>
        <input type="text" name="celular" required><br><br>
        <button type="submit">Enviar código</button>
      </form>

      <br>
      <a href="/productos">Ver productos</a>
    `);
    return;
  }

  // ======================
  // GENERAR CÓDIGO OTP
  // ======================
  if (pathname === '/enviar-codigo') {
    const celular = myURL.searchParams.get('celular');
    const codigo = Math.floor(100000 + Math.random() * 900000);

    sesiones[celular] = codigo;

    res.end(`
      <h2>Código enviado ??</h2>
      <p><b>SIMULACIÓN:</b> tu código es <b>${codigo}</b></p>

      <form action="/validar" method="GET">
        <input type="hidden" name="celular" value="${celular}">
        <label>Ingresa el código:</label><br>
        <input type="text" name="codigo" required><br><br>
        <button type="submit">Validar</button>
      </form>
    `);
    return;
  }

  // ======================
  // VALIDAR CÓDIGO
  // ======================
  if (pathname === '/validar') {
    const celular = myURL.searchParams.get('celular');
    const codigoIngresado = myURL.searchParams.get('codigo');

    if (sesiones[celular] && sesiones[celular] == codigoIngresado) {
      let usuarios = [];
      if (fs.existsSync('usuarios.json')) {
        usuarios = JSON.parse(fs.readFileSync('usuarios.json', 'utf8'));
      }

      if (!usuarios.find(u => u.celular === celular)) {
        usuarios.push({ celular, fecha: new Date().toLocaleString() });
        fs.writeFileSync('usuarios.json', JSON.stringify(usuarios, null, 2));
      }

      delete sesiones[celular];

      res.end(`
        <h1>Bienvenido ?</h1>
        <p>Celular: ${celular}</p>
        <a href="/panel?celular=${celular}">Ir al panel</a>
      `);
    } else {
      res.end(`
        <h2>Código incorrecto ?</h2>
        <a href="/">Intentar de nuevo</a>
      `);
    }
    return;
  }

  // ======================
  // PANEL DE USUARIO
  // ======================
  if (pathname === '/panel') {
    const celular = myURL.searchParams.get('celular');
    if (!celular) {
      res.writeHead(302, { Location: '/' });
      res.end();
      return;
    }

    res.end(`
      <h1>Panel SmartPeru</h1>
      <p>Usuario: ${celular}</p>

      <h3>Publicar producto</h3>
      <form action="/publicar-producto" method="GET">
        <input type="hidden" name="celular" value="${celular}">
        <label>Nombre del producto:</label><br>
        <input type="text" name="nombre" required><br><br>

        <label>Precio S/:</label><br>
        <input type="number" name="precio" required><br><br>

        <button type="submit">Publicar</button>
      </form>

      <br>
      <a href="/productos">Ver todos los productos</a>
      <br><br>
      <a href="/">Cerrar sesión</a>
    `);
    return;
  }

  // ======================
  // PUBLICAR PRODUCTO
  // ======================
  if (pathname === '/publicar-producto') {
    const celular = myURL.searchParams.get('celular');
    const nombre = myURL.searchParams.get('nombre');
    const precio = myURL.searchParams.get('precio');

    let productos = [];
    if (fs.existsSync('productos.json')) {
      productos = JSON.parse(fs.readFileSync('productos.json', 'utf8'));
    }

    productos.push({
      nombre,
      precio,
      vendedor: celular,
      fecha: new Date().toLocaleString()
    });
    fs.writeFileSync('productos.json', JSON.stringify(productos, null, 2));

    res.end(`
      <h2>Producto publicado ?</h2>
      <a href="/panel?celular=${celular}">Volver al panel</a>
      <br><br>
      <a href="/productos">Ver todos los productos</a>
    `);
    return;
  }

  // ======================
  // VER PRODUCTOS
  // ======================
  if (pathname === '/productos') {
    let html = '<h1>Productos</h1>';

    if (fs.existsSync('productos.json')) {
      const productos = JSON.parse(fs.readFileSync('productos.json', 'utf8'));

      productos.forEach((p, i) => {
        html += `
          <p>
            <b>${i + 1}. ${p.nombre}</b><br>
            Precio: S/ ${p.precio}<br>
            Vendedor: ${p.vendedor}<br>
            Fecha: ${p.fecha}
          </p>
        `;
      });
    } else {
      html += '<p>No hay productos aún</p>';
    }

    html += '<br><a href="/">Volver al inicio</a>';
    res.end(html);
    return;
  }

  // ======================
  // 404
  // ======================
  res.writeHead(404);
  res.end('Página no encontrada');
});

// PUERTO DINÁMICO (para Render)
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Servidor activo en http://localhost:${PORT}`);
});
