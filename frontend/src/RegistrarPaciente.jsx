import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserPlus, ArrowRight } from 'lucide-react';
import { apiFetch } from './api';
import Layout from './Layout';
import {
  ContenedorPagina, EncabezadoPagina, Tarjeta, Campo, Entrada, EntradaConPrefijo,
  ToggleSiNo, Boton, BarraAcciones, CirculoIniciales, ComboMultiple,
} from './ui';
import { ALERGIAS_COMUNES, ENFERMEDADES_CRONICAS_COMUNES } from './catalogos';

export default function RegistrarPaciente() {
  const navigate = useNavigate();

  // Últimos pacientes registrados (GET /api/pacientes-recientes)
  const [recientes, setRecientes] = useState([]);

  useEffect(() => {
    const cargarRecientes = async () => {
      try {
        const respuesta = await apiFetch('/api/pacientes-recientes');
        const datos = await respuesta.json();
        if (respuesta.ok) setRecientes(datos);
      } catch {
        // Si falla, simplemente no se muestra la lista (no es crítico)
      }
    };
    cargarRecientes();
  }, []);

  const [nombre, setNombre] = useState('');
  // Solo guardamos los números; el prefijo "UP" es fijo (ej. UP240231)
  const [matriculaNum, setMatriculaNum] = useState('');
  const [fechaNacimiento, setFechaNacimiento] = useState('');
  const [correo, setCorreo] = useState('');
  const [telefono, setTelefono] = useState('');
  // ¿Tiene alergias / enfermedades crónicas? Solo si es "Sí" se muestra el texto
  const [tieneAlergias, setTieneAlergias] = useState(false);
  const [alergias, setAlergias] = useState('');
  const [tieneCronicas, setTieneCronicas] = useState(false);
  const [enfermedadesCronicas, setEnfermedadesCronicas] = useState('');

  const [mensajeError, setMensajeError] = useState('');
  const [cargando, setCargando] = useState(false);
  // Campo que rechazó el servidor: se marca en rojo sin recargar la página
  const [campoInvalido, setCampoInvalido] = useState('');

  // Formato de correo válido: algo@dominio.com (no cualquier texto)
  const correoValido = correo === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);

  const handleRegistrar = async (e) => {
    e.preventDefault();
    // Nombre y matrícula son obligatorios; el resto es opcional
    if (!nombre || !matriculaNum) {
      setMensajeError('Falta capturar el nombre o la matrícula: los dos son obligatorios');
      return;
    }

    // El correo es opcional, pero si lo escriben debe tener formato válido
    if (!correoValido) {
      setMensajeError('El correo no tiene un formato válido (ej. nombre@gmail.com)');
      return;
    }

    // Si marcaron "Sí" pero no escribieron nada, pedimos el detalle
    if (tieneAlergias && !alergias.trim()) {
      setMensajeError('Anota cuáles son las alergias o marca "No"');
      return;
    }
    if (tieneCronicas && !enfermedadesCronicas.trim()) {
      setMensajeError('Anota cuáles son las enfermedades crónicas o marca "No"');
      return;
    }

    setMensajeError('');
    setCampoInvalido('');
    setCargando(true);

    // Reconstruimos la matrícula completa con el prefijo fijo "UP"
    const matricula = `UP${matriculaNum}`;

    try {
      const respuesta = await apiFetch('/api/pacientes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre,
          matricula,
          fecha_nacimiento: fechaNacimiento,
          correo,
          telefono,
          alergias,
          enfermedades_cronicas: enfermedadesCronicas,
        }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        // El backend manda 400 con el campo culpable si algo no pasa la
        // validación (matrícula repetida o mal formada, correo, teléfono)
        setMensajeError(datos.mensaje || 'No se pudo registrar al paciente');
        setCampoInvalido(datos.campo || '');
        return;
      }

      // Al guardar, vamos directo al expediente del paciente nuevo
      navigate(`/expediente/${datos.id}`);
    } catch {
      setMensajeError('No se pudo conectar con el servidor');
    } finally {
      setCargando(false);
    }
  };

  return (
    <Layout>
      <ContenedorPagina ancho="md">
        <EncabezadoPagina
          titulo="Registrar paciente"
          contexto="Registra a un alumno o al personal que aún no tiene expediente; solo nombre y matrícula son obligatorios."
        />

        <Tarjeta className="p-6">
          <form onSubmit={handleRegistrar}>
            <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
              {/* Nombre: ancho completo */}
              <Campo etiqueta="Nombre completo *" className="sm:col-span-2">
                <Entrada
                  invalido={campoInvalido === 'nombre'}
                  type="text"
                  placeholder="Ej. Juan Pérez García"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                />
              </Campo>

              {/* Matrícula + fecha de nacimiento en la misma fila */}
              <Campo etiqueta="Matrícula *">
                <EntradaConPrefijo
                  prefijo="UP"
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="240231"
                  value={matriculaNum}
                  onChange={(e) => setMatriculaNum(e.target.value.replace(/\D/g, ''))}
                />
              </Campo>
              <Campo etiqueta="Fecha de nacimiento">
                <Entrada
                  type="date"
                  className="dato"
                  value={fechaNacimiento}
                  onChange={(e) => setFechaNacimiento(e.target.value)}
                />
              </Campo>

              {/* Correo + teléfono en la misma fila */}
              <Campo etiqueta="Correo">
                <Entrada
                  type="email"
                  invalido={!correoValido || campoInvalido === 'correo'}
                  placeholder="nombre@gmail.com"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                />
                {!correoValido && (
                  <span className="mt-1 block text-sm text-urgente-600">
                    El correo no tiene un formato válido
                  </span>
                )}
              </Campo>
              <Campo etiqueta="Teléfono">
                <Entrada
                  invalido={campoInvalido === 'telefono'}
                  type="tel"
                  className="dato"
                  placeholder="10 dígitos"
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value)}
                />
              </Campo>

              {/* Alergias y crónicas lado a lado, con toggle Sí/No */}
              <div>
                <ToggleSiNo
                  etiqueta="¿Tiene alergias?"
                  valor={tieneAlergias}
                  alCambiar={(v) => { setTieneAlergias(v); if (!v) setAlergias(''); }}
                />
                {tieneAlergias && (
                  <div className="mt-2">
                    <ComboMultiple
                      opciones={ALERGIAS_COMUNES}
                      value={alergias}
                      onChange={setAlergias}
                      placeholder="Buscar o escribir alergia…"
                    />
                  </div>
                )}
              </div>
              <div>
                <ToggleSiNo
                  etiqueta="¿Tiene enfermedades crónicas?"
                  valor={tieneCronicas}
                  alCambiar={(v) => { setTieneCronicas(v); if (!v) setEnfermedadesCronicas(''); }}
                />
                {tieneCronicas && (
                  <div className="mt-2">
                    <ComboMultiple
                      opciones={ENFERMEDADES_CRONICAS_COMUNES}
                      value={enfermedadesCronicas}
                      onChange={setEnfermedadesCronicas}
                      placeholder="Buscar o escribir enfermedad…"
                    />
                  </div>
                )}
              </div>
            </div>

            {mensajeError && (
              <p className="mt-4 text-sm font-medium text-urgente-600">{mensajeError}</p>
            )}

            <BarraAcciones>
              <Boton type="submit" disabled={cargando}>
                <UserPlus size={16} strokeWidth={2} />
                {cargando ? 'Registrando…' : 'Registrar paciente'}
              </Boton>
            </BarraAcciones>
          </form>
        </Tarjeta>

        {/* Patrón formulario + lista: los últimos registrados */}
        {recientes.length > 0 && (
          <Tarjeta className="mt-6">
            <header className="border-b border-tinta-100 px-5 py-4">
              <h2 className="font-titulo text-base font-semibold tracking-tight text-tinta-900">
                Registrados recientemente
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
