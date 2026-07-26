import React, { useEffect, useState } from 'react';
import { PillBottle, TriangleAlert, Plus, X } from 'lucide-react';
import { apiFetch } from './api';
import Layout from './Layout';
import { TarjetaMetrica, Tarjeta, Boton, Etiqueta, Entrada, EncabezadoPagina, ComboSimple } from './ui';
import { MEDICAMENTOS_COMUNES, UNIDADES_COMUNES } from './catalogos';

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
  // La cantidad mínima arranca en 1 (mínimo razonable para alertar de stock)
  const [cantidadMinima, setCantidadMinima] = useState('1');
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
      setCantidadMinima('1');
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

  return (
    <Layout>
      <EncabezadoPagina
        titulo="Inventario de Medicamentos"
        contexto={
          cargando
            ? 'Cargando…'
            : `${medicamentos.length} medicamento${medicamentos.length !== 1 ? 's' : ''} registrado${medicamentos.length !== 1 ? 's' : ''} · existencias y niveles mínimos`
        }
      />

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
      <Tarjeta>
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-marino-100 px-5 py-4">
          <h2 className="text-[15px] font-semibold tracking-tight text-marino-800">Medicamentos</h2>
          <Boton
            variante={mostrarFormulario ? 'suave' : 'primario'}
            onClick={() => { setMostrarFormulario((v) => !v); setMensajeError(''); }}
          >
            {mostrarFormulario ? <X size={16} /> : <Plus size={16} />}
            {mostrarFormulario ? 'Cancelar' : 'Agregar medicamento'}
          </Boton>
        </header>

        {/* Formulario para agregar (campos relacionados en la misma fila) */}
        {mostrarFormulario && (
          <form onSubmit={agregarMedicamento} className="border-b border-marino-100 bg-marino-50/50 px-5 py-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="block sm:col-span-3">
                <Etiqueta>Nombre *</Etiqueta>
                <ComboSimple
                  opciones={MEDICAMENTOS_COMUNES}
                  value={nombre}
                  onChange={setNombre}
                  placeholder="Buscar o escribir medicamento…"
                />
              </div>
              <label className="block">
                <Etiqueta>Cantidad en existencia</Etiqueta>
                <Entrada
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={cantidad}
                  onChange={(e) => setCantidad(e.target.value.replace(/\D/g, ''))}
                />
              </label>
              <div className="block">
                <Etiqueta>Unidad</Etiqueta>
                <ComboSimple
                  opciones={UNIDADES_COMUNES}
                  value={unidad}
                  onChange={setUnidad}
                  placeholder="Buscar o escribir unidad…"
                />
              </div>
              <label className="block">
                <Etiqueta>Cantidad mínima</Etiqueta>
                <Entrada
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={cantidadMinima}
                  onChange={(e) => setCantidadMinima(e.target.value.replace(/\D/g, ''))}
                />
              </label>
            </div>
            <Boton type="submit" disabled={guardando} className="mt-4">
              {guardando ? 'Guardando…' : 'Guardar medicamento'}
            </Boton>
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
                          <Boton tamano="sm" onClick={guardarCantidad} disabled={guardandoEdicion}>
                            {guardandoEdicion ? '…' : 'Guardar'}
                          </Boton>
                          <Boton
                            tamano="sm"
                            variante="suave"
                            className="ml-2"
                            onClick={() => setEditandoId(null)}
                          >
                            Cancelar
                          </Boton>
                        </>
                      ) : (
                        <Boton tamano="sm" variante="contorno" onClick={() => abrirEdicion(m)}>
                          Editar
                        </Boton>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Tarjeta>
    </Layout>
  );
}
