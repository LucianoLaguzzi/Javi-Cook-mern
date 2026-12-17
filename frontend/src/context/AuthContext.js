
import React, { createContext, useContext, useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [usuarioAutenticado, setUsuarioAutenticado] = useState(null);
    const [cargando, setCargando] = useState(true);

    useEffect(() => {
        const verificarSesion = async () => {
            try {
                const response = await axios.get(
                    `${API_BASE_URL}/api/usuarios/me`,
                    { withCredentials: true }
                );

                setUsuarioAutenticado(response.data.usuario);

                // Mantenemos localStorage temporalmente por compatibilidad
                // con los componentes que todavía lo utilizan.
                localStorage.setItem(
                    'usuario',
                    JSON.stringify(response.data.usuario)
                );

            } catch (error) {
                if (error.response?.status === 401) {
                    localStorage.removeItem('usuario');
                }

                setUsuarioAutenticado(null);

            } finally {
                setCargando(false);
            }
        };

        verificarSesion();
    }, []);

    const cerrarSesion = async () => {
        await axios.post(
            `${API_BASE_URL}/api/usuarios/logout`,
            {},
            { withCredentials: true }
        );

        localStorage.removeItem('usuario');
        setUsuarioAutenticado(null);
    };

    return (
        <AuthContext.Provider
            value={{
                usuarioAutenticado,
                setUsuarioAutenticado,
                cargando,
                cerrarSesion
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
