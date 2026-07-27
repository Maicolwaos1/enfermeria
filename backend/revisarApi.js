// ============================================================
//  Revisión automática de la API (Sprint 8, tareas 2 y 8)
// ============================================================
// Recorre TODOS los endpoints y prueba el flujo completo del sistema:
// sesión y permisos, validaciones, alta de paciente, consulta con receta,
// descuento de stock, alertas y borrado suave.
//
// Uso (con el servidor corriendo):
//   npm run revisar-api
//
// Crea datos de prueba (matrícula UP999800 y medicamentos 'PRUEBA...') y
// los borra al terminar. Sale con código 1 si alguna revisión falla.
require('dotenv').config();
const jwt = require('jsonwebtoken');
const db = require('mysql2/promise');

const BASE = 'http://localhost:3000';
let ok = 0, mal = 0;

function check(etiqueta, condicion, detalle = '') {
  if (condicion) { ok++; console.log(`  ok   ${etiqueta}`); }
  else { mal++; console.log(`  MAL  ${etiqueta}  ${detalle}`); }
}

async function main() {
  const c = await db.createConnection({
    host: process.env.DB_HOST, user: process.env.DB_USER,
    password: process.env.DB_PASSWORD, database: process.env.DB_NAME,
  });
  const [[admin]] = await c.query("SELECT id, nombre FROM enfermeras WHERE rol='admin' AND eliminado_en IS NULL LIMIT 1");
  const tokAdmin = jwt.sign({ id: admin.id, nombre: admin.nombre, rol: 'admin' }, process.env.JWT_SECRET, { expiresIn: '10m' });
  const tokEnf = jwt.sign({ id: 99999, nombre: 'Enfermera', rol: 'enfermera' }, process.env.JWT_SECRET, { expiresIn: '10m' });
  const H = (t) => ({ Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' });
  const req = (m, p, b, t = tokAdmin) =>
    fetch(BASE + p, { method: m, headers: H(t), body: b ? JSON.stringify(b) : undefined });
  const json = async (r) => { try { return await r.json(); } catch { return {}; } };

  console.log('\n— Sesión y permisos —');
  let r = await fetch(`${BASE}/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ usuario: 'no_existe', password: 'x' }) });
  check('login con credenciales malas responde 401', r.status === 401, r.status);
  r = await fetch(`${BASE}/api/turno`);
  check('ruta protegida sin token responde 401', r.status === 401, r.status);
  r = await req('GET', '/api/enfermeras', null, tokEnf);
  check('ruta de admin con token de enfermera responde 403', r.status === 403, r.status);

  console.log('\n— Validación en el servidor (tarea 3) —');
  const casos = [
    ['correo inválido en enfermera', 'POST', '/registro', { nombre: 'Ana', usuario: 'ana.test', correo: 'dada', password: '12345678' }, 'correo'],
    ['correo "1" en enfermera', 'POST', '/registro', { nombre: 'Ana', usuario: 'ana.test', correo: '1', password: '12345678' }, 'correo'],
    ['contraseña corta', 'POST', '/registro', { nombre: 'Ana', usuario: 'ana.test', correo: 'ana@upa.mx', password: '123' }, 'password'],
    ['usuario con espacios', 'POST', '/registro', { nombre: 'Ana', usuario: 'ana lopez', correo: 'ana@upa.mx', password: '12345678' }, 'usuario'],
    ['nombre vacío en enfermera', 'POST', '/registro', { nombre: '  ', usuario: 'ana.test', correo: 'ana@upa.mx', password: '12345678' }, 'nombre'],
    ['matrícula sin prefijo UP', 'POST', '/api/pacientes', { nombre: 'Juan Test', matricula: '240231' }, 'matricula'],
    ['correo inválido en paciente', 'POST', '/api/pacientes', { nombre: 'Juan Test', matricula: 'UP999801', correo: 'nop' }, 'correo'],
    ['teléfono de 4 dígitos', 'POST', '/api/pacientes', { nombre: 'Juan Test', matricula: 'UP999801', telefono: '1234' }, 'telefono'],
    ['fecha inexistente (30-feb)', 'POST', '/api/pacientes', { nombre: 'Juan Test', matricula: 'UP999801', fecha_nacimiento: '2008-02-30' }, 'fecha_nacimiento'],
    ['fecha futura', 'POST', '/api/pacientes', { nombre: 'Juan Test', matricula: 'UP999801', fecha_nacimiento: '2030-01-01' }, 'fecha_nacimiento'],
    ['medicamento sin nombre', 'POST', '/api/medicamentos', { cantidad: 5 }, 'nombre'],
    ['cantidad negativa', 'POST', '/api/medicamentos', { nombre: 'X test', cantidad: -3 }, 'cantidad'],
  ];
  for (const [etiqueta, m, p, body, campoEsperado] of casos) {
    const resp = await req(m, p, body);
    const d = await json(resp);
    check(`${etiqueta} → 400 con campo "${campoEsperado}"`,
      resp.status === 400 && d.campo === campoEsperado && Boolean(d.mensaje),
      `(status ${resp.status}, campo ${d.campo})`);
  }

  console.log('\n— Flujo completo (tarea 8) —');
  const pac = await json(await req('POST', '/api/pacientes', {
    nombre: 'Revision Sprint8', matricula: 'UP999800', correo: 'rev@upa.mx',
    telefono: '4491234567', fecha_nacimiento: '2005-03-14', alergias: 'Penicilina',
  }));
  check('alta de paciente válido', Boolean(pac.id), JSON.stringify(pac));

  const busca = await json(await req('GET', '/api/pacientes/UP999800'));
  check('buscar por matrícula lo encuentra', busca.id === pac.id);

  const exp = await json(await req('GET', `/api/pacientes/${pac.id}/expediente`));
  check('expediente trae paciente y consultas', Boolean(exp.paciente) && Array.isArray(exp.consultas));

  const med = await json(await req('POST', '/api/medicamentos', { nombre: 'PRUEBA revision', cantidad: 10, unidad: 'Tabletas', cantidad_minima: 4 }));
  check('alta de medicamento', Boolean(med.id));

  const consulta = await json(await req('POST', '/api/consultas', { id_paciente: pac.id, motivo: 'Dolor de cabeza' }));
  check('abrir consulta con motivo', Boolean(consulta.id));

  const turno = await json(await req('GET', '/api/turno'));
  const enTablero = turno.find((v) => v.id_paciente === pac.id);
  check('aparece en el tablero con su alerta', Boolean(enTablero) && enTablero.tiene_alertas === 1 && enTablero.motivo === 'Dolor de cabeza');

  const cierre = await json(await req('PATCH', `/api/consultas/${consulta.id}/cerrar`, {
    diagnostico: 'Cefalea leve', notas: 'Reposo', id_medicamento: med.id, cantidad_recetada: 6,
  }));
  check('cerrar consulta recetando', Boolean(cierre.mensaje));

  const inv = await json(await req('GET', '/api/medicamentos'));
  const medDespues = inv.find((m) => m.id === med.id);
  check('el stock se descontó (10 - 6 = 4)', medDespues && medDespues.cantidad === 4, medDespues && medDespues.cantidad);

  await req('PATCH', `/api/medicamentos/${med.id}`, { cantidad: 1 });
  const alertas = await json(await req('GET', '/api/medicamentos/alertas'));
  const enAlertas = alertas.medicamentos.find((m) => m.id === med.id);
  check('con 1 de 4 aparece en /alertas con su faltante', Boolean(enAlertas) && enAlertas.faltante === 3, JSON.stringify(enAlertas));

  const resumen = await json(await req('GET', '/api/dashboard/resumen'));
  check('el resumen cuenta el stock bajo', resumen.stock_bajo >= 1);

  const turno2 = await json(await req('GET', '/api/turno'));
  check('al cerrar, sale del tablero', !turno2.some((v) => v.id_paciente === pac.id));

  const alergias = await json(await req('PATCH', `/api/pacientes/${pac.id}/alergias`, { alergias: 'Penicilina, Nueces', enfermedades_cronicas: 'Asma' }));
  check('actualizar alertas médicas', Boolean(alergias.mensaje));

  const fecha = await json(await req('PATCH', `/api/pacientes/${pac.id}/fecha-nacimiento`, { fecha_nacimiento: '2006-08-02' }));
  check('actualizar fecha de nacimiento', Boolean(fecha.mensaje));

  const recientes = await json(await req('GET', '/api/pacientes-recientes'));
  check('pacientes recientes lo incluye', recientes.some((p) => p.id === pac.id));

  console.log('\n— Borrado suave —');
  check('eliminar medicamento (enfermera)', (await req('DELETE', `/api/medicamentos/${med.id}`, null, tokEnf)).status === 200);
  check('el medicamento sale del inventario', !(await json(await req('GET', '/api/medicamentos'))).some((m) => m.id === med.id));
  check('eliminar paciente sin ser admin da 403', (await req('DELETE', `/api/pacientes/${pac.id}`, null, tokEnf)).status === 403);
  check('eliminar paciente como admin', (await req('DELETE', `/api/pacientes/${pac.id}`)).status === 200);
  check('el paciente ya no se encuentra', (await req('GET', '/api/pacientes/UP999800')).status === 404);
  check('un admin no puede eliminarse a sí mismo', (await req('DELETE', `/api/enfermeras/${admin.id}`)).status === 400);

  console.log('\n— Limpieza —');
  await c.query('DELETE FROM consultas WHERE id_paciente = ?', [pac.id]);
  const [r1] = await c.query('DELETE FROM pacientes WHERE matricula = ?', ['UP999800']);
  const [r2] = await c.query("DELETE FROM medicamentos WHERE nombre LIKE 'PRUEBA%' OR nombre = 'X test'");
  const [r3] = await c.query("DELETE FROM enfermeras WHERE usuario = 'ana.test'");
  console.log(`  borrados: ${r1.affectedRows} paciente(s), ${r2.affectedRows} medicamento(s), ${r3.affectedRows} enfermera(s)`);

  console.log(`\nRESULTADO: ${ok} ok, ${mal} mal`);
  await c.end();
  process.exit(mal ? 1 : 0);
}
main().catch((e) => { console.error('ERROR:', e.message); process.exit(1); });
