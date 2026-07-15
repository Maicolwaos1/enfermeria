import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserRoundPlus } from 'lucide-react';
import { apiFetch } from './api';
import Layout from './Layout';
import { ContenedorPagina, EncabezadoPagina, Tarjeta, Etiqueta, Entrada, Boton } from './ui';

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
      </ContenedorPagina>
    </Layout>
  );
}
