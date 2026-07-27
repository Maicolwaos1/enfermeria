/* ============================================================
   SISTEMA DE UI COMPARTIDO — única fuente de verdad del frontend
   ============================================================
   Reglas de DESIGN_PLAN §3-§5. Ninguna pantalla define su propio
   botón, input, tarjeta ni badge: todo se importa de aquí.

   COLOR      tinta (texto, bordes, superficies) · eucalipto (acción)
              aviso (stock bajo, consulta en curso) · urgente (alergias,
              acciones destructivas). Cero colores literales.
   FORMA      rounded-control para controles, rounded-panel para
              tarjetas, modales y dropdowns. rounded-full solo en chips
              de selección y círculos de iniciales.
   ELEVACIÓN  sin sombra, salvo lo que flota (dropdown y modal), que usa
              SOMBRA_FLOTANTE.
   FOCO       todo control interactivo lleva ANILLO_FOCO.
   TEXTO      títulos en font-titulo; los datos que se comparan o suman
              (matrículas, cantidades, fechas, horas) con la clase .dato.
   ANCHOS     ContenedorPagina: sm 640px (Login, Buscar) · md 720px
              (formularios de 2 columnas) · full (dashboards).
   ============================================================ */
import React, { useState, useRef, useEffect, useId } from 'react';
import { TriangleAlert, X, Plus } from 'lucide-react';

// Anillo de foco visible: obligatorio en todo control interactivo (§4)
const ANILLO_FOCO =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eucalipto-500 ' +
  'focus-visible:ring-offset-2 focus-visible:ring-offset-papel';

// Única sombra del sistema, solo para lo que flota sobre la página (§4)
const SOMBRA_FLOTANTE = 'shadow-[0_8px_24px_-6px_rgba(26,28,24,0.18)]';

// ---------- 1. Contenedor y encabezado de página ----------
const ANCHOS = {
  sm: 'max-w-[640px]',
  md: 'max-w-[720px]',
  full: '',
};

export function ContenedorPagina({ ancho = 'full', children }) {
  return <div className={ANCHOS[ancho] || ''}>{children}</div>;
}

// Título de pantalla + una línea de contexto. El título va en sentence
// case (lo decide cada pantalla) y en la fuente condensada.
export function EncabezadoPagina({ titulo, contexto }) {
  return (
    <header className="mb-6">
      <h1 className="font-titulo text-xl font-semibold tracking-tight text-tinta-900">{titulo}</h1>
      {contexto && <p className="mt-0.5 text-sm text-tinta-500">{contexto}</p>}
    </header>
  );
}

// ---------- 2. Labels y campos ----------
// Etiqueta es un <label> real. Se asocia con su control por htmlFor, que
// normalmente pone <Campo>; sin htmlFor sirve para rotular grupos.
export function Etiqueta({ htmlFor, children }) {
  return (
    <label htmlFor={htmlFor} className="mb-1 block text-sm font-normal text-tinta-600">
      {children}
    </label>
  );
}

// Campo = etiqueta + control asociados. El id lo genera React, así que
// ninguna pantalla tiene que inventarlo ni puede repetirlo.
// Acepta el control directo o una función que lo recibe:
//   <Campo etiqueta="Correo"><Entrada … /></Campo>
//   <Campo etiqueta="Alergias">{(id) => <ComboMultiple id={id} … />}</Campo>
export function Campo({ etiqueta, error, className = '', children }) {
  const id = useId();

  // El control puede venir acompañado de más nodos (un mensaje de
  // validación debajo, por ejemplo). El id se le pone SOLO al primer
  // elemento —el campo— y el resto pasa intacto. Clonar el conjunto
  // completo daría un elemento con type undefined y tumbaría la pantalla.
  let contenido;
  if (typeof children === 'function') {
    contenido = children(id);
  } else {
    const hijos = React.Children.toArray(children);
    const primero = hijos.findIndex((hijo) => React.isValidElement(hijo));
    contenido = hijos.map((hijo, i) =>
      i === primero ? React.cloneElement(hijo, { id }) : hijo
    );
  }

  return (
    <div className={className}>
      <Etiqueta htmlFor={id}>{etiqueta}</Etiqueta>
      {contenido}
      {error && <p className="mt-1 text-sm text-urgente-600">{error}</p>}
    </div>
  );
}

