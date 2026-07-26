/* ============================================================
   SISTEMA DE UI COMPARTIDO — reglas fijas de todo el frontend
   ============================================================
   Estas reglas viven SOLO aquí. Ninguna pantalla define sus propios
   anchos, labels, inputs ni botones: importa estos componentes.

   1. CONTENEDOR DE PÁGINA (<ContenedorPagina ancho="...">)
      - "sm"  = max 640px -> formularios simples (Login, Buscar)
      - "md"  = max 720px -> formularios con grid de 2 columnas
                            (Registrar paciente, Crear enfermera)
      - "full" (default)  -> dashboards a lo ancho (Inicio, Inventario,
                            Expediente)

   2. LABELS (<Etiqueta>): sentence case ("Nombre completo", nunca
      "NOMBRE COMPLETO"). text-sm, color secundario (marino-500),
      peso normal. La etiqueta jamás va en negritas ni mayúsculas.

   3. INPUTS (<Entrada> / <Area>): borde gris tenue por defecto
      (marino-200); el color de acento aparece SOLO en focus.
      El borde rojo existe únicamente como estado de error de
      validación (prop `invalido`).

   4. SÍ/NO (<ToggleSiNo>): segmented control de dos botones pill;
      nada de radios nativos del navegador.

   5. BOTONES (<Boton>): todos los CTAs miden igual (px-5 py-2.5,
      rounded-lg, text-sm font-medium). Variantes:
      - primario  (default): fondo salud-600 -> acciones principales
      - contorno: borde, para acciones secundarias
      - suave: gris marino, para cancelar
      tamano="sm" solo para botones dentro de tablas.

   6. TARJETAS (<Tarjeta>): borde marino-100, radio xl, sombra sm.
      <TarjetaMetrica> es la única tarjeta de métrica del sistema
      (Inicio e Inventario usan exactamente la misma).

   Paleta (index.css): marino = navegación/texto · salud = acción ·
   rojo/ámbar = SOLO alertas (stock bajo, alergias, en curso).
   ============================================================ */
import React from 'react';
import { TriangleAlert } from 'lucide-react';

// ---------- 1. Contenedor de página ----------
const ANCHOS = {
  sm: 'max-w-[640px]',
  md: 'max-w-[720px]',
  full: '',
};

export function ContenedorPagina({ ancho = 'full', children }) {
  return <div className={ANCHOS[ancho] || ''}>{children}</div>;
}

// Encabezado estándar de página: título + línea de contexto
export function EncabezadoPagina({ titulo, contexto }) {
  return (
    <header className="mb-6">
      <h1 className="text-2xl font-semibold tracking-tight text-marino-900">{titulo}</h1>
      {contexto && <p className="mt-0.5 text-sm text-marino-500">{contexto}</p>}
    </header>
  );
}

// ---------- 2. Labels ----------
export function Etiqueta({ children }) {
  return <span className="mb-1 block text-sm font-normal text-marino-600">{children}</span>;
}

// ---------- 3. Inputs ----------
const CLASE_CAMPO =
  'w-full rounded-lg border-marino-200 text-sm text-marino-800 placeholder:text-marino-400 ' +
  'focus:border-salud-500 focus:ring-salud-500';
const CLASE_CAMPO_INVALIDO = 'border-red-400 focus:border-red-500 focus:ring-red-500';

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

// Desplegable (select nativo) con el mismo borde/focus que Entrada
export function Selector({ className = '', children, ...props }) {
  return (
    <select className={`${CLASE_CAMPO} ${className}`} {...props}>
      {children}
    </select>
  );
}

// Campo con prefijo fijo (la matrícula "UP"): mismo borde/focus que Entrada
export function EntradaConPrefijo({ prefijo, className = '', ...props }) {
  return (
    <div className="flex items-center overflow-hidden rounded-lg border border-marino-200 bg-white focus-within:border-salud-500 focus-within:ring-1 focus-within:ring-salud-500">
      <span className="pl-3 text-sm font-semibold text-marino-500">{prefijo}</span>
      <input
        className={`w-full border-0 bg-transparent px-2 py-2.5 text-sm text-marino-800 placeholder:text-marino-400 focus:ring-0 ${className}`}
        {...props}
      />
    </div>
  );
}

