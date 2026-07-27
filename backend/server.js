// Carga las variables del archivo .env (datos de la BD, puerto, etc.)
require('dotenv').config();

const express = require('express');
const mysql = require('mysql2');
const bcrypt = require('bcrypt');
const cors = require('cors');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 3000;

// Secreto para firmar/verificar los tokens JWT (viene del .env)
const JWT_SECRET = process.env.JWT_SECRET;

// Permite que el frontend (React/Vite) pueda llamar a estos endpoints
app.use(cors());

// Esto le dice a Express que entienda JSON en las peticiones
app.use(express.json());

// --- Conexión a la base de datos ---
// Usamos un "pool" en lugar de una sola conexión: maneja varias peticiones
// a la vez y se reconecta solo si la conexión se cae.
const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
});

// Probamos la conexión una vez al arrancar (solo para avisar en consola)
db.getConnection((error, conexion) => {
    if (error) {
        console.log('Error al conectar a la base de datos:', error.message);
    } else {
        console.log('Conectado a la base de datos MySQL');
        conexion.release(); // devolvemos la conexión al pool
    }
});

// ============================================================
//  SPRINT 9 — Seguridad con JWT (middlewares)
// ============================================================

// Verifica que la petición traiga un token válido en la cabecera:
//   Authorization: Bearer <token>
// Si es válido, guarda los datos de la enfermera en req.enfermera y continúa.
function verificarToken(req, res, next) {
    const cabecera = req.headers['authorization'];

    if (!cabecera || !cabecera.startsWith('Bearer ')) {
        return res.status(401).json({ mensaje: 'No autorizado: falta el token' });
    }

    const token = cabecera.split(' ')[1];

    try {
        const datos = jwt.verify(token, JWT_SECRET);
        req.enfermera = datos; // { id, nombre, rol }
        next();
    } catch (error) {
        // Token inválido o expirado
        return res.status(401).json({ mensaje: 'Sesión expirada o token inválido' });
    }
}

// Deja pasar solo si la enfermera del token es administradora.
// Se usa después de verificarToken.
function soloAdmin(req, res, next) {
    if (req.enfermera && req.enfermera.rol === 'admin') {
        return next();
    }
    return res.status(403).json({ mensaje: 'Solo un administrador puede hacer esto' });
}

// --- Ruta principal de prueba ---
app.get('/', (req, res) => {
    res.send('El servidor está funcionando');
});

// --- Tarea 1: Endpoint para registrar una enfermera ---
// Recibe: nombre, usuario, contraseña, correo
// Guarda los datos en la tabla enfermeras (con la contraseña encriptada)
// Protegido: solo un administrador con sesión válida puede crear enfermeras.
app.post('/registro', verificarToken, soloAdmin, async (req, res) => {
    const { nombre, usuario, password, correo } = req.body;

    // Verificar que vengan todos los datos
    if (!nombre || !usuario || !password || !correo) {
        return res.status(400).json({ mensaje: 'Todos los campos son obligatorios' });
    }

    try {
        // Encriptar la contraseña antes de guardarla (Tarea 3: bcrypt)
        // El número 10 es el "nivel de seguridad" — 10 es el estándar
        const passwordEncriptado = await bcrypt.hash(password, 10);

        const sql = 'INSERT INTO enfermeras (nombre, usuario, password, correo) VALUES (?, ?, ?, ?)';

        db.query(sql, [nombre, usuario, passwordEncriptado, correo], (error) => {
            if (error) {
                // Si el usuario o correo ya existen, MySQL manda un error especial
                if (error.code === 'ER_DUP_ENTRY') {
                    return res.status(400).json({ mensaje: 'El usuario o correo ya están registrados' });
                }
                return res.status(500).json({ mensaje: 'Error al registrar la enfermera' });
            }

            res.status(201).json({ mensaje: 'Enfermera registrada exitosamente' });
        });

    } catch (error) {
        res.status(500).json({ mensaje: 'Error en el servidor' });
    }
});

