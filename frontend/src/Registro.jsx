import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserRoundPlus, Trash2 } from 'lucide-react';
import { apiFetch } from './api';
import Layout from './Layout';
import {
  ContenedorPagina, EncabezadoPagina, Tarjeta, Etiqueta, Entrada, Boton,
  CirculoIniciales, ModalConfirmacion,
} from './ui';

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
        setErrorLista(datos.mensaje || 'No se pudo cargar la lista');
        return;
      }
      setEnfermeras(datos);
    } catch (error) {
      setErrorLista('No se pudo conectar con el servidor');
    }
  };

  useEffect(() => {
    cargarEnfermeras();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const confirmarEliminar = async () => {
    setEliminando(true);
    try {
      const respuesta = await apiFetch(`/api/enfermeras/${aEliminar.id}`, { method: 'DELETE' });
      const datos = await respuesta.json();
      if (!respuesta.ok) {
        setErrorLista(datos.mensaje || 'No se pudo eliminar');
        return;
      }
      setErrorLista('');
      await cargarEnfermeras();
    } catch (error) {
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
      setMensajeError('Todos los campos son obligatorios');
      setMensajeExito('');
      return;
    }

    if (!correoValido) {
      setMensajeError('Escribe un correo válido (ej. nombre@gmail.com)');
      setMensajeExito('');
      return;
    }

    setMensajeError('');
    setMensajeExito('');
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
        // El backend manda 400 si el usuario/correo ya existen o faltan datos
        setMensajeError(datos.mensaje || 'No se pudo registrar');
        return;
      }

      // Enfermera creada: avisamos, refrescamos la lista y regresamos al Dashboard
      setMensajeExito('Enfermera creada correctamente. Redirigiendo...');
      cargarEnfermeras();
      setTimeout(() => navigate('/dashboard'), 1500);
    } catch (error) {
      setMensajeError('No se pudo conectar con el servidor');
    } finally {
      setCargando(false);
    }
  };

  return (
    <Layout>
      <ContenedorPagina ancho="md">
        <EncabezadoPagina
          titulo="Crear Nueva Enfermera"
          contexto="Solo administradores pueden dar de alta cuentas del personal de enfermería."
        />

        <Tarjeta className="p-6">
          <form onSubmit={handleRegistrar}>
            <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
              {/* Nombre + usuario en la misma fila */}
              <label className="block">
                <Etiqueta>Nombre completo</Etiqueta>
                <Entrada
                  type="text"
                  placeholder="Ej. Ana López"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                />
              </label>
              <label className="block">
                <Etiqueta>Usuario</Etiqueta>
                <Entrada
                  type="text"
                  placeholder="Ej. ana.lopez"
                  value={usuario}
                  onChange={(e) => setUsuario(e.target.value)}
                />
              </label>

              {/* Correo + contraseña en la misma fila */}
              <label className="block">
                <Etiqueta>Correo</Etiqueta>
                <Entrada
                  type="email"
                  invalido={!correoValido}
                  placeholder="nombre@gmail.com"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                />
                {!correoValido && (
                  <span className="mt-1 block text-xs font-medium text-red-600">
                    Formato de correo no válido
                  </span>
                )}
              </label>
              <label className="block">
                <Etiqueta>Contraseña</Etiqueta>
                <Entrada
                  type="password"
                  placeholder="Contraseña"
                  value={contrasenia}
                  onChange={(e) => setContrasenia(e.target.value)}
                />
              </label>
            </div>

            {mensajeError && (
              <p className="mt-4 text-sm font-medium text-red-600">{mensajeError}</p>
            )}
            {mensajeExito && (
              <p className="mt-4 text-sm font-medium text-salud-700">{mensajeExito}</p>
            )}

            <div className="mt-6 flex justify-end border-t border-marino-100 pt-5">
              <Boton type="submit" disabled={cargando}>
                <UserRoundPlus size={16} strokeWidth={2.25} />
                {cargando ? 'Creando…' : 'Crear enfermera'}
              </Boton>
            </div>
          </form>
        </Tarjeta>

        {/* Patrón formulario + lista: el personal ya registrado */}
        <Tarjeta className="mt-6">
          <header className="border-b border-marino-100 px-5 py-4">
            <h2 className="text-[15px] font-semibold tracking-tight text-marino-800">
              Enfermeras registradas
            </h2>
          </header>

          {errorLista && (
            <p className="border-b border-marino-100 px-5 py-3 text-sm font-medium text-red-600">
              {errorLista}
            </p>
          )}

          {enfermeras.length === 0 ? (
            <p className="px-5 py-6 text-sm text-marino-500">Sin personal registrado todavía.</p>
          ) : (
            <ul className="divide-y divide-marino-50">
              {enfermeras.map((enf) => (
                <li key={enf.id} className="flex items-center gap-4 px-5 py-3">
                  <CirculoIniciales nombre={enf.nombre} tamano="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-marino-900">{enf.nombre}</p>
                    <p className="truncate text-sm text-marino-500">{enf.usuario}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      enf.rol === 'admin'
                        ? 'bg-marino-700 text-white'
                        : 'bg-marino-100 text-marino-600'
                    }`}
                  >
                    {enf.rol === 'admin' ? 'Administrador' : 'Enfermera'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAEliminar(enf)}
                    disabled={enf.id === miId}
                    title={
                      enf.id === miId
                        ? 'No puedes eliminar tu propia cuenta'
                        : `Eliminar a ${enf.nombre}`
                    }
                    className="shrink-0 rounded-lg p-2 text-marino-300 transition-colors hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-marino-300"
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
          titulo={`¿Eliminar a ${aEliminar?.nombre} del personal de enfermería?`}
          descripcion="Su cuenta dejará de tener acceso al sistema y ya no aparecerá en esta lista. Esta acción no se puede deshacer desde la aplicación."
          cargando={eliminando}
          onConfirmar={confirmarEliminar}
          onCancelar={() => setAEliminar(null)}
        />
      </ContenedorPagina>
    </Layout>
  );
}