// ---------- 4. Toggle Sí/No (segmented control) ----------
export function ToggleSiNo({ valor, alCambiar }) {
  const base = 'rounded-md px-4 py-1.5 text-sm font-medium transition-colors';
  return (
    <div className="inline-flex rounded-lg border border-marino-200 bg-marino-50 p-0.5">
      <button
        type="button"
        onClick={() => alCambiar(true)}
        className={`${base} ${valor ? 'bg-white text-salud-700 shadow-sm' : 'text-marino-500 hover:text-marino-700'}`}
      >
        Sí
      </button>
      <button
        type="button"
        onClick={() => alCambiar(false)}
        className={`${base} ${!valor ? 'bg-white text-salud-700 shadow-sm' : 'text-marino-500 hover:text-marino-700'}`}
      >
        No
      </button>
    </div>
  );
}

// ---------- 5. Botones ----------
const VARIANTES_BOTON = {
  primario: 'bg-salud-600 text-white hover:bg-salud-700',
  contorno: 'border border-marino-200 bg-white text-marino-600 hover:border-salud-500 hover:text-salud-700',
  suave: 'bg-marino-100 text-marino-600 hover:bg-marino-200',
  // rojo SOLO para acciones destructivas (eliminar)
  peligro: 'bg-red-600 text-white hover:bg-red-700',
};

const TAMANOS_BOTON = {
  md: 'px-5 py-2.5 text-sm',
  sm: 'px-3 py-1.5 text-xs',
};

export function Boton({ variante = 'primario', tamano = 'md', className = '', children, ...props }) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTES_BOTON[variante]} ${TAMANOS_BOTON[tamano]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

// ---------- 6. Tarjetas ----------
export function Tarjeta({ className = '', children }) {
  return (
    <div className={`rounded-xl border border-marino-100 bg-white shadow-sm ${className}`}>
      {children}
    </div>
  );
}

// La única tarjeta de métrica del sistema (Inicio e Inventario)
export function TarjetaMetrica({ Icono, etiqueta, valor, esAlerta = false }) {
  const activa = esAlerta && valor > 0; // rojo SOLO cuando hay algo que alertar
  return (
    <Tarjeta className="flex items-center gap-4 p-5">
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
    </Tarjeta>
  );
}

// ---------- Modal de confirmación (acciones destructivas) ----------
// Un solo modal para todos los flujos de eliminar: título, descripción
// y botón de confirmar en rojo. Clic fuera o "Cancelar" lo cierran.
export function ModalConfirmacion({
  abierto,
  titulo,
  descripcion,
  textoConfirmar = 'Eliminar',
  cargando = false,
  onConfirmar,
  onCancelar,
}) {
  if (!abierto) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-marino-900/50 p-4"
      onClick={onCancelar}
    >
      <div
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
            <TriangleAlert size={22} strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-semibold tracking-tight text-marino-900">{titulo}</h2>
            <p className="mt-1 text-sm text-marino-600">{descripcion}</p>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Boton variante="suave" onClick={onCancelar} disabled={cargando}>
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
// Iniciales para los círculos de paciente (ej. "Juan Pérez" -> "JP")
export function iniciales(nombre) {
  return (nombre || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

// Círculo de iniciales (Buscar, Expediente, listas de pacientes)
export function CirculoIniciales({ nombre, tono = 'marino', tamano = 'md' }) {
  const tonos = {
    marino: 'bg-marino-100 text-marino-700',
    marinoFuerte: 'bg-marino-700 text-white',
    salud: 'bg-salud-600 text-white',
  };
  const tamanos = {
    sm: 'h-9 w-9 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-14 w-14 text-lg',
  };
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${tonos[tono]} ${tamanos[tamano]}`}
    >
      {iniciales(nombre)}
    </span>
  );
}
