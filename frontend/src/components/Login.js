import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom'; // Importar el hook useNavigate
import '../style.css';
import { API_BASE_URL } from '../config/api';
import { useAuth } from '../context/AuthContext';




function Login() {
    const [usuario, setUsuario] = useState('');
    const [contrasenia, setContrasenia] = useState('');
    const [error, setError] = useState('');
    const [mostrarError, setMostrarError] = useState(false); // Estado para mostrar/ocultar el error
    const [isLoading, setIsLoading] = useState(false);

    const navigate = useNavigate(); // Hook para redireccionar

    const { setUsuarioAutenticado } = useAuth();
    
    const handleLogin = async (e) => {
        e.preventDefault();
        setMostrarError(false); // Ocultar el mensaje de error cuando se intenta nuevamente
        setIsLoading(true); // Activa el estado de carga

        try {
            const response = await axios.post(`${API_BASE_URL}/api/usuarios/login`, {
                nombre: usuario,
                contrasenia
            }, {
                withCredentials: true
            });

            // Guarda la información del usuario en localStorage
            localStorage.setItem('usuario', JSON.stringify(response.data.usuario)); // Asumiendo que el usuario viene en la respuesta

            setUsuarioAutenticado(response.data.usuario);
            
            navigate('/inicio');

        } catch (error) {
            setError('Usuario o contraseña incorrectos');
            setMostrarError(true); // Mostrar el mensaje de error
        } finally {
            setIsLoading(false); // Desactiva el estado de carga después de completar la solicitud
        }
    };

    // Usar useEffect para ocultar el mensaje de error después de 5 segundos
    useEffect(() => {
        if (mostrarError) {
            const timer = setTimeout(() => {
                setMostrarError(false); // Ocultar el mensaje después de 5 segundos
            }, 5000);

            return () => clearTimeout(timer); // Limpiar el timer si el componente se desmonta
        }
    }, [mostrarError]);

    return (
        <body className="login">
            <header>
                <h1>¡Bienvenido a JaviCook!</h1>
                <p>Por favor, inicia sesión para continuar.</p>
            </header>
            <section className="login-container">
               

                <form className="login-form" onSubmit={handleLogin}>
                    <h2 className="login-title">Iniciar sesión</h2>

                    <div className="entrada">
                        <input type="text"
                            placeholder="Usuario"
                            value={usuario}
                            onChange={(e) => setUsuario(e.target.value)}
                            required
                            className="input-usuario"
                        />
                        <i className="fas fa-user"></i>
                    </div>

                    <div className="entrada">
                        <input
                            type="password"
                            placeholder="Contraseña"
                            value={contrasenia}
                            onChange={(e) => setContrasenia(e.target.value)}
                            required
                        />
                        <i className="fas fa-lock"></i>
                    </div>


                    <div
                        className={`error-container ${mostrarError ? 'visible' : ''}`}
                        role="alert"
                        aria-hidden={!mostrarError}
                    >
                        <i className="fas fa-exclamation-circle"></i>
                        <p>{error}</p>
                    </div>

                    <button
                        type="submit"
                        className={`boton-iniciar-sesion ${isLoading ? 'boton-disabled' : ''}`}
                        disabled={isLoading}
                    >
                        {isLoading ? 'Iniciando sesión...' : 'Iniciar sesión'}
                    </button>

                    <div className="panel-links">
                        <span className="mensaje-ir-registrar">
                            ¿No tenés usuario? <Link to="/registro" className="link">Registrate</Link>
                        </span>
                    </div>

                    <span className="mensaje-recuperar-contrasenia">
                        <Link to="/recuperar" className="link">¿Olvidaste tu contraseña?</Link>
                    </span>
                </form>

                {isLoading && 
                    <div className="loading-container-login">
                        <div className="spinner-login"></div>
                        <p className="loading-message-login">Iniciando sesión...</p>
                    </div>
                }

            </section>

            <div className="volver-inicio">
                <Link to="/inicio" className="link-volver">
                    ← Explorar recetas sin iniciar sesión
                </Link>
            </div>
        </body>
    );
}

export default Login;
