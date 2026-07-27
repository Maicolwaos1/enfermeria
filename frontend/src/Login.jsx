import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Stethoscope } from 'lucide-react';
import { API_URL } from './api';
import { ContenedorPagina, Tarjeta, Etiqueta, Entrada, Boton, BarraAcciones } from './ui';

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
    <div className="flex min-h-screen items-center justify-center p-5">
      <ContenedorPagina ancho="sm">
        {/* Identidad del sistema */}
        <div className="mb-6 flex flex-col items-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-panel bg-eucalipto-600 text-hoja">
            <Stethoscope size={28} strokeWidth={2} />
          </span>
          <h1 className="mt-3 font-titulo text-xl font-semibold tracking-tight text-tinta-900">
            Enfermería UPA
          </h1>
          <p className="text-sm text-tinta-500">Expedientes, consultas e inventario</p>
        </div>

        <Tarjeta className="p-6">
          <form onSubmit={handleAcceder}>
            {mensajeAviso && (
              <p className="mb-4 rounded-control border border-aviso-200 bg-aviso-50 px-3 py-2.5 text-center text-sm text-aviso-800">
                {mensajeAviso}
              </p>
            )}

            <label className="block">
              <Etiqueta>Usuario</Etiqueta>
              <Entrada
                type="text"
                placeholder="Tu usuario"
                value={usuario}
                onChange={(e) => setUsuario(e.target.value)}
              />
            </label>

            <label className="mt-4 block">
              <Etiqueta>Contraseña</Etiqueta>
              <Entrada
                type="password"
                placeholder="Tu contraseña"
                value={contrasenia}
                onChange={(e) => setContrasenia(e.target.value)}
              />
            </label>

            {mensajeError && (
              <p className="mt-4 text-sm font-medium text-urgente-600">{mensajeError}</p>
            )}

            <BarraAcciones>
              <Boton type="submit" disabled={cargando}>
                {cargando ? 'Entrando…' : 'Iniciar sesión'}
              </Boton>
            </BarraAcciones>
          </form>
        </Tarjeta>
      </ContenedorPagina>
    </div>
  );
}
