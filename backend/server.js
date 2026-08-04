// Carga las variables del archivo .env (datos de la BD, puerto, etc.)
require('dotenv').config();

const express = require('express');
const mysql = require('mysql2');
const bcrypt = require('bcrypt');
const cors = require('cors');
const jwt = require('jsonwebtoken');

// Validaciones de los datos que entran por la API (Sprint 8)
const {
    validarEnfermera,
    validarPaciente,
    validarFechaNacimiento,
    validarMedicamento,
    esEnteroNoNegativo,
} = require('./validaciones');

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
        return res.status(401).json({ mensaje: 'Tu sesión no está activa. Inicia sesión para continuar.' });
    }

    const token = cabecera.split(' ')[1];

    try {
        const datos = jwt.verify(token, JWT_SECRET);
        req.enfermera = datos; // { id, nombre, rol }
        next();
    } catch (error) {
        // Token inválido o expirado
        return res.status(401).json({ mensaje: 'Tu sesión expiró. Inicia sesión otra vez para continuar.' });
    }
}

// Deja pasar solo si la enfermera del token es administradora.
// Se usa después de verificarToken.
function soloAdmin(req, res, next) {
    if (req.enfermera && req.enfermera.rol === 'admin') {
        return next();
    }
    return res.status(403).json({ mensaje: 'Esta acción está reservada para administradores.' });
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

    // El servidor revisa formato y obligatorios aunque el formulario ya
    // lo haya hecho: la API también se puede llamar desde fuera.
    const invalido = validarEnfermera({ nombre, usuario, correo, password });
    if (invalido) {
        return res.status(400).json(invalido);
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
                    return res.status(400).json({ mensaje: 'No se pudo crear la cuenta: ese usuario o ese correo ya están en uso.' });
                }
                return res.status(500).json({ mensaje: 'No se pudo crear la cuenta. Vuelve a intentar en unos segundos.' });
            }

            res.status(201).json({ mensaje: 'Enfermera creada.' });
        });

    } catch (error) {
        res.status(500).json({ mensaje: 'No se pudo crear la cuenta. Vuelve a intentar en unos segundos.' });
    }
});

