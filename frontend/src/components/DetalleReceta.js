import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import '../style.css';
import axios from 'axios';
import { Helmet } from 'react-helmet';
import Swal from 'sweetalert2';
import { API_BASE_URL } from '../config/api';
import Cropper from "react-easy-crop";



const DetalleReceta = () => {
      
  const usuarioEnSesion = JSON.parse(localStorage.getItem('usuario'));
  //Para ver si hay un usuario logueado en la sesion
  const isLogged = Boolean(usuarioEnSesion);

  const { id, slug } = useParams(); // Para obtener el id de la receta desde la URL
  const navigate = useNavigate();

  const location = useLocation();

  const [receta, setReceta] = useState({});
  const [esPropietario, setEsPropietario] = useState(false);
  const [comentarios, setComentarios] = useState([]);
  const [nuevoComentario, setNuevoComentario] = useState('');
  const [pasos, setPasos] = useState([]);
  const [tituloOriginal, setTituloOriginal] = useState(receta.titulo); // Estado para el título original
  const [tituloEditable, setTituloEditable] = useState(false);
  const [errorTituloDetalle, setErrorTituloDetalle] = useState('');
  const [ingredientesCantidades, setIngredientesCantidades] = useState('');
  const [ingredientesEditable, setIngredientesEditable] = useState(false);
  const [filasIngredientes, setFilasIngredientes] = useState([]);
  const [ingredientesOriginales, setIngredientesOriginales] = useState(ingredientesCantidades); // Estado para los ingredientes originales
  const [errorIngredientesDetalle, setErrorIngredientesDetalle] = useState('');
  const [pasosEditable, setPasosEditable] = useState(false);
  const [pasosEditados, setPasosEditados] = useState([]);
  const [errorPasosDetalle, setErrorPasosDetalle] = useState('');
  const [guardandoPasos, setGuardandoPasos] = useState(false);
  const [valoracionUsuario, setValoracionUsuario] = useState(0); // Valor del usuario actual
  const [yaValorado, setYaValorado] = useState(false); // Para verificar si ya valoró
  const [valoracionHover, setValoracionHover] = useState(0); // Valoración temporal para hover
  const [edicionActiva, setEdicionActiva] = useState(false);  // Controla si la edición está activa
  const [guardandoValoracion, setGuardandoValoracion] = useState(false);
  const [errorValoracion, setErrorValoracion] = useState('');
  const [eliminandoValoracion, setEliminandoValoracion] = useState(false);
  const [loading, setLoading] = useState(false); // Estado para el cartel de carga al eliminar
  const [isLoading, setIsLoading] = useState(true); // Nuevo estado para loading de carga de recetas 
  const [tiempo, setTiempo] = useState(0); // Tiempo en segundos
  const [activo, setActivo] = useState(false); // Estado para iniciar/pausar el temporizador
  const [mostrarControles, setMostrarControles] = useState(false); // Para mostrar/ocultar controles
  const [inputTiempo, setInputTiempo] = useState(""); // Valor fijo del input en minutos
  const [tiempoInicial, setTiempoInicial] = useState(0);  // Guardar el tiempo inicial
  const [ultimaActualizacion, setUltimaActualizacion] = useState(Date.now());  // Registrar la última actualización
  const [comentarioAResponder, setComentarioAResponder] = useState(null);
  const [respuesta, setRespuesta] = useState('');
  const [respuestasVisibles, setRespuestasVisibles] = useState({});
  const [respuestaTexto, setRespuestaTexto] = useState("");
  const [comentarioEditado, setComentarioEditado] = useState(null);
  const [nuevoComentarioEditado, setNuevoComentarioEditado] = useState('');
  const [esRespuesta, setEsRespuesta] = useState(false); // Indica si estamos editando una respuesta
  const [comentarioPadreId, setComentarioPadreId] = useState(null); // ID del comentario padre (para respuestas)
  const [errorRespuesta, setErrorRespuesta] = useState('');
  const [valoracionOriginal, setValoracionOriginal] = useState(null); // Valoración original antes de editar
  const [mostrarEliminar, setMostrarEliminar] = useState(false); // Controla la visibilidad del ícono de eliminar
  const [isEnviando, setIsEnviando] = useState(false);
  const [errorComentario, setErrorComentario] = useState('');
  const [errorEdicionComentario, setErrorEdicionComentario] = useState('');
  const [isEnviandoRespuesta, setIsEnviandoRespuesta] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [imagenesPasos, setImagenesPasos] = useState([]);
  const [imagenesPasosFiles, setImagenesPasosFiles] = useState([]);
  const [imagenesOriginales, setImagenesOriginales] = useState([]);
  const [imagenActiva, setImagenActiva] = useState(null);
  const [imagenesAEliminar, setImagenesAEliminar] = useState([]);
  const [imagenesEditadas, setImagenesEditadas] = useState([]);
  const [imagenSeleccionada, setImagenSeleccionada] = useState(null);
  const [mostrarGuardarImagen, setMostrarGuardarImagen] = useState(false);
  const [imagenOriginal, setImagenOriginal] = useState(null);



  const [previewImagen, setPreviewImagen] = useState(null);
  const [mostrarCropper, setMostrarCropper] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);






  const textareaRef = useRef(null);
  const botonRef = useRef(null);
  const inputRef = useRef(null);
  const inputFileRef = useRef(null);
  

  useEffect(() => {
    const obtenerReceta = async () => {
      try {
        setIsLoading(true);

        // 1. Obtener receta (SIEMPRE)
        const response = await axios.get(
          `${API_BASE_URL}/api/detalles/${id}`
        );

        const recetaData = response.data;
        setReceta(recetaData);

        const slugCorrecto = generarSlug(recetaData.titulo);

        if (slug !== slugCorrecto) {
          navigate(`/detalle-receta/${slugCorrecto}/${id}`, { replace: true });
        }

        setImagenesPasos(recetaData.imagenesPasos || []);

        // 2. Ingredientes y pasos (SIEMPRE)
        setIngredientesCantidades(
          recetaData.ingredientesCantidades.join('\r\n')
        );
        setPasos(recetaData.pasos || []);

        // 3. Comentarios (SIEMPRE - solo lectura si es guest)
        const comentariosConRespuestas = recetaData.comentarios.map(
          (comentario) => ({
            ...comentario,
            respuestas: comentario.respuestas || [],
          })
        );
        setComentarios(comentariosConRespuestas);

        // 4. SOLO si hay usuario logueado
        if (usuarioEnSesion) {
          //verificar propietario
          if (recetaData.usuario._id === usuarioEnSesion._id) {
            setEsPropietario(true);
          } else {
            setEsPropietario(false);
          }

          // Obtener valoración del usuario sin afectar la carga pública de la receta
          try {
            const valoracionResponse = await axios.get(
              `${API_BASE_URL}/api/valoraciones/${id}/usuario`,
              { withCredentials: true }
            );

            if (valoracionResponse.data.valoracionUsuario) {
              setValoracionUsuario(valoracionResponse.data.valoracionUsuario);
              setYaValorado(true);
            } else {
              setValoracionUsuario(0);
              setYaValorado(false);
            }

          } catch (error) {
            console.error('Error al obtener la valoración del usuario:', error);

            setValoracionUsuario(0);
            setYaValorado(false);
          }
          
        } else {
          // 5. Guest → limpiar estados sensibles
          setEsPropietario(false);
          setYaValorado(false);
          setValoracionUsuario(null);
        }
      } catch (error) {
        console.error('Error al cargar la receta', error);

         navigate("/not-found");
         return;
      } finally {
        setIsLoading(false);
      }
    };

    obtenerReceta();
  }, [id]);

  const generarSlug = (texto) =>
    texto
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^\w-]/g, '');
  
  // Temporizador
  useEffect(() => {
    let interval;

    if (activo) {
      // Iniciar el temporizador
      interval = setInterval(() => {
        const now = Date.now();
        const elapsedTime = Math.floor((now - ultimaActualizacion) / 1000);  // Calcular el tiempo transcurrido en segundos
        const tiempoRestante = tiempoInicial - elapsedTime;  // Calcular el tiempo restante
  
        if (tiempoRestante <= 0) {
          // Si el tiempo llega a 0, detener el temporizador y actualizar el tiempo a 0
          clearInterval(interval);
          setActivo(false);
          setTiempo(0); // Asegurarse de que el tiempo sea 0

          // Agregar clase de color rojo al finalizar
          if (botonRef.current) botonRef.current.classList.add("fin");

          // Reproducir alarma
          const sonido = new Audio("/sounds/timer-alert.mp3");
          sonido.play();

          Swal.fire({
            title: "¡Tiempo terminado!",
            text: "El temporizador ha llegado a cero.",
            icon: "info",
            confirmButtonText: "Aceptar",
            customClass: { popup: "mi-alerta-temporizador" },
          });
        } else {
          // Actualizar el estado con el tiempo restante
          setTiempo(tiempoRestante);

          // Agregar titileo si quedan 10 segundos o menos
          if (tiempoRestante <= 10) {
            if (botonRef.current) botonRef.current.classList.add("titileo");
          }


        }
      }, 1000);  // Actualizar cada segundo
  
      return () => clearInterval(interval);  // Limpiar el intervalo al desmontar
    }
    // Eliminar clases si no está activo
    if (botonRef.current) botonRef.current.classList.remove("titileo", "fin");

  }, [activo, ultimaActualizacion, tiempoInicial]);
  
  // Métodos del temporizador
  const iniciarTemporizador = () => {
    if (tiempo > 0 && !activo) {
      setTiempoInicial(tiempo);
      setUltimaActualizacion(Date.now());
      setActivo(true);
    }
  };

  const pausarTemporizador = () => {
    if (!activo) return;

    const tiempoTranscurrido = Math.floor(
      (Date.now() - ultimaActualizacion) / 1000
    );

    const tiempoRestante = Math.max(0, tiempoInicial - tiempoTranscurrido);

    setTiempo(tiempoRestante);
    setTiempoInicial(tiempoRestante);
    setActivo(false);
  };
  
  const reiniciarTemporizador = () => {
    setActivo(false);
    setTiempo(0);
    setTiempoInicial(0);  // Reiniciar también el tiempo inicial
    setInputTiempo(""); // Borrar el input
  };
  
  const handleTiempoInput = (e) => {
    const valor = e.target.value;

    setInputTiempo(valor);

    if (valor === '') {
      setTiempo(0);
      setTiempoInicial(0);
      return;
    }

    const minutos = Number(valor);

    if (Number.isInteger(minutos) && minutos >= 1) {
      setTiempoInicial(minutos * 60);
      setTiempo(minutos * 60);
    } else {
      setTiempo(0);
      setTiempoInicial(0);
    }
  };


  // Manejar la edición del título
  const cambiarTitulo = () => {
      setTituloOriginal(receta.titulo);
      setErrorTituloDetalle('');
      setTituloEditable(true);
  };

  const cancelarTitulo = () => {
      setReceta({ ...receta, titulo: tituloOriginal });
      setErrorTituloDetalle('');
      setTituloEditable(false);
  };

  // Guardar el nuevo título
  const guardarTitulo = async () => {
      const tituloLimpio = receta.titulo?.trim() || '';

      if (!tituloLimpio) {
          setErrorTituloDetalle('El título de la receta no puede estar vacío.');
          return;
      }

      try {
          await axios.put(
              `${API_BASE_URL}/api/recetas/${id}/titulo`,
              { titulo: tituloLimpio },
              { withCredentials: true }
          );

          setReceta({ ...receta, titulo: tituloLimpio });
          setTituloOriginal(tituloLimpio);
          setErrorTituloDetalle('');
          setTituloEditable(false);

      } catch (error) {
          console.error('Error al guardar el título', error);

          setErrorTituloDetalle(
              error.response?.data?.message ||
              'No se pudo guardar el título. Intentá nuevamente.'
          );
      }
  };



  // Manejar la edición de ingredientes
  const cambiarIngredientes = () => {
    const filas = ingredientesCantidades
        .split(/\r?\n/)
        .map((linea) => {
            const separador = linea.indexOf(':');

            if (separador === -1) {
                return {
                    nombre: linea.trim(),
                    cantidad: ''
                };
            }

            return {
                nombre: linea.slice(0, separador).trim(),
                cantidad: linea.slice(separador + 1).trim()
            };
        });

    setFilasIngredientes(filas);
    setIngredientesOriginales(ingredientesCantidades);
    setErrorIngredientesDetalle('');
    setIngredientesEditable(true);
  };

  // Actualizar nombre o cantidad de una fila
  const actualizarFilaIngrediente = (index, campo, valor) => {
    setFilasIngredientes((filas) => {
        const filasActualizadas = filas.map((fila, i) =>
            i === index ? { ...fila, [campo]: valor } : fila
        );

        const filasConDatos = filasActualizadas.filter(
            fila => fila.nombre.trim() || fila.cantidad.trim()
        );

        if (
            filasConDatos.length > 0 &&
            filasConDatos.every(
                fila => fila.nombre.trim() && fila.cantidad.trim()
            )
        ) {
            setErrorIngredientesDetalle('');
        }

        return filasActualizadas;
    });
  };

  // Agregar una nueva fila
  const agregarFilaIngrediente = (index) => {
    setFilasIngredientes((filas) => {
      const nuevasFilas = [...filas];
      nuevasFilas.splice(index + 1, 0, {
        nombre: '',
        cantidad: ''
      });
      return nuevasFilas;
    });
  };

  // Eliminar una fila
  const eliminarFilaIngrediente = (index) => {
    setFilasIngredientes((filas) =>
      filas.filter((_, i) => i !== index)
    );
  };

  // Cancelar la edición de ingredientes
  const cancelarIngredientes = () => {
    setIngredientesCantidades(ingredientesOriginales);
    setErrorIngredientesDetalle('');
    setIngredientesEditable(false);
};

  // Guardar ingredientes
  const guardarIngredientes = async () => {
    const filasConDatos = filasIngredientes.filter(
        fila => fila.nombre.trim() || fila.cantidad.trim()
    );

    if (filasConDatos.length === 0) {
        setErrorIngredientesDetalle(
            'Agregá al menos un ingrediente con su cantidad.'
        );
        return;
    }

    const hayFilasIncompletas = filasConDatos.some(
        fila => !fila.nombre.trim() || !fila.cantidad.trim()
    );

    if (hayFilasIncompletas) {
        setErrorIngredientesDetalle(
            'Completá el nombre y la cantidad de cada ingrediente.'
        );
        return;
    }

    const ingredientesFormateados = filasConDatos
        .map(fila => `${fila.nombre.trim()}:${fila.cantidad.trim()}`)
        .join('\n');

    try {
        await axios.put(
          `${API_BASE_URL}/api/recetas/${id}/ingredientesCantidades`,
          { ingredientesCantidades: ingredientesFormateados },
          { withCredentials: true }
        );

        setIngredientesCantidades(ingredientesFormateados);
        setIngredientesOriginales(ingredientesFormateados);
        setErrorIngredientesDetalle('');
        setIngredientesEditable(false);

    } catch (error) {
        console.error('Error al guardar ingredientes', error);

        setErrorIngredientesDetalle(
            error.response?.data?.message ||
            'No se pudieron guardar los ingredientes. Intentá nuevamente.'
        );
    }
  };

  // Guardar pasos
  const guardarPasos = async () => {
    if (guardandoPasos) return;

    const pasosFormateados = pasosEditados.map(paso =>
        typeof paso === 'string' ? paso.trim() : ''
    );

    if (pasosFormateados.length === 0) {
        setErrorPasosDetalle('Agregá al menos un paso para preparar la receta.');
        return;
    }

    if (pasosFormateados.some(paso => !paso)) {
        setErrorPasosDetalle('Completá todos los pasos antes de guardar.');
        return;
    }

    setErrorPasosDetalle('');
    setGuardandoPasos(true);

    try {
        let imagenesPasosUrls = new Array(pasosFormateados.length).fill(null);
        const imagenesAEliminarFinal = [...imagenesAEliminar];

        // SUBIR SOLO LAS IMÁGENES NUEVAS
        for (let i = 0; i < pasosFormateados.length; i++) {
            const fileData = imagenesPasosFiles[i];

            if (fileData?.file instanceof File) {
                if (imagenesOriginales[i]) {
                    imagenesAEliminarFinal.push(imagenesOriginales[i]);
                }

                const formData = new FormData();
                formData.append("file", fileData.file);
                formData.append("upload_preset", "recipe_images");
                formData.append("folder", "recetas");

                const resCloudinary = await axios.post(
                    "https://api.cloudinary.com/v1_1/dzaqvpxqk/image/upload",
                    formData
                );

                imagenesPasosUrls[i] = resCloudinary.data.secure_url;
            } else if (imagenesOriginales[i]) {
                imagenesPasosUrls[i] = imagenesOriginales[i];
            }
        }

        const response = await axios.put(
          `${API_BASE_URL}/api/recetas/${id}/pasos`,
          {
              pasos: pasosFormateados,
              imagenesPasos: imagenesPasosUrls,
              imagenesAEliminar: imagenesAEliminarFinal
          },
          { withCredentials: true }
        );

        if (response.status === 200) {
            setPasos(pasosFormateados);

            setReceta(prev => ({
                ...prev,
                imagenesPasos: imagenesPasosUrls
            }));

            imagenesPasosFiles.forEach(img => {
                if (img?.preview && img.file) {
                    URL.revokeObjectURL(img.preview);
                }
            });

            setImagenesPasosFiles([]);
            setPasosEditable(false);
            setImagenesAEliminar([]);
            setErrorPasosDetalle('');
        }

    } catch (error) {
        console.error("Error al actualizar pasos", error);

        setErrorPasosDetalle(
            error.response?.data?.message ||
            'No se pudieron guardar los pasos. Intentá nuevamente.'
        );
    } finally {
        setGuardandoPasos(false);
    }
  };

  const limpiarPreviews = () => {
    imagenesPasosFiles.forEach(img => {
      if (img?.preview && img.file) {
        URL.revokeObjectURL(img.preview);
      }
    });
  };


  // Agregar comentario
  const agregarComentario = async () => {
    const comentarioLimpio = nuevoComentario.trim();

    if (isEnviando) return;

    if (!comentarioLimpio) {
      setErrorComentario('Escribí un comentario antes de enviarlo.');
      return;
    }

    if (comentarioLimpio.length > 500) {
      setErrorComentario('El comentario no puede superar los 500 caracteres.');
      return;
    }

    setIsEnviando(true);
    setErrorComentario('');

    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/recetas/${id}/comentarios`,
        {
          comentario: comentarioLimpio,
          usuario: usuarioEnSesion._id
        },
        { withCredentials: true }
      );

      const comentarioPoblado = response.data.comentarioGuardado;

      setComentarios(prev => [...prev, comentarioPoblado]);
      setNuevoComentario('');

    } catch (error) {
      console.error('Error al agregar el comentario:', error);

      setErrorComentario(
        error.response?.data?.message ||
        'No se pudo publicar el comentario. Intentá nuevamente.'
      );

    } finally {
      setIsEnviando(false);
    }
  };

  // Función para agregar respuesta
  const agregarRespuesta = async () => {
    const respuestaLimpia = respuestaTexto.trim();

    if (isEnviandoRespuesta) return;

    if (!respuestaLimpia) {
      setErrorRespuesta('Escribí una respuesta antes de enviarla.');
      return;
    }

    if (respuestaLimpia.length > 500) {
      setErrorRespuesta('La respuesta no puede superar los 500 caracteres.');
      return;
    }

    setIsEnviandoRespuesta(true);
    setErrorRespuesta('');

    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/recetas/${id}/comentarios`,
        {
          comentario: respuestaLimpia,
          usuario: usuarioEnSesion._id,
          parentCommentId: comentarioAResponder,
        },
        { withCredentials: true }
      );

      const nuevaRespuesta = response.data.comentarioGuardado;

      setComentarios(prev =>
        agregarRespuestaAlArbol(
          prev,
          comentarioAResponder,
          nuevaRespuesta
        )
      );

      setRespuestaTexto('');
      setComentarioAResponder(null);

    } catch (error) {
      console.error('Error al agregar la respuesta:', error);

      setErrorRespuesta(
        error.response?.data?.message ||
        'No se pudo publicar la respuesta. Intentá nuevamente.'
      );

    } finally {
      setIsEnviandoRespuesta(false);
    }
  };



  const agregarRespuestaAlArbol = (comentarios, idPadre, nuevaRespuesta) => {
    return comentarios.map((comentario) => {
      // Encontramos el comentario al que se está respondiendo.
      if (String(comentario._id) === String(idPadre)) {
        const respuestasActuales = comentario.respuestas || [];

        // Protección adicional: no agregar dos veces el mismo documento.
        if (
          respuestasActuales.some(
            (respuesta) =>
              String(respuesta._id) === String(nuevaRespuesta._id)
          )
        ) {
          return comentario;
        }

        return {
          ...comentario,
          respuestas: [...respuestasActuales, nuevaRespuesta],
        };
      }

      // Buscar también dentro de las respuestas anidadas.
      if (comentario.respuestas?.length) {
        const respuestasActualizadas = agregarRespuestaAlArbol(
          comentario.respuestas,
          idPadre,
          nuevaRespuesta
        );

        // Si no cambió ninguna respuesta, conservamos el objeto original.
        const huboCambios = respuestasActualizadas.some(
          (respuesta, index) =>
            respuesta !== comentario.respuestas[index]
        );

        if (huboCambios) {
          return {
            ...comentario,
            respuestas: respuestasActualizadas,
          };
        }
      }

      return comentario;
    });
  };






  // Función para manejar la respuesta
  const responderComentario = (comentarioId) => {
    setErrorRespuesta('');
    setComentarioAResponder((prevId) => (prevId === comentarioId ? null : comentarioId)); // Alternar entre abrir y cerrar el input
    setTimeout(() => { // Pequeño delay para asegurar que el input está en el DOM
      if (inputRef.current) {
        inputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        inputRef.current.focus(); // Lleva el focus al input
      }
    }, 100);
    setRespuestaTexto(""); // Limpiar el texto del input siempre que se abra un nuevo input
  };


  const toggleRespuestas = (idComentario) => {
    setRespuestasVisibles((prev) => ({
      ...prev,
      [idComentario]: !prev[idComentario],
    }));
  };
  

  // Función para manejar la edición de comentario o de respuestas
  const editarComentario = (comentarioId, textoActual) => {
    setErrorEdicionComentario('');
    setComentarioEditado(comentarioId);
    setNuevoComentarioEditado(textoActual);
  };

  const cancelarEdicion = () => {
    setComentarioEditado(null); // Sale del modo edición
    setNuevoComentarioEditado(''); // Limpia el texto del input
    setEsRespuesta(false);
    setComentarioPadreId(null);
  };


  // Función para guardar la edición de un comentario o respuesta
  const guardarEdicion = async () => {

    const comentarioLimpio = nuevoComentarioEditado.trim();

    if (!comentarioLimpio) {
      setErrorEdicionComentario('El comentario no puede estar vacío.');
      return;
    }

    if (comentarioLimpio.length > 500) {
      setErrorEdicionComentario('El comentario no puede superar los 500 caracteres.');
      return;
    }

    setErrorEdicionComentario('');

    try {
      // Llamada al servidor para editar comentario o respuesta
      const response = await axios.put(
        esRespuesta
          ? `${API_BASE_URL}/api/recetas/${id}/comentarios/${comentarioPadreId}/respuestas/${comentarioEditado}` //re-respuesta
          : `${API_BASE_URL}/api/recetas/${id}/comentarios/${comentarioEditado}`, //Comentario o respuesta
        {
          comentario: comentarioLimpio,
          usuario: usuarioEnSesion._id,
        },{ withCredentials: true }
      );

      const comentarioActualizado = response.data.comentarioActualizado;

      // Actualizar estado local de los comentarios
      setComentarios((prevComentarios) => {
        const actualizarComentarios = (comentarios) => //Esto se declara pero no se ejecuta, hasta q se llama mas abajo.
          comentarios.map((comentario) => {
            // Si estamos editando un comentario principal
            if (!esRespuesta && comentario._id === comentarioEditado) {
              return { ...comentario, comentario: comentarioActualizado.comentario };
            }
      
            // Si estamos editando una respuesta
            if (comentario.respuestas) {
              return {
                ...comentario,
                respuestas: comentario.respuestas.map((respuesta) =>
                  respuesta._id === comentarioEditado
                    ? { ...respuesta, comentario: comentarioActualizado.comentario }
                    : { ...respuesta, respuestas: actualizarComentarios(respuesta.respuestas || []) } // Recurre si hay respuestas anidadas
                ),
              };
            }
      
            return comentario; // Sin cambios
          });
      
        return actualizarComentarios(prevComentarios);
      });

      // Limpiar los estados de edición
      setComentarioEditado(null);
      setNuevoComentarioEditado("");
      setEsRespuesta(false);
      setComentarioPadreId(null);
    } catch (error) {
      console.error("Error al guardar la edición:", error);
    }
  };


  // Función para manejar la edición de re-respuestas
  const editarReRespuesta = (comentarioId, textoActual, respuestaPadreId) => {
    setErrorEdicionComentario('');
    setComentarioEditado(comentarioId);
    setNuevoComentarioEditado(textoActual);
    setEsRespuesta(true);
    setComentarioPadreId(respuestaPadreId); // ID de la respuesta padre
  };

  // Cancelar edición de re-respuesta
  const cancelarEdicionReRespuesta = () => {
    setComentarioEditado(null);
    setNuevoComentarioEditado('');
    setEsRespuesta(false);
    setComentarioPadreId(null);
  };

  // Guardar edición de re-respuesta
  const guardarEdicionReRespuesta = async (comentarioId) => {
    const comentarioLimpio = nuevoComentarioEditado.trim();

    if (!comentarioLimpio) {
      setErrorEdicionComentario('El comentario no puede estar vacío.');
      return;
    }

    if (comentarioLimpio.length > 500) {
      setErrorEdicionComentario('El comentario no puede superar los 500 caracteres.');
      return;
    }

    setErrorEdicionComentario('');

    try {
      const response = await axios.put(
        `${API_BASE_URL}/api/recetas/${id}/rerespuesta/${comentarioId}`,
        {
          comentario: comentarioLimpio,
          usuario: usuarioEnSesion._id,
        },
        { withCredentials: true }
      );

      const comentarioActualizado = response.data.comentarioActualizado;

      setComentarios((prevComentarios) =>
        prevComentarios.map((comentario) => {
          if (comentario.respuestas) {
            return {
              ...comentario,
              respuestas: comentario.respuestas.map((respuesta) => {
                if (respuesta.respuestas) {
                  return {
                    ...respuesta,
                    respuestas: respuesta.respuestas.map((rerespuesta) =>
                      rerespuesta._id === comentarioId
                        ? { ...rerespuesta, comentario: comentarioActualizado.comentario }
                        : rerespuesta
                    ),
                  };
                }
                return respuesta;
              }),
            };
          }
          return comentario;
        })
      );

      cancelarEdicionReRespuesta();
    } catch (error) {
      console.error('Error al guardar la edición de la re-respuesta:', error);
    }
  };  
  
  // Función para capitalizar la primera letra de cada paso
  const capitalizarPrimeraLetra = (texto) => {
    return texto.charAt(0).toUpperCase() + texto.slice(1);
  };


  //Función para eliminar la valoración
  const eliminarValoracion = async () => {
    if (eliminandoValoracion || guardandoValoracion) return;

    setEliminandoValoracion(true);
    setErrorValoracion('');

    try {
      const response = await axios.delete(
        `${API_BASE_URL}/api/valoraciones/${id}/usuario`,
        { withCredentials: true }
      );

      setValoracionUsuario(0);
      setYaValorado(false);
      setReceta(prev => ({
        ...prev,
        valoracion: response.data.valoracion
      }));

      setEdicionActiva(false);
      setValoracionOriginal(null);
      setValoracionHover(0);

    } catch (error) {
      console.error('Error al eliminar la valoración:', error);

      setErrorValoracion(
        error.response?.data?.mensaje ||
        'No se pudo eliminar tu valoración. Intentá nuevamente.'
      );

    } finally {
      setEliminandoValoracion(false);
    }
  };


 


  // Función para manejar cambios en un paso específico
  const manejarCambioPaso = (index, nuevoValor) => {
    const nuevosPasos = [...pasosEditados];
    nuevosPasos[index] = nuevoValor;
    setPasosEditados(nuevosPasos);

    if (
        nuevosPasos.length > 0 &&
        nuevosPasos.every(paso => paso.trim() !== '')
    ) {
        setErrorPasosDetalle('');
    }
  };

  // Función para agregar un nuevo paso
  const agregarPaso = () => {
    setPasosEditados(prev => [...prev, '']);
    setImagenesPasosFiles(prev => [...prev, null]);
    setImagenesOriginales(prev => [...prev, null]);
    setImagenesEditadas(prev => [...prev, null]);
  };

  // Función para quitar paso
  const eliminarPaso = (indexAEliminar) => {
    // Marcar la imagen original para eliminar de Cloudinary
    const imagenAEliminar = imagenesOriginales[indexAEliminar];

    if (imagenAEliminar) {
        setImagenesAEliminar(prev => [...prev, imagenAEliminar]);
    }

    // Eliminar el texto
    setPasosEditados(prev => {
        const nuevos = [...prev];
        nuevos.splice(indexAEliminar, 1);
        return nuevos;
    });

    // Eliminar el archivo o preview correspondiente
    setImagenesPasosFiles(prev => {
        const nuevas = [...prev];
        const eliminada = nuevas[indexAEliminar];

        if (eliminada?.preview && eliminada.file) {
            URL.revokeObjectURL(eliminada.preview);
        }

        nuevas.splice(indexAEliminar, 1);
        return nuevas;
    });

    // Eliminar la imagen original correspondiente
    setImagenesOriginales(prev => {
        const nuevas = [...prev];
        nuevas.splice(indexAEliminar, 1);
        return nuevas;
    });

    // IMPORTANTE: sincronizar también las imágenes que se muestran
    setImagenesEditadas(prev => {
        const nuevas = [...prev];
        nuevas.splice(indexAEliminar, 1);
        return nuevas;
    });
  };

  const eliminarImagenPaso = (index) => {

    // liberar preview si era local
    setImagenesPasosFiles(prev => {
      const nuevas = [...prev];

      const img = nuevas[index];
      if (img?.preview) {
        URL.revokeObjectURL(img.preview);
      }

      nuevas[index] = null;
      return nuevas;
    });

    // marcar para eliminar en backend
    setImagenesAEliminar(prev => {
      const nuevas = [...prev];

      if (imagenesOriginales[index]) {
        nuevas.push(imagenesOriginales[index]);
      }

      return nuevas;
    });

    // eliminar visualmente YA
    setImagenesEditadas(prev => {
      const nuevas = [...prev];
      nuevas[index] = null;
      return nuevas;
    });

    // mantener consistencia
    setImagenesOriginales(prev => {
      const nuevas = [...prev];
      nuevas[index] = null;
      return nuevas;
    });
  };

  useEffect(() => {
    if (receta?.imagenesPasos) {
      setImagenesEditadas([...receta.imagenesPasos]);
    }
  }, [receta]);


  //Valoracion de receta
  const manejarValoracion = async (valor) => {
    if (guardandoValoracion) return;

    setGuardandoValoracion(true);
    setErrorValoracion('');

    try {
      const response = await axios.post(`${API_BASE_URL}/api/valoraciones`,
        {
          recetaId: id,
          valor,
        },
        { withCredentials: true }
      );

      setValoracionUsuario(valor);
      setYaValorado(true);
      setReceta(prev => ({
        ...prev,
        valoracion: response.data.valoracion
      }));

      setEdicionActiva(false);
      setValoracionOriginal(null);
      setValoracionHover(0);

    } catch (error) {
      console.error('Error al valorar la receta:', error);

      setErrorValoracion(
        error.response?.data?.mensaje ||
        'No se pudo guardar tu valoración. Intentá nuevamente.'
      );

    } finally {
      setGuardandoValoracion(false);
    }
  };


  // Funciones para borrar comentario/respuesta
  const confirmarBorrado = (idComentario) => {
    Swal.fire({
      title: 'Eliminar comentario',
      html: '¿Estás seguro?<br>Se eliminarán los comentarios asociados.<br>¡No podrás revertir esto!',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#4caf50',  // Verde del botón aceptar
      cancelButtonColor: '#d33',      // Rojo del botón cancelar
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      background: '#2a2a2a',          // Color del popup más claro que #333333
      color: 'rgb(150 150 150)',                  // Color del texto del popup (blanco)
      customClass: {
        popup: 'custom-popup-class',  // Clase personalizada para más estilos
        confirmButton: 'boton-confirmar-verde',
        cancelButton: 'boton-cancelar-rojo'  // Clases personalizadas para uniformar los botones
      }
    }).then((result) => {
      if (result.isConfirmed) {
        borrarComentario(idComentario);  // Llama a la función de eliminación solo si se confirma
      }
    });
  };



  // Función que recorre recursivamente el árbol de comentarios
  // y elimina el comentario (o respuesta/re-respuesta) cuyo _id sea el indicado.
  const eliminarComentarioEnArbol = (comentarios, idAEliminar) => {
    return comentarios.reduce((acumulador, comentario) => {
      // Si el comentario actual es el que hay que eliminar, lo omitimos.
      if (comentario._id === idAEliminar) return acumulador;
      
      // Si tiene respuestas, las recorremos recursivamente.
      if (comentario.respuestas && comentario.respuestas.length > 0) {
        comentario.respuestas = eliminarComentarioEnArbol(comentario.respuestas, idAEliminar);
      }
      
      acumulador.push(comentario);
      return acumulador;
    }, []);
  };



  // Funciones para borrar comentario/respuesta
  const borrarComentario = async (idComentario) => {
    try {
      const response = await axios.delete(
        `${API_BASE_URL}/api/recetas/${id}/comentarios/${idComentario}`,
        {
          data: { usuario: usuarioEnSesion._id },
          withCredentials: true
        }
      );
  
      if (response.status === 200) {
        // Actualizamos el estado eliminando recursivamente el comentario borrado
        setComentarios((prevComentarios) =>
          eliminarComentarioEnArbol(prevComentarios, idComentario)
        );
      }
    } catch (error) {
      console.error("Error al borrar el comentario:", error);
    }
  };

  
  useEffect(() => {
      if (ingredientesEditable && textareaRef.current) {
          const textarea = textareaRef.current;
          textarea.style.height = '0px';
          textarea.style.height = textarea.scrollHeight + 'px';
      }
  }, [ingredientesEditable]);



  const confirmarEliminar = () => {
    Swal.fire({
      title: '¿Eliminar esta receta?',
      text: 'Esta acción no se puede deshacer.',
      icon: 'warning',
      iconColor: '#d96b63',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar receta',
      cancelButtonText: 'Cancelar',
      reverseButtons: true,
      focusCancel: true,
      background: '#211f1d',
      color: '#f1e8dc',
      customClass: {
        popup: 'popup-eliminar-receta',
        title: 'titulo-eliminar-receta',
        htmlContainer: 'texto-eliminar-receta',
        confirmButton: 'boton-confirmar-eliminar',
        cancelButton: 'boton-cancelar-eliminar'
      }
    }).then((result) => {
      if (result.isConfirmed) {
        eliminarReceta();
      }
    });
  };
   
  const eliminarReceta = async () => {
    try {

      // Activa el estado de loading
      setLoading(true);

      await axios.delete(`${API_BASE_URL}/api/recetas/${id}`, {
        withCredentials: true
      });
      
     // SweetAlert para éxito al eliminar
    Swal.fire({
      title: 'Receta eliminada',
      text: 'La receta ha sido eliminada con éxito.',
      icon: 'success',
      confirmButtonColor: '#4caf50',  // Verde del botón
      background: '#2a2a2a',          // Fondo oscuro
      color: 'rgb(150 150 150)',      // Color del texto
      customClass: {
        popup: 'custom-popup-class',
        confirmButton: 'boton-confirmar-verde'
      }
    }).then(() => {
      // Redirigir a la página de inicio
      navigate('/inicio');
    });

    } catch (error) {
      console.error('Error al eliminar la receta:', error);
      alert('Hubo un problema al eliminar la receta.');
    } finally {
      // Desactiva el estado de loading
      setLoading(false);
    }
    
  };

  //Evento para cancelar la edicion de valorar
  // Aquí defines el useRef
  const estrellasRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (edicionActiva && estrellasRef.current && !estrellasRef.current.contains(event.target)) {
        salirModoEdicion(); // Restaurar al valor original si se hace clic fuera
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [edicionActiva, valoracionOriginal]);


  const salirModoEdicion = () => {
    setValoracionUsuario(valoracionOriginal || valoracionUsuario); // Restaura el valor original
    setEdicionActiva(false); // Salir del modo edición
  };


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




  const copiarLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiado(true);

      setTimeout(() => setCopiado(false), 1500);
    } catch (err) {
      console.error("No se pudo copiar");
    }
  };


  const manejarImagenPaso = (index, file) => {

    if (!file) return;

    const preview = URL.createObjectURL(file);

    setImagenesPasosFiles(prev => {
      const nuevas = [...prev];
      nuevas[index] = { file, preview };
      return nuevas;
    });

    // esto hace que el usuario vea el cambio inmediato
    setImagenesEditadas(prev => {
      const nuevas = [...prev];
      nuevas[index] = preview;
      return nuevas;
    });
  };


  const autoResize = (e) => {
      const textarea = e.target;
      textarea.style.height = '0'; // Reinicia la altura para calcularla de nuevo
      textarea.style.height = textarea.scrollHeight + 'px'; // Ajusta la altura al scrollHeight
  };


  const reconstruirImagenesDesdeReceta = (imagenes = []) => {
    return imagenes.map(url => ({
      file: null,
      preview: url || null
    }));
  };

  const entrarEnEdicionPasos = () => {
    setErrorPasosDetalle('');
    setPasosEditable(true);

    setPasosEditados([...pasos]);

    const imagenesActuales = receta.imagenesPasos || [];

    setImagenesOriginales([...imagenesActuales]);
    setImagenesEditadas([...imagenesActuales]);
    setImagenesPasosFiles(
        reconstruirImagenesDesdeReceta(imagenesActuales)
    );
    
    // No arrastrar eliminaciones de una edición anterior
    setImagenesAEliminar([]);
  };


  const manejarCambioImagenPrincipal = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const preview = URL.createObjectURL(file);

    console.log("preview:", preview);
    setImagenOriginal(receta.imagen);

    setImagenSeleccionada(file);
    setPreviewImagen(preview);

    setMostrarCropper(true);
  };

  const handleCropComplete = (croppedArea, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  };


  const getCroppedImg = async () => {
    if (!previewImagen || !croppedAreaPixels) return null;

    const image = await fetch(previewImagen).then((res) => res.blob());

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    const img = await createImageBitmap(image);

    canvas.width = croppedAreaPixels.width;
    canvas.height = croppedAreaPixels.height;

    ctx.drawImage(
      img,
      croppedAreaPixels.x,
      croppedAreaPixels.y,
      croppedAreaPixels.width,
      croppedAreaPixels.height,
      0,
      0,
      croppedAreaPixels.width,
      croppedAreaPixels.height
    );

    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        resolve(blob);
      }, "image/jpeg");
    });
  };


  const aplicarRecorte = async () => {
    const croppedBlob = await getCroppedImg();
    if (!croppedBlob) return;

    const preview = URL.createObjectURL(croppedBlob);

    document.getElementById("imagen-receta-preview").src = preview;

    setImagenSeleccionada(croppedBlob);

    setMostrarCropper(false);
    setMostrarGuardarImagen(true);
  };


  const cancelarCambioImagen = () => {

    if (imagenOriginal) {
      document.getElementById("imagen-receta-preview").src = imagenOriginal;
    }

    setImagenSeleccionada(null);
    setPreviewImagen(null);
    setMostrarCropper(false);
    setMostrarGuardarImagen(false);

    if (inputFileRef.current) {
      inputFileRef.current.value = "";
    }
  };

  const guardarNuevaImagenPrincipal = async () => {
    if (!imagenSeleccionada) return;

    try {
      // 🔤 mismo slug que usás al crear
      const nombreReceta = receta.titulo || 'receta';

      const slug = nombreReceta
        .toLowerCase()
        .trim()
        .replace(/\s+/g, '-')
        .replace(/[^\w-]/g, '');

      const nombreArchivo = `${slug}-${Date.now()}`;

      // 📤 subir a Cloudinary CONTROLANDO el public_id
      const formData = new FormData();
      formData.append('file', imagenSeleccionada);
      formData.append('upload_preset', 'recipe_images');
      formData.append('folder', 'recetas');
      formData.append('public_id', nombreArchivo); // ⭐ ESTO FALTABA

      const subida = await axios.post(
        'https://api.cloudinary.com/v1_1/dzaqvpxqk/image/upload',
        formData
      );

      const nuevaUrl = subida.data.secure_url;

      // avisar backend que reemplace
      await axios.put(
        `${API_BASE_URL}/api/recetas/${id}/imagen`,
        { nuevaImagen: nuevaUrl },
        { withCredentials: true }
      );

      setReceta(prev => ({
        ...prev,
        imagen: nuevaUrl
      }));

      setMostrarGuardarImagen(false);
      setImagenSeleccionada(null);

    } catch (error) {
      console.error('Error cambiando imagen:', error);
    }
  };




  return (
    <div>
      <Helmet>
      <title>{`JaviCook - ${receta.titulo ? capitalizarPrimeraLetra(receta.titulo) : ''}`}</title>
      <link rel="icon" href="/receta-icon.png"/>
      </Helmet>
    
      <div className="body-detalles">
        <div className="encabezado">
          <div className="barra-navegacion">

            <div className="nav-left">
              <img
                  src="/images/JaviCook_logo.png"
                  alt="Logotipo"
                  className="logo-principal"
                  onClick={handleLogoClick}
              />

              {isLogged && (
                  <div className="usuario-nav">
                      <span className="bienvenido-text">
                          Bienvenido,
                      </span>

                      <button
                          className="link-al-perfil"
                          title="Ir al perfil"
                          onClick={() => navigate(`/perfil/${usuarioEnSesion._id}`)}
                      >
                          {usuarioEnSesion.nombre}
                      </button>
                  </div>
              )}
            </div>

            <div className="nav-center">
                <span className="subtitulo">
                    Detalles de la receta
                </span>
            </div>

            <div className="nav-right">
              {isLogged ? (
                  <button
                      className="logout-button"
                      title="Cerrar sesión"
                      onClick={() => {
                          localStorage.removeItem('usuario');
                          navigate('/inicio');
                          window.scrollTo(0, 0);
                      }}
                  >
                      <img
                          src="/images/cubiertos-cruzados.png"
                          className="img-cerrar-sesion"
                          alt="Cerrar sesión"
                      />
                  </button>
              ) : (
                  <div className="auth-links">
                      <button
                          className="auth-link"
                          onClick={() => navigate('/login')}
                      >
                          Iniciar sesión
                      </button>

                      <button
                          className="auth-link"
                          onClick={() => navigate('/registro')}
                      >
                          Registrarse
                      </button>
                  </div>
              )}
            </div>
          </div>
        </div>
  
        <main className="principal">
          <section className="tarjeta-grande">
            <div className="panel-detalles">

              {/* Mostrar un cartel de carga hasta q se traigan los datos */}
              {isLoading && (
                  <div className="loading-container-eliminar">
                    <div className="spinner-eliminar"></div>
                    <p className="loading-message-eliminar">Cargando receta...</p>
                  </div>
                )}

              <div className="hero-detalle-receta">


                <div className="imagen-wrapper">

                  <div className={`imagen-contenedor ${esPropietario ? "editable" : ""}`}>

                    <img
                      id="imagen-receta-preview"
                      src={receta.imagen}
                      alt={receta.titulo}
                      className="panel-img"
                    />

                    <div className="overlay-imagen">

                      {/* USUARIO Y FECHA */}
                      <div className="detalles-usuario-fecha">
                        <span>{receta.usuario?.nombre}</span>
                        <span>{new Date(receta.fecha).toLocaleDateString()}</span>
                      </div>

                    </div>

                    {esPropietario && (
                      <label
                        className="overlay-cambiar-imagen"
                        title="Cambiar imagen de la receta"
                      >
                        <i className="fa fa-camera"></i>
                        <input
                          ref={inputFileRef}
                          type="file"
                          accept="image/*"
                          onChange={manejarCambioImagenPrincipal}
                          hidden
                        />
                      </label>
                    )}

                  </div>

                  {/* 👇 CROP ABAJO DE LA IMAGEN */}
                  {mostrarCropper && previewImagen && (
                    <div className="modal-cropper">

                      <div className="cropper-contenido">

                        <Cropper
                          image={previewImagen}
                          crop={crop}
                          zoom={zoom}
                          aspect={4 / 3}
                          onCropChange={setCrop}
                          onZoomChange={setZoom}
                          onCropComplete={handleCropComplete}
                        />

                        <div className="controles-cropper">


                          <label className="label-zoom">
                            Zoom
                          </label>

                          <input
                            type="range"
                            min={1}
                            max={3}
                            step={0.1}
                            value={zoom}
                            onChange={(e) => setZoom(e.target.value)}
                          />

                          <div className="acciones-cropper">

                            <button
                              className="btn-crop-cancelar"
                              onClick={cancelarCambioImagen}
                            >
                              Cancelar
                            </button>

                            <button
                              className="btn-crop-aplicar"
                              onClick={aplicarRecorte}
                            >
                              Aplicar recorte
                            </button>

                          </div>

                        </div>

                      </div>

                    </div>
                  )}

                  {esPropietario && mostrarGuardarImagen && (
                    <div className="acciones-imagen">

                      <button
                        className="boton-guardar-imagen"
                        onClick={guardarNuevaImagenPrincipal}
                      >
                        Guardar nueva imagen
                      </button>

                      <button
                        className="boton-cancelar-imagen"
                        onClick={cancelarCambioImagen}
                      >
                        Cancelar
                      </button>

                    </div>
                  )}

                </div>

                <div className="info-hero-receta">

                  {/* TITULO */}
                  <div className="div-detalles-titulo">
                    {!tituloEditable ? (
                      <>
                        <p className="detalles-titulo">
                          {receta.titulo ? capitalizarPrimeraLetra(receta.titulo) : ''}
                        </p>

                        {esPropietario && (
                          <a className="btn-editar-titulo" onClick={cambiarTitulo}>
                            <i className="fas fa-pencil-alt" title="Editar titulo"></i>
                          </a>
                        )}
                      </>
                    ) : (
                      <>
                        <input
                          className={`nuevo-titulo ${errorTituloDetalle ? 'input-error' : ''}`}
                          value={receta.titulo || ''}
                          onChange={(e) => {
                              setReceta({ ...receta, titulo: e.target.value });

                              if (e.target.value.trim()) {
                                  setErrorTituloDetalle('');
                              }
                          }}
                        />

                        <div className="cancel-ok-titulo">
                          <a className="btn-cancelar-titulo" onClick={cancelarTitulo}>
                            <i className="fas fa-times-circle"></i>
                          </a>
                          <a className="btn-guardar-titulo" onClick={guardarTitulo}>
                            <i className="fas fa-check-circle"></i>
                          </a>
                        </div>

                        <div
                          className={`error-container ${errorTituloDetalle ? 'visible' : ''}`}
                          role="alert"
                          aria-hidden={!errorTituloDetalle}
                        >
                          <i className="fas fa-exclamation-circle"></i>
                          <p>{errorTituloDetalle}</p>
                        </div>

                      </>
                    )}

                  </div>

                  {isLogged && (
                    <div className="bloque-valoracion">
                      <span className='titulo-valoracion'>Tu valoración para esta receta</span>

                      <div
                        className="contenedor-valoracion"
                        onMouseEnter={() => setMostrarEliminar(true)}
                        onMouseLeave={() => setMostrarEliminar(false)}
                      >
                        <div
                            className="detalles-valoracion"
                            ref={estrellasRef}
                            style={{
                              pointerEvents: guardandoValoracion ? 'none' : 'auto',
                              cursor: guardandoValoracion ? 'wait' : 'default',
                              opacity: guardandoValoracion ? 0.6 : 1
                            }}
                            aria-busy={guardandoValoracion}
                        >
                          {[1, 2, 3, 4, 5].map((i) => (
                            <i
                              key={i}
                              className={`fa ${i <= (valoracionHover || valoracionUsuario) ? 'fas fa-star' : 'far fa-star'}`}
                              style={{ cursor: edicionActiva || !yaValorado ? 'pointer' : 'default' }}
                              onClick={() => (edicionActiva || !yaValorado) && manejarValoracion(i)}
                              onMouseEnter={() => (edicionActiva || !yaValorado) && setValoracionHover(i)}
                              onMouseLeave={() => setValoracionHover(0)}
                            />
                          ))}
                        </div>

                        {yaValorado && (
                          <i
                            className="fa fa-trash boton-eliminar-valoracion"
                            onClick={eliminarValoracion}
                            title="Eliminar mi valoración"
                            style={{ cursor: "pointer", color: "red" }}
                          />
                        )}
                      </div>

                      {yaValorado && !edicionActiva && (
                        <a
                          onClick={() => {
                            setValoracionOriginal(valoracionUsuario);
                            setEdicionActiva(true);
                            setValoracionUsuario(0);
                            setValoracionHover(0);
                          }}
                          className="boton-editar"
                        >
                          Editar valoración
                        </a>
                      )}

                      {edicionActiva && (
                        <p className="mensaje-edicion">Puedes editar tu valoración ahora.</p>
                      )}


                      <div
                        className={`error-container ${errorValoracion ? 'visible' : ''}`}
                        role="alert"
                        aria-hidden={!errorValoracion}
                      >
                        <i className="fas fa-exclamation-circle"></i>
                        <p>{errorValoracion}</p>
                      </div>
                      
                    </div>
                  )}
  
                  <div className="meta-detalle-receta">

                    <span className="meta-tiempo-detalle">
                      <i className="far fa-clock"></i>
                      <span className="meta-tiempo-texto">
                        <small>Tiempo de preparación</small>
                        <strong>{receta.tiempoPreparacion} min</strong>
                      </span>
                    </span>

                    <span className="meta-dificultad-detalle">
                      <small>Dificultad</small>
                      <strong
                        className={`meta-dificultad-valor meta-dificultad-${receta.dificultad?.toLowerCase()}`}
                      >
                        {receta.dificultad}
                      </strong>
                    </span>

                  </div>
      
                  <div className="detalles-categoria">
                    <p>Categoría:</p>
                    <span>{receta.categoria}</span>
                  </div>




                  {/* ===== Compartir receta ===== */}
                  <button
                    className={`btn-compartir ${copiado ? "copiado" : ""}`}
                    onClick={copiarLink}
                    aria-label="Copiar enlace de la receta"
                    title="Copiar enlace"
                  >
                    {/* icono copiar (SVG inline, no instalás nada) */}
                    <svg className="icono" viewBox="0 0 24 24">
                      <path d="M16 1H4a2 2 0 0 0-2 2v12h2V3h12V1zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 16H8V7h11v14z"/>
                    </svg>

                    <span>{copiado ? "Enlace copiado" : "Compartir receta"}</span>
                  </button>

                </div>
              </div>

              <div className="separador-contenido-receta"></div>

              <div className="div-detalles-cantidades">
                <div className="detalles-cantidades">
                  

                  <div className="titulo-detalles-cantidades">
                      <p>Ingredientes</p>

                      {esPropietario && (
                          <a className="btn-editar-ingredientes" onClick={cambiarIngredientes}>
                              <i className="fas fa-pencil-alt" title="Editar ingredientes"></i>
                          </a>
                      )}
                  </div>
                  {!ingredientesEditable ? (
                    <>
                      <div className='valores-cantidad'>
                        {ingredientesCantidades.split('\n').map((ingrediente, index) => { //Separa cada linea con una "," como un elemento nuevo.
                          const partes = ingrediente.split(':'); //Separa cada ingrediente con su cantidad , ingrediente:cantidad por cada linea.
                          if (partes.length === 2) { //Ejemplo: partes = ["Harina", "200g"]
                            return (
                              <div className="fila-ingrediente" key={index}>
                                <span className="nombre-ingrediente">
                                    {capitalizarPrimeraLetra(partes[0].trim())}
                                </span>

                                <span className="cantidad-ingrediente">
                                    {partes[1].trim()}
                                </span>
                              </div>
                            );
                          }

                          return <div key={index}>{ingrediente}</div>; 

                        })}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="editor-ingredientes">
                        {filasIngredientes.map((fila, index) => (
                            <div className="fila-editor-ingrediente" key={index}>
                                <span className="viñeta-editor-ingrediente">•</span>

                                <input
                                  className={`input-nombre-ingrediente ${
                                    errorIngredientesDetalle &&
                                    !fila.nombre.trim() &&
                                    (fila.cantidad.trim() ||
                                    (index === 0 && !filasIngredientes.some(f => f.nombre.trim() || f.cantidad.trim())))
                                    ? 'input-error'
                                    : ''
                                  }`}

                                  type="text"
                                  value={fila.nombre}
                                  placeholder="Ingrediente"
                                  aria-label={`Ingrediente ${index + 1}`}
                                  onChange={(e) =>
                                      actualizarFilaIngrediente(
                                          index,
                                          'nombre',
                                          e.target.value
                                      )
                                    }
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            agregarFilaIngrediente(index);
                                        }
                                    }}
                                />

                                <input
                                  className={`input-cantidad-ingrediente ${
                                    errorIngredientesDetalle &&
                                    !fila.cantidad.trim() &&
                                    (fila.nombre.trim() ||
                                    (index === 0 && !filasIngredientes.some(f => f.nombre.trim() || f.cantidad.trim())))
                                        ? 'input-error'
                                        : ''
                                  }`}

                                  type="text"
                                  value={fila.cantidad}
                                  placeholder="Cantidad"
                                  aria-label={`Cantidad del ingrediente ${index + 1}`}
                                  onChange={(e) =>
                                    actualizarFilaIngrediente(
                                        index,
                                        'cantidad',
                                        e.target.value
                                    )
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        agregarFilaIngrediente(index);
                                    }
                                  }}
                                />

                                <button
                                    type="button"
                                    className="btn-eliminar-fila-ingrediente"
                                    onClick={() => eliminarFilaIngrediente(index)}
                                    title="Eliminar ingrediente"
                                    aria-label={`Eliminar ingrediente ${index + 1}`}
                                >
                                    <i className="fas fa-times"></i>
                                </button>
                            </div>
                        ))}

                        <button
                            type="button"
                            className="btn-agregar-ingrediente"
                            onClick={() =>
                                agregarFilaIngrediente(filasIngredientes.length - 1)
                            }
                        >
                            <i className="fas fa-plus"></i>
                            <span>Agregar ingrediente</span>
                        </button>
                      </div>

                      <div className="cancel-ok-ingredientes">
                        <a
                          className="btn-cancelar-ingredientes"
                          onClick={cancelarIngredientes}
                          title="Cancelar"
                        >
                          <i className="fas fa-times-circle"></i>
                        </a>

                        <a
                          className="btn-guardar-ingredientes"
                          onClick={guardarIngredientes}
                          title="Guardar"
                        >
                          <i className="fas fa-check-circle"></i>
                        </a>
                      </div>

                      
                    </>
                  )}
                </div>

                <div
                  className={`error-container ${errorIngredientesDetalle ? 'visible' : ''}`}
                  role="alert"
                  aria-hidden={!errorIngredientesDetalle}
                >
                  <i className="fas fa-exclamation-circle"></i>
                  <p>{errorIngredientesDetalle}</p>
                </div>
                
              </div>
              
  
              <div className="detalles-pasos">

                <div className="titulo-detalles-pasos">
                  <p>Pasos</p>

                  {esPropietario && (
                    <a
                      className="btn-editar-titulo btn-editar-pasos"
                      onClick={entrarEnEdicionPasos}
                    >
                      <i className="fas fa-pencil-alt" title="Editar pasos"></i>
                    </a>
                  )}
                </div>

                {!pasosEditable ? (
                  <div className="lista-pasos-receta">

                    {pasos.map((paso, index) => (
                      <div className="paso-item" key={index}>

                        <div className="numero-paso">
                          {String(index + 1).padStart(2, "0")}
                        </div>

                        <div className="contenido-paso">

                          <p className="texto-paso">
                            {capitalizarPrimeraLetra(paso)}
                          </p>

                          {receta.imagenesPasos &&
                            receta.imagenesPasos[index] && (
                              <div className="imagen-paso-wrapper">
                                <img
                                  src={receta.imagenesPasos[index]}
                                  alt={`Paso ${index + 1}`}
                                  className="imagen-paso"
                                  onClick={() =>
                                    setImagenActiva(receta.imagenesPasos[index])
                                  }
                                />
                              </div>
                          )}

                        </div>

                      </div>
                    ))}

                  </div>
                ) : (
                  <>
                    <div className="div-pasos-receta">
                      <div id="pasosPanel" className="pasos-panel">

                        {pasosEditados.map((paso, index) => (
                          <div key={index} className="paso">
                            <div className="fila-paso-edicion">
                              <label
                                htmlFor={`paso${index + 1}`}
                                className="label-pasos"
                              >
                                {String(index + 1).padStart(2, '0')}
                              </label>

                              <textarea
                                id={`paso${index + 1}`}
                                className={`text-area-pasos ${
                                  errorPasosDetalle && !paso.trim() ? 'input-error' : ''
                                }`}
                                placeholder="Escribe el paso..."
                                value={paso}
                                onChange={(e) => manejarCambioPaso(index, e.target.value)}
                                onInput={autoResize}
                              />
                            </div>

                            <div className="acciones-imagen-paso">
                              <label
                                htmlFor={`filePaso${index}`}
                                className="btn-subir-imagen"
                              >
                                <i className="fas fa-camera"></i>
                                <span>Cambiar / Agregar imagen</span>
                              </label>

                              <input
                                id={`filePaso${index}`}
                                type="file"
                                accept="image/*"
                                className="input-file-oculto"
                                onChange={(e) => manejarImagenPaso(index, e.target.files[0])}
                              />
                            </div>

                            <div className="paso-media">
                              {imagenesEditadas[index] && (
                                <img
                                  src={imagenesEditadas[index]}
                                  alt="Vista previa del paso"
                                  className="preview-imagen-paso"
                                />
                              )}

                              <div className="paso-acciones">
                                {imagenesEditadas[index] && (
                                  <button
                                    type="button"
                                    className="btn-eliminar-imagen"
                                    onClick={() => eliminarImagenPaso(index)}
                                  >
                                    <i className="fas fa-times"></i>
                                    Quitar imagen
                                  </button>
                                )}

                                <button
                                  type="button"
                                  className="btn-eliminar-paso"
                                  onClick={() => eliminarPaso(index)}
                                >
                                  <i className="fas fa-trash-alt"></i>
                                  Eliminar paso
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}

                      </div>

                      <div className="div-agregar-quitar-pasos">
                        <button className="btn-agregar-paso" onClick={agregarPaso}>
                          <i className="fas fa-plus"></i>
                          <span>Agregar paso</span>
                        </button>
                      </div>

                      <div className="cancel-ok-pasos">

                        <a
                          className="btn-cancelar-pasos"
                          onClick={() => {
                            setErrorPasosDetalle('');
                            setPasosEditable(false);
                            limpiarPreviews();

                            const reconstruidas =
                              (receta.imagenesPasos || []).map(url => ({
                                file: null,
                                preview: url
                              }));

                            setImagenesPasosFiles(reconstruidas);
                          }}
                        >
                          <i className="fas fa-times-circle"></i>
                        </a>

                        <a
                          className="btn-guardar-pasos"
                          onClick={guardarPasos}
                        >
                          <i className="fas fa-check-circle"></i>
                        </a>

                      </div>

                    </div>

                    {guardandoPasos && (
                      <div className="loading-container-eliminar">
                          <div className="spinner-eliminar"></div>
                          <p className="loading-message-eliminar">
                              Guardando los pasos...
                          </p>
                      </div>
                    )}

                    <div
                      className={`error-container ${errorPasosDetalle ? 'visible' : ''}`}
                      role="alert"
                      aria-hidden={!errorPasosDetalle}
                    >
                      <i className="fas fa-exclamation-circle"></i>
                      <p>{errorPasosDetalle}</p>
                    </div>
                  </>
                )}

              </div>

              
              {/* Acción de eliminar: solo para el propietario */}
              {esPropietario && (
                <div className="zona-eliminar-receta">
                  <div className="separador-eliminar-receta"></div>

                  <div className="encabezado-eliminar-receta">
                    <h4>Administración de la receta</h4>
                    <p>
                      Desde aquí podés eliminar la receta completa, incluidos sus
                      ingredientes, pasos e imágenes.
                    </p>
                  </div>

                  <div className="contenedor-eliminar-receta">
                    <button
                      type="button"
                      className="link-eliminar-receta"
                      onClick={confirmarEliminar}
                    >
                      <i className="fas fa-trash-alt" aria-hidden="true"></i>
                      <span>Eliminar receta</span>
                    </button>
                  </div>
                </div>
              )}

            
              {/* Comentarios */}
              <div className="detalles-comentarios">
                <i class="far fa-comment-alt"></i>
                <h3>Comentarios</h3>
              </div>

              {isLogged ? (
                <div className="input-comentarios">
                  <input
                    className="input-comentario"
                    value={nuevoComentario}
                    onChange={(e) => {
                      setNuevoComentario(e.target.value);
                      if (errorComentario) setErrorComentario('');
                    }}
                    placeholder="Agregar comentario..."
                    maxLength={500}
                  />
                  <button
                    className="boton-comentario"
                    onClick={agregarComentario}
                    disabled={isEnviando}
                  >
                    Enviar
                  </button>

                  <span className={`contador-respuesta ${nuevoComentario.length >= 500 ? 'limite-alcanzado' : ''}`}>
                    {nuevoComentario.length}/500 caracteres
                  </span>

                  
                </div>
                

              ) : (
                <p className="mensaje-login">
                  Iniciá sesión para comentar esta receta.
                </p>
                
              )}

              <div className={`error-container ${errorComentario ? 'visible' : ''}`}>
                <i className="fas fa-exclamation-circle"></i>
                <p>{errorComentario || ' '}</p>
              </div>
            
              <div className="comentarios-usuarios">
                {comentarios && comentarios.length > 0 ? (
                  comentarios.map((comentario) => (
                    <div key={comentario._id} className="contenedores-spam">

                      {/* Comentario principal */}
                      <div className="comentario-principal">
                        <div className="imagen-nombre">
                          <img
                            className="imagen-perfil-comentario"
                            src={comentario.usuario.imagenPerfil || "../images/default-imagen-perfil"}
                            alt={comentario.usuario.nombre}
                          />
                          <div className="datos-usuario-comentario">
                            <span className="usuario-comentario">
                              {comentario.usuario.nombre || "Usuario desconocido"}
                            </span>
                            <span className="comentario-fecha">
                              {new Date(comentario.fecha).toLocaleDateString()}
                            </span>
                          </div>
                        </div>

                        {/* Botón de eliminación comentario principal*/}
                        {isLogged &&
                          (usuarioEnSesion._id === comentario.usuario._id || usuarioEnSesion._id === receta.usuario?._id) && (
                            <a
                              className="btn-borrar"
                              onClick={() => confirmarBorrado(comentario._id)}
                              title="Borrar comentario"
                            >
                              <i className="fas fa-trash eliminar-comentario"></i>
                            </a>
                        )}

                        {/* Modo de edición de comentario */}
                        {comentarioEditado === comentario._id ? (
                           <div className="edicion-comentario">
                            <input
                              className='input-respuesta-edicion'
                              type="text"
                              value={nuevoComentarioEditado}
                              maxLength={500}
                              onChange={(e) => {
                                setNuevoComentarioEditado(e.target.value);
                                if (errorEdicionComentario) setErrorEdicionComentario('');
                              }}
                            />

                            <span className={`contador-respuesta ${nuevoComentarioEditado.length >= 500 ? 'limite-alcanzado' : ''}`}>
                              {nuevoComentarioEditado.length}/500 caracteres
                            </span>

                            <div className={`error-container ${errorEdicionComentario ? 'visible' : ''}`}>
                              <i className="fas fa-exclamation-circle"></i>
                              <p>{errorEdicionComentario || ' '}</p>
                            </div>


                            <div className="modo-edicion">
                              <a className="btn-guardar-edicion" onClick={guardarEdicion} title='Guardar'>
                              <i className="fas fa-check-circle"></i> 
                              </a>
                            
                              <a className="btn-cancelar-edicion" onClick={cancelarEdicion} title='Cancelar'>
                                <i className="fas fa-times-circle"></i>
                              </a>
                              

                            </div>
                          </div>
                        ) : (
                          <p className="texto-comentario">{comentario.comentario}</p>
                        )}

                        {/* Botón de edición (solo si el usuario es el autor del comentario) */}
                        {isLogged &&
                          usuarioEnSesion._id === comentario.usuario._id &&
                          !comentarioEditado && (
                            <a
                              className="btn-editar-pasos"
                              onClick={() =>
                                editarComentario(comentario._id, comentario.comentario)
                              }
                            >
                              <i className="fas fa-pencil-alt" title="Editar comentario"></i>
                            </a>
                        )}

                        {isLogged && (
                          <button
                            className="boton-responder"
                            onClick={() => responderComentario(comentario._id)}
                          >
                            Responder
                          </button>
                        )}




                        {/* Input de Respuesta a un comentario */}
                        {comentarioAResponder === comentario._id && (
                          <div className="input-respuesta input-respuesta-comentario">
                            <input
                              ref={inputRef}
                              type="text"
                              value={respuestaTexto}
                              maxLength={500}
                              onChange={(e) => {
                                setRespuestaTexto(e.target.value);
                                if (errorRespuesta) setErrorRespuesta('');
                              }}
                              placeholder="Escribe tu respuesta..."
                            />

                            <button
                              className="boton-enviar-re-respuesta"
                              onClick={agregarRespuesta}
                              disabled={isEnviandoRespuesta}
                            >
                              Enviar
                            </button>

                            <span className={`contador-respuesta ${respuestaTexto.length >= 500 ? 'limite-alcanzado' : ''}`}>
                              {respuestaTexto.length}/500 caracteres
                            </span>

                            <div className={`error-container ${errorRespuesta ? 'visible' : ''}`}>
                              <i className="fas fa-exclamation-circle"></i>
                              <p>{errorRespuesta || ' '}</p>
                            </div>
                          </div>          
                        )}
                        
                      </div>

                      {/* Respuestas */}
                      {comentario.respuestas && comentario.respuestas.length > 0 && (
                        <div className="toggle-respuestas">
                          <button className='ocultar-mostrar-respuestas' onClick={() => toggleRespuestas(comentario._id)}>
                            {respuestasVisibles[comentario._id] ? `Ocultar respuestas` : ` ${comentario.respuestas.length} respuesta(s)`}
                          </button>
                          {respuestasVisibles[comentario._id] && (
                            <div className="respuestas">
                              {comentario.respuestas.map((respuesta) => (
                                <div key={respuesta._id} className="respuesta-comentario"> {/*Cada una de las respuestas */}

                                  <div className="imagen-nombre">
                                    <img
                                      className="imagen-perfil-comentario"
                                      src={respuesta.usuario.imagenPerfil || "../images/default-imagen-perfil"}
                                      alt={respuesta.usuario.nombre}
                                    />
                                    <div className="datos-usuario-comentario">
                                      <span className="usuario-comentario">
                                        {respuesta.usuario.nombre || "Usuario desconocido"}
                                      </span>
                                      <span className="comentario-fecha">
                                        {new Date(respuesta.fecha).toLocaleDateString()}
                                      </span>
                                    </div>
                                  </div>


                                  {/* Botón de eliminación para respuestas */}
                                  {isLogged &&
                                  (usuarioEnSesion._id === respuesta.usuario._id || usuarioEnSesion._id === receta.usuario?._id) && (
                                    <a
                                      className="btn-borrar"
                                      onClick={() => confirmarBorrado(respuesta._id)}
                                      title="Borrar respuesta"
                                    >
                                    <i className="fas fa-trash eliminar-comentario"></i>
                                    </a>
                                  )}

                                  {/* Modo de edición para respuestas */}
                                  {comentarioEditado === respuesta._id ? ( //Luego de establecer en comentarioEditado el id de la respuesta entra acá.
                                    <div className="modo-edicion-respuesta">
                                      <input
                                        className='input-respuesta-edicion'
                                        type="text"
                                        value={nuevoComentarioEditado}
                                        maxLength={500}
                                        onChange={(e) => {
                                          setNuevoComentarioEditado(e.target.value);
                                          if (errorEdicionComentario) setErrorEdicionComentario('');
                                        }}
                                      />

                                      <span className={`contador-respuesta ${nuevoComentarioEditado.length >= 500 ? 'limite-alcanzado' : ''}`}>
                                        {nuevoComentarioEditado.length}/500 caracteres
                                      </span>


                                      <div className={`error-container ${errorEdicionComentario ? 'visible' : ''}`}>
                                        <i className="fas fa-exclamation-circle"></i>
                                        <p>{errorEdicionComentario || ' '}</p>
                                      </div>


                                      <div className="modo-edicion">
                                        <a className="btn-guardar-edicion" onClick={() => guardarEdicion(respuesta._id)} title='Guardar'>
                                          <i className="fas fa-check-circle"></i> 
                                        </a>
                                        <a className="btn-cancelar-edicion" onClick={cancelarEdicion} title='Cancelar'>
                                          <i className="fas fa-times-circle"></i>
                                        </a>
                                      </div>
                                    </div>
                                  ) : (
                                    <p className="texto-respuesta">{respuesta.comentario}</p>
                                  )}

                                  {/* Botón de edición para respuestas (solo si el usuario es el autor) */}
                                  {isLogged &&
                                    usuarioEnSesion._id === respuesta.usuario._id && comentarioEditado !== respuesta._id && ( //comentarioEditado tiene el id de la respuesta q se va a editar
                                    <a
                                      className='btn-editar-pasos'
                                      onClick={() => editarComentario(respuesta._id, respuesta.comentario, true, comentario._id)} //true y comentario._id no se estan usando
                                    >
                                      <i className="fas fa-pencil-alt" title="Editar respuesta"></i>
                                    </a>
                                  )}

                                  <button
                                    className="boton-responder"
                                    onClick={() => responderComentario(respuesta._id)}
                                  >
                                    Responder
                                  </button>

                                  {/* Re-Respuestas */}
                                  {respuesta.respuestas && respuesta.respuestas.length > 0 && (
                                    <div className="toggle-respuestas reresp">
                                        {/* Botón para ocultar/mostrar re-respuestas */}
                                        <button
                                          className="link-ocultar-respuestas"
                                          onClick={() => toggleRespuestas(respuesta._id)}
                                        >
                                          {respuestasVisibles[respuesta._id]
                                            ? `Ocultar conversación`
                                            : `Ver conversación (${respuesta.respuestas.length})`}
                                        </button>


                                      {/* Mostrar las re-respuestas si están visibles */}
                                      {respuestasVisibles[respuesta._id] && (
                                        <div className="reresp-comentarios">
                                          {respuesta.respuestas.map((rerespuesta) => (
                                            <div key={rerespuesta._id} className="reresp-comentario">
                                              <div className="imagen-nombre">
                                                <img
                                                  className="imagen-perfil-comentario"
                                                  src={rerespuesta.usuario.imagenPerfil || "../images/default-imagen-perfil"}
                                                  alt={rerespuesta.usuario.nombre}
                                                />
                                                <div className="datos-usuario-comentario">
                                                  <span className="usuario-comentario">
                                                    {rerespuesta.usuario.nombre || "Usuario desconocido"}
                                                  </span>
                                                  <span className="comentario-fecha">
                                                    {new Date(rerespuesta.fecha).toLocaleDateString()}
                                                  </span>
                                                </div>
                                              </div>


                                               {/* Botón de eliminación para re-respuestas */}
                                              {isLogged &&
                                               (usuarioEnSesion._id ===rerespuesta.usuario._id ||usuarioEnSesion._id === receta.usuario?._id) && (
                                                <a
                                                  className="btn-borrar"
                                                  onClick={() =>
                                                    confirmarBorrado(rerespuesta._id)
                                                  }
                                                  title="Borrar re-respuesta"
                                                >
                                                  <i className="fas fa-trash eliminar-comentario"></i>
                                                </a>
                                              )}


                                              {/* Modo de edición para re-respuestas */}
                                              {comentarioEditado === rerespuesta._id ? (
                                                <div className="modo-edicion-re-respuesta">
                                                  <input
                                                    className="input-respuesta-edicion"
                                                    type="text"
                                                    value={nuevoComentarioEditado}
                                                    maxLength={500}
                                                    onChange={(e) => {
                                                      setNuevoComentarioEditado(e.target.value);
                                                      if (errorEdicionComentario) setErrorEdicionComentario('');
                                                    }}
                                                  />

                                                  <span className={`contador-respuesta ${nuevoComentarioEditado.length >= 500 ? 'limite-alcanzado' : ''}`}>
                                                    {nuevoComentarioEditado.length}/500 caracteres
                                                  </span>

                                                  <div className={`error-container ${errorEdicionComentario ? 'visible' : ''}`}>
                                                    <i className="fas fa-exclamation-circle"></i>
                                                    <p>{errorEdicionComentario || ' '}</p>
                                                  </div>


                                                  <div className="modo-edicion">
                                                    <a
                                                      className="btn-guardar-edicion"
                                                      onClick={() => guardarEdicionReRespuesta(rerespuesta._id, respuesta._id)}
                                                      title="Guardar"
                                                    >
                                                      <i className="fas fa-check-circle"></i>
                                                    </a>
                                                    <a
                                                      className="btn-cancelar-edicion"
                                                      onClick={cancelarEdicionReRespuesta}
                                                      title="Cancelar"
                                                    >
                                                      <i className="fas fa-times-circle"></i>
                                                    </a>
                                                  </div>
                                                </div>
                                              ) : (
                                                <p className="texto-respuesta texto-rerespuesta">
                                                  <span className="mencion">@{respuesta.usuario.nombre}</span>{" "}
                                                  {rerespuesta.comentario}
                                                </p>
                                              )}

                                              {/* Botón de edición para re-respuestas */}
                                              {isLogged &&
                                              usuarioEnSesion._id === rerespuesta.usuario._id && comentarioEditado !== rerespuesta._id && (
                                                <a
                                                  className="btn-editar-pasos"
                                                  onClick={() =>
                                                    editarReRespuesta(rerespuesta._id, rerespuesta.comentario, respuesta._id)
                                                  }
                                                >
                                                  <i className="fas fa-pencil-alt" title="Editar respuesta"></i>
                                                </a>
                                              )}

                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  )}

                                  {/* Input para re-responder (responder respuestas*/}
                                  {comentarioAResponder === respuesta._id && (
                                    <div className="input-respuesta reresp-input">
                                      <input
                                        ref={inputRef}
                                        type="text"
                                        value={respuestaTexto}
                                        maxLength={500}
                                        onChange={(e) => {
                                          setRespuestaTexto(e.target.value);
                                          if (errorRespuesta) setErrorRespuesta('');
                                        }}
                                        placeholder={`Responder a @${respuesta.usuario.nombre || 'usuario'}`}
                                      />

                                      <button
                                        className="boton-enviar-re-respuesta"
                                        onClick={agregarRespuesta}
                                        disabled={isEnviandoRespuesta}
                                      >
                                        Enviar
                                      </button>

                                      <span className={`contador-respuesta ${respuestaTexto.length >= 500 ? 'limite-alcanzado' : ''}`}>
                                        {respuestaTexto.length}/500 caracteres
                                      </span>

                                      <div className={`error-container ${errorRespuesta ? 'visible' : ''}`}>
                                        <i className="fas fa-exclamation-circle"></i>
                                        <p>{errorRespuesta || ' '}</p>
                                      </div>

                                      
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )} {/*Cierre respuestas*/}

                      
                    </div>
                  ))
                ) : (
                  <p>No hay comentarios aún.</p>
                )}
              </div>

              <div className="final-detalle-receta">
                <hr className="divider-final-detalle" />

                <a
                  className="link-volver-recetas"
                  onClick={() => navigate('/inicio')}
                >
                  <i className="fas fa-arrow-left" aria-hidden="true"></i>
                  <span>Ver otras recetas</span>
                </a>
              </div>

            </div>
          </section>
        </main>
      </div>


      <div className={`temporizador ${mostrarControles ? "mostrar" : ""}`}>
        <button
          ref={botonRef}
          className="boton-abre-tempo"
          title={mostrarControles ? "Minimizar temporizador" : "Abrir temporizador"}
          aria-label={mostrarControles ? "Minimizar temporizador" : "Abrir temporizador"}
          aria-expanded={mostrarControles}
          onClick={() => setMostrarControles(!mostrarControles)}
        >
          {mostrarControles ? (
            <>
              <span className="cabecera-tempo">
                <i className="fas fa-stopwatch"></i>
                <span>Temporizador</span>
              </span>
              <i className="fas fa-chevron-down icono-minimizar-tempo"></i>
            </>
          ) : (
            <img
              src="/images/cronometro.png"
              alt=""
            />
          )}
        </button>

        {mostrarControles && (
          <div className="contenido-tempo">
            <p
              className={`reloj-tempo ${!activo && tiempo > 0 ? "parpadeo" : ""}`}
            >
              <span className={!activo ? "pausa" : ""}>
                {Math.floor(tiempo / 60)}:
                {String(tiempo % 60).padStart(2, "0")}
              </span>
            </p>

            <label className="etiqueta-input-tempo" htmlFor="minutos-temporizador">
              Duración en minutos
            </label>

            <input
              id="minutos-temporizador"
              className="input-tempo"
              type="number"
              min="1"
              step={1}
              placeholder="Ej. 10"
              value={inputTiempo}
              onChange={handleTiempoInput}
              disabled={activo}
            />

            <div className="contenedor-botones-tempo">
              <button
                className="iniciar-tempo"
                onClick={iniciarTemporizador}
                title="Iniciar o reanudar"
                aria-label="Iniciar o reanudar"
              >
                <i className="fas fa-play"></i>
              </button>

              <button
                className="pausar-tempo"
                onClick={pausarTemporizador}
                title="Pausar"
                aria-label="Pausar"
              >
                <i className="fas fa-pause"></i>
              </button>

              <button
                className="reiniciar-tempo"
                onClick={reiniciarTemporizador}
                title="Reiniciar"
                aria-label="Reiniciar"
              >
                <i className="fas fa-undo-alt"></i>
              </button>
            </div>
          </div>
        )}
      </div>


      {imagenActiva && (
        <div className="lightbox" onClick={() => setImagenActiva(null)}>
          <img
            src={imagenActiva}
            className="lightbox-img"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            className="lightbox-cerrar"
            onClick={() => setImagenActiva(null)}
          >
            ✕
          </button>
        </div>
      )}


      {loading && (
        <div className="loading-new-recipe">
            <div className="spinner"></div>
            <p className="loading-message">Eliminando receta...</p>
        </div>
      )}

    </div>
    
  );
};
    
export default DetalleReceta;