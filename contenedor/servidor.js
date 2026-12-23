const express = require('express');

const app = express();
const PUERTO = 8080;

app.get('/hello', (req, res) => {
  const nombre = req.query.name || 'mundo';
  res.json({ message: `Hola ${nombre} desde Docker` });
});

// 0.0.0.0 acepta conexiones de fuera del contenedor; con localhost solo respondería por dentro
app.listen(PUERTO, '0.0.0.0', () => console.log(`Servicio escuchando en el puerto ${PUERTO}`));

// Permite que «docker stop» lo detenga enseguida
process.on('SIGTERM', () => process.exit(0));
