# Enfermería UPA

Sistema de gestión para la enfermería de una universidad: expedientes de alumnos,
consultas del día e inventario de medicamentos, en una sola pantalla por tarea.

## Qué es y para quién

No es un CRUD genérico de "pacientes". Está construido alrededor de una persona
concreta: **la enfermera en su escritorio**, atendiendo alumnos que llegan
caminando, trabajando rápido y con interrupciones. Eso decide todo lo demás.

Por eso la pantalla de inicio **no muestra totales acumulados**, sino la única
pregunta que importa a media jornada: *¿quién está aquí ahorita y qué necesito
hacer?* El tablero de turno lista a quienes tienen una consulta abierta,
ordenados por **tiempo de espera descendente** —el que lleva más rato, arriba— y
marca con un punto rojo a quien tiene **alergias o enfermedades crónicas
registradas**, que es el dato que evita un accidente y normalmente está enterrado
en el expediente.

![Tablero de turno: quién está en la enfermería ahora](docs/tablero-de-turno.png)


Lo que resuelve, en el orden en que ocurre un día normal:

- **Llega un alumno** → se busca por matrícula (`UP240231`) y se abre su expediente.
- **Se registra la visita** con el motivo, y aparece en el tablero con su contador.
- **Se atiende**: el expediente muestra arriba las alertas médicas, y el historial
  es una línea de tiempo con diagnóstico y medicamento de cada visita anterior.
- **Se cierra la consulta** con diagnóstico y, si se recetó algo, **el stock del
  medicamento se descuenta solo** del inventario.
- **El inventario avisa** cuándo un medicamento cayó por debajo de su mínimo.

Otros detalles pensados para capturar rápido y sin errores: catálogos con
autocompletado para alergias, enfermedades crónicas, medicamentos y motivos de
visita; cuentas con dos roles (enfermera / administrador); y borrado **suave** —
nada se destruye, los registros quedan archivados.

## Estructura del repositorio

```
frontend/   React 19 + Vite + Tailwind v4   (interfaz)
backend/    Express 5 + MySQL               (API REST y base de datos)
```

El sistema de diseño (colores, tipografía, componentes) vive en un solo lugar:
`frontend/src/ui.jsx` y `frontend/src/index.css`. Las reglas están escritas en
[`DESIGN_PLAN.md`](DESIGN_PLAN.md).

## Requisitos

- **Node.js 20.19+** (o 22.12+) — lo exige Vite 8
- **MySQL 8** corriendo en local
- npm

## Puesta en marcha

**1. Clonar e instalar dependencias** (son dos proyectos, uno en cada carpeta):

```bash
git clone https://github.com/Maicolwaos1/enfermeria.git
cd enfermeria

cd backend  && npm install
cd ../frontend && npm install
```

**2. Crear la base de datos** vacía en MySQL:

```sql
CREATE DATABASE clinica_db CHARACTER SET utf8mb4;
```

**3. Configurar las variables de entorno** en `backend/.env`
(hay una plantilla en `backend/.env.example`):

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=tu_contraseña
DB_NAME=clinica_db
JWT_SECRET=una_cadena_larga_y_secreta
PORT=3000
```

`JWT_SECRET` firma las sesiones: puede ser cualquier texto largo, pero no lo
compartas ni lo subas al repo.

**4. Crear las tablas** (es idempotente: se puede repetir sin miedo):

```bash
cd backend
npm run preparar-bd
```

**5. Crear el primer administrador.** El registro por la web está restringido a
administradores, así que el primero se crea desde la terminal:

```bash
npm run crear-admin -- tu_usuario tu_contraseña "Tu Nombre" correo@upa.edu.mx
```

Si el usuario ya existe, lo asciende a administrador.

**6. Levantar los dos servidores** (en dos terminales):

```bash
cd backend  && npm start     # API en http://localhost:3000
cd frontend && npm run dev   # App en http://localhost:5173
```

Abre <http://localhost:5173> e inicia sesión con el usuario del paso 5.

## Si ya tenías el proyecto (después de un `git pull`)

Dos comandos y listo:

```bash
cd frontend && npm install     # dependencias nuevas (Tailwind)
cd ../backend && npm run preparar-bd   # columnas nuevas de la BD
```

`preparar-bd` agrega solo lo que falte en tu base local, sin tocar tus datos.
Si al iniciar sesión te sale un error de columna desconocida, es que faltó este
paso.

## Scripts

**backend/**

| Script | Qué hace |
|---|---|
| `npm start` | Levanta la API en el puerto de `.env` |
| `npm run preparar-bd` | Crea tablas y columnas faltantes (idempotente) |
| `npm run crear-admin -- <usuario> <contraseña>` | Crea o asciende a un administrador |
| `npm run revisar-api` | Recorre todos los endpoints y prueba el flujo completo |

**frontend/**

| Script | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo con recarga en caliente |
| `npm run build` | Compila a `dist/` |
| `npm run lint` | ESLint sobre `src/` |

## Documentación

- [`DESIGN_PLAN.md`](DESIGN_PLAN.md) — sistema de diseño: paleta, tipografía,
  componentes y las reglas que sigue la interfaz.
- [`DOCUMENTACION.md`](DOCUMENTACION.md) — endpoints de la API y avance por sprint.
- [`ProyectoIntegrador_II.md`](ProyectoIntegrador_II.md) — requerimientos,
  historias de usuario y planeación del proyecto.

## Equipo

Proyecto Integrador II — Universidad Politécnica de Aguascalientes. Equipo de seis:
Fabián de Jesús de Lira Rodríguez, Nataly Guzmán Romo, Rodrigo Alejandro Alonso Vega,
Axel Moisés Díaz de León, Miguel Ángel Paredes Quezada y Max Anthony Esquivel Haro.

- **Backend (Node.js / Express), base de datos y sistema de diseño del frontend:**
  Fabián de Lira
- **Frontend (React / Tailwind):** Nataly Guzmán y Rodrigo Alonso

La contribución de cada integrante se puede consultar en el historial del
repositorio (`git shortlog -sn`) y en el gráfico de contribuidores de GitHub.
