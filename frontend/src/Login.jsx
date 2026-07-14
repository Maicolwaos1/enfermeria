import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Stethoscope } from 'lucide-react';
import { API_URL } from './api';

const claseInput =
  'w-full rounded-lg border-marino-200 text-sm focus:border-salud-500 focus:ring-salud-500';
const claseEtiqueta =
  'mb-1 block text-xs font-semibold uppercase tracking-wide text-marino-500';

export default function Login() {
  const navigate = useNavigate();

  const [usuario, setUsuario] = useState('');
  const [contrasenia, setContrasenia] = useState('');

  const [mensajeError, setMensajeError] = useState('');
  const [mensajeAviso, setMensajeAviso] = useState('');
  const [cargando, setCargando] = useState(false);

  // Si llegamos aquí porque la sesión expiró, mostramos el aviso una vez
  useEffect(() => {
    const aviso = localStorage.getItem('avisoSesion');
    if (aviso) {
      setMensajeAviso(aviso);
      localStorage.removeItem('avisoSesion');
    }
  }, []);

  const handleAcceder = async (e) => {
    e.preventDefault();
    // Validación de campos vacíos
    if (!usuario || !contrasenia) {
      setMensajeError('Escribe tu usuario y contraseña');
      return;
    }

    setMensajeError('');
    setCargando(true);

    try {
      // Llamada al endpoint POST /login del backend
      const respuesta = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usuario, password: contrasenia }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        // El backend manda 401 si el usuario o contraseña son incorrectos
        setMensajeError(datos.mensaje || 'Usuario o contraseña incorrectos');
        return;
      }

      // Inicio de sesión correcto: guardamos el token, el nombre y el rol
      localStorage.setItem('token', datos.token || '');
      localStorage.setItem('nombreEnfermera', datos.nombre || usuario);
      localStorage.setItem('rolEnfermera', datos.rol || 'enfermera');
      navigate('/dashboard');
    } catch (error) {
      setMensajeError('No se pudo conectar con el servidor');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-marino-50 p-5">
      <div className="w-full max-w-sm">
        {/* Identidad del sistema */}
        <div className="mb-6 flex flex-col items-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-salud-600 text-white shadow-sm">
            <Stethoscope size={28} strokeWidth={2} />
          </span>
          <h1 className="mt-3 text-xl font-semibold tracking-tight text-marino-900">
            Enfermería Escolar
          </h1>
          <p className="text-sm text-marino-500">Sistema de expedientes y consultas</p>
        </div>

        <form
          onSubmit={handleAcceder}
          className="rounded-xl border border-marino-100 bg-white p-6 shadow-sm"
        >
          {mensajeAviso && (
            <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-center text-sm font-medium text-amber-800">
              {mensajeAviso}
            </p>
          )}

          <label className="block">
            <span className={claseEtiqueta}>Usuario</span>
            <input
              type="text"
              className={claseInput}
              placeholder="Tu usuario"
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
            />
          </label>

          <label className="mt-4 block">
            <span className={claseEtiqueta}>Contraseña</span>
            <input
              type="password"
              className={claseInput}
              placeholder="Tu contraseña"
              value={contrasenia}
              onChange={(e) => setContrasenia(e.target.value)}
            />
          </label>

          {mensajeError && (
            <p className="mt-4 text-center text-sm font-medium text-red-600">{mensajeError}</p>
          )}

          <button
            type="submit"
            disabled={cargando}
            className="mt-5 w-full rounded-lg bg-salud-600 py-2.5 text-sm font-medium text-white transition-colors hover:bg-salud-700 disabled:opacity-60"
          >
            {cargando ? 'Entrando…' : 'Acceder'}
          </button>
        </form>
      </div>
    </div>
  );
}
