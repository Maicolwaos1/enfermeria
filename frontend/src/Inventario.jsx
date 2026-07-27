import React, { useEffect, useState } from 'react';
import { PillBottle, TriangleAlert, Plus, X } from 'lucide-react';
import { apiFetch } from './api';
import Layout from './Layout';
import { TarjetaMetrica, Tarjeta, Boton, Etiqueta, Entrada, EncabezadoPagina, ComboSimple } from './ui';
import { MEDICAMENTOS_COMUNES, UNIDADES_COMUNES } from './catalogos';

// Estado del stock por fila. Stock bajo es "aviso", no "urgente":
// el rojo se reserva para alergias y vencidos.
function BadgeEstado({ enStockBajo }) {
  const base =
    'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-titulo text-[11px] font-semibold uppercase tracking-[0.08em]';
  return enStockBajo ? (
    <span className={`${base} bg-aviso-50 text-aviso-800`}>
      <TriangleAlert size={12} strokeWidth={2.5} /> Stock bajo
    </span>
  ) : (
    <span className={`${base} bg-tinta-100 text-tinta-700`}>Stock ok</span>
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
      setMensajeError('Falta el nombre del medicamento');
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

  const claseEncabezadoTabla =
    'px-5 py-3 font-titulo text-[11px] font-semibold uppercase tracking-[0.08em] text-tinta-500';

  return (
    <Layout>
      <EncabezadoPagina
        titulo="Inventario de medicamentos"
        contexto={
          cargando
            ? 'Cargando…'
            : `${medicamentos.length} medicamento${medicamentos.length !== 1 ? 's' : ''} registrado${medicamentos.length !== 1 ? 's' : ''} · existencias y niveles mínimos`
        }
      />

      {/* Tarjetas resumen */}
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
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-tinta-100 px-5 py-4">
          <h2 className="font-titulo text-base font-semibold tracking-tight text-tinta-900">
            Medicamentos
          </h2>
          <Boton
            variante={mostrarFormulario ? 'suave' : 'primario'}
            onClick={() => { setMostrarFormulario((v) => !v); setMensajeError(''); }}
          >
            {mostrarFormulario ? <X size={16} strokeWidth={2} /> : <Plus size={16} strokeWidth={2} />}
            {mostrarFormulario ? 'Cancelar' : 'Agregar medicamento'}
          </Boton>
        </header>

        {/* Formulario para agregar (campos relacionados en la misma fila) */}
        {mostrarFormulario && (
          <form onSubmit={agregarMedicamento} className="border-b border-tinta-100 bg-tinta-50 px-5 py-4">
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
                  className="dato"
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
                  className="dato"
                  placeholder="1"
                  value={cantidadMinima}
                  onChange={(e) => setCantidadMinima(e.target.value.replace(/\D/g, ''))}
                />
              </label>
            </div>
            <div className="mt-4 flex justify-end">
              <Boton type="submit" disabled={guardando}>
                {guardando ? 'Guardando…' : 'Guardar medicamento'}
              </Boton>
            </div>
          </form>
        )}

        {mensajeError && (
          <p className="border-b border-tinta-100 px-5 py-3 text-sm font-medium text-urgente-600">
            {mensajeError}
          </p>
        )}

        {cargando ? (
          <p className="px-5 py-6 text-sm text-tinta-500">Cargando inventario…</p>
        ) : medicamentos.length === 0 ? (
          <p className="px-5 py-6 text-sm text-tinta-500">Aún no hay medicamentos registrados.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-tinta-100">
                  <th className={claseEncabezadoTabla}>Medicamento</th>
                  <th className={`${claseEncabezadoTabla} text-right`}>Cantidad</th>
                  <th className={claseEncabezadoTabla}>Unidad</th>
                  <th className={claseEncabezadoTabla}>Estado</th>
                  <th className={claseEncabezadoTabla}></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tinta-100 text-sm text-tinta-800">
                {medicamentos.map((m) => (
                  <tr key={m.id} className="transition-colors duration-150 hover:bg-tinta-50">
                    <td className="px-5 py-3.5 font-medium">{m.nombre}</td>
                    <td className="px-5 py-3.5 text-right">
                      {editandoId === m.id ? (
                        <Entrada
                          type="text"
                          inputMode="numeric"
                          autoFocus
                          className="dato w-24 text-right"
                          value={cantidadEditada}
                          onChange={(e) => setCantidadEditada(e.target.value.replace(/\D/g, ''))}
                          onKeyDown={(e) => e.key === 'Enter' && guardarCantidad()}
                        />
                      ) : (
                        <span className="dato">{m.cantidad}</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-tinta-500">{m.unidad}</td>
                    <td className="px-5 py-3.5">
                      <BadgeEstado enStockBajo={m.cantidad < m.cantidad_minima} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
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
                          Reabastecer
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
