import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { TriangleAlert } from 'lucide-react';
import { apiFetch } from './api';
import Layout from './Layout';

// Muestra fecha y hora legibles (ej. "02/07/2026 10:35") en vez del ISO crudo
function formatearFechaHora(valor) {
  if (!valor) return '';
  const fecha = new Date(valor);
  if (isNaN(fecha)) return String(valor);
  return fecha.toLocaleString('es-MX', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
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
        <div className="login-card"><p>Cargando expediente...</p></div>
      </Layout>
    );
  }

  if (mensajeError && !paciente) {
    return (
      <Layout>
        <div className="login-card">
          <p className="error-text">{mensajeError}</p>
          <button className="login-button" type="button" onClick={() => navigate('/buscar')}>
            Volver a buscar
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="login-card" style={{ maxWidth: '500px' }}>
        <h2 className="login-title">Expediente del Paciente</h2>

        {/* Datos generales */}
        <div className="expediente-datos">
          <p><strong>Nombre:</strong> {paciente.nombre}</p>
          <p><strong>Matrícula:</strong> {paciente.matricula}</p>
          <p><strong>Fecha de nacimiento:</strong> {paciente.fecha_nacimiento || 'No registrada'}</p>
          <p><strong>Correo:</strong> {paciente.correo || 'No registrado'}</p>
          <p><strong>Teléfono:</strong> {paciente.telefono || 'No registrado'}</p>
        </div>

        {/* Alergias y enfermedades crónicas resaltadas en rojo (Sprint 4) */}
        {!editando && (paciente.alergias || paciente.enfermedades_cronicas) && (
          <div className="alerta-medica">
            <p className="alerta-medica-titulo">
              <TriangleAlert size={16} strokeWidth={2.25} />
              Alertas médicas
            </p>
            {paciente.alergias && (
              <p><strong>Alergias:</strong> {paciente.alergias}</p>
            )}
            {paciente.enfermedades_cronicas && (
              <p><strong>Enfermedades crónicas:</strong> {paciente.enfermedades_cronicas}</p>
            )}
          </div>
        )}

        {/* Si no hay alergias registradas y no estamos editando, lo indicamos */}
        {!editando && !paciente.alergias && !paciente.enfermedades_cronicas && (
          <p style={{ color: '#777', width: '100%', textAlign: 'left' }}>
            Sin alergias ni enfermedades crónicas registradas.
          </p>
        )}

        {/* Formulario de edición de alergias */}
        {editando ? (
          <div className="editar-alergias">
            <label className="campo-label">Alergias</label>
            <textarea
              className="login-input"
              style={{ height: '70px', paddingTop: '10px', resize: 'vertical' }}
              placeholder="Ej. penicilina, nueces"
              value={alergias}
              onChange={(e) => setAlergias(e.target.value)}
            />
            <label className="campo-label">Enfermedades crónicas</label>
            <textarea
              className="login-input"
              style={{ height: '70px', paddingTop: '10px', resize: 'vertical' }}
              placeholder="Ej. asma, diabetes"
              value={enfermedadesCronicas}
              onChange={(e) => setEnfermedadesCronicas(e.target.value)}
            />
            <button
              className="login-button"
              type="button"
              onClick={guardarAlergias}
              disabled={guardando}
            >
              {guardando ? 'Guardando...' : 'Guardar'}
            </button>
            <button
              className="login-button"
              type="button"
              onClick={() => setEditando(false)}
              style={{ backgroundColor: '#6c757d', marginTop: '10px' }}
            >
              Cancelar
            </button>
            {mensajeError && <p className="error-text">{mensajeError}</p>}
          </div>
        ) : (
          <button
            className="login-button"
            type="button"
            onClick={abrirEdicion}
            style={{ backgroundColor: '#d97706' }}
          >
            Editar alergias
          </button>
        )}

        {/* ===== Consulta (Sprint 5) ===== */}
        <h3 style={{ marginTop: '20px', alignSelf: 'flex-start' }}>Consulta</h3>

        {consultaAbierta ? (
          /* Hay una consulta en curso: formulario para atenderla y cerrarla */
          <div className="editar-alergias">
            <p style={{ width: '100%', textAlign: 'left', marginTop: 0 }}>
              En curso desde <strong>{formatearFechaHora(consultaAbierta.hora_entrada)}</strong>
            </p>

            <label className="campo-label">Diagnóstico *</label>
            <textarea
              className="login-input"
              style={{ height: '70px', paddingTop: '10px', resize: 'vertical' }}
              placeholder="Ej. cefalea leve, se administra paracetamol"
              value={diagnostico}
              onChange={(e) => setDiagnostico(e.target.value)}
            />

            <label className="campo-label">Notas (opcional)</label>
            <textarea
              className="login-input"
              style={{ height: '70px', paddingTop: '10px', resize: 'vertical' }}
              placeholder="Observaciones de la atención"
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
            />

            <label className="campo-label">Medicamento recetado (opcional)</label>
            <input
              className="login-input"
              type="text"
              placeholder="Ej. paracetamol 500 mg"
              value={medicamento}
              onChange={(e) => setMedicamento(e.target.value)}
            />

            <button
              className="login-button"
              type="button"
              onClick={cerrarConsulta}
              disabled={cerrando}
            >
              {cerrando ? 'Cerrando...' : 'Cerrar consulta'}
            </button>
            {errorConsulta && <p className="error-text">{errorConsulta}</p>}
          </div>
        ) : (
          /* Sin consulta en curso: botón para iniciar una */
          <>
            <button
              className="login-button"
              type="button"
              onClick={iniciarConsulta}
              disabled={iniciando}
              style={{ backgroundColor: '#1a8f3c' }}
            >
              {iniciando ? 'Iniciando...' : '+ Iniciar consulta'}
            </button>
            {errorConsulta && <p className="error-text">{errorConsulta}</p>}
          </>
        )}

        {/* Historial de consultas */}
        <h3 style={{ marginTop: '20px', alignSelf: 'flex-start' }}>Historial de consultas</h3>
        {consultas.length === 0 ? (
          <p style={{ color: '#777' }}>Aún no hay consultas registradas.</p>
        ) : (
          <ul className="lista-consultas">
            {consultas.map((c) => (
              <li key={c.id} style={{ marginBottom: '8px' }}>
                <strong>{formatearFechaHora(c.hora_entrada)}</strong>
                {' — '}
                {c.hora_salida ? (c.diagnostico || 'Sin diagnóstico') : 'En curso'}
                {c.medicamento_recetado && (
                  <span style={{ color: '#555' }}> · {c.medicamento_recetado}</span>
                )}
                {c.notas && (
                  <p style={{ margin: '2px 0 0', color: '#777', fontSize: '14px' }}>{c.notas}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Layout>
  );
}
