# Plan de rediseño — Sistema de Enfermería UPA

Documento de dirección de diseño. Claude Code debe seguirlo al pie de la letra:
cada color, tamaño y radio sale de aquí. Si algo no está en este documento,
no se inventa: se pregunta.

---

## 0. Contexto

- **Producto:** sistema de gestión de la enfermería de una universidad.
- **Usuario real:** una enfermera en un escritorio, atendiendo alumnos que
  llegan caminando. Trabaja rápido, con interrupciones, y necesita leer datos
  correctos a la primera (dosis, alergias, matrículas, horas).
- **Trabajo de la pantalla principal:** responder "¿quién está aquí ahorita y
  qué necesito hacer?" — no presumir totales acumulados.
- **Stack:** React + Vite + Tailwind v4 + `@tailwindcss/forms`, backend
  Express + MySQL.

**Antes de empezar, leer:** `src/ui.jsx`, `src/index.css`, `src/Layout.jsx`,
`src/Sidebar.jsx`, `src/Dashboard.jsx`, `src/Inventario.jsx`,
`src/Expediente.jsx`, `src/BuscarPaciente.jsx`, `src/RegistrarPaciente.jsx`,
`src/Login.jsx`.

---

## 1. Reglas de oro

1. **`ui.jsx` es la única fuente de verdad.** Ninguna pantalla define su propio
   botón, input, badge, tarjeta, estado vacío ni skeleton. Si una pantalla
   necesita algo nuevo, se agrega a `ui.jsx` y se usa desde ahí.
2. **Cero colores literales fuera de `index.css`.** Nada de `#334155`,
   `text-slate-700`, `bg-red-50`, `border-gray-200` en los componentes. Todo
   sale de los tokens.
3. **Cero utilidades default de Tailwind para color, radio y sombra.** Si
   aparece `rounded-lg`, `shadow-md`, `blue-500` o `gray-100`, está mal.
4. **Una sola decisión audaz** (el tablero de turno, §6). Todo lo demás:
   callado, hairline, plano.
5. **No agregar dependencias.** Ni librerías de componentes, ni de animación,
   ni de gráficas. Lo que ya está, basta.

---

## 2. Tokens — reemplazar el `@theme` de `src/index.css`

Sustituir **todo** el bloque `@theme` y el `@import` de Poppins por esto:

```css
/* src/index.css */
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Sans+Condensed:wght@500;600&family=IBM+Plex+Mono:wght@400;500&display=swap');

@import 'tailwindcss';
@plugin '@tailwindcss/forms';

/* ============================================================
   PALETA DEL SISTEMA
   tinta      -> texto, navegación, bordes, superficies neutras
   eucalipto  -> acción (botones primarios, focus, selección)
   aviso      -> stock bajo, por vencer, consulta en curso
   urgente    -> alergias, vencido, acciones destructivas
   Los rojos/ámbar NUNCA se usan en controles normales.
   ============================================================ */
@theme {
  --font-sans: 'IBM Plex Sans', system-ui, sans-serif;
  --font-titulo: 'IBM Plex Sans Condensed', 'IBM Plex Sans', sans-serif;
  --font-dato: 'IBM Plex Mono', ui-monospace, monospace;

  --color-tinta-50:  #F7F7F4;
  --color-tinta-100: #EBEBE6;
  --color-tinta-200: #D6D7D0;
  --color-tinta-300: #B4B6AD;
  --color-tinta-400: #8C8F86;
  --color-tinta-500: #6C6F67;
  --color-tinta-600: #545750;
  --color-tinta-700: #3E413B;
  --color-tinta-800: #2B2E29;
  --color-tinta-900: #1A1C18;

  --color-eucalipto-50:  #EFF3EE;
  --color-eucalipto-100: #DAE4D8;
  --color-eucalipto-200: #B6C9B3;
  --color-eucalipto-300: #8EAC8A;
  --color-eucalipto-400: #6C9067;
  --color-eucalipto-500: #53774E;
  --color-eucalipto-600: #41613E;
  --color-eucalipto-700: #354E33;
  --color-eucalipto-800: #2A3E29;
  --color-eucalipto-900: #22321F;

  --color-aviso-50:  #FBF3E2;
  --color-aviso-200: #E8CE93;
  --color-aviso-600: #A8741A;
  --color-aviso-800: #6E4A0D;

  --color-urgente-50:  #F9EAE7;
  --color-urgente-200: #E9BCB3;
  --color-urgente-600: #A63A2A;
  --color-urgente-800: #71251A;

  --color-papel: #F7F7F4;   /* fondo de la app */
  --color-hoja:  #FFFFFF;   /* fondo de tarjetas y tablas */

  --radius-control: 5px;    /* inputs, botones, chips cuadrados */
  --radius-panel:   9px;    /* tarjetas, modales, dropdowns */
}

body {
  background-color: var(--color-papel);
  color: var(--color-tinta-800);
  min-height: 100vh;
  -webkit-font-smoothing: antialiased;
}

/* Los identificadores y cantidades se ven como identificadores */
.dato {
  font-family: var(--font-dato);
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.01em;
}
```

