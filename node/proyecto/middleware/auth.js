const jwt = require('jsonwebtoken');
const { poolLogin, obtenerPool } = require('../db');

// Verificar la autenticacion del usuario
async function autenticar(req, res, next) {

    const encabezado = req.headers.authorization;

    if (!encabezado || !encabezado.startsWith('Bearer ')) {
        return res.status(401).json({
            error: 'Token de autenticacion requerido'
        });
    }

    const token = encabezado.substring(7);

    let datos;

    try {

        // Verificar que el token sea valido
        datos = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ['HS256'] }
        );

    } catch (error) {

        return res.status(401).json({
            error: 'Token invalido o expirado'
        });
    }

    try {

        // Comprobar que la cuenta siga activa
        const resultado = await poolLogin.query(
            `SELECT id_usuario, nombre, correo,
                    tipo_rol, documento, activo
             FROM biblioteca.usuario_login
             WHERE id_usuario = $1`,
            [datos.id_usuario]
        );

        if (
            resultado.rows.length === 0 ||
            !resultado.rows[0].activo ||
            resultado.rows[0].tipo_rol !== datos.rol
        ) {
            return res.status(401).json({
                error: 'Sesion no autorizada'
            });
        }

        req.usuario = resultado.rows[0];

        next();

    } catch (error) {

        console.error(error.message);

        return res.status(500).json({
            error: 'Error interno del servidor'
        });
    }
}

// Verificar los permisos del perfil
function autorizar(...rolesPermitidos) {

    return (req, res, next) => {

        if (!req.usuario) {
            return res.status(401).json({
                error: 'Usuario no autenticado'
            });
        }

        if (!rolesPermitidos.includes(req.usuario.tipo_rol)) {
            return res.status(403).json({
                error: 'No tiene permisos para esta operacion'
            });
        }

        // Seleccionar la conexion correspondiente al rol
        req.pool = obtenerPool(req.usuario.tipo_rol);

        next();
    };
}

module.exports = {
    autenticar,
    autorizar
};