import React, { useState, useEffect} from 'react';
import { useNavigate, useLocation} from 'react-router-dom';
import axios from 'axios';
import { Helmet } from 'react-helmet';
import Swal from 'sweetalert2';
import { API_BASE_URL } from '../config/api';
import { useAuth } from '../context/AuthContext';





const Perfil = () => {
    const navigate = useNavigate();
    const location = useLocation();
    
    const {
        usuarioAutenticado,
        setUsuarioAutenticado,
        cargando,
        cerrarSesion
    } = useAuth();

    const usuarioEnSesion = usuarioAutenticado;

    const [usuario, setUsuario] = useState(null);
    const [recetas, setRecetas] = useState([]);
    const [editandoNombre, setEditandoNombre] = useState(false);
    const [nuevoNombre, setNuevoNombre] = useState(usuario ? usuario.nombre : '');
    const [editandoEmail, setEditandoEmail] = useState(false);
    const [nuevoEmail, setNuevoEmail] = useState(usuario ? usuario.email : '');
    const [imagenPerfil, setImagenPerfil] = useState(null);
    const [mostrarRecetas, setMostrarRecetas] = useState(false);
    const [mostrandoBotonGuardar, setMostrandoBotonGuardar] = useState(false);
    const [notificaciones, setNotificaciones] = useState([]);
    const [mostrarNotificaciones, setMostrarNotificaciones] = useState(false);
    const [errorNombre, setErrorNombre] = useState('');
    const [errorEmail, setErrorEmail] = useState('');
    const [errorImagen, setErrorImagen] = useState('');



    useEffect(() => {
        // Esperamos a que AuthContext termine de verificar la sesión.
        if (cargando) return;

        // Si no hay usuario autenticado, no hacemos consultas.
        if (!usuarioEnSesion) {
            setUsuario(null);
            return;
        }

        // Inicializamos los datos del perfil.
        setUsuario(usuarioEnSesion);
        setNuevoNombre(usuarioEnSesion.nombre);
        setNuevoEmail(usuarioEnSesion.email);

        // Obtenemos las notificaciones.
        obtenerNotificaciones();

        // Obtenemos las recetas del usuario.
        const obtenerRecetas = async () => {
            try {
                const response = await axios.get(
                    `${API_BASE_URL}/api/recetas/usuario/${usuarioEnSesion._id}`,
                    { withCredentials: true }
                );

                setRecetas(response.data);

                setRecetas(response.data);
            } catch (error) {
                console.error('Error al obtener las recetas del usuario:', error);
            }
        };

        obtenerRecetas();

    }, [cargando, usuarioEnSesion?._id]);

    const handleLogout = async () => {
        try {
            await cerrarSesion();
            navigate('/inicio', { replace: true });
        } catch (error) {
            Swal.fire(
                'Error',
                'No se pudo cerrar la sesión. Intentá nuevamente.',
                'error'
            );
        }
    };


    const obtenerNotificaciones = async () => {
        try {
            const response = await axios.get(`${API_BASE_URL}/api/notificaciones/${usuarioEnSesion._id}`,{ withCredentials: true });
            setNotificaciones(response.data);
        } catch (error) {
            console.error('Error al obtener las notificaciones:', error);
        }
    };


    const marcarComoLeida = async (id) => {
        try {
            await axios.put(`${API_BASE_URL}/api/notificaciones/marcarLeida/${id}`, {}, { withCredentials: true } );
            setNotificaciones(prev => prev.map(notif => notif._id === id ? { ...notif, leida: true } : notif));
        } catch (error) {
            console.error('Error al marcar la notificación como leída:', error);
        }
    };


    const manejarClickNotificacion = async (notif) => {
        if (!notif.leida) {
            await marcarComoLeida(notif._id);
        }
        if (notif.enlace) {
            window.location.href = notif.enlace;  // Redirige a la receta
        }
    };

    const eliminarNotificacion = async (e, id) => {
        e.stopPropagation(); // Evita que se dispare el click de redirección
    
        try {
            await axios.delete(`${API_BASE_URL}/api/notificaciones/eliminar/${id}`, { withCredentials: true } );
            setNotificaciones(prev => prev.filter(notif => notif._id !== id));
        } catch (error) {
            console.error('Error al eliminar la notificación:', error);
        }
    };


    const formatearMensaje = (mensaje) => {
        // Separa el mensaje en partes usando una expresión regular que detecta palabras que empiezan con "@"
        const partes = mensaje.split(/(@\w+)/g);
        return partes.map((parte, i) => {
          // Si la parte empieza con @, envuélvela en un span con una clase para estilizarla
          if (parte.startsWith('@')) {
            return <span key={i} className="mencion">{parte}</span>;
          }
          return parte;
        });
      };


    const toggleRecetas = (e) => {
        e.preventDefault();
        setMostrarRecetas(!mostrarRecetas);
    };



    // Manejar la selección de la imagen
    const manejarImagen = (event) => {
        const archivo = event.target.files?.[0];

        if (!archivo) return;
        setErrorImagen('');

        if (!archivo.type.startsWith('image/')) {
            Swal.fire({
                icon: 'warning',
                title: 'Archivo no válido',
                text: 'Seleccioná un archivo de imagen.'
            });
            event.target.value = '';
            return;
        }

        setImagenPerfil(archivo);

        const vistaPrevia = URL.createObjectURL(archivo);
        document.getElementById('imagePreview').src = vistaPrevia;

        setMostrandoBotonGuardar(true);
    };

  
    // Función para guardar la imagen de perfil
    const guardarImagen = async () => {
        if (!imagenPerfil) return;

        setErrorImagen('');

        const formData = new FormData();
        formData.append('imagenPerfil', imagenPerfil);

        try {
            const response = await axios.put(
                `${API_BASE_URL}/api/usuarios/imagen-perfil/${usuario._id}`,
                formData,
                { headers: { 'Content-Type': 'multipart/form-data' }, withCredentials: true }
            );

            const usuarioActualizado = {
                ...usuario,
                imagenPerfil: response.data.imagenPerfil
            };

            setUsuario(usuarioActualizado);
            setUsuarioAutenticado(usuarioActualizado);

            // Mantenemos localStorage temporalmente por compatibilidad.
            localStorage.setItem('usuario', JSON.stringify(usuarioActualizado));


            setImagenPerfil(null);
            setMostrandoBotonGuardar(false);

            Swal.fire({
                icon: 'success',
                title: 'Foto actualizada',
                text: 'Tu imagen de perfil se actualizó correctamente.'
            });

        } catch (error) {
            console.error('Error al guardar la imagen:', error.response || error);

            setErrorImagen(
                'No pudimos actualizar tu imagen de perfil. Intentá nuevamente.'
            );
        }
    };

    
    const cancelarImagen = () => {
        setImagenPerfil(null);
        setMostrandoBotonGuardar(false);

        const vista = document.getElementById('imagePreview');
        if (vista) {
            vista.src = usuario?.imagenPerfil || '/default-imagen-perfil.jpg';
        }

        const input = document.getElementById('imagen');
        if (input) {
            input.value = '';
        }
    };
    




    // Función para actualizar usuario en el backend
    const actualizarUsuario = async (actualizado) => {
        try {
  
            const response = await axios.put(
                `${API_BASE_URL}/api/usuarios/actualizarPerfil/${usuario._id}`,
                actualizado,
                { withCredentials: true }
            );

            // Actualizamos el estado local del perfil.
            setUsuario(response.data);

            // Actualizamos también el usuario del contexto global.
            setUsuarioAutenticado(response.data);

            // Mantenemos localStorage temporalmente por compatibilidad.
            localStorage.setItem('usuario', JSON.stringify(response.data));

            Swal.fire({
                icon: 'success',
                title: 'Perfil actualizado',
                text: 'Los cambios se han guardado correctamente.',
            });

        } catch (error) {
            throw error;
        }
    };

    // Función para guardar el nuevo nombre
    const guardarNombre = async () => {
        const nombre = nuevoNombre.trim();

        if (!nombre) {
            setErrorNombre('El nombre de usuario es obligatorio.');
            return;
        }

        setErrorNombre('');

        if (nombre === usuario.nombre) {
            setEditandoNombre(false);
            return;
        }

        try {
            await actualizarUsuario({ ...usuario, nombre });
            setNuevoNombre(nombre);
            setEditandoNombre(false);
        } catch (error) {
            setErrorNombre(
                error.response?.data?.error || 'No se pudo actualizar el nombre de usuario.'
            );
        }
    };

    // Función para guardar el nuevo email
    const guardarEmail = async () => {
        const email = nuevoEmail.trim();

        if (!email) {
            setErrorEmail('El correo electrónico es obligatorio.');
            return;
        }

        const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

        if (!emailValido) {
            setErrorEmail('Ingresá un correo electrónico válido.');
            return;
        }

        setErrorEmail('');

        if (email === usuario.email) {
            setEditandoEmail(false);
            return;
        }

        try {
            await actualizarUsuario({ ...usuario, email });
            setNuevoEmail(email);
            setEditandoEmail(false);
        } catch (error) {
            setErrorEmail(
                error.response?.data?.error || 'No se pudo actualizar el correo electrónico.'
            );
        }
    };

    // Función para cancelar la edición de nombre
    const cancelarNombre = () => {
        setNuevoNombre(usuario.nombre);
        setErrorNombre('');
        setEditandoNombre(false);
    };

    // Función para cancelar la edición de email
    const cancelarEmail = () => {
        setNuevoEmail(usuario.email);
        setErrorEmail('');
        setEditandoEmail(false);
    };


    
    const capitalizarPrimeraLetra = (texto) => {
        if (!texto) return ''; // Maneja el caso de texto vacío
        return texto.charAt(0).toUpperCase() + texto.slice(1).toLowerCase();
    };









    if (cargando) {
        return <p>Verificando sesión...</p>;
    }
    
    if (!usuarioEnSesion) {
        return (
            <div className="acceso-denegado">
               <Helmet>
                    <title>
                        {usuarioEnSesion
                            ? `Perfil del Usuario - ${usuarioEnSesion.nombre}`
                            : 'Perfil - JaviCook'}
                    </title>
                    <link rel="icon" href="/favicon-login.png" />
                </Helmet>

                <h2>Acceso denegado</h2>
                <p>Tenés que iniciar sesión para acceder a tu perfil.</p>

                <button onClick={() => navigate('/login')}>
                    Iniciar sesión
                </button>

                <button onClick={() => navigate('/inicio')}>
                    Volver al inicio
                </button>
            </div>
        );
    }



    const handleLogoClick = () => {
        if (location.pathname !== "/inicio") {
            navigate("/inicio");
        }

        // Siempre vuelve arriba
        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };

    const generarSlug = (texto) =>
        texto
        .toLowerCase()
        .trim()
        .replace(/\s+/g, '-')
        .replace(/[^\w-]/g, '');



    return (        
        <div>
            <Helmet>
                <title>{`Perfil del Usuario - ${usuarioEnSesion.nombre}`}</title>
                <link rel="icon" href="/favicon-login.png"/>
            </Helmet>
        
            <div className="body-pefil">
                <div className="encabezado">
                    <div className="barra-navegacion">

                        <div className="nav-left">
                            <img
                                src="../images/JaviCook_logo.png"
                                alt="Logotipo"
                                className="logo-principal"
                                onClick={handleLogoClick}
                            />

                            <div className="usuario-nav">
                                <span className="nombre-usuario-nav">
                                    {usuarioEnSesion?.nombre}
                                </span>
                            </div>
                        </div>

                        <div className="nav-center">
                            <span className="subtitulo">
                                Perfil del usuario
                            </span>
                        </div>

                        <div className="nav-right">
                            <button
                                className="logout-button"
                                title="Cerrar sesión"
                                onClick={handleLogout}
                            >
                                <img
                                    src="../images/cubiertos-cruzados.png"
                                    className="img-cerrar-sesion"
                                    alt="Cerrar sesión"
                                />
                            </button>
                        </div>

                    </div>
                </div>





                <div className='notifica'>
                    <div className="icono-notificaciones perfil-notificaciones">
                    <i  className={`fas fa-bell campana ${mostrarNotificaciones ? 'campana-activa' : 'campana-inactiva'}`} 
                        onClick={() => setMostrarNotificaciones(!mostrarNotificaciones)}>
                    </i>
                        {notificaciones.filter(n => !n.leida).length > 0 && (
                            <span className="contador-notificaciones">{notificaciones.filter(n => !n.leida).length}</span>
                        )}

                        {mostrarNotificaciones && (
                            <div className="lista-notificaciones">
                                {notificaciones.length > 0 ? (
                                    notificaciones.map(notif => (
                                        <div key={notif._id} 
                                        className={`notificacion ${notif.leida ? 'leida' : ''}`}
                                        onClick={() => manejarClickNotificacion(notif)}
                                        >
                                            <p>{formatearMensaje(notif.mensaje)}</p>
                                            <button className="btn-eliminar" title='Eliminar notificación' onClick={(e) => eliminarNotificacion(e, notif._id)}>
                                                <i className="fas fa-trash"></i>
                                            </button>
                                        </div>
                                    ))
                                ) : (
                                    <p className="no-notification">No tienes notificaciones.</p>
                                )}
                            </div>
                        )}
                    </div>
                </div>






                

                <section className="perfil-section">
                    <div className="perfil-form">

                        <div className="perfil-presentacion">
                            <div className="perfil-imagen">
                                <div className="image-container">
                                    <img
                                        id="imagePreview"
                                        src={usuario?.imagenPerfil || '/default-imagen-perfil.jpg'}
                                        alt="Imagen de perfil"
                                        className="imagen-perfil"
                                    />
                                    <label htmlFor="imagen" className="edit-icon">
                                        <i className="fa fa-camera" title="Editar imagen"></i>
                                    </label>
                                </div>

                                <input
                                    type="file"
                                    id="imagen"
                                    accept="image/*"
                                    onChange={manejarImagen}
                                    className="input-imagen2"
                                />

                                {mostrandoBotonGuardar && (
                                    <div className="perfil-acciones-imagen">
                                        <button
                                            type="button"
                                            onClick={guardarImagen}
                                            className="boton-guardar-imagen"
                                        >
                                            Guardar foto
                                        </button>

                                        <button
                                            type="button"
                                            onClick={cancelarImagen}
                                            className="boton-cancelar-imagen"
                                        >
                                            Cancelar
                                        </button>
                                    </div>
                                )}

                                {errorImagen && (
                                    <div className="error-container visible" role="alert">
                                        <i className="fas fa-exclamation-circle"></i>
                                        <p>{errorImagen}</p>
                                    </div>
                                )}

                            </div>

                            <div className="perfil-presentacion-texto">
                                <span className="perfil-eyebrow">MI CUENTA</span>
                                <h1>{usuario?.nombre || 'Cargando perfil...'}</h1>
                                <p>Tu espacio personal en JaviCook.</p>
                            </div>
                        </div>

                        <div className="perfil-datos">
                            <div className="perfil-datos-titulo">
                                <h2>Mis datos</h2>
                                <p>Podés actualizar tu nombre y correo electrónico.</p>
                            </div>

                            <div className="inputs-perfil">
                                <div className="perfil-usuario">
                                    <div className="perfil-inputs">
                                        <div className="div-label-perfil">
                                            <label className="perfil-label-usuario">
                                                Nombre de usuario
                                            </label>
                                        </div>

                                        {editandoNombre ? (
                                            <input
                                                type="text"
                                                value={nuevoNombre}
                                                onChange={(e) => setNuevoNombre(e.target.value)}
                                                className="input-nuevo-nombre"
                                                autoFocus
                                            />
                                        ) : (
                                            <div className="output-nombre-usuario">
                                                <span className="output-nombre-usuario-texto">
                                                    {usuario?.nombre || 'Cargando...'}
                                                </span>
                                            </div>
                                        )}

                                        {errorNombre && (
                                            <div className="error-container visible" role="alert">
                                                <i className="fas fa-exclamation-circle"></i>
                                                <p>{errorNombre}</p>
                                            </div>
                                        )}

                                    </div>


                                    {!editandoNombre && (
                                        <button
                                            type="button"
                                            className="btn-editar-user"
                                            title="Editar nombre"
                                            aria-label="Editar nombre de usuario"
                                            onClick={() => {
                                                setErrorNombre('');
                                                setEditandoNombre(true);
                                            }}
                                        >
                                            <i className="fas fa-pencil-alt"></i>
                                        </button>
                                    )}

                                    {editandoNombre && (
                                        <div className="cancel-ok">
                                            <button
                                                type="button"
                                                className="btn-cancelar-user"
                                                title="Cancelar"
                                                aria-label="Cancelar edición del nombre"
                                                onClick={cancelarNombre}
                                            >
                                                <i className="fas fa-times-circle"></i>
                                            </button>
                                            <button
                                                type="button"
                                                className="btn-guardar-icon"
                                                title="Guardar"
                                                aria-label="Guardar nombre"
                                                onClick={guardarNombre}
                                            >
                                                <i className="fas fa-check-circle"></i>
                                            </button>
                                        </div>
                                    )}
                                </div>

                                <div className="perfil-email">
                                    <div className="perfil-inputs">
                                        <div className="div-label-perfil">
                                            <label className="perfil-label-email">
                                                Correo electrónico
                                            </label>
                                        </div>

                                        {editandoEmail ? (
                                            <input
                                                type="email"
                                                value={nuevoEmail}
                                                onChange={(e) => setNuevoEmail(e.target.value)}
                                                className="input-nuevo-email"
                                                autoFocus
                                            />
                                        ) : (
                                            <div className="output-email-usuario">
                                                <span className="output-email-usuario-texto">
                                                    {usuario?.email || 'Cargando...'}
                                                </span>
                                            </div>
                                        )}

                                        {errorEmail && (
                                            <div className="error-container visible" role="alert">
                                                <i className="fas fa-exclamation-circle"></i>
                                                <p>{errorEmail}</p>
                                            </div>
                                        )}

                                    </div>

                                    {!editandoEmail && (
                                        <button
                                            type="button"
                                            className="btn-editar-email"
                                            title="Editar correo"
                                            aria-label="Editar correo electrónico"
                                            onClick={() => {
                                                setErrorEmail('');
                                                setEditandoEmail(true);
                                            }}
                                        >
                                            <i className="fas fa-pencil-alt"></i>
                                        </button>
                                    )}

                                    {editandoEmail && (
                                        <div className="cancel-ok">
                                            <button
                                                type="button"
                                                className="btn-cancelar-email"
                                                title="Cancelar"
                                                aria-label="Cancelar edición del correo"
                                                onClick={cancelarEmail}
                                            >
                                                <i className="fas fa-times-circle"></i>
                                            </button>
                                            <button
                                                type="button"
                                                className="btn-guardar-icon-email"
                                                title="Guardar"
                                                aria-label="Guardar correo"
                                                onClick={guardarEmail}
                                            >
                                                <i className="fas fa-check-circle"></i>
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="div-recetas-usuario">
                            <button
                                type="button"
                                className="link-lista-recetas"
                                aria-expanded={mostrarRecetas}
                                onClick={toggleRecetas}
                            >
                                <span>Mis recetas</span>
                                <span className="perfil-recetas-accion">
                                    {mostrarRecetas ? 'Ocultar' : 'Ver recetas'}
                                    <i className={`fas ${mostrarRecetas ? 'fa-chevron-up' : 'fa-chevron-down'}`}></i>
                                </span>
                            </button>

                            {mostrarRecetas && (
                                <div className="recetas-del-usuario">
                                    {recetas.length > 0 ? (
                                        <ul>
                                            {recetas.map((receta) => (
                                                <li key={receta._id} className="tarjeta-receta2">
                                                    <button
                                                        type="button"
                                                        className="receta-etiqueta"
                                                        onClick={() =>
                                                            navigate(
                                                                `/detalle-receta/${generarSlug(receta.titulo)}/${receta._id}`
                                                            )
                                                        }
                                                    >
                                                        <span>{capitalizarPrimeraLetra(receta.titulo)}</span>
                                                        <i className="fas fa-chevron-right"></i>
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className="perfil-sin-recetas">
                                            Todavía no subiste recetas. ¡Cuando publiques la primera, va a aparecer acá!
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="perfil-link-index">
                            <button
                                type="button"
                                onClick={() => navigate('/inicio')}
                                className="perfil-volver-recetas"
                            >
                                <i className="fas fa-utensils"></i>
                                Ver todas las recetas
                            </button>
                        </div>

                    </div>
                </section>
            </div>
        </div>
    );
};

export default Perfil;
