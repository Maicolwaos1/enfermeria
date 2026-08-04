import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TriangleAlert, ArrowRight, ShieldCheck } from 'lucide-react';
import { apiFetch } from './api';
import Layout from './Layout';
import {
  ContenedorPagina, EncabezadoPagina, Tarjeta, Insignia, Alerta, EstadoVacio,
  Esqueleto, CirculoIniciales,
} from './ui';

export default function AlertasMedicas() {
  const navigate = useNavigate();

  const [pacientes, setPacientes] = useState(null); // null = cargando
  const [mensajeError, setMensajeError] = useState('');

  useEffect(() => {
    const cargar = async () => {
      try {
        const respuesta = await apiFetch('/api/pacientes-con-alertas');
        const datos = await respuesta.json();
        if (!respuesta.ok) {
          setMensajeError(datos.mensaje || 'No se pudieron cargar las alertas médicas');
          setPacientes([]);
          return;
        }
        setPacientes(datos.pacientes);
      } catch {
        setMensajeError('No se pudo conectar con el servidor');
        setPacientes([]);
      }
    };
    cargar();
  }, []);

  const lista = pacientes || [];
  const conAlergias = lista.filter((p) => p.alergias).length;

  return (
    <Layout>
      <ContenedorPagina ancho="md">
        <EncabezadoPagina
          titulo="Alertas médicas"
          contexto={
            pacientes === null
              ? 'Cargando…'
              : `${lista.length} paciente${lista.length !== 1 ? 's' : ''} con antecedentes registrados · ${conAlergias} con alergias`
          }
        />

        {mensajeError && (
          <Alerta tono="urgente" Icono={TriangleAlert} className="mb-4">
            {mensajeError}
          </Alerta>
        )}

        <Tarjeta>
          {pacientes === null ? (
            <Esqueleto filas={4} />
          ) : lista.length === 0 ? (
            <EstadoVacio
              Icono={ShieldCheck}
              titulo="Sin alertas médicas registradas"
              descripcion="Ningún paciente tiene alergias ni enfermedades crónicas capturadas. Se registran desde su expediente."
            />
          ) : (
            <ul className="divide-y divide-tinta-100">
              {lista.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/expediente/${p.id}`)}
                    className="flex w-full items-start gap-4 px-5 py-3.5 text-left transition-colors duration-150 hover:bg-tinta-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-eucalipto-500"
                  >
                    <CirculoIniciales nombre={p.nombre} tamano="sm" />

                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-baseline gap-x-3">
                        <span className="truncate text-sm font-medium text-tinta-900">
                          {p.nombre}
                        </span>
                        <span className="dato text-sm text-tinta-500">{p.matricula}</span>
                      </span>

                      {p.alergias && (
                        <span className="mt-1 block text-sm text-tinta-700">
                          <Insignia tono="urgente" className="mr-2 align-middle">
                            <TriangleAlert size={11} strokeWidth={2.5} /> Alergias
                          </Insignia>
                          {p.alergias}
                        </span>
                      )}

                      {p.enfermedades_cronicas && (
                        <span className="mt-1 block text-sm text-tinta-700">
                          <Insignia tono="aviso" className="mr-2 align-middle">
                            Crónicas
                          </Insignia>
                          {p.enfermedades_cronicas}
                        </span>
                      )}
                    </span>

                    <ArrowRight size={16} strokeWidth={2} className="mt-1 shrink-0 text-tinta-300" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>
      </ContenedorPagina>
    </Layout>
  );
}
