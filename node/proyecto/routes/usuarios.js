const express = require('express');
const bcrypt = require('bcryptjs');

const {
    autenticar,
    autorizar
} = require('../middleware/auth');

const router = express.Router();

router.use(
    autenticar,
    autorizar('administrador', 'bibliotecario')
);

// Determinar las cuentas que puede gestionar cada perfil
function configuracion(req) {

    if (req.usuario.tipo_rol === 'administrador') {
        return {
            tabla: 'biblioteca.cuentas_bibliotecarios',
            idRol: 2,
            campos: 'id_usuario, id_rol, correo, nombre, telefono, activo'
        };
    }

    return {
        tabla: 'biblioteca.cuentas_lectores',
        idRol: 1,
        campos: 'id_usuario, id_rol, correo, nombre, telefono, activo, documento'
    };
}

// Validar identificadores
function idValido(id) {
    return Number.isInteger(id) &&
        id > 0 &&
        id <= 2147483647;
}

// Validar los datos generales
function datosValidos(usuario) {

    return (
        typeof usuario.nombre === 'string' &&
        usuario.nombre.trim().length > 0 &&
        usuario.nombre.length <= 255 &&

        typeof usuario.correo === 'string' &&
        usuario.correo.length <= 255 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(usuario.correo) &&

        typeof usuario.telefono === 'string' &&
        /^[0-9]{7,15}$/.test(usuario.telefono)
    );
}

// Validar contrasenas
function contrasenaValida(contrasena) {

    return typeof contrasena === 'string' &&
        contrasena.length >= 8 &&
        Buffer.byteLength(contrasena, 'utf8') <= 72;
}

// Manejar errores de PostgreSQL
function manejarError(error, res) {

    if (error.code === '23505') {
        return res.status(409).json({
            error: 'El correo o documento ya tiene una cuenta'
        });
    }

    if (error.code === '23503') {
        return res.status(409).json({
            error: 'El lector asociado no existe'
        });
    }

    if (['23514', '23502', '22001', '22P02', '44000'].includes(error.code)) {
        return res.status(422).json({
            error: 'Datos de usuario incorrectos'
        });
    }

    if (error.code === '42501') {
        return res.status(403).json({
            error: 'Permisos insuficientes'
        });
    }

    console.error(error.message);

    return res.status(500).json({
        error: 'Error interno del servidor'
    });
}

// 1. Consultar las cuentas permitidas
router.get('/', async (req, res) => {

    const config = configuracion(req);

    try {

        const resultado = await req.pool.query(
            `SELECT ${config.campos}
             FROM ${config.tabla}
             ORDER BY id_usuario`
        );

        return res.json(resultado.rows);

    } catch (error) {
        return manejarError(error, res);
    }
});

// 2. Consultar una cuenta por identificador
router.get('/:id', async (req, res) => {

    const id = Number(req.params.id);
    const config = configuracion(req);

    if (!idValido(id)) {
        return res.status(422).json({
            error: 'Identificador incorrecto'
        });
    }

    try {

        const resultado = await req.pool.query(
            `SELECT ${config.campos}
             FROM ${config.tabla}
             WHERE id_usuario = $1`,
            [id]
        );

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                error: 'Usuario no encontrado'
            });
        }

        return res.json(resultado.rows[0]);

    } catch (error) {
        return manejarError(error, res);
    }
});

