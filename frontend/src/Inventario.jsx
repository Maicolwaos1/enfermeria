import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { apiFetch } from './api';
import Layout from './Layout';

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

  const agregarMedicamento = async () => {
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

  if (cargando) {
    return (
      <Layout>
        <div className="login-card"><p>Cargando inventario...</p></div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="login-card" style={{ maxWidth: '640px' }}>
        <h2 className="login-title">Inventario de Medicamentos</h2>

        {/* Botón para mostrar/ocultar el formulario de agregar */}
        <button
          className="login-button"
          type="button"
          onClick={() => { setMostrarFormulario((v) => !v); setMensajeError(''); }}
          style={{ backgroundColor: mostrarFormulario ? '#6c757d' : '#1a8f3c' }}
        >
          {mostrarFormulario ? 'Cancelar' : '+ Agregar medicamento'}
        </button>

        {/* Formulario para agregar un medicamento nuevo */}
        {mostrarFormulario && (
          <div className="editar-alergias">
            <label className="campo-label">Nombre *</label>
            <input
              className="login-input"
              type="text"
              placeholder="Ej. paracetamol 500 mg"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
            />

            <label className="campo-label">Cantidad inicial</label>
            <input
              className="login-input"
              type="number"
              min="0"
              placeholder="0"
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value.replace(/\D/g, ''))}
            />

            <label className="campo-label">Unidad</label>
            <input
              className="login-input"
              type="text"
              placeholder="Ej. tabletas, ml, piezas"
              value={unidad}
              onChange={(e) => setUnidad(e.target.value)}
            />

            <label className="campo-label">Cantidad mínima (para alertas de stock bajo)</label>
            <input
              className="login-input"
              type="number"
              min="0"
              placeholder="0"
              value={cantidadMinima}
              onChange={(e) => setCantidadMinima(e.target.value.replace(/\D/g, ''))}
            />

            <button
              className="login-button"
              type="button"
              onClick={agregarMedicamento}
              disabled={guardando}
            >
              {guardando ? 'Guardando...' : 'Guardar medicamento'}
            </button>
          </div>
        )}

        {mensajeError && <p className="error-text">{mensajeError}</p>}

        {/* Tabla del inventario */}
        {medicamentos.length === 0 ? (
          <p style={{ color: '#777', marginTop: '20px' }}>
            Aún no hay medicamentos registrados.
          </p>
        ) : (
          <table className="tabla-inventario">
            <thead>
              <tr>
                <th>Medicamento</th>
                <th>Cantidad</th>
                <th>Unidad</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {medicamentos.map((m) => (
                <tr key={m.id}>
                  <td>{m.nombre}</td>
                  <td>
                    {editandoId === m.id ? (
                      <input
                        className="input-tabla"
                        type="number"
                        min="0"
                        value={cantidadEditada}
                        onChange={(e) => setCantidadEditada(e.target.value.replace(/\D/g, ''))}
                        onKeyDown={(e) => e.key === 'Enter' && guardarCantidad()}
                        autoFocus
                      />
                    ) : (
                      m.cantidad
                    )}
                  </td>
                  <td>{m.unidad}</td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    {editandoId === m.id ? (
                      <>
                        <button
                          className="boton-tabla"
                          type="button"
                          onClick={guardarCantidad}
                          disabled={guardandoEdicion}
                        >
                          {guardandoEdicion ? '...' : 'Guardar'}
                        </button>
                        <button
                          className="boton-tabla boton-tabla-gris"
                          type="button"
                          onClick={() => setEditandoId(null)}
                        >
                          Cancelar
                        </button>
                      </>
                    ) : (
                      <button
                        className="boton-tabla"
                        type="button"
                        onClick={() => abrirEdicion(m)}
                      >
                        Editar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </Layout>
  );
}
