// ============================================================
//  Script de arranque: crear la tabla MEDICAMENTOS (Sprint 6)
// ============================================================
// Cada quien lo ejecuta una vez en su BD local:
//   npm run crear-tabla-medicamentos
// Es seguro correrlo de nuevo: si la tabla ya existe, no hace nada.
//
// cantidad_minima se usa en el Sprint 8 para las alertas de stock bajo.

require('dotenv').config();
const mysql = require('mysql2/promise');

const SQL = `
CREATE TABLE IF NOT EXISTS medicamentos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    cantidad INT NOT NULL DEFAULT 0,
    unidad VARCHAR(30) NOT NULL DEFAULT 'piezas',
    cantidad_minima INT NOT NULL DEFAULT 0
)`;

async function main() {
  const db = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  try {
    await db.query(SQL);
    console.log('Listo: la tabla "medicamentos" existe.');
  } catch (error) {
    console.log('Error al crear la tabla:', error.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}

main();
