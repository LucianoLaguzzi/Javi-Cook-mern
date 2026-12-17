import express from 'express';
import Receta from '../models/Receta.js';
import Valoracion from '../models/Valoracion.js';
import Usuario from '../models/Usuario.js';
import Notificacion from '../models/Notificacion.js';
import authMiddleware from '../middleware/authMiddleware.js';


const router = express.Router();


const generarSlug = (texto) =>
  texto
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]/g, '');



// Ruta para valorar o modificar la valoración de una receta
router.post('/', authMiddleware, async (req, res) => {
  const { recetaId, valor } = req.body;
  const usuarioId = req.usuario.id;

  try {
    if (!recetaId) {
      return res.status(400).json({
        mensaje: 'Faltan datos para registrar la valoración.'
      });
    }

    const valorNumerico = Number(valor);

    if (
      !Number.isInteger(valorNumerico) ||
      valorNumerico < 1 ||
      valorNumerico > 5
    ) {
      return res.status(400).json({
        mensaje: 'La valoración debe ser un número entero entre 1 y 5.'
      });
    }

    const receta = await Receta.findById(recetaId);

    if (!receta) {
      return res.status(404).json({
        mensaje: 'La receta no existe.'
      });
    }

    const usuarioEmisor = await Usuario.findById(usuarioId).select('nombre');

    if (!usuarioEmisor) {
      return res.status(404).json({
        mensaje: 'El usuario no existe.'
      });
    }

    const valoracionExistente = await Valoracion.findOne({
      receta: recetaId,
      usuario: usuarioId
    });

    const esNuevaValoracion = !valoracionExistente;

    if (valoracionExistente) {
      valoracionExistente.valor = valorNumerico;
      await valoracionExistente.save();
    } else {
      await new Valoracion({
        receta: recetaId,
        usuario: usuarioId,
        valor: valorNumerico
      }).save();
    }

    const valoraciones = await Valoracion.find({ receta: recetaId });

    const promedio = Math.round(
      valoraciones.reduce(
        (acumulado, valoracion) => acumulado + valoracion.valor,
        0
      ) / valoraciones.length
    );

    receta.valoracion = promedio;
    await receta.save();

    if (
      esNuevaValoracion &&
      receta.usuario &&
      receta.usuario.toString() !== usuarioId.toString()
    ) {
      const slug = generarSlug(receta.titulo);

      try {
        const nuevaNotificacion = new Notificacion({
          usuarioDestino: receta.usuario,
          mensaje: `@${usuarioEmisor.nombre} valoró tu receta "${receta.titulo}"`,
          enlace: `${process.env.FRONTEND_URL}/detalle-receta/${slug}/${receta._id}`,
          leida: false
        });

        await nuevaNotificacion.save();
      } catch (errorNotificacion) {
        console.error('Error al guardar la notificación:', errorNotificacion);
      }
    }

    return res.status(200).json({
      mensaje: 'Valoración guardada correctamente',
      valoracion: receta.valoracion
    });

  } catch (error) {
    console.error('Error al valorar la receta:', error);

    return res.status(500).json({
      mensaje: 'Error al valorar la receta.'
    });
  }
});


// Obtener la valoración del usuario autenticado para una receta
router.get('/:recetaId/usuario', authMiddleware, async (req, res) => {
  const { recetaId } = req.params;
  const usuarioId = req.usuario.id;

  try {
    const valoracion = await Valoracion.findOne({
      receta: recetaId,
      usuario: usuarioId
    });

    return res.json({
      valoracionUsuario: valoracion ? valoracion.valor : 0
    });

  } catch (error) {
    console.error('Error al obtener la valoración del usuario:', error);
    return res.status(500).json({
      error: 'Error interno del servidor'
    });
  }
});


// Eliminar la valoración del usuario autenticado
router.delete('/:recetaId/usuario', authMiddleware, async (req, res) => {
  const { recetaId } = req.params;
  const usuarioId = req.usuario.id;

  try {
    const receta = await Receta.findById(recetaId);

    if (!receta) {
      return res.status(404).json({
        mensaje: 'La receta no existe.'
      });
    }

    const valoracionEliminada = await Valoracion.findOneAndDelete({
      receta: recetaId,
      usuario: usuarioId
    });

    if (!valoracionEliminada) {
      return res.status(404).json({
        mensaje: 'Valoración no encontrada'
      });
    }

    const valoraciones = await Valoracion.find({ receta: recetaId });

    const promedio = valoraciones.length > 0
      ? Math.round(
          valoraciones.reduce(
            (acumulado, valoracion) => acumulado + valoracion.valor,
            0
          ) / valoraciones.length
        )
      : 0;

    receta.valoracion = promedio;
    await receta.save();

    return res.status(200).json({
      mensaje: 'Valoración eliminada correctamente',
      valoracion: promedio
    });

  } catch (error) {
    console.error('Error al eliminar la valoración:', error);
    return res.status(500).json({
      mensaje: 'Error al eliminar la valoración.'
    });
  }
});

export default router;