> Nota Tailwind v4: `--color-tinta-800` habilita `text-tinta-800`,
> `bg-tinta-800`, `border-tinta-800`, etc. `--font-titulo` habilita
> `font-titulo`. `--radius-panel` habilita `rounded-panel`.

---

## 3. Tipografía — tres roles, sin excepciones

| Rol | Face | Dónde | Tratamiento |
|---|---|---|---|
| Título | `font-titulo` (Plex Sans Condensed) | `EncabezadoPagina`, títulos de tarjeta, encabezados de tabla, eyebrows | `tracking-tight`, peso 600 |
| Cuerpo | `font-sans` (Plex Sans) | labels, párrafos, botones, texto de tabla | peso 400/500 |
| Dato | `font-dato` (Plex Mono) vía clase `.dato` | matrícula, folio, dosis, existencias, fechas, horas, tiempo transcurrido | tabular-nums siempre |

**Escala fija.** No usar tamaños fuera de esta lista:

- `text-[11px]` — eyebrows y etiquetas de tabla, en `font-titulo`, uppercase, `tracking-[0.08em]`
- `text-sm` — cuerpo, labels, inputs, botones (tamaño base de la app)
- `text-base` — títulos de tarjeta y de modal
- `text-xl` — `EncabezadoPagina`
- `text-3xl` — solo números protagonistas del tablero de turno

**Regla dura:** cualquier número que el usuario compare, sume o lea de una
columna lleva `.dato`. Sin esto las cifras bailan al actualizarse.

---

## 4. Forma, elevación y foco

- **Radios:** solo `rounded-control` y `rounded-panel`. `rounded-full`
  únicamente en chips de selección y círculos de iniciales.
- **Bordes:** hairline `border border-tinta-200` para todo lo que está
  apoyado en la página. Divisores internos: `divide-tinta-100`.
- **Sombras:** prohibidas salvo en lo que *flota* — dropdown de combobox y
  modal. Ambos usan la misma:
  `shadow-[0_8px_24px_-6px_rgba(26,28,24,0.18)]`.
  Quitar `shadow-sm` de `Tarjeta`, `TarjetaMetrica` y del `ToggleSiNo`; el
  botón activo del toggle se distingue por `bg-hoja` + `border-tinta-200`.
- **Foco (obligatorio, hoy no existe):** todo control interactivo —
  `Boton`, botones de chip, items de dropdown, toggle, links de sidebar —
  lleva:
  `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eucalipto-500 focus-visible:ring-offset-2 focus-visible:ring-offset-papel`
- **Transiciones:** solo `transition-colors duration-150`. Nada de
  `transition-all`, escalas, ni animaciones de entrada. Respetar
  `prefers-reduced-motion` en el único lugar que tendrá movimiento (el
  contador del tablero, §6).

---

## 5. Arreglos y adiciones en `src/ui.jsx`

### 5.1 Bugs a corregir

1. **Altura de campos inconsistente.** `Entrada` hereda el padding del plugin
   de forms; `EntradaConPrefijo` lo define a mano (`px-2 py-2.5`). Se ven
   desalineados lado a lado en el grid de Registrar paciente. Definir padding
   explícito `px-3 py-2` en `CLASE_CAMPO` y usar exactamente el mismo en
   `EntradaConPrefijo`, `Selector`, `Area`, `ComboSimple` y el contenedor de
   `ComboMultiple`. Verificar que las cinco midan igual.
2. **`CLASE_CAMPO` trae `border-tinta-200` sin la clase `border`.** Solo
   funciona porque el plugin inyecta el ancho. Agregar `border` explícito.
3. **`body` usaba `#334155`** (slate-700, fuera de paleta). Ya resuelto en §2.
4. **`ModalConfirmacion`:** agregar cierre con `Escape`, `role="dialog"`,
   `aria-modal="true"`, bloqueo de scroll del body mientras está abierto, y
   foco inicial en el botón Cancelar (no en el destructivo).
5. **Vocabulario de elevación mezclado** (`shadow-sm`/`lg`/`xl`): unificar
   según §4.
