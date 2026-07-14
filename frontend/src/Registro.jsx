import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserRoundPlus } from 'lucide-react';
import { apiFetch } from './api';
import Layout from './Layout';

const claseInput =
  'w-full rounded-lg border-marino-200 text-sm focus:border-salud-500 focus:ring-salud-500';
const claseEtiqueta =
  'mb-1 block text-xs font-semibold uppercase tracking-wide text-marino-500';

export default function Registro() {
  const navigate = useNavigate();

  const [nombre, setNombre] = useState('');
  const [usuario, setUsuario] = useState('');
  const [correo, setCorreo] = useState('');
  const [contrasenia, setContrasenia] = useState('');

  const [mensajeError, setMensajeError] = useState('');
  const [mensajeExito, setMensajeExito] = useState('');
  const [cargando, setCargando] = useState(false);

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

      // Enfermera creada: avisamos y regresamos al Dashboard (el admin sigue con sesión)
      setMensajeExito('Enfermera creada correctamente. Redirigiendo...');
      setTimeout(() => navigate('/dashboard'), 1500);
    } catch (error) {
      setMensajeError('No se pudo conectar con el servidor');
    } finally {
      setCargando(false);
    }
  };

  return (
    <Layout>
      {/* Encabezado de página */}
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-marino-900">
          Crear Nueva Enfermera
        </h1>
        <p className="mt-0.5 text-sm text-marino-500">
          Solo administradores pueden dar de alta cuentas del personal de enfermería.
        </p>
      </header>

      <form
        onSubmit={handleRegistrar}
        className="max-w-2xl rounded-xl border border-marino-100 bg-white p-6 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
          {/* Nombre + usuario en la misma fila */}
          <label className="block">
            <span className={claseEtiqueta}>Nombre completo</span>
            <input
              type="text"
              className={claseInput}
              placeholder="Ej. Ana López"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
            />
          </label>
          <label className="block">
            <span className={claseEtiqueta}>Usuario</span>
            <input
              type="text"
              className={claseInput}
              placeholder="Ej. ana.lopez"
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
            />
          </label>

          {/* Correo + contraseña en la misma fila */}
          <label className="block">
            <span className={claseEtiqueta}>Correo</span>
            <input
              type="email"
              className={`${claseInput} ${!correoValido ? 'border-red-400 bg-red-50' : ''}`}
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
            <span className={claseEtiqueta}>Contraseña</span>
            <input
              type="password"
              className={claseInput}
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
          <button
            type="submit"
            disabled={cargando}
            className="flex items-center gap-2 rounded-lg bg-salud-600 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-salud-700 disabled:opacity-60"
          >
            <UserRoundPlus size={16} strokeWidth={2.25} />
            {cargando ? 'Creando…' : 'Crear enfermera'}
          </button>
        </div>
      </form>
    </Layout>
  );
}
