import { useAuth } from '../context/AuthContext';
import AccesoRequerido from './AccesoRequerido';

const PrivateRoute = ({ children }) => {
    const { usuarioAutenticado, cargando } = useAuth();

    if (cargando) {
        return <p>Verificando sesión...</p>;
    }

    if (!usuarioAutenticado) {
        return <AccesoRequerido />;
    }

    return children;
};

export default PrivateRoute;
