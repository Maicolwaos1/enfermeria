// ============================================================
//  Script de arranque: crear la tabla CONSULTAS (Sprint 5)
// ============================================================
// Cada quien lo ejecuta una vez en su BD local:
//   npm run crear-tabla-consultas
// Es seguro correrlo de nuevo: si la tabla ya existe, no hace nada.

require('dotenv').config();
const mysql = require('mysql2/promise');

const SQL = `
CREATE TABLE IF NOT EXISTS consultas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_paciente INT NOT NULL,
    id_enfermera INT NOT NULL,
    hora_entrada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    hora_salida DATETIME NULL,
    diagnostico VARCHAR(500) NULL,
    notas VARCHAR(1000) NULL,
    medicamento_recetado VARCHAR(255) NULL,
    CONSTRAINT fk_consultas_paciente FOREIGN KEY (id_paciente) REFERENCES pacientes(id),
    CONSTRAINT fk_consultas_enfermera FOREIGN KEY (id_enfermera) REFERENCES enfermeras(id),
    INDEX idx_consultas_paciente (id_paciente)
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
    console.log('Listo: la tabla "consultas" existe.');
  } catch (error) {
    console.log('Error al crear la tabla:', error.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}

main();
