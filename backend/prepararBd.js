// ============================================================
//  Script de arranque: PREPARAR LA BASE DE DATOS COMPLETA
// ============================================================
// Deja la BD local con el esquema que el proyecto necesita:
//   - Crea las tablas que falten (enfermeras, pacientes, consultas, medicamentos)
//   - Agrega columnas que se sumaron en sprints pasados si no existen
//     (ej. "rol" en enfermeras, alergias en pacientes)
//
// Cada quien lo corre después de hacer pull:
//   npm run preparar-bd
// Es seguro repetirlo las veces que sea: solo crea/agrega lo que falta.

require('dotenv').config();
const mysql = require('mysql2/promise');

const TABLAS = [
  `CREATE TABLE IF NOT EXISTS enfermeras (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nombre VARCHAR(100) NOT NULL,
      usuario VARCHAR(50) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      correo VARCHAR(100) NOT NULL UNIQUE,
      rol ENUM('enfermera','admin') NOT NULL DEFAULT 'enfermera'
  )`,
  `CREATE TABLE IF NOT EXISTS pacientes (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nombre VARCHAR(100) NOT NULL,
      matricula VARCHAR(20) NOT NULL UNIQUE,
      fecha_nacimiento DATE NULL,
      correo VARCHAR(100) NULL,
      telefono VARCHAR(20) NULL,
      alergias TEXT NULL,
      enfermedades_cronicas TEXT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS consultas (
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
  )`,
  `CREATE TABLE IF NOT EXISTS medicamentos (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nombre VARCHAR(100) NOT NULL UNIQUE,
      cantidad INT NOT NULL DEFAULT 0,
      unidad VARCHAR(30) NOT NULL DEFAULT 'piezas',
      cantidad_minima INT NOT NULL DEFAULT 0
  )`,
];

// Columnas que se agregaron en sprints pasados: si la tabla ya existía
// de antes, hay que sumárselas con ALTER TABLE.
const COLUMNAS = [
  ['enfermeras', 'rol', "ENUM('enfermera','admin') NOT NULL DEFAULT 'enfermera'"],
  // Soft-delete: la fila no se borra, solo se marca cuándo se eliminó
  ['enfermeras', 'eliminado_en', 'DATETIME NULL'],
  ['pacientes', 'eliminado_en', 'DATETIME NULL'],
  ['pacientes', 'fecha_nacimiento', 'DATE NULL'],
  ['pacientes', 'correo', 'VARCHAR(100) NULL'],
  ['pacientes', 'telefono', 'VARCHAR(20) NULL'],
  ['pacientes', 'alergias', 'TEXT NULL'],
  ['pacientes', 'enfermedades_cronicas', 'TEXT NULL'],
  // Motivo de la visita, capturado al abrir la consulta (tablero de turno)
  ['consultas', 'motivo', 'VARCHAR(255) NULL'],
  ['medicamentos', 'eliminado_en', 'DATETIME NULL'],
];

async function main() {
  const db = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  try {
    for (const sql of TABLAS) {
      await db.query(sql);
    }
    console.log('Tablas verificadas: enfermeras, pacientes, consultas, medicamentos.');

    for (const [tabla, columna, definicion] of COLUMNAS) {
      const [existe] = await db.query(
        `SELECT COUNT(*) AS n FROM information_schema.columns
          WHERE table_schema = ? AND table_name = ? AND column_name = ?`,
        [process.env.DB_NAME, tabla, columna]
      );

      if (existe[0].n === 0) {
        await db.query(`ALTER TABLE ${tabla} ADD COLUMN ${columna} ${definicion}`);
        console.log(`Columna agregada: ${tabla}.${columna}`);
      }
    }

    console.log('Listo: la base de datos está al día.');
  } catch (error) {
    console.log('Error al preparar la BD:', error.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}

main();
