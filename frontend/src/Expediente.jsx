import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { TriangleAlert, Stethoscope, Clock, Pencil, Plus, Pill } from 'lucide-react';
import { apiFetch } from './api';
import Layout from './Layout';

const claseInput =
  'w-full rounded-lg border-marino-200 text-sm focus:border-salud-500 focus:ring-salud-500';
const claseEtiqueta =
  'mb-1 block text-xs font-semibold uppercase tracking-wide text-marino-500';

// "02/07/2026" para la fecha de nacimiento (sin la hora del ISO)
function formatearFecha(valor) {
  if (!valor) return 'No registrada';
  const soloFecha = String(valor).slice(0, 10);
  const [anio, mes, dia] = soloFecha.split('-');
  if (!anio || !mes || !dia) return valor;
  return `${dia}/${mes}/${anio}`;
}

// "02/07/2026 10:35" para las horas de las consultas
function formatearFechaHora(valor) {
  if (!valor) return '';
  const fecha = new Date(valor);
  if (isNaN(fecha)) return String(valor);
  return fecha.toLocaleString('es-MX', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

// Iniciales para el círculo del encabezado (ej. "Juan Pérez" -> "JP")
function iniciales(nombre) {
  return (nombre || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

// Renglón etiqueta / valor de los datos generales
function Dato({ etiqueta, valor }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
      <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-marino-400">
        {etiqueta}
      </span>
      <span className="text-right text-sm text-marino-800">{valor}</span>
    </div>
  );
}

export default function Expediente() {
  const { id } = useParams();      // el id del paciente viene en la URL
  const navigate = useNavigate();

  const [paciente, setPaciente] = useState(null);
  const [consultas, setConsultas] = useState([]);
  const [mensajeError, setMensajeError] = useState('');
  const [cargando, setCargando] = useState(true);

  // Estado de la edición de alergias (Sprint 4, endpoint PATCH)
  const [editando, setEditando] = useState(false);
  const [alergias, setAlergias] = useState('');
  const [enfermedadesCronicas, setEnfermedadesCronicas] = useState('');
  const [guardando, setGuardando] = useState(false);

  // Estado de la consulta (Sprint 5)
  const [iniciando, setIniciando] = useState(false);
  const [cerrando, setCerrando] = useState(false);
  const [diagnostico, setDiagnostico] = useState('');
  const [notas, setNotas] = useState('');
  const [medicamento, setMedicamento] = useState('');
  const [errorConsulta, setErrorConsulta] = useState('');

  // La consulta "en curso" es la que todavía no tiene hora de salida
  const consultaAbierta = consultas.find((c) => !c.hora_salida);

  const cargarExpediente = useCallback(async () => {
    try {
      const respuesta = await apiFetch(`/api/pacientes/${id}/expediente`);
      const datos = await respuesta.json();

      if (!respuesta.ok) {
        setMensajeError(datos.mensaje || 'No se pudo cargar el expediente');
        return;
      }

      setPaciente(datos.paciente);
      setConsultas(datos.consultas || []);
    } catch (error) {
      setMensajeError('No se pudo conectar con el servidor');
    } finally {
      setCargando(false);
    }
  }, [id]);

  useEffect(() => {
    cargarExpediente();
  }, [cargarExpediente]);

  // Abrir el formulario de edición con los valores actuales
  const abrirEdicion = () => {
    setAlergias(paciente.alergias || '');
    setEnfermedadesCronicas(paciente.enfermedades_cronicas || '');
    setEditando(true);
  };

  const guardarAlergias = async () => {
    setGuardando(true);
    try {
      const respuesta = await apiFetch(`/api/pacientes/${id}/alergias`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          alergias,
          enfermedades_cronicas: enfermedadesCronicas,
        }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        setMensajeError(datos.mensaje || 'No se pudieron guardar las alergias');
        return;
      }

      // Reflejar los cambios en pantalla sin recargar
      setPaciente({
        ...paciente,
        alergias,
        enfermedades_cronicas: enfermedadesCronicas,
      });
      setEditando(false);
    } catch (error) {
      setMensajeError('No se pudo conectar con el servidor');
    } finally {
      setGuardando(false);
    }
  };

  // --- Sprint 5: iniciar una consulta (la hora de entrada la pone el backend) ---
  const iniciarConsulta = async () => {
    setErrorConsulta('');
    setIniciando(true);
    try {
      const respuesta = await apiFetch('/api/consultas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id_paciente: Number(id) }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        setErrorConsulta(datos.mensaje || 'No se pudo iniciar la consulta');
        return;
      }

      // Limpiamos el formulario y recargamos el expediente para ver la consulta
      setDiagnostico('');
      setNotas('');
      setMedicamento('');
      await cargarExpediente();
    } catch (error) {
      setErrorConsulta('No se pudo conectar con el servidor');
    } finally {
      setIniciando(false);
    }
  };

  // --- Sprint 5: cerrar la consulta en curso con diagnóstico y notas ---
  const cerrarConsulta = async () => {
    if (!diagnostico.trim()) {
      setErrorConsulta('Escribe el diagnóstico antes de cerrar la consulta');
      return;
    }

    setErrorConsulta('');
    setCerrando(true);
    try {
      const respuesta = await apiFetch(`/api/consultas/${consultaAbierta.id}/cerrar`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          diagnostico,
          notas,
          medicamento_recetado: medicamento,
        }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        setErrorConsulta(datos.mensaje || 'No se pudo cerrar la consulta');
        return;
      }

      await cargarExpediente();
    } catch (error) {
      setErrorConsulta('No se pudo conectar con el servidor');
    } finally {
      setCerrando(false);
    }
  };

  if (cargando) {
    return (
      <Layout>
        <p className="text-sm text-marino-400">Cargando expediente…</p>
      </Layout>
    );
  }

  if (mensajeError && !paciente) {
    return (
      <Layout>
        <div className="max-w-md rounded-xl border border-red-200 bg-red-50 p-5">
          <p className="text-sm font-medium text-red-700">{mensajeError}</p>
          <button
            type="button"
            onClick={() => navigate('/buscar')}
            className="mt-4 rounded-lg bg-salud-600 px-4 py-2 text-sm font-medium text-white hover:bg-salud-700"
          >
            Volver a buscar
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      {/* Encabezado: identidad del paciente */}
      <header className="mb-6 flex items-center gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-marino-700 text-lg font-semibold text-white">
          {iniciales(paciente.nombre)}
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold tracking-tight text-marino-900">
            {paciente.nombre}
          </h1>
          <p className="text-sm text-marino-500">
            {paciente.matricula} · Nacimiento: {formatearFecha(paciente.fecha_nacimiento)}
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Columna izquierda: datos y alertas médicas */}
        <div className="space-y-6">
          <section className="rounded-xl border border-marino-100 bg-white p-5 shadow-sm">
            <h2 className="mb-2 text-[15px] font-semibold tracking-tight text-marino-800">
              Datos generales
            </h2>
            <div className="divide-y divide-marino-50">
              <Dato etiqueta="Matrícula" valor={paciente.matricula} />
              <Dato etiqueta="Nacimiento" valor={formatearFecha(paciente.fecha_nacimiento)} />
              <Dato etiqueta="Correo" valor={paciente.correo || 'No registrado'} />
              <Dato etiqueta="Teléfono" valor={paciente.telefono || 'No registrado'} />
            </div>
          </section>

          {/* Alertas médicas (rojo reservado justo para esto) */}
          <section
            className={`rounded-xl border p-5 shadow-sm ${
              paciente.alergias || paciente.enfermedades_cronicas
                ? 'border-red-200 bg-red-50'
                : 'border-marino-100 bg-white'
            }`}
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2
                className={`flex items-center gap-2 text-[15px] font-semibold tracking-tight ${
                  paciente.alergias || paciente.enfermedades_cronicas
                    ? 'text-red-700'
                    : 'text-marino-800'
                }`}
              >
                <TriangleAlert size={17} strokeWidth={2.25} />
                Alertas médicas
              </h2>
              {!editando && (
                <button
                  type="button"
                  onClick={abrirEdicion}
                  className="flex items-center gap-1 rounded-lg border border-marino-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-marino-600 hover:border-salud-500 hover:text-salud-700"
                >
                  <Pencil size={12} strokeWidth={2.25} /> Editar
                </button>
              )}
            </div>

            {editando ? (
              <div className="space-y-3">
                <label className="block">
                  <span className={claseEtiqueta}>Alergias</span>
                  <textarea
                    className={`${claseInput} resize-y`}
                    rows={2}
                    placeholder="Ej. penicilina, nueces"
                    value={alergias}
                    onChange={(e) => setAlergias(e.target.value)}
                  />
                </label>
                <label className="block">
                  <span className={claseEtiqueta}>Enfermedades crónicas</span>
                  <textarea
                    className={`${claseInput} resize-y`}
                    rows={2}
                    placeholder="Ej. asma, diabetes"
                    value={enfermedadesCronicas}
                    onChange={(e) => setEnfermedadesCronicas(e.target.value)}
                  />
                </label>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditando(false)}
                    className="rounded-lg bg-marino-100 px-3.5 py-2 text-sm font-medium text-marino-600 hover:bg-marino-200"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={guardarAlergias}
                    disabled={guardando}
                    className="rounded-lg bg-salud-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-salud-700 disabled:opacity-60"
                  >
                    {guardando ? 'Guardando…' : 'Guardar'}
                  </button>
                </div>
                {mensajeError && (
                  <p className="text-sm font-medium text-red-600">{mensajeError}</p>
                )}
              </div>
            ) : paciente.alergias || paciente.enfermedades_cronicas ? (
              <div className="space-y-1.5 text-sm text-red-800">
                {paciente.alergias && (
                  <p>
                    <span className="font-semibold">Alergias:</span> {paciente.alergias}
                  </p>
                )}
                {paciente.enfermedades_cronicas && (
                  <p>
                    <span className="font-semibold">Enfermedades crónicas:</span>{' '}
                    {paciente.enfermedades_cronicas}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-marino-400">
                Sin alergias ni enfermedades crónicas registradas.
              </p>
            )}
          </section>
        </div>

        {/* Columna derecha: consulta actual + historial */}
        <div className="space-y-6 xl:col-span-2">
          {/* Consulta (Sprint 5): iniciar o atender/cerrar la que está en curso */}
          <section className="rounded-xl border border-marino-100 bg-white p-5 shadow-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[15px] font-semibold tracking-tight text-marino-800">Consulta</h2>
              {consultaAbierta && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                  <Clock size={13} strokeWidth={2.5} />
                  En curso desde {formatearFechaHora(consultaAbierta.hora_entrada)}
                </span>
              )}
            </div>

            {consultaAbierta ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <span className={claseEtiqueta}>Diagnóstico *</span>
                  <textarea
                    className={`${claseInput} resize-y`}
                    rows={2}
                    placeholder="Ej. cefalea leve, se administra paracetamol"
                    value={diagnostico}
                    onChange={(e) => setDiagnostico(e.target.value)}
                  />
                </label>
                <label className="block">
                  <span className={claseEtiqueta}>Notas (opcional)</span>
                  <textarea
                    className={`${claseInput} resize-y`}
                    rows={2}
                    placeholder="Observaciones de la atención"
                    value={notas}
                    onChange={(e) => setNotas(e.target.value)}
                  />
                </label>
                <label className="block">
                  <span className={claseEtiqueta}>Medicamento recetado (opcional)</span>
                  <input
                    type="text"
                    className={claseInput}
                    placeholder="Ej. paracetamol 500 mg"
                    value={medicamento}
                    onChange={(e) => setMedicamento(e.target.value)}
                  />
                </label>
                <div className="flex items-end justify-end sm:col-span-2">
                  <button
                    type="button"
                    onClick={cerrarConsulta}
                    disabled={cerrando}
                    className="rounded-lg bg-salud-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-salud-700 disabled:opacity-60"
                  >
                    {cerrando ? 'Cerrando…' : 'Cerrar consulta'}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={iniciarConsulta}
                disabled={iniciando}
                className="flex items-center gap-1.5 rounded-lg bg-salud-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-salud-700 disabled:opacity-60"
              >
                <Plus size={16} strokeWidth={2.25} />
                {iniciando ? 'Iniciando…' : 'Iniciar consulta'}
              </button>
            )}
            {errorConsulta && (
              <p className="mt-3 text-sm font-medium text-red-600">{errorConsulta}</p>
            )}
          </section>

          {/* Historial como timeline vertical */}
          <section className="rounded-xl border border-marino-100 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-[15px] font-semibold tracking-tight text-marino-800">
              Historial de consultas
            </h2>

            {consultas.length === 0 ? (
              <p className="text-sm text-marino-400">Aún no hay consultas registradas.</p>
            ) : (
              <ol className="relative ml-4 border-l-2 border-marino-100">
                {consultas.map((c) => {
                  const cerrada = Boolean(c.hora_salida);
                  return (
                    <li key={c.id} className="relative pb-6 pl-8 last:pb-1">
                      {/* Ícono del evento sobre la línea */}
                      <span
                        className={`absolute -left-[17px] top-0 flex h-8 w-8 items-center justify-center rounded-full ring-4 ring-white ${
                          cerrada ? 'bg-salud-100 text-salud-700' : 'bg-amber-100 text-amber-600'
                        }`}
                      >
                        {cerrada ? (
                          <Stethoscope size={14} strokeWidth={2.25} />
                        ) : (
                          <Clock size={14} strokeWidth={2.25} />
                        )}
                      </span>

                      {/* Fecha destacada */}
                      <p className="text-xs font-semibold uppercase tracking-wide text-marino-400">
                        {formatearFechaHora(c.hora_entrada)}
                        {!cerrada && <span className="ml-2 text-amber-600">· En curso</span>}
                      </p>

                      {/* Diagnóstico como texto principal */}
                      <p className="mt-0.5 text-sm font-medium text-marino-900">
                        {c.diagnostico ||
                          (cerrada ? 'Sin diagnóstico capturado' : 'Consulta en atención')}
                      </p>

                      {/* Medicamento como badge */}
                      {c.medicamento_recetado && (
                        <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-salud-50 px-2.5 py-0.5 text-xs font-semibold text-salud-700">
                          <Pill size={11} strokeWidth={2.5} />
                          {c.medicamento_recetado}
                        </span>
                      )}

                      {c.notas && <p className="mt-1 text-sm text-marino-500">{c.notas}</p>}
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>
      </div>
    </Layout>
  );
}
