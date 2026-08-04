import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { TriangleAlert, Search, ArrowRight, DoorOpen, Pill, ClipboardCheck } from 'lucide-react';
import { apiFetch } from './api';
import Layout from './Layout';
import { Tarjeta, Boton, EntradaConPrefijo, Alerta, EstadoVacio, Insignia, Esqueleto } from './ui';

// "Domingo, 26 de julio": solo la primera letra en mayúscula, sin tocar
// las preposiciones (un capitalize de CSS rompía el "de").
function fechaDeHoy() {
  const texto = new Intl.DateTimeFormat('es-MX', {
    weekday: 'long', day: 'numeric', month: 'long',
  }).format(new Date());
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// Solo la hora, para "salió a las 10:35"
function soloHora(valor) {
  if (!valor) return '';
  return new Intl.DateTimeFormat('es-MX', { hour: '2-digit', minute: '2-digit' })
    .format(new Date(valor));
}

// Tiempo que lleva esperando: "8 min", "1 h 12 min"
function tiempoTranscurrido(desde) {
  const minutos = Math.max(0, Math.round((Date.now() - new Date(desde).getTime()) / 60000));
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return resto === 0 ? `${horas} h` : `${horas} h ${resto} min`;
}

export default function Dashboard() {
  const navigate = useNavigate();

  const [turno, setTurno] = useState(null);   // null = aún cargando
  const [resumen, setResumen] = useState(null);
  const [mensajeError, setMensajeError] = useState('');
  // Cambia cada 30 s solo para recalcular los minutos de espera
  const [, setTic] = useState(0);

  // Búsqueda rápida por matrícula (mismo endpoint de siempre)
  const [matriculaNum, setMatriculaNum] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [errorBusqueda, setErrorBusqueda] = useState('');

  useEffect(() => {
    const cargar = async () => {
      try {
        const [respTurno, respResumen] = await Promise.all([
          apiFetch('/api/turno'),
          apiFetch('/api/dashboard/resumen'),
        ]);
        const datosTurno = await respTurno.json();
        const datosResumen = await respResumen.json();

        if (!respTurno.ok || !respResumen.ok) {
          setMensajeError(datosTurno.mensaje || datosResumen.mensaje || 'No se pudo cargar la información del día');
          setTurno([]);
          return;
        }
        setTurno(datosTurno);
        setResumen(datosResumen);
      } catch {
        setMensajeError('No se pudo conectar con el servidor');
        setTurno([]);
      }
    };
    cargar();
  }, []);

  // El contador de espera se recalcula cada 30 s en el cliente
  useEffect(() => {
    const id = setInterval(() => setTic((t) => t + 1), 30000);
    return () => clearInterval(id);
  }, []);

  const buscarRapido = async (e) => {
    e.preventDefault();
    if (!matriculaNum) return;
    setErrorBusqueda('');
    setBuscando(true);
    try {
      const respuesta = await apiFetch(`/api/pacientes/UP${matriculaNum}`);
      const datos = await respuesta.json();
      if (!respuesta.ok) {
        setErrorBusqueda(datos.mensaje || `No hay expediente con la matrícula UP${matriculaNum}`);
        return;
      }
      navigate(`/expediente/${datos.id}`);
    } catch {
      setErrorBusqueda('No se pudo conectar con el servidor');
    } finally {
      setBuscando(false);
    }
  };

  const enEnfermeria = turno || [];
  const atendidos = resumen?.atendidos_hoy || [];

  return (
    <Layout>
      {/* Línea de utilidad: fecha y búsqueda rápida */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-tinta-500">{fechaDeHoy()}</p>
        <form onSubmit={buscarRapido} className="flex items-center gap-2">
          <div className="w-44">
            <EntradaConPrefijo
              prefijo="UP"
              type="text"
              inputMode="numeric"
              maxLength={10}
              placeholder="240231"
              value={matriculaNum}
              onChange={(e2) => setMatriculaNum(e2.target.value.replace(/\D/g, ''))}
            />
          </div>
          <Boton type="submit" disabled={buscando}>
            <Search size={16} strokeWidth={2} />
            Buscar
          </Boton>
        </form>
      </div>
      {errorBusqueda && (
        <p className="-mt-2 mb-4 text-right text-sm font-medium text-urgente-600">{errorBusqueda}</p>
      )}

      {mensajeError && (
        <Alerta tono="urgente" Icono={TriangleAlert} className="mb-4">
          {mensajeError}
        </Alerta>
      )}

      {/* ===== Tablero de turno: quién está en la enfermería ahorita ===== */}
      <Tarjeta>
        <header className="flex items-center justify-between gap-3 border-b border-tinta-100 px-5 py-3">
          <h1 className="font-titulo text-[11px] font-semibold uppercase tracking-[0.08em] text-tinta-500">
            En la enfermería
          </h1>
          <p className="text-sm text-tinta-600" aria-live="polite">
            <span className="dato">{enEnfermeria.length}</span>{' '}
            {enEnfermeria.length === 1 ? 'alumno' : 'alumnos'}
          </p>
        </header>

        {turno === null ? (
          <Esqueleto filas={2} />
        ) : enEnfermeria.length === 0 ? (
          <EstadoVacio
            Icono={DoorOpen}
            titulo="Nadie en la enfermería ahora"
            descripcion="Cuando llegue un alumno, busca su matrícula y registra su entrada: aparecerá aquí con el tiempo que lleva esperando."
            accion={
              <Boton onClick={() => navigate('/buscar')}>
                <Search size={16} strokeWidth={2} />
                Registrar visita
              </Boton>
            }
          />
        ) : (
          <ul className="divide-y divide-tinta-100">
            {enEnfermeria.map((v) => (
              <li key={v.id}>
                <button
                  type="button"
                  onClick={() => navigate(`/expediente/${v.id_paciente}`)}
                  className="flex w-full items-center gap-4 px-5 py-3.5 text-left transition-colors duration-150 hover:bg-tinta-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-eucalipto-500"
                >
                  {/* Punto de alerta: solo si tiene alergias o crónicas */}
                  <span className="flex w-2 shrink-0 justify-center">
                    {Boolean(v.tiene_alertas) && (
                      <span
                        className="h-2 w-2 rounded-full bg-urgente-600"
                        title="Tiene alergias o enfermedades crónicas registradas"
                      />
                    )}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline gap-x-3">
                      <span className="truncate text-sm font-medium text-tinta-900">{v.nombre}</span>
                      <span className="dato text-sm text-tinta-500">{v.matricula}</span>
                    </span>
                    <span className="block truncate text-sm text-tinta-600">
                      {v.motivo || 'Sin motivo capturado'}
                    </span>
                  </span>

                  {Boolean(v.tiene_alertas) && (
                    <Insignia tono="urgente" className="max-sm:hidden">
                      <TriangleAlert size={11} strokeWidth={2.5} /> Alertas
                    </Insignia>
                  )}

                  <span className="dato shrink-0 text-sm font-medium text-tinta-800">
                    {tiempoTranscurrido(v.hora_entrada)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>

      {/* Franja de cifras del día: una sola línea, sin tarjetas ni iconos */}
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-tinta-200 px-1 pt-3 text-sm text-tinta-600">
        <span>
          Visitas de hoy <span className="dato ml-1 font-medium text-tinta-900">{resumen ? resumen.consultas_hoy : '—'}</span>
        </span>
        <span className="hidden h-4 w-px bg-tinta-200 sm:block" />
        <Link
          to="/alertas-medicas"
          className="flex items-center gap-2 rounded-control underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eucalipto-500 focus-visible:ring-offset-2 focus-visible:ring-offset-papel"
        >
          Con alergias o crónicas
          <span className="dato font-medium text-tinta-900">
            {resumen ? resumen.pacientes_con_alertas : '—'}
          </span>
          <ArrowRight size={14} strokeWidth={2} className="text-tinta-400" />
        </Link>
        <span className="hidden h-4 w-px bg-tinta-200 sm:block" />
        <Link
          to="/inventario"
          className="flex items-center gap-2 rounded-control underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eucalipto-500 focus-visible:ring-offset-2 focus-visible:ring-offset-papel"
        >
          Medicamentos con stock bajo
          {resumen && resumen.stock_bajo > 0 ? (
            <Insignia tono="aviso">
              <span className="dato">{resumen.stock_bajo}</span>
            </Insignia>
          ) : (
            <span className="dato font-medium text-tinta-900">{resumen ? resumen.stock_bajo : '—'}</span>
          )}
          <ArrowRight size={14} strokeWidth={2} className="text-tinta-400" />
        </Link>
      </div>

      {/* ===== Quiénes ya pasaron hoy: cierra el ciclo del turno ===== */}
      <Tarjeta className="mt-4">
        <header className="flex items-center gap-2 border-b border-tinta-100 px-5 py-3">
          <ClipboardCheck size={16} strokeWidth={2} className="text-tinta-400" />
          <h2 className="font-titulo text-[11px] font-semibold uppercase tracking-[0.08em] text-tinta-500">
            Atendidos hoy
          </h2>
        </header>

        {atendidos.length === 0 ? (
          <p className="px-5 py-6 text-sm text-tinta-500">
            Todavía nadie ha terminado su consulta hoy.
          </p>
        ) : (
          <ul className="divide-y divide-tinta-100">
            {atendidos.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => navigate(`/expediente/${c.id_paciente}`)}
                  className="flex w-full items-center gap-4 px-5 py-3 text-left transition-colors duration-150 hover:bg-tinta-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-eucalipto-500"
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline gap-x-3">
                      <span className="truncate text-sm font-medium text-tinta-900">
                        {c.paciente}
                      </span>
                      <span className="dato text-sm text-tinta-500">{c.matricula}</span>
                    </span>
                    <span className="block truncate text-sm text-tinta-600">
                      {c.diagnostico || 'Sin diagnóstico capturado'}
                    </span>
                  </span>

                  {c.medicamento_recetado && (
                    <Insignia tono="activo" className="max-sm:hidden">
                      <Pill size={11} strokeWidth={2.5} />
                      {c.medicamento_recetado}
                    </Insignia>
                  )}

                  <span className="dato shrink-0 text-sm text-tinta-500">
                    {soloHora(c.hora_salida)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </Layout>
  );
}
