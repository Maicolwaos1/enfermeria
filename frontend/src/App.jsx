import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Login from './Login';
import Registro from './Registro';
import Dashboard from './Dashboard';
import BuscarPaciente from './BuscarPaciente';
import RegistrarPaciente from './RegistrarPaciente';
import Expediente from './Expediente';
import Inventario from './Inventario';
import AlertasMedicas from './AlertasMedicas';
import RutaProtegida from './RutaProtegida';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rutas públicas */}
        <Route path="/" element={<Login />} />

        {/* Rutas internas: requieren sesión (token) */}
        <Route path="/dashboard" element={<RutaProtegida><Dashboard /></RutaProtegida>} />
        <Route path="/buscar" element={<RutaProtegida><BuscarPaciente /></RutaProtegida>} />
        <Route path="/pacientes/nuevo" element={<RutaProtegida><RegistrarPaciente /></RutaProtegida>} />
        <Route path="/expediente/:id" element={<RutaProtegida><Expediente /></RutaProtegida>} />
        <Route path="/inventario" element={<RutaProtegida><Inventario /></RutaProtegida>} />
        <Route path="/alertas-medicas" element={<RutaProtegida><AlertasMedicas /></RutaProtegida>} />

        {/* Solo administradoras */}
        <Route path="/registro" element={<RutaProtegida soloAdmin><Registro /></RutaProtegida>} />
      </Routes>
    </BrowserRouter>
  );
}
