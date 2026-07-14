import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Users, Stethoscope, TriangleAlert, PillBottle, Search, ClipboardList, ArrowRight,
} from 'lucide-react';
import { apiFetch } from './api';
import Layout from './Layout';

// "14/07/2026 09:35" a partir del datetime que guarda MySQL
function formatearFechaHora(valor) {
  if (!valor) return '';
  const fecha = new Date(valor);
  if (isNaN(fecha)) return String(valor);
  return fecha.toLocaleString('es-MX', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

// Tarjeta de métrica del resumen (número grande + etiqueta)
function TarjetaMetrica({ Icono, etiqueta, valor, esAlerta = false }) {
  const activa = esAlerta && valor > 0; // rojo SOLO cuando hay algo que alertar
  return (
    <div className="flex items-center gap-4 rounded-xl border border-marino-100 bg-white p-5 shadow-sm">
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
          activa ? 'bg-red-50 text-red-600' : 'bg-salud-50 text-salud-700'
        }`}
      >
        <Icono size={21} strokeWidth={2} />
      </div>
      <div className="min-w-0">
        <p className={`text-3xl font-semibold tracking-tight ${activa ? 'text-red-600' : 'text-marino-900'}`}>
          {valor}
        </p>
        <p className="truncate text-sm text-marino-500">{etiqueta}</p>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const nombre = localStorage.getItem('nombreEnfermera') || '';

  const [resumen, setResumen] = useState(null);
  const [mensajeError, setMensajeError] = useState('');

  // Búsqueda rápida por matrícula (mismo endpoint de siempre)
  const [matriculaNum, setMatriculaNum] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [errorBusqueda, setErrorBusqueda] = useState('');

  useEffect(() => {
    const cargarResumen = async () => {
      try {
        const respuesta = await apiFetch('/api/dashboard/resumen');
        const datos = await respuesta.json();
        if (!respuesta.ok) {
          setMensajeError(datos.mensaje || 'No se pudo cargar el resumen');
          return;
        }
        setResumen(datos);
      } catch (error) {
        setMensajeError('No se pudo conectar con el servidor');
      }
    };
    cargarResumen();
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
        setErrorBusqueda(datos.mensaje || 'Paciente no encontrado');
        return;
      }
      navigate(`/expediente/${datos.id}`);
    } catch (error) {
      setErrorBusqueda('No se pudo conectar con el servidor');
    } finally {
      setBuscando(false);
    }
  };

  const hoy = new Date().toLocaleDateString('es-MX', {
    weekday: 'long', day: 'numeric', month: 'long',
  });

  return (
    <Layout>
      {/* Encabezado + búsqueda rápida */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-marino-900">
            Bienvenida, {nombre}
          </h1>
          <p className="mt-0.5 text-sm capitalize text-marino-500">{hoy}</p>
        </div>

        <form onSubmit={buscarRapido} className="flex items-center gap-2">
          <div className="flex items-center overflow-hidden rounded-lg border border-marino-200 bg-white focus-within:border-salud-500 focus-within:ring-2 focus-within:ring-salud-100">
            <span className="pl-3 text-sm font-semibold text-marino-400">UP</span>
            <input
              type="text"
              inputMode="numeric"
              maxLength={10}
              placeholder="Matrícula..."
              value={matriculaNum}
              onChange={(e2) => setMatriculaNum(e2.target.value.replace(/\D/g, ''))}
              className="w-36 border-0 bg-transparent px-2 py-2.5 text-sm focus:ring-0"
            />
          </div>
          <button
            type="submit"
            disabled={buscando}
            className="flex items-center gap-1.5 rounded-lg bg-salud-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-salud-700 disabled:opacity-60"
          >
            <Search size={16} strokeWidth={2.25} />
            Buscar
          </button>
        </form>
      </div>
      {errorBusqueda && (
        <p className="-mt-3 mb-4 text-right text-sm font-medium text-red-600">{errorBusqueda}</p>
      )}

      {mensajeError && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {mensajeError}
        </div>
      )}

      {/* Banner de alerta: solo aparece si hay medicamentos con stock bajo */}
      {resumen && resumen.stock_bajo > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-5 py-4">
          <TriangleAlert size={20} className="shrink-0 text-red-600" />
          <p className="text-sm text-red-800">
            <span className="font-semibold">
              {resumen.stock_bajo} medicamento{resumen.stock_bajo !== 1 && 's'} con stock bajo:
            </span>{' '}
            {resumen.medicamentos_bajos.map((m) => m.nombre).join(', ')}
            {resumen.stock_bajo > resumen.medicamentos_bajos.length && '…'}
          </p>
          <Link
            to="/inventario"
            className="ml-auto flex items-center gap-1 text-sm font-semibold text-red-700 hover:text-red-900"
          >
            Ir al inventario <ArrowRight size={15} />
          </Link>
        </div>
      )}

      {/* Métricas */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <TarjetaMetrica
          Icono={Users}
          etiqueta="Alumnos registrados"
          valor={resumen ? resumen.total_pacientes : '—'}
        />
        <TarjetaMetrica
          Icono={Stethoscope}
          etiqueta="Consultas de hoy"
          valor={resumen ? resumen.consultas_hoy : '—'}
        />
        <TarjetaMetrica
          Icono={TriangleAlert}
          etiqueta="Con alergias o crónicas"
          valor={resumen ? resumen.pacientes_con_alertas : '—'}
        />
        <TarjetaMetrica
          Icono={PillBottle}
          etiqueta="Medicamentos con stock bajo"
          valor={resumen ? resumen.stock_bajo : '—'}
          esAlerta
        />
      </div>

      {/* Actividad reciente */}
      <section className="rounded-xl border border-marino-100 bg-white shadow-sm">
        <header className="flex items-center gap-2 border-b border-marino-100 px-5 py-4">
          <ClipboardList size={18} className="text-marino-400" />
          <h2 className="text-[15px] font-semibold tracking-tight text-marino-800">
            Actividad reciente
          </h2>
        </header>

        {!resumen || resumen.ultimas_consultas.length === 0 ? (
          <p className="px-5 py-6 text-sm text-marino-400">
            Aún no hay consultas registradas.
          </p>
        ) : (
          <ul className="divide-y divide-marino-50">
            {resumen.ultimas_consultas.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => navigate(`/expediente/${c.id_paciente}`)}
                  className="flex w-full items-center gap-4 px-5 py-3.5 text-left transition-colors hover:bg-marino-50"
                >
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                    c.hora_salida ? 'bg-salud-50 text-salud-700' : 'bg-amber-50 text-amber-600'
                  }`}>
                    <Stethoscope size={16} strokeWidth={2} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-marino-900">
                      {c.paciente}
                    </span>
                    <span className="block truncate text-sm text-marino-500">
                      {c.hora_salida ? (c.diagnostico || 'Sin diagnóstico') : 'Consulta en curso'}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs text-marino-400">
                    {formatearFechaHora(c.hora_entrada)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Layout>
  );
}