// ---------- 3. Campos ----------
// Padding explícito para que TODOS los campos midan igual lado a lado:
// Entrada, Area, Selector, EntradaConPrefijo y los dos comboboxes.
const CLASE_CAMPO =
  'w-full rounded-control border border-tinta-200 bg-hoja px-3 py-2 text-sm text-tinta-800 ' +
  'placeholder:text-tinta-500 focus:border-eucalipto-500 focus:ring-1 focus:ring-eucalipto-500';
const CLASE_CAMPO_INVALIDO =
  'border-urgente-600 focus:border-urgente-600 focus:ring-urgente-600';

export function Entrada({ invalido = false, className = '', ...props }) {
  return (
    <input
      className={`${CLASE_CAMPO} ${invalido ? CLASE_CAMPO_INVALIDO : ''} ${className}`}
      {...props}
    />
  );
}

export function Area({ invalido = false, className = '', ...props }) {
  return (
    <textarea
      className={`${CLASE_CAMPO} resize-y ${invalido ? CLASE_CAMPO_INVALIDO : ''} ${className}`}
      {...props}
    />
  );
}

export function Selector({ className = '', children, ...props }) {
  return (
    <select className={`${CLASE_CAMPO} ${className}`} {...props}>
      {children}
    </select>
  );
}

// Campo con prefijo fijo (la matrícula "UP"). Misma altura que Entrada.
export function EntradaConPrefijo({ prefijo, className = '', ...props }) {
  return (
    <div className="flex items-center rounded-control border border-tinta-200 bg-hoja focus-within:border-eucalipto-500 focus-within:ring-1 focus-within:ring-eucalipto-500">
      <span className="dato pl-3 text-sm font-medium text-tinta-500">{prefijo}</span>
      <input
        className={`dato w-full rounded-control border-0 bg-transparent py-2 pl-1 pr-3 text-sm text-tinta-800 placeholder:font-sans placeholder:text-tinta-500 focus:ring-0 ${className}`}
        {...props}
      />
    </div>
  );
}

// ---------- Comboboxes con autocompletado ----------
// Hook interno: cierra el desplegable al hacer clic fuera del componente.
function useCerrarFuera(alCerrar) {
  const ref = useRef(null);
  useEffect(() => {
    const fuera = (e) => {
      if (ref.current && !ref.current.contains(e.target)) alCerrar();
    };
    document.addEventListener('mousedown', fuera);
    return () => document.removeEventListener('mousedown', fuera);
  }, [alCerrar]);
  return ref;
}

const CLASE_DESPLEGABLE =
  `absolute z-20 mt-1 max-h-52 w-full overflow-auto rounded-panel border border-tinta-200 ` +
  `bg-hoja py-1 ${SOMBRA_FLOTANTE}`;
const CLASE_OPCION =
  `w-full px-3 py-2 text-left text-sm text-tinta-700 transition-colors duration-150 ` +
  `hover:bg-tinta-50 ${ANILLO_FOCO}`;

