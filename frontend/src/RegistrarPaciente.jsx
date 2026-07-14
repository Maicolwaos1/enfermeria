import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { apiFetch } from './api';
import Layout from './Layout';

// Clases compartidas de los campos (mismo look en todo el formulario)
const claseInput =
  'w-full rounded-lg border-marino-200 text-sm focus:border-salud-500 focus:ring-salud-500';
const claseEtiqueta =
  'mb-1 block text-xs font-semibold uppercase tracking-wide text-marino-500';

export default function RegistrarPaciente() {
  const navigate = useNavigate();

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

  // Grupo de radios Sí/No reutilizado por las dos preguntas
  const RadiosSiNo = ({ nombreGrupo, valor, alCambiar }) => (
    <div className="mt-1.5 flex gap-5">
      <label className="flex cursor-pointer items-center gap-2 text-sm text-marino-700">
        <input
          type="radio"
          name={nombreGrupo}
          checked={valor === true}
          onChange={() => alCambiar(true)}
          className="border-marino-300 text-salud-600 focus:ring-salud-500"
        />
        Sí
      </label>
      <label className="flex cursor-pointer items-center gap-2 text-sm text-marino-700">
        <input
          type="radio"
          name={nombreGrupo}
          checked={valor === false}
          onChange={() => alCambiar(false)}
          className="border-marino-300 text-salud-600 focus:ring-salud-500"
        />
        No
      </label>
    </div>
  );

  return (
    <Layout>
      {/* Encabezado de página */}
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-marino-900">
          Registrar Paciente
        </h1>
        <p className="mt-0.5 text-sm text-marino-500">
          Da de alta a un alumno o personal nuevo; solo nombre y matrícula son obligatorios.
        </p>
      </header>

      <form
        onSubmit={handleRegistrar}
        className="max-w-3xl rounded-xl border border-marino-100 bg-white p-6 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
          {/* Nombre: ancho completo */}
          <label className="block sm:col-span-2">
            <span className={claseEtiqueta}>Nombre completo *</span>
            <input
              type="text"
              className={claseInput}
              placeholder="Ej. Juan Pérez García"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
            />
          </label>

          {/* Matrícula + fecha de nacimiento en la misma fila */}
          <label className="block">
            <span className={claseEtiqueta}>Matrícula *</span>
            <div className="flex items-center overflow-hidden rounded-lg border border-marino-200 bg-white focus-within:border-salud-500 focus-within:ring-1 focus-within:ring-salud-500">
              <span className="pl-3 text-sm font-semibold text-marino-400">UP</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                placeholder="240231"
                value={matriculaNum}
                onChange={(e) => setMatriculaNum(e.target.value.replace(/\D/g, ''))}
                className="w-full border-0 bg-transparent px-2 py-2 text-sm focus:ring-0"
              />
            </div>
          </label>
          <label className="block">
            <span className={claseEtiqueta}>Fecha de nacimiento</span>
            <input
              type="date"
              className={claseInput}
              value={fechaNacimiento}
              onChange={(e) => setFechaNacimiento(e.target.value)}
            />
          </label>

          {/* Correo + teléfono en la misma fila */}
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
            <span className={claseEtiqueta}>Teléfono</span>
            <input
              type="tel"
              className={claseInput}
              placeholder="10 dígitos"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
            />
          </label>

          {/* Alergias y crónicas lado a lado */}
          <div>
            <span className={claseEtiqueta}>¿Tiene alergias?</span>
            <RadiosSiNo
              nombreGrupo="alergias"
              valor={tieneAlergias}
              alCambiar={(v) => { setTieneAlergias(v); if (!v) setAlergias(''); }}
            />
            {tieneAlergias && (
              <textarea
                className={`${claseInput} mt-2 resize-y`}
                rows={2}
                placeholder="¿Cuáles? (ej. penicilina, nueces)"
                value={alergias}
                onChange={(e) => setAlergias(e.target.value)}
              />
            )}
          </div>
          <div>
            <span className={claseEtiqueta}>¿Tiene enfermedades crónicas?</span>
            <RadiosSiNo
              nombreGrupo="cronicas"
              valor={tieneCronicas}
              alCambiar={(v) => { setTieneCronicas(v); if (!v) setEnfermedadesCronicas(''); }}
            />
            {tieneCronicas && (
              <textarea
                className={`${claseInput} mt-2 resize-y`}
                rows={2}
                placeholder="¿Cuáles? (ej. asma, diabetes)"
                value={enfermedadesCronicas}
                onChange={(e) => setEnfermedadesCronicas(e.target.value)}
              />
            )}
          </div>
        </div>

        {mensajeError && (
          <p className="mt-4 text-sm font-medium text-red-600">{mensajeError}</p>
        )}

        <div className="mt-6 flex justify-end border-t border-marino-100 pt-5">
          <button
            type="submit"
            disabled={cargando}
            className="flex items-center gap-2 rounded-lg bg-salud-600 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-salud-700 disabled:opacity-60"
          >
            <UserPlus size={16} strokeWidth={2.25} />
            {cargando ? 'Guardando…' : 'Registrar paciente'}
          </button>
        </div>
      </form>
    </Layout>
  );
}
