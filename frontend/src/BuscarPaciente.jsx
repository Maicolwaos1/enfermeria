import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, UserPlus, ArrowRight, Clock } from 'lucide-react';
import { apiFetch } from './api';
import Layout from './Layout';
import {
  ContenedorPagina, EncabezadoPagina, Tarjeta, EntradaConPrefijo, Boton, CirculoIniciales,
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
      setMensajeError('Escribe una matrícula');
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
        setMensajeError(datos.mensaje || 'Paciente no encontrado');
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
          titulo="Buscar Paciente"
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
              <Search size={16} strokeWidth={2.25} />
              {cargando ? 'Buscando…' : 'Buscar'}
            </Boton>
          </form>

          {/* No encontrado: mensaje + acción secundaria para registrarlo */}
          {mensajeError && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-marino-100 bg-marino-50/60 px-4 py-3">
              <p className="text-sm font-medium text-red-600">{mensajeError}</p>
              <Boton variante="contorno" onClick={() => navigate('/pacientes/nuevo')}>
                <UserPlus size={15} strokeWidth={2.25} />
                Registrar paciente nuevo
              </Boton>
            </div>
          )}

          {/* Resultado de la búsqueda */}
          {paciente && (
            <div className="mt-4 flex items-center gap-4 rounded-lg border border-salud-200 bg-salud-50/60 px-4 py-3.5">
              <CirculoIniciales nombre={paciente.nombre} tono="salud" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-marino-900">{paciente.nombre}</p>
                <p className="text-sm text-marino-500">{paciente.matricula}</p>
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
            <header className="flex items-center gap-2 border-b border-marino-100 px-5 py-4">
              <Clock size={17} className="text-marino-400" />
              <h2 className="text-[15px] font-semibold tracking-tight text-marino-800">
                Consultados recientemente
              </h2>
            </header>
            <ul className="divide-y divide-marino-50">
              {recientes.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/expediente/${p.id}`)}
                    className="flex w-full items-center gap-4 px-5 py-3 text-left transition-colors hover:bg-marino-50"
                  >
                    <CirculoIniciales nombre={p.nombre} tamano="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-marino-900">
                        {p.nombre}
                      </span>
                      <span className="block text-sm text-marino-500">{p.matricula}</span>
                    </span>
                    <ArrowRight size={16} className="shrink-0 text-marino-300" />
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