6. **`TarjetaMetrica`** desaparece — la reemplaza §6.

### 5.2 Primitivas nuevas (faltan y son el 80% del pulido percibido)

```
Insignia({ tono, children })
  tonos: neutro | activo | aviso | urgente
  pill, text-[11px], font-titulo, uppercase, tracking-[0.08em],
  fondo -50 + texto -800 del tono. Reemplaza los colores inline que hoy
  están regados en Inventario y Expediente.

EstadoVacio({ Icono, titulo, descripcion, accion })
  Centrado, icono en círculo tinta-100, título en font-titulo,
  descripción text-sm tinta-500, y un <Boton> opcional.
  Un estado vacío es una invitación a actuar, no un "Sin datos".

Esqueleto({ filas })
  Barras tinta-100 con pulso suave, con la misma altura de fila que la
  tabla real para que no salte el layout. Usar en Inventario, Buscar y
  Expediente mientras carga.

Alerta({ tono, titulo, children })
  Banner inline para errores de servidor y avisos de página.
  Mismos tonos que Insignia.

Tabla / Fila / Celda
  Encabezado en font-titulo uppercase text-[11px] tinta-500,
  filas con divide-tinta-100, hover bg-tinta-50, celdas numéricas
  con .dato y alineadas a la derecha.
```

### 5.3 Copy (aplica en todas las pantallas)

- Errores: qué pasó y cómo se arregla, sin disculpas ni vaguedad.
  "No se pudo guardar: la matrícula ya está registrada." no "Ocurrió un error."
- Vacíos: "Nadie en la enfermería ahora" + botón "Registrar visita".
- Un verbo mantiene su nombre en todo el flujo: si el botón dice "Dar de alta",
  el toast dice "Paciente dado de alta". Nada de "Enviar".
- Archivados (soft delete): la vista necesita su propio texto que explique qué
  hay ahí y que se puede restaurar.

---

## 6. Elemento firma — Tablero de turno

**Reemplaza las tarjetas de KPI del Dashboard.** Las cuatro tarjetas de
totales son el tell más fuerte de plantilla: nadie que trabaja en una
enfermería abre el sistema para ver acumulados.

Lo primero de la pantalla es la lista de **quién está en la enfermería ahorita**:

```
┌──────────────────────────────────────────────────────────────┐
│ EN LA ENFERMERÍA                                    3 alumnos│  <- eyebrow condensed
├──────────────────────────────────────────────────────────────┤
│ ●  JP   Juan Pérez            UP240231   Dolor abdominal     │
│    urgente                    .dato                 [38 min] │  <- .dato, corre solo
│ ─────────────────────────────────────────────────────────────│
│ ●  ML   María López           UP240118   Curación            │
│                                                     [12 min] │
└──────────────────────────────────────────────────────────────┘
```

Reglas:

- Ordenado por **tiempo transcurrido descendente**: el que lleva más rato
  esperando va arriba. El orden codifica algo verdadero, no es decorativo.
- El tiempo se recalcula cada 30 s en el cliente (`setInterval`), en `.dato`.
  Con `prefers-reduced-motion` sigue actualizándose, solo sin transición.
- Un punto `urgente` a la izquierda **solo** si el expediente del alumno tiene
  alergias o condición crónica registrada. Es la información que salva el día
  y hoy está enterrada en el expediente.
- Si no hay nadie: `EstadoVacio` con "Nadie en la enfermería ahora" y el botón
  para registrar una visita.
- Debajo del tablero, y solo debajo: una franja discreta de tres cifras
  operativas del día (visitas de hoy, medicamentos con stock bajo, por vencer
  este mes) en una sola línea con `.dato` y separadores hairline. Sin iconos en
  círculos, sin tarjetas, sin sombras. La cifra de stock bajo lleva
  `Insignia tono="aviso"` cuando es mayor que cero y navega a Inventario
  filtrado.

Aquí se gasta toda la audacia del diseño. El resto de la app queda quieto.

---

## 7. Piso de calidad (sin anunciarlo en la UI)

- Responsive hasta 375 px: el tablero pasa a lista apilada; las tablas de
  Inventario y Expediente pasan a tarjetas por fila. El sidebar colapsa.
- Foco visible en todo control (§4). Navegación completa con teclado.
- Contraste mínimo AA: verificar `eucalipto-600` sobre blanco y texto blanco
  sobre `eucalipto-600`.
- `aria-live="polite"` en el contador de personas en enfermería.
- Cada input con `id` y `<label htmlFor>` real — hoy `Etiqueta` renderiza un
  `<span>` suelto, que no asocia nada. Cambiarlo a `<label>` y pasar `htmlFor`.

