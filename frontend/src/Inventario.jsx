import { useEffect, useState } from 'react';
import { PillBottle, TriangleAlert, Plus, X, Trash2 } from 'lucide-react';
import { apiFetch } from './api';
import Layout from './Layout';
import {
  Tarjeta, Boton, Campo, Entrada, EncabezadoPagina, ComboSimple,
  Insignia, Alerta, EstadoVacio, Esqueleto, Tabla, Fila, Celda, ModalConfirmacion,
} from './ui';
import { MEDICAMENTOS_COMUNES, UNIDADES_COMUNES } from './catalogos';

// Encabezados de la tabla del inventario
const COLUMNAS = [
  { texto: 'Medicamento' },
  { texto: 'Cantidad', numerica: true },
  { texto: 'Unidad' },
  { texto: 'Estado' },
  { texto: '' },
];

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

  // Medicamento pendiente de confirmar su eliminación (abre el modal)
  const [aEliminar, setAEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);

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
    } catch {
      setMensajeError('No se pudo conectar con el servidor');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarInventario();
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
    } catch {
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
    } catch {
      setMensajeError('No se pudo conectar con el servidor');
    } finally {
      setGuardandoEdicion(false);
    }
  };

  const confirmarEliminar = async () => {
    setEliminando(true);
    try {
      const respuesta = await apiFetch(`/api/medicamentos/${aEliminar.id}`, { method: 'DELETE' });
      const datos = await respuesta.json();
      if (!respuesta.ok) {
        setMensajeError(datos.mensaje || 'No se pudo eliminar el medicamento');
        return;
      }
      setMensajeError('');
      await cargarInventario();
    } catch {
      setMensajeError('No se pudo conectar con el servidor');
    } finally {
      setEliminando(false);
      setAEliminar(null);
    }
  };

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

      {/* Franja de cifras: una sola línea, igual que en Inicio */}
      <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-tinta-200 px-1 pt-3 text-sm text-tinta-600">
        <span>
          Medicamentos registrados{' '}
          <span className="dato ml-1 font-medium text-tinta-900">
            {cargando ? '—' : medicamentos.length}
          </span>
        </span>
        <span className="hidden h-4 w-px bg-tinta-200 sm:block" />
        <span className="flex items-center gap-2">
          Con stock bajo
          {!cargando && stockBajo > 0 ? (
            <Insignia tono="aviso">
              <span className="dato">{stockBajo}</span>
            </Insignia>
          ) : (
            <span className="dato font-medium text-tinta-900">{cargando ? '—' : 0}</span>
          )}
        </span>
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
              <Campo etiqueta="Nombre *" className="sm:col-span-3">
                {(id) => <ComboSimple
                  id={id}
                  opciones={MEDICAMENTOS_COMUNES}
                  value={nombre}
                  onChange={setNombre}
                  placeholder="Buscar o escribir medicamento…"
                />}
              </Campo>
              <Campo etiqueta="Cantidad en existencia">
                <Entrada
                  type="text"
                  inputMode="numeric"
                  className="dato"
                  placeholder="0"
                  value={cantidad}
                  onChange={(e) => setCantidad(e.target.value.replace(/\D/g, ''))}
                />
              </Campo>
              <Campo etiqueta="Unidad">
                {(id) => <ComboSimple
                  id={id}
                  opciones={UNIDADES_COMUNES}
                  value={unidad}
                  onChange={setUnidad}
                  placeholder="Buscar o escribir unidad…"
                />}
              </Campo>
              <Campo etiqueta="Cantidad mínima">
                <Entrada
                  type="text"
                  inputMode="numeric"
                  className="dato"
                  placeholder="1"
                  value={cantidadMinima}
                  onChange={(e) => setCantidadMinima(e.target.value.replace(/\D/g, ''))}
                />
              </Campo>
            </div>
            <div className="mt-4 flex justify-end">
              <Boton type="submit" disabled={guardando}>
                {guardando ? 'Agregando…' : 'Agregar medicamento'}
              </Boton>
            </div>
          </form>
        )}

        {mensajeError && (
          <div className="border-b border-tinta-100 p-4">
            <Alerta tono="urgente" Icono={TriangleAlert}>
              {mensajeError}
            </Alerta>
          </div>
        )}

        {cargando ? (
          <Esqueleto filas={4} />
        ) : medicamentos.length === 0 ? (
          <EstadoVacio
            Icono={PillBottle}
            titulo="El inventario está vacío"
            descripcion="Agrega el primer medicamento para llevar el control de existencias y que el sistema avise cuando queden pocos."
            accion={
              <Boton onClick={() => setMostrarFormulario(true)}>
                <Plus size={16} strokeWidth={2} />
                Agregar medicamento
              </Boton>
            }
          />
        ) : (
          <Tabla encabezados={COLUMNAS}>
            {medicamentos.map((m) => (
              <Fila key={m.id}>
                <Celda etiqueta="Medicamento" className="font-medium">{m.nombre}</Celda>
                <Celda numerica etiqueta="Cantidad">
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
                    m.cantidad
                  )}
                </Celda>
                <Celda etiqueta="Unidad" className="text-tinta-500">{m.unidad}</Celda>
                <Celda etiqueta="Estado">
                  {m.cantidad < m.cantidad_minima ? (
                    <Insignia tono="aviso">
                      <TriangleAlert size={12} strokeWidth={2.5} /> Stock bajo
                    </Insignia>
                  ) : (
                    <Insignia>Stock ok</Insignia>
                  )}
                </Celda>
                <Celda className="whitespace-nowrap text-right">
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
                    <>
                      <Boton tamano="sm" variante="contorno" onClick={() => abrirEdicion(m)}>
                        Reabastecer
                      </Boton>
                      <button
                        type="button"
                        onClick={() => setAEliminar(m)}
                        title={`Eliminar ${m.nombre} del inventario`}
                        className="ml-1 rounded-control p-2 align-middle text-tinta-400 transition-colors duration-150 hover:bg-urgente-50 hover:text-urgente-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eucalipto-500 focus-visible:ring-offset-2 focus-visible:ring-offset-papel"
                      >
                        <Trash2 size={15} strokeWidth={2} />
                      </button>
                    </>
                  )}
                </Celda>
              </Fila>
            ))}
          </Tabla>
        )}
      </Tarjeta>

      {/* Confirmación antes de eliminar */}
      <ModalConfirmacion
        abierto={Boolean(aEliminar)}
        titulo={`¿Eliminar ${aEliminar?.nombre} del inventario?`}
        descripcion="Dejará de aparecer en el inventario y en la lista de medicamentos que se pueden recetar. Lo ya recetado se conserva en el historial de cada consulta; el medicamento quedará archivado y puede recuperarse contactando al administrador del sistema."
        cargando={eliminando}
        onConfirmar={confirmarEliminar}
        onCancelar={() => setAEliminar(null)}
      />
    </Layout>
  );
}
