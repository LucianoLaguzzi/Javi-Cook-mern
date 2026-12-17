import express from 'express';
import Comentario from '../models/Comentario.js'; // Asegúrate de que esté bien importado
import Receta from '../models/Receta.js';
import Notificacion from '../models/Notificacion.js';
import Usuario from '../models/Usuario.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = express.Router();


// Ruta para obtener una receta con sus comentarios
router.get('/:id', async (req, res) => {
    try {
        const receta = await Receta.findById(req.params.id)
            .populate('usuario', 'nombre') // Popula el usuario que creó la receta
            .populate({ 
                path: 'comentarios', 
                populate: { 
                    path: 'usuario', // Popula el usuario de cada comentario
                    select: 'nombre imagenPerfil' // Puedes seleccionar los campos que quieres del usuario
                }
            })
            .populate({
                path: 'comentarios.respuestas', // Aquí solo se hace un populate para las respuestas de cada comentario
                populate: {
                    path: 'usuario', // Popula el usuario de cada respuesta
                    select: 'nombre imagenPerfil'
                }
            });

        if (!receta) {
            return res.status(404).json({ mensaje: 'Receta no encontrada' });
        }

        res.json(receta);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al cargar la receta', error });
    }
});


const generarSlug = (texto) =>
  texto
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]/g, '');


// Ruta para agregar un comentario o respuesta a una receta
router.post('/:id/comentarios', authMiddleware, async (req, res) => {
    const { id } = req.params;
    const { comentario, parentCommentId } = req.body;
    const usuarioId = req.usuario.id;

    try {
        if (typeof comentario !== 'string' || !comentario.trim() || comentario.trim().length > 500) {
            return res.status(400).json({ message: 'El comentario no es válido.' });
        }

        const receta = await Receta.findById(id);
        if (!receta) {
            return res.status(404).json({ message: 'Receta no encontrada' });
        }

        const usuarioEmisor = await Usuario.findById(usuarioId).select('nombre');
        if (!usuarioEmisor) {
            return res.status(404).json({ message: 'Usuario no encontrado.' });
        }

        let comentarioPadre = null;

        if (parentCommentId) {
            comentarioPadre = await Comentario.findById(parentCommentId);

            if (!comentarioPadre || comentarioPadre.receta.toString() !== receta._id.toString()) {
                return res.status(404).json({ message: 'Comentario al que intentás responder no encontrado.' });
            }
        }

        const slug = generarSlug(receta.titulo);

        const nuevoComentario = new Comentario({
            comentario: comentario.trim(),
            usuario: usuarioId,
            receta: receta._id,
            fecha: new Date(),
            parentCommentId: parentCommentId || null
        });

        const comentarioGuardado = await nuevoComentario.save();

        // Notificar al autor del comentario padre o al autor de la receta.
        const usuarioDestino = comentarioPadre
            ? comentarioPadre.usuario
            : receta.usuario;

        if (usuarioDestino.toString() !== usuarioId.toString()) {
            const nuevaNotificacion = new Notificacion({
                usuarioDestino,
                mensaje: comentarioPadre
                    ? `@${usuarioEmisor.nombre} respondió a tu comentario en la receta "${receta.titulo}"`
                    : `@${usuarioEmisor.nombre} comentó en tu receta "${receta.titulo}"`,
                enlace: `${process.env.FRONTEND_URL}/detalle-receta/${slug}/${receta._id}`,
                leida: false
            });

            await nuevaNotificacion.save();
        }

        receta.comentarios.push(comentarioGuardado._id);
        await receta.save();

        const comentarioConUsuario = await Comentario.findById(comentarioGuardado._id)
            .populate('usuario', 'nombre imagenPerfil')
            .populate('parentCommentId');

        res.status(201).json({ comentarioGuardado: comentarioConUsuario });

    } catch (error) {
        console.error('Error en el backend:', error);
        res.status(500).json({ message: 'Error al agregar el comentario' });
    }
});


// Ruta para editar un comentario o respuesta
router.put('/:id/comentarios/:comentarioId', authMiddleware, async (req, res) => {
    const { id, comentarioId } = req.params;
    const { comentario } = req.body;
    const usuarioId = req.usuario.id;

    try {
        if (typeof comentario !== 'string' || !comentario.trim() || comentario.trim().length > 500) {
            return res.status(400).json({ message: 'El comentario no es válido.' });
        }

        const receta = await Receta.findById(id);
        if (!receta) {
            return res.status(404).json({ message: 'Receta no encontrada' });
        }

        const comentarioExistente = await Comentario.findById(comentarioId);

        if (!comentarioExistente || comentarioExistente.receta.toString() !== id) {
            return res.status(404).json({ message: 'Comentario no encontrado' });
        }

        if (comentarioExistente.usuario.toString() !== usuarioId.toString()) {
            return res.status(403).json({ message: 'No tienes permiso para editar este comentario' });
        }

        comentarioExistente.comentario = comentario.trim();
        await comentarioExistente.save();

        const comentarioActualizado = await Comentario.findById(comentarioId)
            .populate('usuario', 'nombre imagenPerfil');

        res.json({ comentarioActualizado });

    } catch (error) {
        console.error('Error al editar el comentario:', error);
        res.status(500).json({ message: 'Error al editar el comentario' });
    }
});


