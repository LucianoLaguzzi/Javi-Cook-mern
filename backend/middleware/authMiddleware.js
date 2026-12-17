import jwt from 'jsonwebtoken';

const authMiddleware = (req, res, next) => {
    const token = req.cookies?.token;

    if (!token) {
        return res.status(401).json({ mensaje: 'No autorizado. Iniciá sesión.' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        req.usuario = { id: decoded.id };

        next();
    } catch (error) {
        return res.status(401).json({ mensaje: 'Sesión inválida o expirada.' });
    }
};

export default authMiddleware;