// --- Tarea 2: Endpoint para iniciar sesión ---
// Recibe: usuario y contraseña
// Verifica que existan en la BD y que la contraseña sea correcta
app.post('/login', async (req, res) => {
    const { usuario, password } = req.body;

    if (!usuario || !password) {
        return res.status(400).json({ mensaje: 'Usuario y contraseña son obligatorios' });
    }

    // Las cuentas eliminadas (soft-delete) ya no pueden iniciar sesión
    const sql = 'SELECT * FROM enfermeras WHERE usuario = ? AND eliminado_en IS NULL';

    db.query(sql, [usuario], async (error, resultados) => {
        if (error) {
            return res.status(500).json({ mensaje: 'Error en el servidor' });
        }

        // Si no encontró ninguna enfermera con ese usuario
        if (resultados.length === 0) {
            return res.status(401).json({ mensaje: 'Usuario o contraseña incorrectos' });
        }

        const enfermera = resultados[0];

        // Comparar la contraseña que escribió el usuario con la encriptada en la BD
        const passwordCorrecto = await bcrypt.compare(password, enfermera.password);

        if (!passwordCorrecto) {
            return res.status(401).json({ mensaje: 'Usuario o contraseña incorrectos' });
        }

        // Generamos el token JWT con los datos de la enfermera. Expira en 8 horas.
        const token = jwt.sign(
            { id: enfermera.id, nombre: enfermera.nombre, rol: enfermera.rol },
            JWT_SECRET,
            { expiresIn: '8h' }
        );

        res.status(200).json({
            mensaje: 'Inicio de sesión exitoso',
            nombre: enfermera.nombre,
            rol: enfermera.rol, // 'enfermera' o 'admin'
            token,
        });
    });
});

// ============================================================
//  Todas las rutas que empiezan con /api requieren token válido
//  (pacientes y, más adelante, consultas e inventario).
// ============================================================
app.use('/api', verificarToken);

// ============================================================
//  SPRINT 3 — Buscar paciente y ver expediente
// ============================================================

// --- Tarea 2: Buscar un paciente por su matrícula ---
// GET /api/pacientes/:matricula
app.get('/api/pacientes/:matricula', (req, res) => {
    const { matricula } = req.params;

    // Los pacientes eliminados (soft-delete) no aparecen en la búsqueda
    const sql = 'SELECT * FROM pacientes WHERE matricula = ? AND eliminado_en IS NULL';

    db.query(sql, [matricula], (error, resultados) => {
        if (error) {
            return res.status(500).json({ mensaje: 'Error en el servidor' });
        }

        // Si no se encontró ningún paciente con esa matrícula
        if (resultados.length === 0) {
            return res.status(404).json({ mensaje: 'Paciente no encontrado' });
        }

        res.status(200).json(resultados[0]);
    });
});

// --- Tarea 3: Ver el expediente de un paciente (datos + historial) ---
// GET /api/pacientes/:id/expediente
app.get('/api/pacientes/:id/expediente', (req, res) => {
    const { id } = req.params;

    const sqlPaciente = 'SELECT * FROM pacientes WHERE id = ? AND eliminado_en IS NULL';

    db.query(sqlPaciente, [id], (error, pacientes) => {
        if (error) {
            return res.status(500).json({ mensaje: 'Error en el servidor' });
        }

        if (pacientes.length === 0) {
            return res.status(404).json({ mensaje: 'Paciente no encontrado' });
        }

        const paciente = pacientes[0];

        // Historial de consultas. La tabla "consultas" se crea hasta el Sprint 5,
        // así que por ahora regresamos una lista vacía si todavía no existe.
        const sqlConsultas =
            'SELECT * FROM consultas WHERE id_paciente = ? ORDER BY hora_entrada DESC';

        db.query(sqlConsultas, [id], (errorConsultas, consultas) => {
            // Si la tabla aún no existe (Sprint 5), devolvemos historial vacío
            if (errorConsultas) {
                return res.status(200).json({ paciente, consultas: [] });
            }

            res.status(200).json({ paciente, consultas });
        });
    });
});

