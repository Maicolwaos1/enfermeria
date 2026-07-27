import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { TriangleAlert, Stethoscope, Clock, Pencil, Plus, Pill, Trash2, ClipboardList } from 'lucide-react';
import { apiFetch } from './api';
import Layout from './Layout';
import {
  Tarjeta, Etiqueta, Entrada, Area, Selector, Boton, CirculoIniciales,
  ModalConfirmacion, ComboMultiple, ComboSimple, Insignia, Alerta, EstadoVacio, Esqueleto,
} from './ui';
import { ALERGIAS_COMUNES, ENFERMEDADES_CRONICAS_COMUNES, MOTIVOS_COMUNES } from './catalogos';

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
  return new Intl.DateTimeFormat('es-MX', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(fecha);
}

// Renglón etiqueta / valor de los datos generales
function Dato({ etiqueta, valor, esDato = false }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
      <span className="shrink-0 font-titulo text-[11px] font-semibold uppercase tracking-[0.08em] text-tinta-500">
        {etiqueta}
      </span>
      <span className={`text-right text-sm text-tinta-800 ${esDato ? 'dato' : ''}`}>{valor}</span>
    </div>
  );
}

export default function Expediente() {
  const { id } = useParams();      // el id del paciente viene en la URL
  const navigate = useNavigate();
  // Eliminar pacientes es exclusivo de administradores (el backend lo re-verifica)
  const esAdmin = localStorage.getItem('rolEnfermera') === 'admin';

  const [paciente, setPaciente] = useState(null);
  const [consultas, setConsultas] = useState([]);
  const [mensajeError, setMensajeError] = useState('');
  const [cargando, setCargando] = useState(true);

  // Estado de la edición de alergias (Sprint 4, endpoint PATCH)
  const [editando, setEditando] = useState(false);
  const [alergias, setAlergias] = useState('');
  const [enfermedadesCronicas, setEnfermedadesCronicas] = useState('');
  const [guardando, setGuardando] = useState(false);

  // Eliminación del paciente (zona de riesgo, solo admin)
  const [modalEliminar, setModalEliminar] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [errorEliminar, setErrorEliminar] = useState('');

  // Edición inline de la fecha de nacimiento
  const [editandoFecha, setEditandoFecha] = useState(false);
  const [fechaEditada, setFechaEditada] = useState('');
  const [guardandoFecha, setGuardandoFecha] = useState(false);
  const [errorFecha, setErrorFecha] = useState('');

  // Estado de la consulta (Sprint 5)
  const [iniciando, setIniciando] = useState(false);
  const [cerrando, setCerrando] = useState(false);
  // Motivo de la visita: se captura al abrir y es lo que se ve en el tablero
  const [motivo, setMotivo] = useState('');
  const [diagnostico, setDiagnostico] = useState('');
  const [notas, setNotas] = useState('');
  const [errorConsulta, setErrorConsulta] = useState('');
  // Medicamento recetado: se elige del inventario y se descuenta del stock
  const [medicamentos, setMedicamentos] = useState([]);
  const [idMedicamento, setIdMedicamento] = useState('');
  const [cantidadRecetada, setCantidadRecetada] = useState('1');
  const [avisoStock, setAvisoStock] = useState('');

  // La consulta "en curso" es la que todavía no tiene hora de salida
  const consultaAbierta = consultas.find((c) => !c.hora_salida);
  const tieneAlertas = Boolean(paciente?.alergias || paciente?.enfermedades_cronicas);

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

  // Inventario disponible para recetar al cerrar una consulta
  useEffect(() => {
    const cargarMedicamentos = async () => {
      try {
        const respuesta = await apiFetch('/api/medicamentos');
        const datos = await respuesta.json();
        if (respuesta.ok) setMedicamentos(datos);
      } catch (error) {
        // Si falla, el desplegable queda vacío pero la consulta se puede cerrar
      }
    };
    cargarMedicamentos();
  }, []);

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
        setMensajeError(datos.mensaje || 'No se pudieron guardar las alertas médicas');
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

  // --- Eliminar paciente (soft-delete en el backend) ---
  const eliminarPaciente = async () => {
    setEliminando(true);
    try {
      const respuesta = await apiFetch(`/api/pacientes/${id}`, { method: 'DELETE' });
      const datos = await respuesta.json();

      if (!respuesta.ok) {
        setErrorEliminar(datos.mensaje || 'No se pudo eliminar el paciente');
        setModalEliminar(false);
        return;
      }

      // Eliminado: fuera de la sesión de "recientes" y de vuelta a Buscar
      try {
        const recientes = JSON.parse(sessionStorage.getItem('pacientesRecientes')) || [];
        sessionStorage.setItem(
          'pacientesRecientes',
          JSON.stringify(recientes.filter((p) => p.id !== Number(id)))
        );
      } catch (error) { /* no es crítico */ }
      navigate('/buscar');
    } catch (error) {
      setErrorEliminar('No se pudo conectar con el servidor');
      setModalEliminar(false);
    } finally {
      setEliminando(false);
    }
  };

  // --- Editar fecha de nacimiento (inline, sin modal) ---
  const abrirEdicionFecha = () => {
    setErrorFecha('');
    setFechaEditada(String(paciente.fecha_nacimiento || '').slice(0, 10));
    setEditandoFecha(true);
  };

  const guardarFecha = async () => {
    if (!fechaEditada) {
      setErrorFecha('Selecciona una fecha');
      return;
    }
    setGuardandoFecha(true);
    try {
      const respuesta = await apiFetch(`/api/pacientes/${id}/fecha-nacimiento`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fecha_nacimiento: fechaEditada }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        setErrorFecha(datos.mensaje || 'No se pudo actualizar la fecha');
        return;
      }

      // Reflejar el cambio en pantalla sin recargar
      setPaciente({ ...paciente, fecha_nacimiento: fechaEditada });
      setEditandoFecha(false);
    } catch (error) {
      setErrorFecha('No se pudo conectar con el servidor');
    } finally {
      setGuardandoFecha(false);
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
        body: JSON.stringify({ id_paciente: Number(id), motivo }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        setErrorConsulta(datos.mensaje || 'No se pudo iniciar la consulta');
        return;
      }

      // Limpiamos el formulario y recargamos el expediente para ver la consulta
      setDiagnostico('');
      setNotas('');
      setMotivo('');
      setIdMedicamento('');
      setCantidadRecetada('1');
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
      setErrorConsulta('Falta el diagnóstico: es lo que queda en el expediente');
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
          // Si se eligió un medicamento del inventario, el backend descuenta el stock
          id_medicamento: idMedicamento ? Number(idMedicamento) : null,
          cantidad_recetada: idMedicamento ? Number(cantidadRecetada) : null,
        }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        setErrorConsulta(datos.mensaje || 'No se pudo cerrar la consulta');
        return;
      }

      // Aviso de stock (agotado / insuficiente) si el backend lo devolvió
      setAvisoStock(datos.aviso || '');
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
        <Tarjeta className="max-w-3xl">
          <Esqueleto filas={5} />
        </Tarjeta>
      </Layout>
    );
  }

  if (mensajeError && !paciente) {
    return (
      <Layout>
        <div className="max-w-md">
          <Alerta tono="urgente" Icono={TriangleAlert} titulo="No se pudo abrir el expediente">
            {mensajeError}
          </Alerta>
          <Boton className="mt-4" onClick={() => navigate('/buscar')}>
            Volver a buscar
          </Boton>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      {/* Encabezado: identidad del paciente, alineado con las tarjetas */}
      <header className="mb-6 flex items-center gap-4">
        <CirculoIniciales nombre={paciente.nombre} tono="tintaFuerte" />
        <div className="min-w-0">
          <h1 className="truncate font-titulo text-xl font-semibold tracking-tight text-tinta-900">
            {paciente.nombre}
          </h1>
          <p className="text-sm text-tinta-500">
            <span className="dato">{paciente.matricula}</span>
            {' · Nacimiento: '}
            <span className="dato">{formatearFecha(paciente.fecha_nacimiento)}</span>
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Columna izquierda: datos y alertas médicas */}
        <div className="space-y-6">
          <Tarjeta className="p-5">
            <h2 className="mb-2 font-titulo text-base font-semibold tracking-tight text-tinta-900">
              Datos generales
            </h2>
            <div className="divide-y divide-tinta-100">
              <Dato etiqueta="Matrícula" valor={paciente.matricula} esDato />

              {/* Nacimiento: editable inline (lápiz -> input date + guardar/cancelar) */}
              <div className="py-1.5">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="shrink-0 font-titulo text-[11px] font-semibold uppercase tracking-[0.08em] text-tinta-500">
                    Nacimiento
                  </span>
                  {!editandoFecha && (
                    <span className="flex items-center gap-2">
                      <span className="dato text-sm text-tinta-800">
                        {formatearFecha(paciente.fecha_nacimiento)}
                      </span>
                      <button
                        type="button"
                        onClick={abrirEdicionFecha}
                        aria-label="Editar fecha de nacimiento"
                        className="rounded-control text-tinta-400 transition-colors duration-150 hover:text-eucalipto-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eucalipto-500 focus-visible:ring-offset-2 focus-visible:ring-offset-papel"
                      >
                        <Pencil size={13} strokeWidth={2} />
                      </button>
                    </span>
                  )}
                </div>
                {editandoFecha && (
                  <div className="mt-2 flex items-center gap-2">
                    <Entrada
                      type="date"
                      className="dato"
                      value={fechaEditada}
                      onChange={(e) => setFechaEditada(e.target.value)}
                    />
                    <Boton tamano="sm" onClick={guardarFecha} disabled={guardandoFecha}>
                      {guardandoFecha ? '…' : 'Guardar'}
                    </Boton>
                    <Boton tamano="sm" variante="suave" onClick={() => setEditandoFecha(false)}>
                      Cancelar
                    </Boton>
                  </div>
                )}
                {errorFecha && (
                  <p className="mt-1 text-sm text-urgente-600">{errorFecha}</p>
                )}
              </div>

              <Dato etiqueta="Correo" valor={paciente.correo || 'No registrado'} />
              <Dato
                etiqueta="Teléfono"
                valor={paciente.telefono || 'No registrado'}
                esDato={Boolean(paciente.telefono)}
              />
            </div>
          </Tarjeta>

          {/* Alertas médicas: aquí sí manda el rojo (urgente) */}
          <div
            className={`rounded-panel border p-5 ${
              tieneAlertas ? 'border-urgente-200 bg-urgente-50' : 'border-tinta-200 bg-hoja'
            }`}
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2
                className={`flex items-center gap-2 font-titulo text-base font-semibold tracking-tight ${
                  tieneAlertas ? 'text-urgente-800' : 'text-tinta-900'
                }`}
              >
                <TriangleAlert size={17} strokeWidth={2} />
                Alertas médicas
              </h2>
              {!editando && (
                <Boton tamano="sm" variante="contorno" onClick={abrirEdicion}>
                  <Pencil size={12} strokeWidth={2} /> Editar
                </Boton>
              )}
            </div>

            {editando ? (
              <div className="space-y-3">
                <div className="block">
                  <Etiqueta>Alergias</Etiqueta>
                  <ComboMultiple
                    opciones={ALERGIAS_COMUNES}
                    value={alergias}
                    onChange={setAlergias}
                    placeholder="Buscar o escribir alergia…"
                  />
                </div>
                <div className="block">
                  <Etiqueta>Enfermedades crónicas</Etiqueta>
                  <ComboMultiple
                    opciones={ENFERMEDADES_CRONICAS_COMUNES}
                    value={enfermedadesCronicas}
                    onChange={setEnfermedadesCronicas}
                    placeholder="Buscar o escribir enfermedad…"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Boton variante="suave" onClick={() => setEditando(false)}>
                    Cancelar
                  </Boton>
                  <Boton onClick={guardarAlergias} disabled={guardando}>
                    {guardando ? 'Guardando…' : 'Guardar'}
                  </Boton>
                </div>
                {mensajeError && (
                  <p className="text-sm font-medium text-urgente-600">{mensajeError}</p>
                )}
              </div>
            ) : tieneAlertas ? (
              <div className="space-y-1.5 text-sm text-urgente-800">
                {paciente.alergias && (
                  <p>
                    <span className="font-medium">Alergias:</span> {paciente.alergias}
                  </p>
                )}
                {paciente.enfermedades_cronicas && (
                  <p>
                    <span className="font-medium">Enfermedades crónicas:</span>{' '}
                    {paciente.enfermedades_cronicas}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-tinta-500">
                Sin alergias ni enfermedades crónicas registradas.
              </p>
            )}
          </div>
        </div>

        {/* Columna derecha: consulta actual + historial */}
        <div className="space-y-6 xl:col-span-2">
          {/* Aviso de stock tras recetar (agotado / insuficiente) */}
          {avisoStock && (
            <Alerta tono="aviso" Icono={TriangleAlert}>
              {avisoStock}
            </Alerta>
          )}

          {/* Consulta (Sprint 5): iniciar o atender/cerrar la que está en curso */}
          <Tarjeta className="p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-titulo text-base font-semibold tracking-tight text-tinta-900">
                Consulta
              </h2>
              {consultaAbierta && (
                <Insignia tono="aviso">
                  <Clock size={13} strokeWidth={2.5} />
                  En curso desde{' '}
                  <span className="dato normal-case">
                    {formatearFechaHora(consultaAbierta.hora_entrada)}
                  </span>
                </Insignia>
              )}
            </div>

            {consultaAbierta ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <Etiqueta>Diagnóstico *</Etiqueta>
                  <Area
                    rows={2}
                    placeholder="Ej. cefalea leve, se administra paracetamol"
                    value={diagnostico}
                    onChange={(e) => setDiagnostico(e.target.value)}
                  />
                </label>
                <label className="block">
                  <Etiqueta>Notas (opcional)</Etiqueta>
                  <Area
                    rows={2}
                    placeholder="Observaciones de la atención"
                    value={notas}
                    onChange={(e) => setNotas(e.target.value)}
                  />
                </label>
                <label className="block">
                  <Etiqueta>Medicamento recetado (opcional)</Etiqueta>
                  <Selector
                    value={idMedicamento}
                    onChange={(e) => setIdMedicamento(e.target.value)}
                  >
                    <option value="">Ninguno</option>
                    {medicamentos.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.nombre} — {m.cantidad} {m.unidad}
                      </option>
                    ))}
                  </Selector>
                </label>
                {idMedicamento && (
                  <label className="block">
                    <Etiqueta>Cantidad a descontar</Etiqueta>
                    <Entrada
                      type="text"
                      inputMode="numeric"
                      className="dato"
                      placeholder="1"
                      value={cantidadRecetada}
                      onChange={(e) => setCantidadRecetada(e.target.value.replace(/\D/g, ''))}
                    />
                  </label>
                )}
                <div className="flex items-end justify-end sm:col-span-2">
                  <Boton onClick={cerrarConsulta} disabled={cerrando}>
                    {cerrando ? 'Cerrando…' : 'Cerrar consulta'}
                  </Boton>
                </div>
              </div>
            ) : (
              <EstadoVacio
                Icono={Stethoscope}
                titulo="Sin consulta en curso"
                descripcion={`Anota por qué viene ${paciente.nombre.split(' ')[0]} y registra su entrada: aparecerá en el tablero de la pantalla de inicio.`}
                accion={
                  <div className="flex flex-wrap items-end justify-center gap-2">
                    <div className="w-64 text-left">
                      <Etiqueta>Motivo de la visita</Etiqueta>
                      <ComboSimple
                        opciones={MOTIVOS_COMUNES}
                        value={motivo}
                        onChange={setMotivo}
                        placeholder="Ej. dolor de cabeza"
                      />
                    </div>
                    <Boton onClick={iniciarConsulta} disabled={iniciando}>
                      <Plus size={16} strokeWidth={2} />
                      {iniciando ? 'Iniciando…' : 'Iniciar consulta'}
                    </Boton>
                  </div>
                }
              />
            )}
            {errorConsulta && (
              <p className="mt-3 text-sm font-medium text-urgente-600">{errorConsulta}</p>
            )}
          </Tarjeta>

          {/* Historial como timeline vertical */}
          <Tarjeta className="p-5">
            <h2 className="mb-4 font-titulo text-base font-semibold tracking-tight text-tinta-900">
              Historial de consultas
            </h2>

            {consultas.length === 0 ? (
              <EstadoVacio
                Icono={ClipboardList}
                titulo="Sin consultas registradas"
                descripcion="Aquí aparecerá cada visita a la enfermería con su diagnóstico y lo que se administró."
              />
            ) : (
              <ol className="relative ml-4 border-l border-tinta-200">
                {consultas.map((c) => {
                  const cerrada = Boolean(c.hora_salida);
                  return (
                    <li key={c.id} className="relative pb-6 pl-8 last:pb-1">
                      {/* Ícono del evento sobre la línea */}
                      <span
                        className={`absolute -left-4 top-0 flex h-8 w-8 items-center justify-center rounded-full ring-4 ring-hoja ${
                          cerrada ? 'bg-eucalipto-50 text-eucalipto-700' : 'bg-aviso-50 text-aviso-600'
                        }`}
                      >
                        {cerrada ? (
                          <Stethoscope size={14} strokeWidth={2} />
                        ) : (
                          <Clock size={14} strokeWidth={2} />
                        )}
                      </span>

                      {/* Fecha destacada */}
                      <p className="dato text-sm text-tinta-500">
                        {formatearFechaHora(c.hora_entrada)}
                        {!cerrada && <span className="ml-2 font-sans text-aviso-800">· En curso</span>}
                      </p>

                      {/* Diagnóstico como texto principal; el motivo, debajo */}
                      <p className="mt-0.5 text-sm font-medium text-tinta-900">
                        {c.diagnostico ||
                          (cerrada ? 'Sin diagnóstico capturado' : 'Consulta en atención')}
                      </p>
                      {c.motivo && (
                        <p className="text-sm text-tinta-500">Motivo: {c.motivo}</p>
                      )}

                      {/* Medicamento como badge */}
                      {c.medicamento_recetado && (
                        <Insignia tono="activo" className="mt-1.5">
                          <Pill size={11} strokeWidth={2.5} />
                          {c.medicamento_recetado}
                        </Insignia>
                      )}

                      {c.notas && <p className="mt-1 text-sm text-tinta-500">{c.notas}</p>}
                    </li>
                  );
                })}
              </ol>
            )}
          </Tarjeta>
        </div>
      </div>

      {/* Zona de riesgo: eliminar el expediente (solo administradores) */}
      {esAdmin && (
        <div className="mt-6 rounded-panel border border-urgente-200 bg-hoja p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-titulo text-base font-semibold tracking-tight text-urgente-800">
                Zona de riesgo
              </h2>
              <p className="mt-0.5 text-sm text-tinta-600">
                El expediente y su historial dejarán de estar disponibles en el sistema.
              </p>
            </div>
            <Boton variante="peligro" onClick={() => setModalEliminar(true)}>
              <Trash2 size={15} strokeWidth={2} />
              Eliminar paciente
            </Boton>
          </div>
          {errorEliminar && (
            <p className="mt-3 text-sm font-medium text-urgente-600">{errorEliminar}</p>
          )}
        </div>
      )}

      <ModalConfirmacion
        abierto={modalEliminar}
        titulo={`¿Eliminar el expediente de ${paciente.nombre}?`}
        descripcion="Dejará de aparecer en búsquedas, listas y en el tablero, junto con sus alertas médicas y su historial. El expediente quedará archivado y puede recuperarse contactando al administrador del sistema."
        cargando={eliminando}
        onConfirmar={eliminarPaciente}
        onCancelar={() => setModalEliminar(false)}
      />
    </Layout>
  );
}