// Ruta para editar una re-respuesta específica
router.put('/:id/comentarios/:comentarioId/respuestas/:respuestaId', authMiddleware, async (req, res) => {
    const { id, comentarioId, respuestaId } = req.params;
    const { comentario } = req.body;
    const usuarioId = req.usuario.id;

    try {
        if (typeof comentario !== 'string' || !comentario.trim() || comentario.trim().length > 500) {
            return res.status(400).json({ message: 'El comentario no es válido.' });
        }

        const receta = await Receta.findById(id);
        if (!receta) {
            return res.status(404).json({ message: 'Receta no encontrada' });
        }

        const comentarioPadre = await Comentario.findById(comentarioId);

        if (!comentarioPadre || comentarioPadre.receta.toString() !== id) {
            return res.status(404).json({ message: 'Comentario padre no encontrado' });
        }

        const respuestaExistente = comentarioPadre.respuestas.find(
            respuesta => respuesta._id.toString() === respuestaId
        );

        if (!respuestaExistente) {
            return res.status(404).json({ message: 'Respuesta no encontrada' });
        }

        if (respuestaExistente.usuario.toString() !== usuarioId.toString()) {
            return res.status(403).json({ message: 'No tienes permiso para editar esta respuesta' });
        }

        respuestaExistente.comentario = comentario.trim();
        await comentarioPadre.save();

        const respuestaActualizada = comentarioPadre.respuestas.find(
            respuesta => respuesta._id.toString() === respuestaId
        );

        res.json({ comentarioActualizado: respuestaActualizada });

    } catch (error) {
        console.error('Error al editar la respuesta:', error);
        res.status(500).json({ message: 'Error al editar la respuesta' });
    }
});


// Ruta para editar re-respuesta
router.put('/:id/rerespuesta/:comentarioId', authMiddleware, async (req, res) => {
    const { id, comentarioId } = req.params;
    const { comentario } = req.body;
    const usuarioId = req.usuario.id;

    try {
        if (typeof comentario !== 'string' || !comentario.trim() || comentario.trim().length > 500) {
            return res.status(400).json({ message: 'El comentario no es válido.' });
        }

        const receta = await Receta.findById(id);
        if (!receta) {
            return res.status(404).json({ message: 'Receta no encontrada' });
        }

        const comentarioAEditar = await Comentario.findById(comentarioId);

        if (!comentarioAEditar || comentarioAEditar.receta.toString() !== id) {
            return res.status(404).json({ message: 'Comentario no encontrado' });
        }

        if (comentarioAEditar.usuario.toString() !== usuarioId.toString()) {
            return res.status(403).json({ message: 'No tienes permiso para editar este comentario' });
        }

        comentarioAEditar.comentario = comentario.trim();
        const comentarioActualizado = await comentarioAEditar.save();

        const comentarioPoblado = await Comentario.findById(comentarioActualizado._id)
            .populate('usuario', 'nombre imagenPerfil');

        res.json({ comentarioActualizado: comentarioPoblado });

    } catch (error) {
        console.error('Error al editar el comentario:', error);
        res.status(500).json({ message: 'Error al editar el comentario' });
    }
});












// Ruta para eliminar un comentario o respuesta (y sus respuestas en cadena) de una receta (MODIFICAR O BORRAR)
router.delete('/:id/comentarios/:commentId', authMiddleware, async (req, res) => {
    const { id, commentId } = req.params;
    const usuarioId = req.usuario.id;

    try {
        const receta = await Receta.findById(id);
        if (!receta) {
            return res.status(404).json({ message: 'Receta no encontrada' });
        }

        const comentario = await Comentario.findById(commentId);

        if (!comentario || comentario.receta.toString() !== id) {
            return res.status(404).json({ message: 'Comentario no encontrado' });
        }

        // Puede eliminarlo el autor del comentario o el autor de la receta.
        if (
            comentario.usuario.toString() !== usuarioId.toString() &&
            receta.usuario.toString() !== usuarioId.toString()
        ) {
            return res.status(403).json({
                message: 'No tienes permiso para borrar este comentario'
            });
        }

        async function obtenerIdsDescendientes(comentarioId) {
            const hijos = await Comentario.find({ parentCommentId: comentarioId });

            let ids = hijos.map(hijo => hijo._id.toString());

            for (const hijo of hijos) {
                const subIds = await obtenerIdsDescendientes(hijo._id);
                ids = ids.concat(subIds);
            }

            return ids;
        }

        const idsDescendientes = await obtenerIdsDescendientes(commentId);
        const idsAEliminar = [commentId.toString(), ...idsDescendientes];

        await Comentario.deleteMany({
            _id: { $in: idsAEliminar }
        });

        // Quitar del array de la receta el comentario y sus descendientes.
        const idsSet = new Set(idsAEliminar);

        receta.comentarios = receta.comentarios.filter(
            comentarioId => !idsSet.has(comentarioId.toString())
        );

        await receta.save();

        res.status(200).json({ message: 'Comentario eliminado' });

    } catch (error) {
        console.error('Error al borrar el comentario:', error);
        res.status(500).json({ message: 'Error al borrar el comentario' });
    }
});





export default router;
