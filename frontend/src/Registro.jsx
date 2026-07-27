import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserRoundPlus, Trash2 } from 'lucide-react';
import { apiFetch } from './api';
import Layout from './Layout';
import {
  ContenedorPagina, EncabezadoPagina, Tarjeta, Campo, Entrada, Boton, BarraAcciones,
  CirculoIniciales, ModalConfirmacion, Insignia, Alerta, EstadoVacio,
} from './ui';

// Misma regla que aplica el servidor en backend/validaciones.js
const MIN_PASSWORD = 8;

// El id de la enfermera con sesión viene dentro del token JWT (payload)
function idUsuarioActual() {
  try {
    const token = localStorage.getItem('token');
    return JSON.parse(atob(token.split('.')[1])).id;
  } catch {
    return null;
  }
}

export default function Registro() {
  const navigate = useNavigate();
  const miId = idUsuarioActual();

  const [nombre, setNombre] = useState('');
  const [usuario, setUsuario] = useState('');
  const [correo, setCorreo] = useState('');
  const [contrasenia, setContrasenia] = useState('');

  const [mensajeError, setMensajeError] = useState('');
  const [mensajeExito, setMensajeExito] = useState('');
  const [cargando, setCargando] = useState(false);
  // Campo que rechazó el servidor: se marca en rojo sin recargar la página
  const [campoInvalido, setCampoInvalido] = useState('');

  // Lista del personal registrado (GET /api/enfermeras, solo admin)
  const [enfermeras, setEnfermeras] = useState([]);
  const [errorLista, setErrorLista] = useState('');
  // Enfermera pendiente de confirmar su eliminación (abre el modal)
  const [aEliminar, setAEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  const cargarEnfermeras = async () => {
    try {
      const respuesta = await apiFetch('/api/enfermeras');
      const datos = await respuesta.json();
      if (!respuesta.ok) {
        setErrorLista(datos.mensaje || 'No se pudo cargar la lista del personal');
        return;
      }
      setEnfermeras(datos);
    } catch {
      setErrorLista('No se pudo conectar con el servidor');
    }
  };

  useEffect(() => {
    cargarEnfermeras();
  }, []);

  const confirmarEliminar = async () => {
    setEliminando(true);
    try {
      const respuesta = await apiFetch(`/api/enfermeras/${aEliminar.id}`, { method: 'DELETE' });
      const datos = await respuesta.json();
      if (!respuesta.ok) {
        setErrorLista(datos.mensaje || 'No se pudo eliminar la cuenta');
        return;
      }
      setErrorLista('');
      await cargarEnfermeras();
    } catch {
      setErrorLista('No se pudo conectar con el servidor');
    } finally {
      setEliminando(false);
      setAEliminar(null);
    }
  };

  // Formato de correo válido (no cualquier texto)
  const correoValido = correo === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);

  const handleRegistrar = async (e) => {
    e.preventDefault();
    // Validación de campos vacíos
    if (!nombre || !usuario || !correo || !contrasenia) {
      setMensajeError('Faltan campos por capturar: los cuatro son obligatorios');
      setMensajeExito('');
      return;
    }

    if (!correoValido) {
      setMensajeError('El correo no tiene un formato válido (ej. nombre@gmail.com)');
      setCampoInvalido('correo');
      setMensajeExito('');
      return;
    }

    if (contrasenia.length < MIN_PASSWORD) {
      setMensajeError(`La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`);
      setCampoInvalido('password');
      setMensajeExito('');
      return;
    }

    setMensajeError('');
    setMensajeExito('');
    setCampoInvalido('');
    setCargando(true);

    try {
      // Llamada al endpoint POST /registro del backend (requiere token de admin)
      const respuesta = await apiFetch('/registro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre, usuario, correo, password: contrasenia }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        // El backend manda 400 con el campo culpable si algo no pasa la
        // validación (correo mal escrito, contraseña corta, usuario en uso)
        setMensajeError(datos.mensaje || 'No se pudo crear la cuenta');
        setCampoInvalido(datos.campo || '');
        return;
      }

      // Enfermera creada: avisamos, refrescamos la lista y regresamos al Dashboard
      setMensajeExito('Enfermera creada. Volviendo al inicio…');
      cargarEnfermeras();
      setTimeout(() => navigate('/dashboard'), 1500);
    } catch {
      setMensajeError('No se pudo conectar con el servidor');
    } finally {
      setCargando(false);
    }
  };

  return (
    <Layout>
      <ContenedorPagina ancho="md">
        <EncabezadoPagina
          titulo="Crear enfermera"
          contexto="Solo administradores pueden crear cuentas para el personal de enfermería."
        />

        <Tarjeta className="p-6">
          <form onSubmit={handleRegistrar}>
            <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
              {/* Nombre + usuario en la misma fila */}
              <Campo etiqueta="Nombre completo">
                <Entrada
                  invalido={campoInvalido === 'nombre'}
                  type="text"
                  placeholder="Ej. Ana López"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                />
              </Campo>
              <Campo etiqueta="Usuario">
                <Entrada
                  invalido={campoInvalido === 'usuario'}
                  type="text"
                  placeholder="Ej. ana.lopez"
                  value={usuario}
                  onChange={(e) => setUsuario(e.target.value)}
                />
              </Campo>

              {/* Correo + contraseña en la misma fila */}
              <Campo etiqueta="Correo">
                <Entrada
                  type="email"
                  invalido={!correoValido || campoInvalido === 'correo'}
                  placeholder="nombre@gmail.com"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                />
                {!correoValido && (
                  <span className="mt-1 block text-sm text-urgente-600">
                    El correo no tiene un formato válido
                  </span>
                )}
              </Campo>
              <Campo etiqueta="Contraseña">
                <Entrada
                  invalido={campoInvalido === 'password'}
                  type="password"
                  placeholder={`Mínimo ${MIN_PASSWORD} caracteres`}
                  value={contrasenia}
                  onChange={(e) => setContrasenia(e.target.value)}
                />
              </Campo>
            </div>

            {mensajeError && (
              <p className="mt-4 text-sm font-medium text-urgente-600">{mensajeError}</p>
            )}
            {mensajeExito && (
              <p className="mt-4 text-sm font-medium text-eucalipto-700">{mensajeExito}</p>
            )}

            <BarraAcciones>
              <Boton type="submit" disabled={cargando}>
                <UserRoundPlus size={16} strokeWidth={2} />
                {cargando ? 'Creando…' : 'Crear enfermera'}
              </Boton>
            </BarraAcciones>
          </form>
        </Tarjeta>

        {/* Patrón formulario + lista: el personal ya registrado */}
        <Tarjeta className="mt-6">
          <header className="border-b border-tinta-100 px-5 py-4">
            <h2 className="font-titulo text-base font-semibold tracking-tight text-tinta-900">
              Enfermeras registradas
            </h2>
          </header>

          {errorLista && (
            <div className="border-b border-tinta-100 p-4">
              <Alerta tono="urgente">{errorLista}</Alerta>
            </div>
          )}

          {enfermeras.length === 0 ? (
            <EstadoVacio
              Icono={UserRoundPlus}
              titulo="Sin personal registrado"
              descripcion="Las cuentas que crees con el formulario de arriba aparecerán en esta lista."
            />
          ) : (
            <ul className="divide-y divide-tinta-100">
              {enfermeras.map((enf) => (
                <li key={enf.id} className="flex items-center gap-4 px-5 py-3">
                  <CirculoIniciales nombre={enf.nombre} tamano="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-tinta-900">{enf.nombre}</p>
                    <p className="truncate text-sm text-tinta-500">{enf.usuario}</p>
                  </div>
                  <Insignia tono={enf.rol === 'admin' ? 'activo' : 'neutro'} className="shrink-0">
                    {enf.rol === 'admin' ? 'Administrador' : 'Enfermera'}
                  </Insignia>
                  <button
                    type="button"
                    onClick={() => setAEliminar(enf)}
                    disabled={enf.id === miId}
                    title={
                      enf.id === miId
                        ? 'No puedes eliminar tu propia cuenta'
                        : `Eliminar a ${enf.nombre}`
                    }
                    className="shrink-0 rounded-control p-2 text-tinta-400 transition-colors duration-150 hover:bg-urgente-50 hover:text-urgente-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eucalipto-500 focus-visible:ring-offset-2 focus-visible:ring-offset-papel disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-tinta-400"
                  >
                    <Trash2 size={16} strokeWidth={2} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>

        {/* Confirmación antes de eliminar */}
        <ModalConfirmacion
          abierto={Boolean(aEliminar)}
          titulo={`¿Eliminar a ${aEliminar?.nombre} del personal?`}
          descripcion="Su cuenta dejará de tener acceso al sistema y ya no aparecerá en esta lista; las consultas que registró se conservan. La cuenta quedará archivada y puede recuperarse contactando al administrador del sistema."
          cargando={eliminando}
          onConfirmar={confirmarEliminar}
          onCancelar={() => setAEliminar(null)}
        />
      </ContenedorPagina>
    </Layout>
  );
}
