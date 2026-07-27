import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Stethoscope, House, Search, UserPlus, PillBottle, CircleUser, LogOut, UserRoundPlus } from 'lucide-react';
import { apiFetch, limpiarSesion } from './api';
import { Insignia } from './ui';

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

  // Cuántos medicamentos están bajo su mínimo: la insignia en "Inventario"
  // avisa desde cualquier pantalla, sin tener que entrar a revisar.
  const [stockBajo, setStockBajo] = useState(0);

  useEffect(() => {
    const cargarAlertas = async () => {
      try {
        const respuesta = await apiFetch('/api/medicamentos/alertas');
        const datos = await respuesta.json();
        if (respuesta.ok) setStockBajo(datos.total);
      } catch {
        // Si falla, la navegación sigue funcionando sin la insignia
      }
    };
    cargarAlertas();
  }, []);

  const salir = () => {
    limpiarSesion();
    navigate('/');
  };

  // Activo: fondo tinta-100, texto tinta-900 y barra de acento de 2px
  // pegada al borde izquierdo. Inactivo: mismo borde en transparente
  // para que el texto no se recorra al cambiar de sección.
  const claseEnlace = ({ isActive }) =>
    `relative flex items-center gap-3 border-l-2 px-4 py-2.5 text-sm transition-colors duration-150 max-md:justify-center max-md:px-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-eucalipto-500 ${
      isActive
        ? 'border-eucalipto-600 bg-tinta-100 font-medium text-tinta-900'
        : 'border-transparent text-tinta-600 hover:bg-tinta-50 hover:text-tinta-900'
    }`;

  return (
    <aside className="fixed inset-y-0 left-0 z-20 flex w-60 flex-col border-r border-tinta-200 bg-hoja max-md:w-16">
      {/* Logo / nombre del sistema */}
      <div className="flex items-center gap-2.5 border-b border-tinta-200 px-5 py-5 max-md:justify-center max-md:px-2">
        <Stethoscope size={22} strokeWidth={2} className="shrink-0 text-eucalipto-600" />
        <span className="font-titulo text-[15px] font-semibold tracking-tight text-tinta-900 max-md:hidden">
          Enfermería UPA
        </span>
      </div>

      {/* Navegación */}
      <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto py-3">
        {ENLACES.map(({ ruta, texto, Icono }) => (
          <NavLink key={ruta} to={ruta} className={claseEnlace}>
            <Icono size={19} strokeWidth={2} className="shrink-0" />
            <span className="max-md:hidden">{texto}</span>

            {/* Aviso de stock bajo: solo en Inventario y solo si hay */}
            {ruta === '/inventario' && stockBajo > 0 && (
              <>
                <Insignia tono="aviso" className="ml-auto max-md:hidden">
                  <span className="dato">{stockBajo}</span>
                </Insignia>
                {/* En el sidebar colapsado no cabe el número: un punto basta */}
                <span
                  className="absolute right-3 top-2 h-2 w-2 rounded-full bg-aviso-600 md:hidden"
                  title={`${stockBajo} medicamento(s) con stock bajo`}
                />
              </>
            )}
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
      <div className="border-t border-tinta-200 p-3 max-md:p-2">
        <div className="flex items-center gap-2.5 px-2 py-2 max-md:justify-center max-md:px-0">
          <CircleUser size={26} strokeWidth={1.75} className="shrink-0 text-tinta-400" />
          <div className="min-w-0 max-md:hidden">
            <p className="truncate text-sm font-medium text-tinta-900">{nombre}</p>
            <p className="text-sm text-tinta-500">{esAdmin ? 'Administrador' : 'Enfermera'}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={salir}
          className="mt-1 flex w-full items-center gap-3 rounded-control px-3 py-2 text-sm text-tinta-600 transition-colors duration-150 hover:bg-tinta-50 hover:text-tinta-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eucalipto-500 focus-visible:ring-offset-2 focus-visible:ring-offset-papel max-md:justify-center"
        >
          <LogOut size={18} strokeWidth={2} className="shrink-0" />
          <span className="max-md:hidden">Cerrar sesión</span>
        </button>
      </div>
    </aside>
  );
}
