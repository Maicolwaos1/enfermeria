import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, UserPlus, ArrowRight, Clock } from 'lucide-react';
import { apiFetch } from './api';
import Layout from './Layout';
import {
  ContenedorPagina, EncabezadoPagina, Tarjeta, EntradaConPrefijo, Boton, CirculoIniciales,
  Alerta, Esqueleto,
} from './ui';

// Últimos pacientes consultados en esta sesión (se guardan al encontrarlos)
const LLAVE_RECIENTES = 'pacientesRecientes';

function leerRecientes() {
  try {
    return JSON.parse(sessionStorage.getItem(LLAVE_RECIENTES)) || [];
  } catch {
    return [];
  }
}

function guardarReciente(paciente) {
  const otros = leerRecientes().filter((p) => p.id !== paciente.id);
  const lista = [
    { id: paciente.id, nombre: paciente.nombre, matricula: paciente.matricula },
    ...otros,
  ].slice(0, 5);
  sessionStorage.setItem(LLAVE_RECIENTES, JSON.stringify(lista));
  return lista;
}

export default function BuscarPaciente() {
  const navigate = useNavigate();

  // Solo los números; el prefijo "UP" es fijo (igual que en el Inicio)
  const [matriculaNum, setMatriculaNum] = useState('');
  const [paciente, setPaciente] = useState(null);
  const [mensajeError, setMensajeError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [recientes, setRecientes] = useState(leerRecientes);

  const handleBuscar = async (e) => {
    e.preventDefault();
    if (!matriculaNum) {
      setMensajeError('Escribe una matrícula para buscar');
      setPaciente(null);
      return;
    }

    setMensajeError('');
    setPaciente(null);
    setCargando(true);

    try {
      const respuesta = await apiFetch(`/api/pacientes/UP${matriculaNum}`);
      const datos = await respuesta.json();

      if (!respuesta.ok) {
        // El backend manda 404 si no encuentra al paciente
        setMensajeError(datos.mensaje || `No hay ningún expediente con la matrícula UP${matriculaNum}`);
        return;
      }

      setPaciente(datos);
      setRecientes(guardarReciente(datos));
    } catch (error) {
      setMensajeError('No se pudo conectar con el servidor');
    } finally {
      setCargando(false);
    }
  };

  return (
    <Layout>
      <ContenedorPagina ancho="sm">
        <EncabezadoPagina
          titulo="Buscar paciente"
          contexto="Encuentra un expediente por matrícula para ver alergias, datos y consultas."
        />

        {/* Buscador */}
        <Tarjeta className="p-5">
          <form onSubmit={handleBuscar} className="flex items-center gap-2">
            <div className="flex-1">
              <EntradaConPrefijo
                prefijo="UP"
                type="text"
                inputMode="numeric"
                maxLength={10}
                placeholder="240231"
                value={matriculaNum}
                onChange={(e) => setMatriculaNum(e.target.value.replace(/\D/g, ''))}
                autoFocus
              />
            </div>
            <Boton type="submit" disabled={cargando}>
              <Search size={16} strokeWidth={2} />
              {cargando ? 'Buscando…' : 'Buscar'}
            </Boton>
          </form>

          {/* Mientras busca: barra del alto de la fila del resultado */}
          {cargando && (
            <div className="mt-4">
              <Esqueleto filas={1} />
            </div>
          )}

          {/* No encontrado: mensaje + acción secundaria para registrarlo */}
          {mensajeError && !cargando && (
            <Alerta tono="neutro" className="mt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span>{mensajeError}</span>
                <Boton variante="contorno" onClick={() => navigate('/pacientes/nuevo')}>
                  <UserPlus size={15} strokeWidth={2} />
                  Registrar paciente
                </Boton>
              </div>
            </Alerta>
          )}

          {/* Resultado de la búsqueda */}
          {paciente && (
            <div className="mt-4 flex items-center gap-4 rounded-control border border-eucalipto-200 bg-eucalipto-50 px-4 py-3.5">
              <CirculoIniciales nombre={paciente.nombre} tono="eucalipto" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-tinta-900">{paciente.nombre}</p>
                <p className="dato text-sm text-tinta-600">{paciente.matricula}</p>
              </div>
              <Boton onClick={() => navigate(`/expediente/${paciente.id}`)}>
                Ver expediente <ArrowRight size={15} />
              </Boton>
            </div>
          )}
        </Tarjeta>

        {/* Consultados recientemente (en esta sesión) */}
        {recientes.length > 0 && (
          <Tarjeta className="mt-6">
            <header className="flex items-center gap-2 border-b border-tinta-100 px-5 py-4">
              <Clock size={17} strokeWidth={2} className="text-tinta-400" />
              <h2 className="font-titulo text-base font-semibold tracking-tight text-tinta-900">
                Consultados recientemente
              </h2>
            </header>
            <ul className="divide-y divide-tinta-100">
              {recientes.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/expediente/${p.id}`)}
                    className="flex w-full items-center gap-4 px-5 py-3 text-left transition-colors duration-150 hover:bg-tinta-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-eucalipto-500"
                  >
                    <CirculoIniciales nombre={p.nombre} tamano="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-tinta-900">
                        {p.nombre}
                      </span>
                      <span className="dato block text-sm text-tinta-500">{p.matricula}</span>
                    </span>
                    <ArrowRight size={16} strokeWidth={2} className="shrink-0 text-tinta-300" />
                  </button>
                </li>
              ))}
            </ul>
          </Tarjeta>
        )}
      </ContenedorPagina>
    </Layout>
  );
}
