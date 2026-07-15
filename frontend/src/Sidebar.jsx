import { NavLink, useNavigate } from 'react-router-dom';
import { Stethoscope, House, Search, UserPlus, PillBottle, CircleUser, LogOut, UserRoundPlus } from 'lucide-react';
import { limpiarSesion } from './api';

// Enlaces principales de navegación
const ENLACES = [
  { ruta: '/dashboard', texto: 'Inicio', Icono: House },
  { ruta: '/buscar', texto: 'Buscar', Icono: Search },
  { ruta: '/pacientes/nuevo', texto: 'Registrar', Icono: UserPlus },
  { ruta: '/inventario', texto: 'Inventario', Icono: PillBottle },
];

// Sidebar fijo a la izquierda: navegación arriba, usuario y sesión abajo.
// En pantallas chicas se colapsa a solo íconos (los textos se ocultan).
export default function Sidebar() {
  const navigate = useNavigate();
  const nombre = localStorage.getItem('nombreEnfermera') || '';
  const rol = localStorage.getItem('rolEnfermera') || 'enfermera';
  const esAdmin = rol === 'admin';

  const salir = () => {
    limpiarSesion();
    navigate('/');
  };

  // El item activo lleva un borde de acento de 3px a la izquierda; los
  // inactivos llevan el mismo borde transparente para que nada se mueva.
  const claseEnlace = ({ isActive }) =>
    `flex items-center gap-3 rounded-md border-l-[3px] px-3 py-2.5 text-sm transition-colors max-md:justify-center ${
      isActive
        ? 'border-salud-400 bg-marino-700 font-medium text-white'
        : 'border-transparent text-marino-200 hover:bg-marino-800 hover:text-white'
    }`;

  return (
    <aside className="fixed inset-y-0 left-0 z-20 flex w-60 flex-col bg-marino-900 text-marino-100 max-md:w-16">
      {/* Logo / nombre del sistema */}
      <div className="flex items-center gap-2.5 border-b border-marino-800 px-5 py-5 max-md:justify-center max-md:px-2">
        <Stethoscope size={22} strokeWidth={2} className="shrink-0 text-salud-400" />
        <span className="text-[15px] font-semibold tracking-tight max-md:hidden">
          Enfermería Escolar
        </span>
      </div>

      {/* Navegación */}
      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3 max-md:p-2">
        {ENLACES.map(({ ruta, texto, Icono }) => (
          <NavLink key={ruta} to={ruta} className={claseEnlace}>
            <Icono size={19} strokeWidth={2} className="shrink-0" />
            <span className="max-md:hidden">{texto}</span>
          </NavLink>
        ))}

        {esAdmin && (
          <NavLink to="/registro" className={claseEnlace}>
            <UserRoundPlus size={19} strokeWidth={2} className="shrink-0" />
            <span className="max-md:hidden">Crear enfermera</span>
          </NavLink>
        )}
      </nav>

      {/* Usuario y cierre de sesión */}
      <div className="border-t border-marino-800 p-3 max-md:p-2">
        <div className="flex items-center gap-2.5 px-2 py-2 max-md:justify-center max-md:px-0">
          <CircleUser size={26} strokeWidth={1.75} className="shrink-0 text-marino-300" />
          <div className="min-w-0 max-md:hidden">
            <p className="truncate text-sm font-medium text-white">{nombre}</p>
            <p className="text-xs text-marino-400">{esAdmin ? 'Administrador' : 'Enfermera'}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={salir}
          className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-marino-300 transition-colors hover:bg-marino-800 hover:text-white max-md:justify-center"
        >
          <LogOut size={18} strokeWidth={2} className="shrink-0" />
          <span className="max-md:hidden">Cerrar sesión</span>
        </button>
      </div>
    </aside>
  );
}