---

## 8. Orden de ejecución

Un commit por paso, verificando en el navegador entre cada uno:

1. Tokens y tipografía en `index.css` (§2). La app se va a ver rara hasta el
   paso 2 — es esperado.
2. `ui.jsx`: reemplazar `marino-*` por `tinta-*`, `salud-*` por `eucalipto-*`,
   radios y sombras según §4, y los seis arreglos de §5.1.
3. Barrer las pantallas: eliminar todo color, radio y sombra literal;
   sustituir por los componentes de `ui.jsx`. `grep -rn "marino-\|salud-\|slate-\|gray-\|rounded-lg\|rounded-xl\|shadow-" src/` debe quedar limpio.
4. Primitivas nuevas de §5.2 + aplicarlas donde correspondan.
5. Tablero de turno (§6) — requiere un endpoint que devuelva las visitas
   abiertas con hora de inicio, motivo y bandera de alergia/crónica. Si no
   existe, agregarlo al backend.
6. Copy de §5.3 en errores, vacíos y confirmaciones.
7. Pasada de responsive y accesibilidad (§7).
8. README real: qué es el sistema, para quién, cómo se corre, capturas.
   Hoy sigue el default de Vite y es lo primero que ve quien abre el repo.

---

## 8.1 Addendum — hallazgos de la revisión visual del paso 1

Se aplican durante los pasos 2-4, no antes.

**§5.1 — arreglos adicionales de `ui.jsx`**

7. **Sidebar:** el item activo hoy es texto blanco sin fondo, invisible.
   Estado activo explícito: `bg-tinta-100`, texto `tinta-900` y barra de 2px
   `eucalipto-600` pegada al borde izquierdo. Item inactivo `tinta-600` con
   hover a `tinta-900`.
8. **`EncabezadoPagina` en sentence case**, no Title Case: "Registrar
   paciente", "Inventario de medicamentos", "Crear enfermera". Mismo criterio
   que ya aplica a los labels.
9. **Fecha del dashboard** sale "Domingo, 26 De Julio" — hay un `capitalize`
   o title-case manual rompiendo la preposición. Formatear con
   `Intl.DateTimeFormat('es-MX')` y capitalizar solo la primera letra.
10. **Botones de acción principal de los formularios** (Registrar paciente,
    Crear enfermera, Iniciar sesión, Agregar medicamento) quedan pegados al
    fondo de la tarjeta tras un `<hr>` con un hueco grande debajo. Quitar el
    `hr`, poner el botón en una barra de acciones alineada a la derecha con
    `border-t tinta-100` y sin espacio muerto.

**§5.2 — dónde aplicar las primitivas nuevas**

- **`Insignia`:** en Inventario la columna Estado mezcla "Stock ok" como texto
  en negritas y "Stock bajo" como pill. Los dos son `Insignia` (tono neutro /
  tono aviso). Stock bajo es **aviso**, no urgente; `urgente` se reserva para
  alergias y vencidos.
- **`EstadoVacio`:** la tarjeta "Consulta" del expediente hoy es un rectángulo
  vacío con un título. O tiene contenido o tiene `EstadoVacio` con acción
  ("Registrar consulta"), nunca vacía.
- **`.dato`:** columna Cantidad del inventario, matrículas UP2402xx de todas
  las listas, y fechas del historial. Cantidad alineada a la derecha.

**§6 — confirmación**

El "Bienvenida, {nombre}" del dashboard desaparece junto con las cuatro
tarjetas de métrica. Lo primero de la pantalla es el tablero de turno. La
franja de cifras operativas va debajo y en una sola línea.

**Layout**

- **Expediente:** el círculo de iniciales flota fuera de la columna del
  contenido. Debe alinearse con el borde izquierdo de las tarjetas.
- **Login:** la tarjeta queda desproporcionadamente alta por el hueco del
  botón. Al arreglar el punto 10 se resuelve; verificar.

---

## 9. Qué NO hacer

- No agregar gradientes, glassmorphism, sombras de colores ni bordes
  redondeados grandes.
- No poner emojis en encabezados ni en botones.
- No usar SVG sueltos bajados de internet: solo `lucide-react`, mismo
  `strokeWidth={2}`, mismo tamaño por contexto, y menos iconos de los que
  parezca que hacen falta.
- No agregar gráficas al dashboard. No hay una pregunta real que respondan.
- No usar marcadores numerados 01 / 02 / 03 en ningún lado: nada aquí es una
  secuencia.
- No dejar `console.log` ni clases muertas al terminar cada paso.