// --- Tarea 2: Endpoint para iniciar sesión ---
// Recibe: usuario y contraseña
// Verifica que existan en la BD y que la contraseña sea correcta
app.post('/login', async (req, res) => {
    const { usuario, password } = req.body;

    if (!usuario || !password) {
        return res.status(400).json({ mensaje: 'Escribe tu usuario y tu contraseña.' });
    }

    // Las cuentas eliminadas (soft-delete) ya no pueden iniciar sesión
    const sql = 'SELECT * FROM enfermeras WHERE usuario = ? AND eliminado_en IS NULL';

    db.query(sql, [usuario], async (error, resultados) => {
        if (error) {
            return res.status(500).json({ mensaje: 'No se pudo iniciar sesión. Vuelve a intentar en unos segundos.' });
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
            return res.status(500).json({ mensaje: 'No se pudo buscar el expediente. Vuelve a intentar.' });
        }

        // Si no se encontró ningún paciente con esa matrícula
        if (resultados.length === 0) {
            return res.status(404).json({ mensaje: 'No hay ningún expediente con esos datos.' });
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
            return res.status(500).json({ mensaje: 'No se pudo abrir el expediente. Vuelve a intentar.' });
        }

        if (pacientes.length === 0) {
            return res.status(404).json({ mensaje: 'No hay ningún expediente con esos datos.' });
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

    // Nombre y matrícula obligatorios; el resto solo se revisa si viene
    const invalido = validarPaciente({ nombre, matricula, correo, telefono, fecha_nacimiento });
    if (invalido) {
        return res.status(400).json(invalido);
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
                return res.status(400).json({ mensaje: 'No se pudo registrar: esa matrícula ya tiene expediente. Búscala para abrirlo.' });
            }
            return res.status(500).json({ mensaje: 'No se pudo registrar al paciente. Vuelve a intentar en unos segundos.' });
        }

        // Devolvemos el id nuevo para que el frontend pueda ir al expediente
        res.status(201).json({
            mensaje: 'Paciente registrado.',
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
            return res.status(500).json({ mensaje: 'No se pudieron guardar las alertas médicas. Vuelve a intentar.' });
        }

        // Si no se actualizó ninguna fila, el paciente no existe
        if (resultado.affectedRows === 0) {
            return res.status(404).json({ mensaje: 'No hay ningún expediente con esos datos.' });
        }

        res.status(200).json({ mensaje: 'Alertas médicas guardadas.' });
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
        return res.status(400).json({ mensaje: 'No se indicó a qué paciente pertenece la consulta.' });
    }

    // Verificamos que el paciente exista (y no esté eliminado)
    db.query('SELECT id FROM pacientes WHERE id = ? AND eliminado_en IS NULL', [id_paciente], (error, pacientes) => {
        if (error) {
            return res.status(500).json({ mensaje: 'No se pudo iniciar la consulta. Vuelve a intentar en unos segundos.' });
        }
        if (pacientes.length === 0) {
            return res.status(404).json({ mensaje: 'No hay ningún expediente con esos datos.' });
        }

        // No se abre otra consulta si el paciente ya tiene una en curso
        const sqlAbierta = 'SELECT id FROM consultas WHERE id_paciente = ? AND hora_salida IS NULL';

        db.query(sqlAbierta, [id_paciente], (errorAbierta, abiertas) => {
            if (errorAbierta) {
                return res.status(500).json({ mensaje: 'No se pudo iniciar la consulta. Vuelve a intentar en unos segundos.' });
            }
            if (abiertas.length > 0) {
                return res.status(400).json({ mensaje: 'Este paciente ya tiene una consulta en curso: ciérrala antes de abrir otra.' });
            }

            const sql = 'INSERT INTO consultas (id_paciente, id_enfermera, motivo) VALUES (?, ?, ?)';
            const motivoLimpio = (motivo || '').trim() || null;

            db.query(sql, [id_paciente, req.enfermera.id, motivoLimpio], (errorInsert, resultado) => {
                if (errorInsert) {
                    return res.status(500).json({ mensaje: 'No se pudo iniciar la consulta. Vuelve a intentar en unos segundos.' });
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
        return res.status(400).json({ mensaje: 'Falta el diagnóstico: es lo que queda registrado en el expediente.' });
    }

    try {
        const dbp = db.promise();

        // La consulta debe existir y seguir en curso
        const [abiertas] = await dbp.query(
            'SELECT id FROM consultas WHERE id = ? AND hora_salida IS NULL',
            [id]
        );
        if (abiertas.length === 0) {
            return res.status(404).json({ mensaje: 'Esta consulta ya se cerró. Recarga el expediente para ver el historial.' });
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
                'SELECT nombre, cantidad, unidad FROM medicamentos WHERE id = ? AND eliminado_en IS NULL',
                [id_medicamento]
            );
            if (meds.length === 0) {
                return res.status(404).json({ mensaje: 'Ese medicamento ya no está en el inventario. Elige otro o cierra sin recetar.' });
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

        res.status(200).json({ mensaje: 'Consulta cerrada.', aviso });
    } catch (error) {
        res.status(500).json({ mensaje: 'No se pudo cerrar la consulta. Vuelve a intentar en unos segundos.' });
    }
});

// ============================================================
//  SPRINT 6 — Inventario de medicamentos
// ============================================================

// --- Tarea 2: Ver el inventario completo ---
// GET /api/medicamentos
app.get('/api/medicamentos', (req, res) => {
    const sql = 'SELECT * FROM medicamentos WHERE eliminado_en IS NULL ORDER BY nombre';

    db.query(sql, (error, resultados) => {
        if (error) {
            return res.status(500).json({ mensaje: 'No se pudo cargar el inventario. Vuelve a intentar.' });
        }

        res.status(200).json(resultados);
    });
});

// --- Sprint 8, tarea 1: Medicamentos por debajo de su mínimo ---
// GET /api/medicamentos/alertas
// Devuelve solo los que hay que reabastecer, del más urgente al menos
// (mayor faltante primero) para que la lista sirva de orden de compra.
app.get('/api/medicamentos/alertas', (req, res) => {
    const sql = `
        SELECT id, nombre, cantidad, unidad, cantidad_minima,
               (cantidad_minima - cantidad) AS faltante
          FROM medicamentos
         WHERE cantidad < cantidad_minima AND eliminado_en IS NULL
         ORDER BY faltante DESC, nombre
    `;

    db.query(sql, (error, resultados) => {
        if (error) {
            return res.status(500).json({ mensaje: 'No se pudieron cargar las alertas. Vuelve a intentar.' });
        }
        res.status(200).json({ total: resultados.length, medicamentos: resultados });
    });
});

// --- Tarea 3: Agregar un medicamento nuevo ---
// POST /api/medicamentos
// Recibe: nombre (obligatorio), cantidad, unidad y cantidad_minima (opcionales).
app.post('/api/medicamentos', (req, res) => {
    const { nombre, cantidad, unidad, cantidad_minima } = req.body;

    const invalido = validarMedicamento({ nombre, cantidad, cantidad_minima });
    if (invalido) {
        return res.status(400).json(invalido);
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
                return res.status(400).json({ mensaje: 'Ya hay un medicamento con ese nombre. Si llegó más, usa Reabastecer en su fila.' });
            }
            return res.status(500).json({ mensaje: 'No se pudo agregar el medicamento. Vuelve a intentar en unos segundos.' });
        }

        res.status(201).json({ mensaje: 'Medicamento agregado.', id: resultado.insertId });
    });
});

// --- Tarea 4: Actualizar la cantidad de un medicamento ---
// PATCH /api/medicamentos/:id
// Recibe: cantidad (entero >= 0).
app.patch('/api/medicamentos/:id', (req, res) => {
    const { id } = req.params;
    const { cantidad } = req.body;

    if (cantidad === undefined || !esEnteroNoNegativo(cantidad)) {
        return res.status(400).json({ campo: 'cantidad', mensaje: 'La cantidad debe ser un número entero de 0 en adelante.' });
    }

    const sql = 'UPDATE medicamentos SET cantidad = ? WHERE id = ? AND eliminado_en IS NULL';

    db.query(sql, [Number(cantidad), id], (error, resultado) => {
        if (error) {
            return res.status(500).json({ mensaje: 'No se pudo actualizar la cantidad. Vuelve a intentar.' });
        }

        // Si no se actualizó ninguna fila, el medicamento no existe
        if (resultado.affectedRows === 0) {
            return res.status(404).json({ mensaje: 'Ese medicamento ya no está en el inventario.' });
        }

        res.status(200).json({ mensaje: 'Cantidad actualizada.' });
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

    const invalido = validarFechaNacimiento(fecha_nacimiento);
    if (invalido) {
        return res.status(400).json(invalido);
    }

    const sql = 'UPDATE pacientes SET fecha_nacimiento = ? WHERE id = ? AND eliminado_en IS NULL';

    db.query(sql, [fecha_nacimiento, id], (error, resultado) => {
        if (error) {
            return res.status(500).json({ mensaje: 'No se pudo guardar la fecha de nacimiento. Vuelve a intentar.' });
        }

        if (resultado.affectedRows === 0) {
            return res.status(404).json({ mensaje: 'No hay ningún expediente con esos datos.' });
        }

        res.status(200).json({ mensaje: 'Fecha de nacimiento guardada.' });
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
            return res.status(500).json({ mensaje: 'No se pudo cargar el tablero. Vuelve a intentar.' });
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
            'SELECT COUNT(*) AS stock_bajo FROM medicamentos WHERE cantidad < cantidad_minima AND eliminado_en IS NULL'
        );
        const [medicamentos_bajos] = await dbp.query(
            'SELECT nombre FROM medicamentos WHERE cantidad < cantidad_minima AND eliminado_en IS NULL ORDER BY nombre LIMIT 5'
        );
        // Quiénes YA pasaron hoy. Las consultas abiertas no van aquí:
        // esas viven en el tablero de turno, arriba en la misma pantalla.
        const [atendidos_hoy] = await dbp.query(
            `SELECT c.id, c.hora_salida, c.diagnostico, c.motivo, c.medicamento_recetado,
                    p.nombre AS paciente, p.matricula, p.id AS id_paciente
               FROM consultas c
               JOIN pacientes p ON p.id = c.id_paciente
              WHERE p.eliminado_en IS NULL
                AND c.hora_salida IS NOT NULL
                AND DATE(c.hora_entrada) = CURDATE()
                AND DATE(c.hora_salida) = CURDATE()
              ORDER BY c.hora_salida DESC
              LIMIT 5`
        );

        res.status(200).json({
            total_pacientes,
            consultas_hoy,
            pacientes_con_alertas,
            stock_bajo,
            medicamentos_bajos,
            atendidos_hoy,
        });
    } catch (error) {
        res.status(500).json({ mensaje: 'No se pudieron cargar las cifras del día. Vuelve a intentar.' });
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
            return res.status(500).json({ mensaje: 'No se pudo cargar la lista del personal. Vuelve a intentar.' });
        }
        res.status(200).json(resultados);
    });
});

// --- Pacientes con alertas médicas registradas ---
// GET /api/pacientes-con-alertas
// (ruta propia con guion, no /pacientes/algo, porque /api/pacientes/:matricula
// se declara antes y se tragaría la palabra tratándola como matrícula)
// La cifra del inicio lleva aquí: quiénes son, no cuántos son. Primero
// los que tienen alergias, que es lo que puede mandar a alguien al
// hospital si se les administra el medicamento equivocado.
app.get('/api/pacientes-con-alertas', (req, res) => {
    const sql = `
        SELECT id, nombre, matricula, alergias, enfermedades_cronicas
          FROM pacientes
         WHERE eliminado_en IS NULL
           AND ((alergias IS NOT NULL AND alergias <> '')
             OR (enfermedades_cronicas IS NOT NULL AND enfermedades_cronicas <> ''))
         ORDER BY (alergias IS NOT NULL AND alergias <> '') DESC, nombre
    `;

    db.query(sql, (error, resultados) => {
        if (error) {
            return res.status(500).json({ mensaje: 'No se pudieron cargar las alertas médicas. Vuelve a intentar.' });
        }
        res.status(200).json({ total: resultados.length, pacientes: resultados });
    });
});

// --- Últimos pacientes dados de alta ---
// GET /api/pacientes-recientes (ruta propia para no chocar con /api/pacientes/:matricula)
app.get('/api/pacientes-recientes', (req, res) => {
    const sql = `SELECT id, nombre, matricula FROM pacientes
                  WHERE eliminado_en IS NULL ORDER BY id DESC LIMIT 5`;

    db.query(sql, (error, resultados) => {
        if (error) {
            return res.status(500).json({ mensaje: 'No se pudo cargar la lista de pacientes. Vuelve a intentar.' });
        }
        res.status(200).json(resultados);
    });
});

// --- Eliminar (soft-delete) un medicamento del inventario ---
// DELETE /api/medicamentos/:id
// Lo puede hacer cualquier enfermera: el inventario es su herramienta
// diaria. La fila se conserva y las consultas guardan el medicamento
// recetado como texto, así que ningún historial se rompe.
app.delete('/api/medicamentos/:id', (req, res) => {
    const { id } = req.params;

    const sql = 'UPDATE medicamentos SET eliminado_en = NOW() WHERE id = ? AND eliminado_en IS NULL';

    db.query(sql, [id], (error, resultado) => {
        if (error) {
            return res.status(500).json({ mensaje: 'No se pudo eliminar el medicamento. Vuelve a intentar.' });
        }
        if (resultado.affectedRows === 0) {
            return res.status(404).json({ mensaje: 'Ese medicamento ya no está en el inventario.' });
        }
        res.status(200).json({ mensaje: 'Medicamento eliminado.' });
    });
});

// --- Eliminar (soft-delete) un paciente (solo admin) ---
// DELETE /api/pacientes/:id
app.delete('/api/pacientes/:id', soloAdmin, (req, res) => {
    const { id } = req.params;

    const sql = 'UPDATE pacientes SET eliminado_en = NOW() WHERE id = ? AND eliminado_en IS NULL';

    db.query(sql, [id], (error, resultado) => {
        if (error) {
            return res.status(500).json({ mensaje: 'No se pudo eliminar el expediente. Vuelve a intentar.' });
        }
        if (resultado.affectedRows === 0) {
            return res.status(404).json({ mensaje: 'No hay ningún expediente con esos datos.' });
        }
        res.status(200).json({ mensaje: 'Expediente eliminado.' });
    });
});

// --- Eliminar (soft-delete) una enfermera (solo admin) ---
// DELETE /api/enfermeras/:id — nadie puede eliminar su propia cuenta
app.delete('/api/enfermeras/:id', soloAdmin, (req, res) => {
    const { id } = req.params;

    if (Number(id) === req.enfermera.id) {
        return res.status(400).json({ mensaje: 'No puedes eliminar tu propia cuenta. Pídeselo a otro administrador.' });
    }

    const sql = 'UPDATE enfermeras SET eliminado_en = NOW() WHERE id = ? AND eliminado_en IS NULL';

    db.query(sql, [id], (error, resultado) => {
        if (error) {
            return res.status(500).json({ mensaje: 'No se pudo eliminar la cuenta. Vuelve a intentar.' });
        }
        if (resultado.affectedRows === 0) {
            return res.status(404).json({ mensaje: 'Esa cuenta ya no existe. Recarga la lista.' });
        }
        res.status(200).json({ mensaje: 'Cuenta eliminada.' });
    });
});

// --- Iniciar el servidor ---
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