// 3. Crear una cuenta de usuario
router.post('/', async (req, res) => {

    const usuario = req.body || {};
    const config = configuracion(req);

    if (
        !datosValidos(usuario) ||
        !contrasenaValida(usuario.contrasena)
    ) {
        return res.status(422).json({
            error: 'Datos incorrectos o contrasena invalida'
        });
    }

    // Impedir que se solicite un rol no autorizado
    if (
        usuario.id_rol !== undefined &&
        usuario.id_rol !== config.idRol
    ) {
        return res.status(403).json({
            error: 'No puede crear cuentas de ese perfil'
        });
    }

    try {

        // Generar hash antes de almacenar la contrasena
        const hash = await bcrypt.hash(
            usuario.contrasena,
            12
        );

        let resultado;

        if (config.idRol === 1) {

            if (
                typeof usuario.documento !== 'string' ||
                !/^[0-9]{6,15}$/.test(usuario.documento)
            ) {
                return res.status(422).json({
                    error: 'Documento del lector incorrecto'
                });
            }

            resultado = await req.pool.query(
                `INSERT INTO biblioteca.cuentas_lectores
                 (id_rol, correo, contrasena,
                  nombre, telefono, activo, documento)
                 VALUES ($1, $2, $3, $4, $5, TRUE, $6)
                 RETURNING ${config.campos}`,
                [
                    config.idRol,
                    usuario.correo.trim(),
                    hash,
                    usuario.nombre.trim(),
                    usuario.telefono,
                    usuario.documento
                ]
            );

        } else {

            resultado = await req.pool.query(
                `INSERT INTO biblioteca.cuentas_bibliotecarios
                 (id_rol, correo, contrasena,
                  nombre, telefono, activo)
                 VALUES ($1, $2, $3, $4, $5, TRUE)
                 RETURNING ${config.campos}`,
                [
                    config.idRol,
                    usuario.correo.trim(),
                    hash,
                    usuario.nombre.trim(),
                    usuario.telefono
                ]
            );
        }

        return res.status(201).json({
            mensaje: 'Usuario registrado correctamente',
            usuario: resultado.rows[0]
        });

    } catch (error) {
        return manejarError(error, res);
    }
});

// 4. Actualizar una cuenta
router.put('/:id', async (req, res) => {

    const id = Number(req.params.id);
    const usuario = req.body || {};
    const config = configuracion(req);

    if (!idValido(id) || !datosValidos(usuario)) {
        return res.status(422).json({
            error: 'Datos de usuario incorrectos'
        });
    }

    if (
        usuario.id_rol !== undefined ||
        usuario.documento !== undefined
    ) {
        return res.status(422).json({
            error: 'No puede modificar el rol o documento'
        });
    }

    try {

        let resultado;

        // Actualizar tambien la contrasena si fue enviada
        if (usuario.contrasena !== undefined) {

            if (!contrasenaValida(usuario.contrasena)) {
                return res.status(422).json({
                    error: 'Contrasena invalida'
                });
            }

            const hash = await bcrypt.hash(
                usuario.contrasena,
                12
            );

            resultado = await req.pool.query(
                `UPDATE ${config.tabla}
                 SET nombre = $1,
                     correo = $2,
                     telefono = $3,
                     contrasena = $4
                 WHERE id_usuario = $5
                 RETURNING ${config.campos}`,
                [
                    usuario.nombre.trim(),
                    usuario.correo.trim(),
                    usuario.telefono,
                    hash,
                    id
                ]
            );

        } else {

            resultado = await req.pool.query(
                `UPDATE ${config.tabla}
                 SET nombre = $1,
                     correo = $2,
                     telefono = $3
                 WHERE id_usuario = $4
                 RETURNING ${config.campos}`,
                [
                    usuario.nombre.trim(),
                    usuario.correo.trim(),
                    usuario.telefono,
                    id
                ]
            );
        }

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                error: 'Usuario no encontrado'
            });
        }

        return res.json({
            mensaje: 'Usuario actualizado correctamente',
            usuario: resultado.rows[0]
        });

    } catch (error) {
        return manejarError(error, res);
    }
});

// 5. Desactivar una cuenta
router.delete('/:id', async (req, res) => {

    const id = Number(req.params.id);
    const config = configuracion(req);

    if (!idValido(id)) {
        return res.status(422).json({
            error: 'Identificador incorrecto'
        });
    }

    try {

        const resultado = await req.pool.query(
            `UPDATE ${config.tabla}
             SET activo = FALSE
             WHERE id_usuario = $1
             RETURNING ${config.campos}`,
            [id]
        );

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                error: 'Usuario no encontrado'
            });
        }

        return res.json({
            mensaje: 'Usuario desactivado correctamente',
            usuario: resultado.rows[0]
        });

    } catch (error) {
        return manejarError(error, res);
    }
});

module.exports = router;

