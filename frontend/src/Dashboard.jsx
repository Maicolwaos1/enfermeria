import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Users, Stethoscope, TriangleAlert, PillBottle, Search, ClipboardList, ArrowRight,
} from 'lucide-react';
import { apiFetch } from './api';
import Layout from './Layout';
import { TarjetaMetrica, Tarjeta, Boton, EntradaConPrefijo } from './ui';

// "14/07/2026 09:35" a partir del datetime que guarda MySQL
function formatearFechaHora(valor) {
  if (!valor) return '';
  const fecha = new Date(valor);
  if (isNaN(fecha)) return String(valor);
  return new Intl.DateTimeFormat('es-MX', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(fecha);
}

// "Domingo, 26 de julio": solo la primera letra en mayúscula, sin tocar
// las preposiciones (un capitalize de CSS rompía el "de").
function fechaDeHoy() {
  const texto = new Intl.DateTimeFormat('es-MX', {
    weekday: 'long', day: 'numeric', month: 'long',
  }).format(new Date());
  return texto.charAt(0).toUpperCase() + texto.slice(1);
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
          setMensajeError(datos.mensaje || 'No se pudo cargar el resumen del día');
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
        setErrorBusqueda(datos.mensaje || `No hay expediente con la matrícula UP${matriculaNum}`);
        return;
      }
      navigate(`/expediente/${datos.id}`);
    } catch (error) {
      setErrorBusqueda('No se pudo conectar con el servidor');
    } finally {
      setBuscando(false);
    }
  };

  return (
    <Layout>
      {/* Encabezado + búsqueda rápida */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-titulo text-xl font-semibold tracking-tight text-tinta-900">
            Bienvenida, {nombre}
          </h1>
          <p className="mt-0.5 text-sm text-tinta-500">{fechaDeHoy()}</p>
        </div>

        <form onSubmit={buscarRapido} className="flex items-center gap-2">
          <div className="w-48">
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
        <p className="-mt-3 mb-4 text-right text-sm font-medium text-urgente-600">{errorBusqueda}</p>
      )}

      {mensajeError && (
        <div className="mb-6 rounded-panel border border-urgente-200 bg-urgente-50 px-4 py-3 text-sm text-urgente-800">
          {mensajeError}
        </div>
      )}

      {/* Aviso de stock bajo: aviso, no urgente (el rojo es para alergias) */}
      {resumen && resumen.stock_bajo > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-panel border border-aviso-200 bg-aviso-50 px-5 py-4">
          <TriangleAlert size={20} strokeWidth={2} className="shrink-0 text-aviso-600" />
          <p className="text-sm text-aviso-800">
            <span className="font-medium">
              {resumen.stock_bajo} medicamento{resumen.stock_bajo !== 1 && 's'} con stock bajo:
            </span>{' '}
            {resumen.medicamentos_bajos.map((m) => m.nombre).join(', ')}
            {resumen.stock_bajo > resumen.medicamentos_bajos.length && '…'}
          </p>
          <Link
            to="/inventario"
            className="ml-auto flex items-center gap-1 text-sm font-medium text-aviso-800 underline-offset-2 transition-colors duration-150 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eucalipto-500 focus-visible:ring-offset-2 focus-visible:ring-offset-papel"
          >
            Ir al inventario <ArrowRight size={15} strokeWidth={2} />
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
      <Tarjeta>
        <header className="flex items-center gap-2 border-b border-tinta-100 px-5 py-4">
          <ClipboardList size={18} strokeWidth={2} className="text-tinta-400" />
          <h2 className="font-titulo text-base font-semibold tracking-tight text-tinta-900">
            Actividad reciente
          </h2>
        </header>

        {!resumen || resumen.ultimas_consultas.length === 0 ? (
          <p className="px-5 py-6 text-sm text-tinta-500">Aún no hay consultas registradas.</p>
        ) : (
          <ul className="divide-y divide-tinta-100">
            {resumen.ultimas_consultas.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => navigate(`/expediente/${c.id_paciente}`)}
                  className="flex w-full items-center gap-4 px-5 py-3.5 text-left transition-colors duration-150 hover:bg-tinta-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-eucalipto-500"
                >
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                    c.hora_salida ? 'bg-eucalipto-50 text-eucalipto-700' : 'bg-aviso-50 text-aviso-600'
                  }`}>
                    <Stethoscope size={16} strokeWidth={2} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-tinta-900">
                      {c.paciente}
                    </span>
                    <span className="block truncate text-sm text-tinta-500">
                      {c.hora_salida ? (c.diagnostico || 'Sin diagnóstico') : 'Consulta en curso'}
                    </span>
                  </span>
                  <span className="dato shrink-0 text-sm text-tinta-500">
                    {formatearFechaHora(c.hora_entrada)}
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
