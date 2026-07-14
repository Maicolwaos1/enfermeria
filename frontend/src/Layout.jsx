import Sidebar from './Sidebar';

// Envoltura de las pantallas internas: sidebar fijo a la izquierda y el
// contenido usando el ancho completo restante. La protección de sesión
// la hace RutaProtegida (App.jsx).
export default function Layout({ children }) {
  return (
    <div className="min-h-screen">
      <Sidebar />
      <main className="ml-60 px-8 py-8 max-md:ml-16 max-md:px-4">{children}</main>
    </div>
  );
}