/**
 * @openapi
 * components:
 *   schemas:
 *     Usuario:
 *       type: object
 *       properties:
 *         id_usuario:
 *           type: integer
 *           example: 5
 *         id_rol:
 *           type: integer
 *           enum: [1, 2]
 *           description: 1 corresponde a lector y 2 a bibliotecario.
 *         nombre:
 *           type: string
 *           example: Maria Fernanda Lopez
 *         correo:
 *           type: string
 *           format: email
 *           example: maria@ejemplo.com
 *         telefono:
 *           type: string
 *           nullable: true
 *           example: '3201234567'
 *         activo:
 *           type: boolean
 *           example: true
 *         documento:
 *           type: string
 *           description: Campo presente en las cuentas de lectores.
 *
 *     DatosUsuario:
 *       type: object
 *       required: [nombre, correo]
 *       properties:
 *         nombre:
 *           type: string
 *           maxLength: 255
 *           example: Usuario de prueba
 *         correo:
 *           type: string
 *           format: email
 *           maxLength: 255
 *           example: usuario@ejemplo.com
 *         telefono:
 *           type: string
 *           example: '3001234567'
 *         contrasena:
 *           type: string
 *           format: password
 *           minLength: 8
 *           maxLength: 72
 *           writeOnly: true
 *           description: Maximo 72 bytes. Se almacena mediante bcrypt.
 *
 *     NuevoUsuario:
 *       allOf:
 *         - $ref: '#/components/schemas/DatosUsuario'
 *         - type: object
 *           required: [contrasena]
 *           properties:
 *             id_rol:
 *               type: integer
 *               enum: [1, 2]
 *               description: Debe coincidir con el perfil autorizado.
 *             documento:
 *               type: string
 *               pattern: '^[0-9]{6,15}$'
 *               description: Obligatorio para cuentas de lectores.
 *
 * /usuarios:
 *   get:
 *     tags: [Usuarios]
 *     summary: Consultar cuentas de usuarios
 *     description: El administrador consulta bibliotecarios y el bibliotecario consulta lectores. No se devuelven contrasenas.
 *     responses:
 *       200:
 *         description: Lista de cuentas autorizadas
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Usuario'
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Permisos insuficientes
 *       500:
 *         description: Error interno del servidor
 *   post:
 *     tags: [Usuarios]
 *     summary: Crear una cuenta de usuario
 *     description: El administrador crea bibliotecarios y el bibliotecario crea lectores. Las contrasenas se protegen mediante bcrypt.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/NuevoUsuario'
 *     responses:
 *       201:
 *         description: Usuario registrado correctamente
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Usuario'
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Perfil o rol no autorizado
 *       409:
 *         description: Correo duplicado o conflicto con el lector asociado
 *       422:
 *         description: Datos incorrectos o incompletos
 *       500:
 *         description: Error interno del servidor
 *
 * /usuarios/{id}:
 *   parameters:
 *     - in: path
 *       name: id
 *       required: true
 *       schema:
 *         type: integer
 *         minimum: 1
 *       example: 5
 *   get:
 *     tags: [Usuarios]
 *     summary: Consultar una cuenta por identificador
 *     description: Solo permite consultar cuentas del tipo autorizado.
 *     responses:
 *       200:
 *         description: Usuario encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Usuario'
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Permisos insuficientes
 *       404:
 *         description: Usuario no encontrado
 *       422:
 *         description: Identificador incorrecto
 *       500:
 *         description: Error interno del servidor
 *   put:
 *     tags: [Usuarios]
 *     summary: Actualizar una cuenta
 *     description: Permite modificar datos y opcionalmente la contrasena. No permite cambiar el rol ni el documento asociado.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/DatosUsuario'
 *     responses:
 *       200:
 *         description: Usuario actualizado correctamente
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Operacion no autorizada
 *       404:
 *         description: Usuario no encontrado
 *       409:
 *         description: Correo duplicado
 *       422:
 *         description: Datos incorrectos
 *       500:
 *         description: Error interno del servidor
 *   delete:
 *     tags: [Usuarios]
 *     summary: Desactivar una cuenta
 *     description: Realiza una desactivacion logica. El usuario permanece registrado pero pierde el acceso al sistema.
 *     responses:
 *       200:
 *         description: Usuario desactivado correctamente
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Permisos insuficientes
 *       404:
 *         description: Usuario no encontrado
 *       422:
 *         description: Identificador incorrecto
 *       500:
 *         description: Error interno del servidor
 */