// ============================================================
//  SPRINT 4 — Registrar pacientes nuevos y ver alergias
// ============================================================

// --- Tarea 2: Registrar un paciente nuevo manualmente ---
// POST /api/pacientes
// Recibe: nombre, matricula, fecha_nacimiento, correo, telefono,
//         alergias, enfermedades_cronicas
app.post('/api/pacientes', (req, res) => {
    const {
        nombre,
        matricula,
        fecha_nacimiento,
        correo,
        telefono,
        alergias,
        enfermedades_cronicas,
    } = req.body;

    // Nombre y matrícula son obligatorios; el resto puede quedar vacío
    if (!nombre || !matricula) {
        return res.status(400).json({ mensaje: 'El nombre y la matrícula son obligatorios' });
    }

    const sql = `
        INSERT INTO pacientes
            (nombre, matricula, fecha_nacimiento, correo, telefono, alergias, enfermedades_cronicas)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    // Convertimos los campos vacíos a NULL para no guardar cadenas en blanco
    const valores = [
        nombre,
        matricula,
        fecha_nacimiento || null,
        correo || null,
        telefono || null,
        alergias || null,
        enfermedades_cronicas || null,
    ];

    db.query(sql, valores, (error, resultado) => {
        if (error) {
            // Si la matrícula ya existe, MySQL manda este error especial
            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(400).json({ mensaje: 'Ya existe un paciente con esa matrícula' });
            }
            return res.status(500).json({ mensaje: 'Error al registrar el paciente' });
        }

        // Devolvemos el id nuevo para que el frontend pueda ir al expediente
        res.status(201).json({
            mensaje: 'Paciente registrado exitosamente',
            id: resultado.insertId,
        });
    });
});

// --- Tarea 3: Agregar o editar las alergias de un paciente ---
// PATCH /api/pacientes/:id/alergias
// Recibe: alergias y (opcionalmente) enfermedades_cronicas
app.patch('/api/pacientes/:id/alergias', (req, res) => {
    const { id } = req.params;
    const { alergias, enfermedades_cronicas } = req.body;

    const sql = 'UPDATE pacientes SET alergias = ?, enfermedades_cronicas = ? WHERE id = ? AND eliminado_en IS NULL';

    db.query(sql, [alergias || null, enfermedades_cronicas || null, id], (error, resultado) => {
        if (error) {
            return res.status(500).json({ mensaje: 'Error al actualizar las alergias' });
        }

        // Si no se actualizó ninguna fila, el paciente no existe
        if (resultado.affectedRows === 0) {
            return res.status(404).json({ mensaje: 'Paciente no encontrado' });
        }

        res.status(200).json({ mensaje: 'Alergias actualizadas correctamente' });
    });
});

// ============================================================
//  SPRINT 5 — Registrar consultas (entrada, atención, salida)
// ============================================================

// --- Tarea 2: Abrir una consulta nueva ---
// POST /api/consultas
// Recibe: id_paciente. La hora de entrada la pone MySQL automáticamente
// y la enfermera se toma del token (req.enfermera, lo llena verificarToken).
app.post('/api/consultas', (req, res) => {
    const { id_paciente, motivo } = req.body;

    if (!id_paciente) {
        return res.status(400).json({ mensaje: 'Falta el id del paciente' });
    }

    // Verificamos que el paciente exista (y no esté eliminado)
    db.query('SELECT id FROM pacientes WHERE id = ? AND eliminado_en IS NULL', [id_paciente], (error, pacientes) => {
        if (error) {
            return res.status(500).json({ mensaje: 'Error en el servidor' });
        }
        if (pacientes.length === 0) {
            return res.status(404).json({ mensaje: 'Paciente no encontrado' });
        }

        // No se abre otra consulta si el paciente ya tiene una en curso
        const sqlAbierta = 'SELECT id FROM consultas WHERE id_paciente = ? AND hora_salida IS NULL';

        db.query(sqlAbierta, [id_paciente], (errorAbierta, abiertas) => {
            if (errorAbierta) {
                return res.status(500).json({ mensaje: 'Error en el servidor' });
            }
            if (abiertas.length > 0) {
                return res.status(400).json({ mensaje: 'Este paciente ya tiene una consulta en curso' });
            }

            const sql = 'INSERT INTO consultas (id_paciente, id_enfermera, motivo) VALUES (?, ?, ?)';
            const motivoLimpio = (motivo || '').trim() || null;

            db.query(sql, [id_paciente, req.enfermera.id, motivoLimpio], (errorInsert, resultado) => {
                if (errorInsert) {
                    return res.status(500).json({ mensaje: 'Error al iniciar la consulta' });
                }

                res.status(201).json({ mensaje: 'Consulta iniciada', id: resultado.insertId });
            });
        });
    });
});

// --- Tarea 3: Cerrar una consulta ---
// PATCH /api/consultas/:id/cerrar
// Recibe: diagnostico (obligatorio), notas (opcional) y, si se recetó un
// medicamento del inventario, id_medicamento + cantidad_recetada.
// Registra la hora de salida automáticamente y, si hubo medicamento,
// descuenta la cantidad del stock (Sprint 7). Solo cierra consultas en curso.
app.patch('/api/consultas/:id/cerrar', async (req, res) => {
    const { id } = req.params;
    const { diagnostico, notas, id_medicamento, cantidad_recetada } = req.body;

    if (!diagnostico || !diagnostico.trim()) {
        return res.status(400).json({ mensaje: 'El diagnóstico es obligatorio para cerrar la consulta' });
    }

    try {
        const dbp = db.promise();

        // La consulta debe existir y seguir en curso
        const [abiertas] = await dbp.query(
            'SELECT id FROM consultas WHERE id = ? AND hora_salida IS NULL',
            [id]
        );
        if (abiertas.length === 0) {
            return res.status(404).json({ mensaje: 'La consulta no existe o ya fue cerrada' });
        }

        let medicamentoTexto = null; // lo que se guarda en la consulta (para el historial)
        let aviso = null;            // aviso de stock para el frontend (agotado/insuficiente)

        // Si se recetó un medicamento del inventario, se descuenta del stock
        if (id_medicamento) {
            const cantidad =
                Number.isInteger(Number(cantidad_recetada)) && Number(cantidad_recetada) > 0
                    ? Number(cantidad_recetada)
                    : 1;

            const [meds] = await dbp.query(
                'SELECT nombre, cantidad, unidad FROM medicamentos WHERE id = ?',
                [id_medicamento]
            );
            if (meds.length === 0) {
                return res.status(404).json({ mensaje: 'El medicamento recetado no existe en el inventario' });
            }
            const med = meds[0];

            // Descuento atómico con tope en 0 (nunca queda stock negativo)
            await dbp.query(
                'UPDATE medicamentos SET cantidad = GREATEST(0, cantidad - ?) WHERE id = ?',
                [cantidad, id_medicamento]
            );

            medicamentoTexto = cantidad > 1 ? `${med.nombre} (×${cantidad})` : med.nombre;

            if (cantidad > med.cantidad) {
                aviso = `Se recetaron ${cantidad} de ${med.nombre} pero solo había ${med.cantidad}. El stock quedó en 0.`;
            } else if (med.cantidad - cantidad === 0) {
                aviso = `${med.nombre} quedó agotado (stock en 0).`;
            }
        }

        await dbp.query(
            `UPDATE consultas
                SET hora_salida = NOW(), diagnostico = ?, notas = ?, medicamento_recetado = ?
              WHERE id = ? AND hora_salida IS NULL`,
            [diagnostico.trim(), notas || null, medicamentoTexto, id]
        );

        res.status(200).json({ mensaje: 'Consulta cerrada correctamente', aviso });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al cerrar la consulta' });
    }
});

// ============================================================
//  SPRINT 6 — Inventario de medicamentos
// ============================================================

// --- Tarea 2: Ver el inventario completo ---
// GET /api/medicamentos
app.get('/api/medicamentos', (req, res) => {
    const sql = 'SELECT * FROM medicamentos ORDER BY nombre';

    db.query(sql, (error, resultados) => {
        if (error) {
            return res.status(500).json({ mensaje: 'Error en el servidor' });
        }

        res.status(200).json(resultados);
    });
});

// --- Tarea 3: Agregar un medicamento nuevo ---
// POST /api/medicamentos
// Recibe: nombre (obligatorio), cantidad, unidad y cantidad_minima (opcionales).
app.post('/api/medicamentos', (req, res) => {
    const { nombre, cantidad, unidad, cantidad_minima } = req.body;

    if (!nombre || !nombre.trim()) {
        return res.status(400).json({ mensaje: 'El nombre del medicamento es obligatorio' });
    }

    // Las cantidades deben ser números enteros no negativos (si vienen)
    if (cantidad !== undefined && (!Number.isInteger(Number(cantidad)) || Number(cantidad) < 0)) {
        return res.status(400).json({ mensaje: 'La cantidad debe ser un número entero igual o mayor a 0' });
    }
    if (cantidad_minima !== undefined && (!Number.isInteger(Number(cantidad_minima)) || Number(cantidad_minima) < 0)) {
        return res.status(400).json({ mensaje: 'La cantidad mínima debe ser un número entero igual o mayor a 0' });
    }

    const sql = `
        INSERT INTO medicamentos (nombre, cantidad, unidad, cantidad_minima)
        VALUES (?, ?, ?, ?)
    `;

    const valores = [
        nombre.trim(),
        Number(cantidad) || 0,
        (unidad && unidad.trim()) || 'piezas',
        Number(cantidad_minima) || 0,
    ];

    db.query(sql, valores, (error, resultado) => {
        if (error) {
            // El nombre es UNIQUE: no se permiten medicamentos duplicados
            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(400).json({ mensaje: 'Ya existe un medicamento con ese nombre' });
            }
            return res.status(500).json({ mensaje: 'Error al agregar el medicamento' });
        }

        res.status(201).json({ mensaje: 'Medicamento agregado exitosamente', id: resultado.insertId });
    });
});

// --- Tarea 4: Actualizar la cantidad de un medicamento ---
// PATCH /api/medicamentos/:id
// Recibe: cantidad (entero >= 0).
app.patch('/api/medicamentos/:id', (req, res) => {
    const { id } = req.params;
    const { cantidad } = req.body;

    if (cantidad === undefined || !Number.isInteger(Number(cantidad)) || Number(cantidad) < 0) {
        return res.status(400).json({ mensaje: 'La cantidad debe ser un número entero igual o mayor a 0' });
    }

    const sql = 'UPDATE medicamentos SET cantidad = ? WHERE id = ?';

    db.query(sql, [Number(cantidad), id], (error, resultado) => {
        if (error) {
            return res.status(500).json({ mensaje: 'Error al actualizar el medicamento' });
        }

        // Si no se actualizó ninguna fila, el medicamento no existe
        if (resultado.affectedRows === 0) {
            return res.status(404).json({ mensaje: 'Medicamento no encontrado' });
        }

        res.status(200).json({ mensaje: 'Cantidad actualizada correctamente' });
    });
});

// ============================================================
//  REDISEÑO UI — Editar fecha de nacimiento de un paciente
// ============================================================
// PATCH /api/pacientes/:id/fecha-nacimiento
// Recibe: fecha_nacimiento (AAAA-MM-DD). Debe ser una fecha real y no futura.
app.patch('/api/pacientes/:id/fecha-nacimiento', (req, res) => {
    const { id } = req.params;
    const { fecha_nacimiento } = req.body;

    if (!fecha_nacimiento || !/^\d{4}-\d{2}-\d{2}$/.test(fecha_nacimiento)) {
        return res.status(400).json({ mensaje: 'La fecha debe tener formato AAAA-MM-DD' });
    }

    // Que sea una fecha real (rechaza cosas como 2026-02-30)
    const [anio, mes, dia] = fecha_nacimiento.split('-').map(Number);
    const fecha = new Date(anio, mes - 1, dia);
    const esReal =
        fecha.getFullYear() === anio && fecha.getMonth() === mes - 1 && fecha.getDate() === dia;
    if (!esReal) {
        return res.status(400).json({ mensaje: 'Esa fecha no existe en el calendario' });
    }

    // Que no sea futura
    if (fecha > new Date()) {
        return res.status(400).json({ mensaje: 'La fecha de nacimiento no puede ser futura' });
    }

    const sql = 'UPDATE pacientes SET fecha_nacimiento = ? WHERE id = ? AND eliminado_en IS NULL';

    db.query(sql, [fecha_nacimiento, id], (error, resultado) => {
        if (error) {
            return res.status(500).json({ mensaje: 'Error al actualizar la fecha de nacimiento' });
        }

        if (resultado.affectedRows === 0) {
            return res.status(404).json({ mensaje: 'Paciente no encontrado' });
        }

        res.status(200).json({ mensaje: 'Fecha de nacimiento actualizada correctamente' });
    });
});

// ============================================================
//  REDISEÑO UI — Tablero de turno: quién está en la enfermería ahora
// ============================================================
// GET /api/turno
// Consultas abiertas (sin hora de salida), de la más antigua a la más
// reciente: la que lleva más tiempo esperando va primero. Incluye la
// bandera de alergias/crónicas para marcar a quién hay que revisar.
app.get('/api/turno', (req, res) => {
    const sql = `
        SELECT c.id, c.hora_entrada, c.motivo,
               p.id AS id_paciente, p.nombre, p.matricula,
               CASE WHEN (p.alergias IS NOT NULL AND p.alergias <> '')
                      OR (p.enfermedades_cronicas IS NOT NULL AND p.enfermedades_cronicas <> '')
                    THEN 1 ELSE 0 END AS tiene_alertas
          FROM consultas c
          JOIN pacientes p ON p.id = c.id_paciente
         WHERE c.hora_salida IS NULL AND p.eliminado_en IS NULL
         ORDER BY c.hora_entrada ASC
    `;

    db.query(sql, (error, resultados) => {
        if (error) {
            return res.status(500).json({ mensaje: 'Error en el servidor' });
        }
        res.status(200).json(resultados);
    });
});

// ============================================================
//  REDISEÑO UI — Resumen para la pantalla de Inicio (solo lectura)
// ============================================================
// GET /api/dashboard/resumen
// Agrupa los conteos que muestra el dashboard y las últimas consultas.
// No modifica ningún dato; solo consultas de lectura.
app.get('/api/dashboard/resumen', async (req, res) => {
    try {
        const dbp = db.promise();

        const [[{ total_pacientes }]] = await dbp.query(
            'SELECT COUNT(*) AS total_pacientes FROM pacientes WHERE eliminado_en IS NULL'
        );
        const [[{ consultas_hoy }]] = await dbp.query(
            'SELECT COUNT(*) AS consultas_hoy FROM consultas WHERE DATE(hora_entrada) = CURDATE()'
        );
        const [[{ pacientes_con_alertas }]] = await dbp.query(
            `SELECT COUNT(*) AS pacientes_con_alertas FROM pacientes
              WHERE eliminado_en IS NULL
                AND ((alergias IS NOT NULL AND alergias <> '')
                 OR (enfermedades_cronicas IS NOT NULL AND enfermedades_cronicas <> ''))`
        );
        const [[{ stock_bajo }]] = await dbp.query(
            'SELECT COUNT(*) AS stock_bajo FROM medicamentos WHERE cantidad < cantidad_minima'
        );
        const [medicamentos_bajos] = await dbp.query(
            'SELECT nombre FROM medicamentos WHERE cantidad < cantidad_minima ORDER BY nombre LIMIT 5'
        );
        const [ultimas_consultas] = await dbp.query(
            `SELECT c.id, c.hora_entrada, c.hora_salida, c.diagnostico,
                    p.nombre AS paciente, p.id AS id_paciente
               FROM consultas c
               JOIN pacientes p ON p.id = c.id_paciente
              WHERE p.eliminado_en IS NULL
              ORDER BY c.hora_entrada DESC
              LIMIT 5`
        );

        res.status(200).json({
            total_pacientes,
            consultas_hoy,
            pacientes_con_alertas,
            stock_bajo,
            medicamentos_bajos,
            ultimas_consultas,
        });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error en el servidor' });
    }
});

// ============================================================
//  REDISEÑO UI — Listas y eliminación (soft-delete)
// ============================================================
// El "borrado" nunca destruye la fila: solo marca eliminado_en = NOW().
// Los expedientes e historiales se conservan en la BD por si hay que
// revisarlos o restaurarlos (basta poner eliminado_en en NULL).

// --- Lista del personal de enfermería (solo admin) ---
// GET /api/enfermeras — nunca devuelve el hash de la contraseña
app.get('/api/enfermeras', soloAdmin, (req, res) => {
    const sql = `SELECT id, nombre, usuario, correo, rol FROM enfermeras
                  WHERE eliminado_en IS NULL ORDER BY nombre`;

    db.query(sql, (error, resultados) => {
        if (error) {
            return res.status(500).json({ mensaje: 'Error en el servidor' });
        }
        res.status(200).json(resultados);
    });
});

// --- Últimos pacientes dados de alta ---
// GET /api/pacientes-recientes (ruta propia para no chocar con /api/pacientes/:matricula)
app.get('/api/pacientes-recientes', (req, res) => {
    const sql = `SELECT id, nombre, matricula FROM pacientes
                  WHERE eliminado_en IS NULL ORDER BY id DESC LIMIT 5`;

    db.query(sql, (error, resultados) => {
        if (error) {
            return res.status(500).json({ mensaje: 'Error en el servidor' });
        }
        res.status(200).json(resultados);
    });
});

// --- Eliminar (soft-delete) un paciente (solo admin) ---
// DELETE /api/pacientes/:id
app.delete('/api/pacientes/:id', soloAdmin, (req, res) => {
    const { id } = req.params;

    const sql = 'UPDATE pacientes SET eliminado_en = NOW() WHERE id = ? AND eliminado_en IS NULL';

    db.query(sql, [id], (error, resultado) => {
        if (error) {
            return res.status(500).json({ mensaje: 'Error al eliminar el paciente' });
        }
        if (resultado.affectedRows === 0) {
            return res.status(404).json({ mensaje: 'Paciente no encontrado' });
        }
        res.status(200).json({ mensaje: 'Paciente eliminado correctamente' });
    });
});

// --- Eliminar (soft-delete) una enfermera (solo admin) ---
// DELETE /api/enfermeras/:id — nadie puede eliminar su propia cuenta
app.delete('/api/enfermeras/:id', soloAdmin, (req, res) => {
    const { id } = req.params;

    if (Number(id) === req.enfermera.id) {
        return res.status(400).json({ mensaje: 'No puedes eliminar tu propia cuenta' });
    }

    const sql = 'UPDATE enfermeras SET eliminado_en = NOW() WHERE id = ? AND eliminado_en IS NULL';

    db.query(sql, [id], (error, resultado) => {
        if (error) {
            return res.status(500).json({ mensaje: 'Error al eliminar la enfermera' });
        }
        if (resultado.affectedRows === 0) {
            return res.status(404).json({ mensaje: 'Enfermera no encontrada' });
        }
        res.status(200).json({ mensaje: 'Enfermera eliminada correctamente' });
    });
});

// --- Iniciar el servidor ---
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
