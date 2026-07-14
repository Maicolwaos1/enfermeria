import React, { useEffect, useState } from 'react';
import { PillBottle, TriangleAlert, Plus, X } from 'lucide-react';
import { apiFetch } from './api';
import Layout from './Layout';

// Tarjeta de métrica (mismo lenguaje visual que las del Inicio)
function TarjetaMetrica({ Icono, etiqueta, valor, esAlerta = false }) {
  const activa = esAlerta && valor > 0;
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

// Badge de estado del stock por fila
function BadgeEstado({ enStockBajo }) {
  return enStockBajo ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
      <TriangleAlert size={12} strokeWidth={2.5} /> Stock bajo
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full bg-salud-50 px-2.5 py-0.5 text-xs font-semibold text-salud-700">
      Stock ok
    </span>
  );
}

export default function Inventario() {
  const [medicamentos, setMedicamentos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mensajeError, setMensajeError] = useState('');

  // Formulario para agregar un medicamento nuevo (se muestra con el botón "+")
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [nombre, setNombre] = useState('');
  const [cantidad, setCantidad] = useState('');
  const [unidad, setUnidad] = useState('');
  const [cantidadMinima, setCantidadMinima] = useState('');
  const [guardando, setGuardando] = useState(false);

  // Edición de la cantidad de una fila
  const [editandoId, setEditandoId] = useState(null);
  const [cantidadEditada, setCantidadEditada] = useState('');
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);

  const stockBajo = medicamentos.filter((m) => m.cantidad < m.cantidad_minima).length;

  const cargarInventario = async () => {
    try {
      const respuesta = await apiFetch('/api/medicamentos');
      const datos = await respuesta.json();

      if (!respuesta.ok) {
        setMensajeError(datos.mensaje || 'No se pudo cargar el inventario');
        return;
      }

      setMedicamentos(datos);
    } catch (error) {
      setMensajeError('No se pudo conectar con el servidor');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarInventario();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const agregarMedicamento = async (e) => {
    e.preventDefault();
    if (!nombre.trim()) {
      setMensajeError('Escribe el nombre del medicamento');
      return;
    }

    setMensajeError('');
    setGuardando(true);
    try {
      const respuesta = await apiFetch('/api/medicamentos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre,
          cantidad: cantidad === '' ? 0 : Number(cantidad),
          unidad,
          cantidad_minima: cantidadMinima === '' ? 0 : Number(cantidadMinima),
        }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        setMensajeError(datos.mensaje || 'No se pudo agregar el medicamento');
        return;
      }

      // Limpiamos el formulario y recargamos la lista
      setNombre('');
      setCantidad('');
      setUnidad('');
      setCantidadMinima('');
      setMostrarFormulario(false);
      await cargarInventario();
    } catch (error) {
      setMensajeError('No se pudo conectar con el servidor');
    } finally {
      setGuardando(false);
    }
  };

  // Abrir la edición de una fila con su cantidad actual
  const abrirEdicion = (medicamento) => {
    setMensajeError('');
    setEditandoId(medicamento.id);
    setCantidadEditada(String(medicamento.cantidad));
  };

  const guardarCantidad = async () => {
    setGuardandoEdicion(true);
    try {
      const respuesta = await apiFetch(`/api/medicamentos/${editandoId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cantidad: Number(cantidadEditada) }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        setMensajeError(datos.mensaje || 'No se pudo actualizar la cantidad');
        return;
      }

      setEditandoId(null);
      await cargarInventario();
    } catch (error) {
      setMensajeError('No se pudo conectar con el servidor');
    } finally {
      setGuardandoEdicion(false);
    }
  };

  const claseInput =
    'w-full rounded-lg border-marino-200 text-sm focus:border-salud-500 focus:ring-salud-500';

  return (
    <Layout>
      {/* Encabezado de página */}
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-marino-900">
          Inventario de Medicamentos
        </h1>
        <p className="mt-0.5 text-sm text-marino-500">
          {cargando
            ? 'Cargando…'
            : `${medicamentos.length} medicamento${medicamentos.length !== 1 ? 's' : ''} registrado${medicamentos.length !== 1 ? 's' : ''} · existencias y niveles mínimos`}
        </p>
      </header>

      {/* Tarjetas resumen (mismo estilo que el Inicio) */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:max-w-2xl">
        <TarjetaMetrica
          Icono={PillBottle}
          etiqueta="Medicamentos registrados"
          valor={cargando ? '—' : medicamentos.length}
        />
        <TarjetaMetrica
          Icono={TriangleAlert}
          etiqueta="Con stock bajo"
          valor={cargando ? '—' : stockBajo}
          esAlerta
        />
      </div>

      {/* Tabla del inventario */}
      <section className="rounded-xl border border-marino-100 bg-white shadow-sm">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-marino-100 px-5 py-4">
          <h2 className="text-[15px] font-semibold tracking-tight text-marino-800">Medicamentos</h2>
          <button
            type="button"
            onClick={() => { setMostrarFormulario((v) => !v); setMensajeError(''); }}
            className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors ${
              mostrarFormulario ? 'bg-marino-500 hover:bg-marino-600' : 'bg-salud-600 hover:bg-salud-700'
            }`}
          >
            {mostrarFormulario ? <X size={16} /> : <Plus size={16} />}
            {mostrarFormulario ? 'Cancelar' : 'Agregar medicamento'}
          </button>
        </header>

        {/* Formulario para agregar (campos relacionados en la misma fila) */}
        {mostrarFormulario && (
          <form onSubmit={agregarMedicamento} className="border-b border-marino-100 bg-marino-50/50 px-5 py-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label className="block sm:col-span-3">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-marino-500">
                  Nombre *
                </span>
                <input
                  type="text"
                  className={claseInput}
                  placeholder="Ej. paracetamol 500 mg"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-marino-500">
                  Cantidad inicial
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  className={claseInput}
                  placeholder="0"
                  value={cantidad}
                  onChange={(e) => setCantidad(e.target.value.replace(/\D/g, ''))}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-marino-500">
                  Unidad
                </span>
                <input
                  type="text"
                  className={claseInput}
                  placeholder="tabletas, ml, piezas…"
                  value={unidad}
                  onChange={(e) => setUnidad(e.target.value)}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-marino-500">
                  Cantidad mínima
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  className={claseInput}
                  placeholder="0"
                  value={cantidadMinima}
                  onChange={(e) => setCantidadMinima(e.target.value.replace(/\D/g, ''))}
                />
              </label>
            </div>
            <button
              type="submit"
              disabled={guardando}
              className="mt-4 rounded-lg bg-salud-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-salud-700 disabled:opacity-60"
            >
              {guardando ? 'Guardando…' : 'Guardar medicamento'}
            </button>
          </form>
        )}

        {mensajeError && (
          <p className="border-b border-marino-100 px-5 py-3 text-sm font-medium text-red-600">
            {mensajeError}
          </p>
        )}

        {cargando ? (
          <p className="px-5 py-6 text-sm text-marino-400">Cargando inventario…</p>
        ) : medicamentos.length === 0 ? (
          <p className="px-5 py-6 text-sm text-marino-400">Aún no hay medicamentos registrados.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-marino-100 text-xs font-semibold uppercase tracking-wide text-marino-400">
                  <th className="px-5 py-3">Medicamento</th>
                  <th className="px-5 py-3">Cantidad</th>
                  <th className="px-5 py-3">Unidad</th>
                  <th className="px-5 py-3">Estado</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-marino-50 text-sm text-marino-800">
                {medicamentos.map((m) => (
                  <tr key={m.id} className="hover:bg-marino-50/50">
                    <td className="px-5 py-3.5 font-medium">{m.nombre}</td>
                    <td className="px-5 py-3.5">
                      {editandoId === m.id ? (
                        <input
                          type="text"
                          inputMode="numeric"
                          autoFocus
                          className="w-20 rounded-lg border-marino-200 py-1.5 text-sm focus:border-salud-500 focus:ring-salud-500"
                          value={cantidadEditada}
                          onChange={(e) => setCantidadEditada(e.target.value.replace(/\D/g, ''))}
                          onKeyDown={(e) => e.key === 'Enter' && guardarCantidad()}
                        />
                      ) : (
                        m.cantidad
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-marino-500">{m.unidad}</td>
                    <td className="px-5 py-3.5">
                      <BadgeEstado enStockBajo={m.cantidad < m.cantidad_minima} />
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      {editandoId === m.id ? (
                        <>
                          <button
                            type="button"
                            onClick={guardarCantidad}
                            disabled={guardandoEdicion}
                            className="rounded-lg bg-salud-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-salud-700 disabled:opacity-60"
                          >
                            {guardandoEdicion ? '…' : 'Guardar'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditandoId(null)}
                            className="ml-2 rounded-lg bg-marino-100 px-3 py-1.5 text-xs font-semibold text-marino-600 hover:bg-marino-200"
                          >
                            Cancelar
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => abrirEdicion(m)}
                          className="rounded-lg border border-marino-200 px-3 py-1.5 text-xs font-semibold text-marino-600 hover:border-salud-500 hover:text-salud-700"
                        >
                          Editar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </Layout>
  );
}
