// ============================================================
//  Validaciones de datos que entran por la API (Sprint 8, tarea 3)
// ============================================================
// El servidor no confía en el navegador: aunque el formulario valide,
// alguien puede llamar la API con Postman o con otro cliente. Aquí vive
// esa segunda revisión, en un solo lugar para no repetirla en cada ruta.
//
// Cada función devuelve `null` si todo está bien, o un objeto
// { mensaje, campo } si algo falla. El `campo` le sirve al frontend para
// pintar de rojo exactamente el input que está mal.

// algo@dominio.extension — rechaza "dada", "1", "a@b" y "a@b.c "
const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;

// Matrícula institucional: prefijo UP + 4 a 10 dígitos (ej. UP240231)
const REGEX_MATRICULA = /^UP\d{4,10}$/;

// Usuario: de 3 a 30 caracteres, sin espacios ni símbolos raros
const REGEX_USUARIO = /^[a-zA-Z0-9._-]{3,30}$/;

const MIN_PASSWORD = 8;

const texto = (v) => (typeof v === 'string' ? v.trim() : '');

// --- Alta de enfermera (POST /registro) ---
function validarEnfermera({ nombre, usuario, correo, password }) {
    if (!texto(nombre)) {
        return { campo: 'nombre', mensaje: 'Falta el nombre completo.' };
    }
    if (texto(nombre).length < 2 || texto(nombre).length > 100) {
        return { campo: 'nombre', mensaje: 'El nombre debe tener entre 2 y 100 caracteres.' };
    }
    if (!texto(usuario)) {
        return { campo: 'usuario', mensaje: 'Falta el usuario.' };
    }
    if (!REGEX_USUARIO.test(texto(usuario))) {
        return {
            campo: 'usuario',
            mensaje: 'El usuario debe tener de 3 a 30 caracteres, sin espacios (letras, números, punto o guion).',
        };
    }
    if (!texto(correo)) {
        return { campo: 'correo', mensaje: 'Falta el correo.' };
    }
    if (!REGEX_CORREO.test(texto(correo))) {
        return { campo: 'correo', mensaje: 'El correo no es válido. Debe ser como nombre@dominio.com.' };
    }
    if (!password) {
        return { campo: 'password', mensaje: 'Falta la contraseña.' };
    }
    if (String(password).length < MIN_PASSWORD) {
        return {
            campo: 'password',
            mensaje: `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`,
        };
    }
    return null;
}

// --- Alta de paciente (POST /api/pacientes) ---
// Nombre y matrícula son obligatorios; el resto solo se revisa si viene.
function validarPaciente({ nombre, matricula, correo, telefono, fecha_nacimiento }) {
    if (!texto(nombre)) {
        return { campo: 'nombre', mensaje: 'Falta el nombre del paciente.' };
    }
    if (texto(nombre).length < 2 || texto(nombre).length > 100) {
        return { campo: 'nombre', mensaje: 'El nombre debe tener entre 2 y 100 caracteres.' };
    }
    if (!texto(matricula)) {
        return { campo: 'matricula', mensaje: 'Falta la matrícula.' };
    }
    if (!REGEX_MATRICULA.test(texto(matricula))) {
        return {
            campo: 'matricula',
            mensaje: 'La matrícula debe ser UP seguido de 4 a 10 dígitos (ej. UP240231).',
        };
    }
    if (texto(correo) && !REGEX_CORREO.test(texto(correo))) {
        return { campo: 'correo', mensaje: 'El correo no es válido. Debe ser como nombre@dominio.com.' };
    }
    if (texto(telefono) && !/^\d{10}$/.test(texto(telefono))) {
        return { campo: 'telefono', mensaje: 'El teléfono debe tener exactamente 10 dígitos.' };
    }
    const error = validarFechaNacimiento(fecha_nacimiento, true);
    if (error) return error;
    return null;
}

// --- Fecha de nacimiento: formato, que exista en el calendario y no sea futura ---
// Con `opcional` en true, un valor vacío se considera válido.
function validarFechaNacimiento(valor, opcional = false) {
    const v = texto(valor);
    if (!v) {
        return opcional ? null : { campo: 'fecha_nacimiento', mensaje: 'Falta la fecha de nacimiento.' };
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) {
        return { campo: 'fecha_nacimiento', mensaje: 'La fecha debe tener formato AAAA-MM-DD.' };
    }
    const [anio, mes, dia] = v.split('-').map(Number);
    const fecha = new Date(anio, mes - 1, dia);
    const existe =
        fecha.getFullYear() === anio && fecha.getMonth() === mes - 1 && fecha.getDate() === dia;
    if (!existe) {
        return { campo: 'fecha_nacimiento', mensaje: 'Esa fecha no existe en el calendario.' };
    }
    if (fecha > new Date()) {
        return { campo: 'fecha_nacimiento', mensaje: 'La fecha de nacimiento no puede ser futura.' };
    }
    return null;
}

// --- Alta de medicamento (POST /api/medicamentos) ---
function validarMedicamento({ nombre, cantidad, cantidad_minima }) {
    if (!texto(nombre)) {
        return { campo: 'nombre', mensaje: 'Falta el nombre del medicamento.' };
    }
    if (texto(nombre).length > 100) {
        return { campo: 'nombre', mensaje: 'El nombre no puede pasar de 100 caracteres.' };
    }
    if (cantidad !== undefined && !esEnteroNoNegativo(cantidad)) {
        return { campo: 'cantidad', mensaje: 'La cantidad debe ser un número entero de 0 en adelante.' };
    }
    if (cantidad_minima !== undefined && !esEnteroNoNegativo(cantidad_minima)) {
        return {
            campo: 'cantidad_minima',
            mensaje: 'La cantidad mínima debe ser un número entero de 0 en adelante.',
        };
    }
    return null;
}

function esEnteroNoNegativo(valor) {
    const n = Number(valor);
    return Number.isInteger(n) && n >= 0;
}

module.exports = {
    MIN_PASSWORD,
    REGEX_CORREO,
    REGEX_MATRICULA,
    validarEnfermera,
    validarPaciente,
    validarFechaNacimiento,
    validarMedicamento,
    esEnteroNoNegativo,
};