// Selección MÚLTIPLE con chips (alergias, enfermedades crónicas).
// value / onChange trabajan con un string separado por comas para no
// cambiar el formato con que se guardan estos campos en la BD.
export function ComboMultiple({ id, opciones = [], value = '', onChange, placeholder = 'Buscar o escribir…' }) {
  const [texto, setTexto] = useState('');
  const [abierto, setAbierto] = useState(false);
  const ref = useCerrarFuera(() => setAbierto(false));

  const seleccion = value.split(',').map((s) => s.trim()).filter(Boolean);
  const yaEsta = (v) => seleccion.some((s) => s.toLowerCase() === v.trim().toLowerCase());

  const agregar = (item) => {
    const limpio = item.trim();
    if (limpio && !yaEsta(limpio)) onChange([...seleccion, limpio].join(', '));
    setTexto('');
  };
  const quitar = (item) => onChange(seleccion.filter((s) => s !== item).join(', '));

  const filtradas = opciones.filter(
    (o) => o.toLowerCase().includes(texto.toLowerCase()) && !yaEsta(o)
  );
  const puedeCrear =
    texto.trim() && !opciones.some((o) => o.toLowerCase() === texto.trim().toLowerCase()) && !yaEsta(texto);

  return (
    <div className="relative" ref={ref}>
      <div className="flex flex-wrap items-center gap-1.5 rounded-control border border-tinta-200 bg-hoja px-3 py-2 focus-within:border-eucalipto-500 focus-within:ring-1 focus-within:ring-eucalipto-500">
        {seleccion.map((item) => (
          <span
            key={item}
            className="inline-flex items-center gap-1 rounded-full bg-eucalipto-50 px-2.5 py-0.5 text-sm text-eucalipto-800"
          >
            {item}
            <button
              type="button"
              onClick={() => quitar(item)}
              aria-label={`Quitar ${item}`}
              className={`rounded-full text-eucalipto-600 transition-colors duration-150 hover:text-eucalipto-800 ${ANILLO_FOCO}`}
            >
              <X size={12} strokeWidth={2.5} />
            </button>
          </span>
        ))}
        <input
          id={id}
          className="min-w-[8rem] flex-1 border-0 p-0 text-sm text-tinta-800 placeholder:text-tinta-500 focus:ring-0"
          placeholder={seleccion.length ? '' : placeholder}
          value={texto}
          onChange={(e) => { setTexto(e.target.value); setAbierto(true); }}
          onFocus={() => setAbierto(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); if (texto.trim()) agregar(texto); }
            if (e.key === 'Backspace' && !texto && seleccion.length) quitar(seleccion[seleccion.length - 1]);
          }}
        />
      </div>

      {abierto && (filtradas.length > 0 || puedeCrear) && (
        <ul className={CLASE_DESPLEGABLE}>
          {puedeCrear && (
            <li>
              <button
                type="button"
                onClick={() => agregar(texto)}
                className={`${CLASE_OPCION} flex items-center gap-2 font-medium text-eucalipto-700`}
              >
                <Plus size={14} strokeWidth={2.5} /> Agregar “{texto.trim()}”
              </button>
            </li>
          )}
          {filtradas.map((o) => (
            <li key={o}>
              <button type="button" onClick={() => agregar(o)} className={CLASE_OPCION}>
                {o}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Selección SIMPLE (nombre de medicamento, unidad). El input ES el valor:
// escribir es texto libre y el desplegable sugiere opciones del catálogo.
export function ComboSimple({ id, opciones = [], value = '', onChange, placeholder = 'Buscar o escribir…' }) {
  const [abierto, setAbierto] = useState(false);
  const ref = useCerrarFuera(() => setAbierto(false));

  const filtradas = opciones.filter((o) => o.toLowerCase().includes((value || '').toLowerCase()));

  return (
    <div className="relative" ref={ref}>
      <input
        id={id}
        className={CLASE_CAMPO}
        placeholder={placeholder}
        value={value}
        onChange={(e) => { onChange(e.target.value); setAbierto(true); }}
        onFocus={() => setAbierto(true)}
      />
      {abierto && filtradas.length > 0 && (
        <ul className={CLASE_DESPLEGABLE}>
          {filtradas.map((o) => (
            <li key={o}>
              <button
                type="button"
                onClick={() => { onChange(o); setAbierto(false); }}
                className={CLASE_OPCION}
              >
                {o}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ---------- 4. Toggle Sí/No (segmented control) ----------
// El botón activo se distingue por fondo hoja + borde, no por sombra (§4).
export function ToggleSiNo({ valor, alCambiar, etiqueta }) {
  const base = `rounded-control border px-4 py-1.5 text-sm font-medium transition-colors duration-150 ${ANILLO_FOCO}`;
  const activo = 'border-tinta-200 bg-hoja text-tinta-900';
  const inactivo = 'border-transparent text-tinta-500 hover:text-tinta-800';
  return (
    <div>
      {etiqueta && (
        <span className="mb-1 block text-sm font-normal text-tinta-600">{etiqueta}</span>
      )}
      <div role="group" aria-label={etiqueta} className="inline-flex rounded-control border border-tinta-200 bg-tinta-50 p-0.5">
        <button type="button" onClick={() => alCambiar(true)} className={`${base} ${valor ? activo : inactivo}`}>
          Sí
        </button>
        <button type="button" onClick={() => alCambiar(false)} className={`${base} ${!valor ? activo : inactivo}`}>
          No
        </button>
      </div>
    </div>
  );
}

// ---------- 5. Botones ----------
const VARIANTES_BOTON = {
  primario: 'bg-eucalipto-600 text-hoja hover:bg-eucalipto-700',
  contorno: 'border border-tinta-200 bg-hoja text-tinta-700 hover:border-eucalipto-500 hover:text-eucalipto-700',
  suave: 'bg-tinta-100 text-tinta-700 hover:bg-tinta-200',
  // urgente SOLO para acciones destructivas (eliminar)
  peligro: 'bg-urgente-600 text-hoja hover:bg-urgente-800',
};

const TAMANOS_BOTON = {
  md: 'px-5 py-2.5 text-sm',
  sm: 'px-3 py-1.5 text-sm',
};

export const Boton = React.forwardRef(function Boton(
  { variante = 'primario', tamano = 'md', className = '', children, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      className={`inline-flex items-center justify-center gap-1.5 rounded-control font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTES_BOTON[variante]} ${TAMANOS_BOTON[tamano]} ${ANILLO_FOCO} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
});

// Pie de formulario: acciones a la derecha, pegadas al borde de la
// tarjeta (sin hueco muerto debajo). Asume una <Tarjeta className="p-6">.
export function BarraAcciones({ className = '', children }) {
  return (
    <div
      className={`-mx-6 -mb-6 mt-6 flex flex-wrap justify-end gap-2 rounded-b-panel border-t border-tinta-100 px-6 py-4 ${className}`}
    >
      {children}
    </div>
  );
}

// ---------- Insignia (estados en una palabra) ----------
// El único badge del sistema. Reemplaza los pills de color inline.
const TONOS = {
  neutro: 'bg-tinta-100 text-tinta-800',
  activo: 'bg-eucalipto-50 text-eucalipto-800',
  aviso: 'bg-aviso-50 text-aviso-800',
  urgente: 'bg-urgente-50 text-urgente-800',
};

export function Insignia({ tono = 'neutro', className = '', children }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-titulo text-[11px] font-semibold uppercase tracking-[0.08em] ${TONOS[tono] || TONOS.neutro} ${className}`}
    >
      {children}
    </span>
  );
}

// ---------- Alerta (banner de página) ----------
// Para errores del servidor y avisos que afectan a toda la pantalla.
const BORDES_ALERTA = {
  neutro: 'border-tinta-200',
  activo: 'border-eucalipto-200',
  aviso: 'border-aviso-200',
  urgente: 'border-urgente-200',
};

export function Alerta({ tono = 'urgente', titulo, Icono, className = '', children }) {
  return (
    <div
      className={`flex items-start gap-3 rounded-panel border px-4 py-3 ${TONOS[tono] || TONOS.neutro} ${BORDES_ALERTA[tono] || BORDES_ALERTA.neutro} ${className}`}
      role={tono === 'urgente' ? 'alert' : undefined}
    >
      {Icono && <Icono size={18} strokeWidth={2} className="mt-0.5 shrink-0" />}
      <div className="min-w-0 flex-1 text-sm">
        {titulo && <p className="font-medium">{titulo}</p>}
        {children}
      </div>
    </div>
  );
}

// ---------- 6. Tarjetas ----------
export function Tarjeta({ className = '', children }) {
  return (
    <div className={`rounded-panel border border-tinta-200 bg-hoja ${className}`}>{children}</div>
  );
}

// ---------- Estado vacío ----------
// Un vacío es una invitación a actuar, no un "sin datos": siempre dice
// qué falta y, cuando aplica, ofrece el botón para resolverlo.
export function EstadoVacio({ Icono, titulo, descripcion, accion }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      {Icono && (
        <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-tinta-100 text-tinta-500">
          <Icono size={22} strokeWidth={2} />
        </span>
      )}
      <p className="font-titulo text-base font-semibold tracking-tight text-tinta-900">{titulo}</p>
      {descripcion && <p className="mt-1 max-w-sm text-sm text-tinta-500">{descripcion}</p>}
      {accion && <div className="mt-4">{accion}</div>}
    </div>
  );
}

// ---------- Esqueleto de carga ----------
// Mismas alturas que la fila real para que el layout no salte al cargar.
export function Esqueleto({ filas = 3 }) {
  return (
    <div className="divide-y divide-tinta-100" aria-hidden="true">
      {Array.from({ length: filas }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-3.5">
          <div className="h-5 flex-1 rounded-control bg-tinta-100 motion-safe:animate-pulse" />
          <div className="h-5 w-16 rounded-control bg-tinta-100 motion-safe:animate-pulse" />
          <div className="h-5 w-24 rounded-control bg-tinta-100 motion-safe:animate-pulse" />
        </div>
      ))}
    </div>
  );
}

// ---------- Tabla ----------
// encabezados: [{ texto, numerica }]. Las celdas numéricas van con .dato
// y alineadas a la derecha para poder compararlas de un vistazo.
export function Tabla({ encabezados = [], children }) {
  return (
    <div className="overflow-x-auto">
      <table className="tabla-responsiva w-full text-left">
        <thead>
          <tr className="border-b border-tinta-100">
            {encabezados.map((h, i) => (
              <th
                key={h.texto || i}
                className={`px-5 py-3 font-titulo text-[11px] font-semibold uppercase tracking-[0.08em] text-tinta-500 ${
                  h.numerica ? 'text-right' : ''
                }`}
              >
                {h.texto}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-tinta-100 text-sm text-tinta-800">{children}</tbody>
      </table>
    </div>
  );
}

export function Fila({ className = '', children }) {
  return (
    <tr className={`transition-colors duration-150 hover:bg-tinta-50 ${className}`}>{children}</tr>
  );
}

// `etiqueta` es el nombre de la columna: en móvil se pinta a la izquierda
// de la celda (ver .tabla-responsiva en index.css).
export function Celda({ numerica = false, etiqueta, className = '', children }) {
  return (
    <td
      data-etiqueta={etiqueta}
      className={`px-5 py-3.5 ${numerica ? 'dato text-right' : ''} ${className}`}
    >
      {children}
    </td>
  );
}

// ---------- Modal de confirmación (acciones destructivas) ----------
// Cierra con Escape, clic fuera o "Cancelar"; bloquea el scroll de la
// página y arranca con el foco en Cancelar, nunca en el botón destructivo.
export function ModalConfirmacion({
  abierto,
  titulo,
  descripcion,
  textoConfirmar = 'Eliminar',
  cargando = false,
  onConfirmar,
  onCancelar,
}) {
  const refCancelar = useRef(null);

  useEffect(() => {
    if (!abierto) return undefined;

    const alTeclear = (e) => {
      if (e.key === 'Escape') onCancelar();
    };
    document.addEventListener('keydown', alTeclear);

    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    refCancelar.current?.focus();

    return () => {
      document.removeEventListener('keydown', alTeclear);
      document.body.style.overflow = overflowPrevio;
    };
  }, [abierto, onCancelar]);

  if (!abierto) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-tinta-900/50 p-4"
      onClick={onCancelar}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-modal"
        className={`w-full max-w-md rounded-panel border border-tinta-200 bg-hoja p-6 ${SOMBRA_FLOTANTE}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-urgente-50 text-urgente-600">
            <TriangleAlert size={22} strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <h2 id="titulo-modal" className="font-titulo text-base font-semibold tracking-tight text-tinta-900">
              {titulo}
            </h2>
            <p className="mt-1 text-sm text-tinta-600">{descripcion}</p>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Boton ref={refCancelar} variante="suave" onClick={onCancelar} disabled={cargando}>
            Cancelar
          </Boton>
          <Boton variante="peligro" onClick={onConfirmar} disabled={cargando}>
            {cargando ? 'Eliminando…' : textoConfirmar}
          </Boton>
        </div>
      </div>
    </div>
  );
}

// ---------- Utilidades compartidas ----------
// Iniciales para los círculos de paciente (ej. "Juan Pérez" -> "JP").
// Privada: las pantallas usan <CirculoIniciales>, no esta función.
function iniciales(nombre) {
  return (nombre || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

// Círculo de iniciales (Buscar, Expediente, listas de pacientes)
export function CirculoIniciales({ nombre, tono = 'tinta', tamano = 'md' }) {
  const tonos = {
    tinta: 'bg-tinta-100 text-tinta-700',
    tintaFuerte: 'bg-tinta-800 text-hoja',
    eucalipto: 'bg-eucalipto-600 text-hoja',
  };
  const tamanos = {
    sm: 'h-9 w-9 text-sm',
    md: 'h-10 w-10 text-sm',
    lg: 'h-14 w-14 text-base',
  };
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full font-titulo font-semibold ${
        tonos[tono] || tonos.tinta
      } ${tamanos[tamano] || tamanos.md}`}
    >
      {iniciales(nombre)}
    </span>
  );
}
