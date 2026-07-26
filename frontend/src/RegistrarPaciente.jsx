import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserPlus, ArrowRight } from 'lucide-react';
import { apiFetch } from './api';
import Layout from './Layout';
import {
  ContenedorPagina, EncabezadoPagina, Tarjeta, Etiqueta, Entrada,
  EntradaConPrefijo, ToggleSiNo, Boton, CirculoIniciales, ComboMultiple,
} from './ui';
import { ALERGIAS_COMUNES, ENFERMEDADES_CRONICAS_COMUNES } from './catalogos';

export default function RegistrarPaciente() {
  const navigate = useNavigate();

  // Últimos pacientes dados de alta (GET /api/pacientes-recientes)
  const [recientes, setRecientes] = useState([]);

  useEffect(() => {
    const cargarRecientes = async () => {
      try {
        const respuesta = await apiFetch('/api/pacientes-recientes');
        const datos = await respuesta.json();
        if (respuesta.ok) setRecientes(datos);
      } catch (error) {
        // Si falla, simplemente no se muestra la lista (no es crítico)
      }
    };
    cargarRecientes();
  }, []);

  const [nombre, setNombre] = useState('');
  // Solo guardamos los números; el prefijo "UP" es fijo (ej. UP240231)
  const [matriculaNum, setMatriculaNum] = useState('');
  const [fechaNacimiento, setFechaNacimiento] = useState('');
  const [correo, setCorreo] = useState('');
  const [telefono, setTelefono] = useState('');
  // ¿Tiene alergias / enfermedades crónicas? Solo si es "Sí" se muestra el texto
  const [tieneAlergias, setTieneAlergias] = useState(false);
  const [alergias, setAlergias] = useState('');
  const [tieneCronicas, setTieneCronicas] = useState(false);
  const [enfermedadesCronicas, setEnfermedadesCronicas] = useState('');

  const [mensajeError, setMensajeError] = useState('');
  const [cargando, setCargando] = useState(false);

  // Formato de correo válido: algo@dominio.com (no cualquier texto)
  const correoValido = correo === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);

  const handleRegistrar = async (e) => {
    e.preventDefault();
    // Nombre y matrícula son obligatorios; el resto es opcional
    if (!nombre || !matriculaNum) {
      setMensajeError('El nombre y la matrícula son obligatorios');
      return;
    }

    // El correo es opcional, pero si lo escriben debe tener formato válido
    if (!correoValido) {
      setMensajeError('Escribe un correo válido (ej. nombre@gmail.com)');
      return;
    }

    // Si marcaron "Sí" pero no escribieron nada, pedimos el detalle
    if (tieneAlergias && !alergias.trim()) {
      setMensajeError('Especifica las alergias o marca "No"');
      return;
    }
    if (tieneCronicas && !enfermedadesCronicas.trim()) {
      setMensajeError('Especifica las enfermedades crónicas o marca "No"');
      return;
    }

    setMensajeError('');
    setCargando(true);

    // Reconstruimos la matrícula completa con el prefijo fijo "UP"
    const matricula = `UP${matriculaNum}`;

    try {
      const respuesta = await apiFetch('/api/pacientes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre,
          matricula,
          fecha_nacimiento: fechaNacimiento,
          correo,
          telefono,
          alergias,
          enfermedades_cronicas: enfermedadesCronicas,
        }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        // El backend manda 400 si la matrícula ya existe o faltan datos
        setMensajeError(datos.mensaje || 'No se pudo registrar el paciente');
        return;
      }

      // Al guardar, vamos directo al expediente del paciente nuevo
      navigate(`/expediente/${datos.id}`);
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
          titulo="Registrar Paciente"
          contexto="Da de alta a un alumno o personal nuevo; solo nombre y matrícula son obligatorios."
        />

        <Tarjeta className="p-6">
          <form onSubmit={handleRegistrar}>
            <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
              {/* Nombre: ancho completo */}
              <label className="block sm:col-span-2">
                <Etiqueta>Nombre completo *</Etiqueta>
                <Entrada
                  type="text"
                  placeholder="Ej. Juan Pérez García"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                />
              </label>

              {/* Matrícula + fecha de nacimiento en la misma fila */}
              <label className="block">
                <Etiqueta>Matrícula *</Etiqueta>
                <EntradaConPrefijo
                  prefijo="UP"
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="240231"
                  value={matriculaNum}
                  onChange={(e) => setMatriculaNum(e.target.value.replace(/\D/g, ''))}
                />
              </label>
              <label className="block">
                <Etiqueta>Fecha de nacimiento</Etiqueta>
                <Entrada
                  type="date"
                  value={fechaNacimiento}
                  onChange={(e) => setFechaNacimiento(e.target.value)}
                />
              </label>

              {/* Correo + teléfono en la misma fila */}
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
                <Etiqueta>Teléfono</Etiqueta>
                <Entrada
                  type="tel"
                  placeholder="10 dígitos"
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value)}
                />
              </label>

              {/* Alergias y crónicas lado a lado, con toggle Sí/No */}
              <div>
                <Etiqueta>¿Tiene alergias?</Etiqueta>
                <ToggleSiNo
                  valor={tieneAlergias}
                  alCambiar={(v) => { setTieneAlergias(v); if (!v) setAlergias(''); }}
                />
                {tieneAlergias && (
                  <div className="mt-2">
                    <ComboMultiple
                      opciones={ALERGIAS_COMUNES}
                      value={alergias}
                      onChange={setAlergias}
                      placeholder="Buscar o escribir alergia…"
                    />
                  </div>
                )}
              </div>
              <div>
                <Etiqueta>¿Tiene enfermedades crónicas?</Etiqueta>
                <ToggleSiNo
                  valor={tieneCronicas}
                  alCambiar={(v) => { setTieneCronicas(v); if (!v) setEnfermedadesCronicas(''); }}
                />
                {tieneCronicas && (
                  <div className="mt-2">
                    <ComboMultiple
                      opciones={ENFERMEDADES_CRONICAS_COMUNES}
                      value={enfermedadesCronicas}
                      onChange={setEnfermedadesCronicas}
                      placeholder="Buscar o escribir enfermedad…"
                    />
                  </div>
                )}
              </div>
            </div>

            {mensajeError && (
              <p className="mt-4 text-sm font-medium text-red-600">{mensajeError}</p>
            )}

            <div className="mt-6 flex justify-end border-t border-marino-100 pt-5">
              <Boton type="submit" disabled={cargando}>
                <UserPlus size={16} strokeWidth={2.25} />
                {cargando ? 'Guardando…' : 'Registrar paciente'}
              </Boton>
            </div>
          </form>
        </Tarjeta>

        {/* Patrón formulario + lista: los últimos dados de alta */}
        {recientes.length > 0 && (
          <Tarjeta className="mt-6">
            <header className="border-b border-marino-100 px-5 py-4">
              <h2 className="text-[15px] font-semibold tracking-tight text-marino-800">
                Registrados recientemente
              </h2>
            </header>
            <ul className="divide-y divide-marino-50">
              {recientes.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/expediente/${p.id}`)}
                    className="flex w-full items-center gap-4 px-5 py-3 text-left transition-colors hover:bg-marino-50"
                  >
                    <CirculoIniciales nombre={p.nombre} tamano="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-marino-900">
                        {p.nombre}
                      </span>
                      <span className="block text-sm text-marino-500">{p.matricula}</span>
                    </span>
                    <ArrowRight size={16} className="shrink-0 text-marino-300" />
                  </button>
                </li>
              ))}
            </ul>
          </Tarjeta>
        )}
      </ContenedorPagina>
    </Layout>
  );
}
