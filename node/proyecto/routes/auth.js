const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { poolLogin } = require('../db');

const router = express.Router();

/**
 * @openapi
 * /auth/login:
 *   post:
 *     tags:
 *       - Autenticacion
 *     summary: Iniciar sesion
 *     description: Valida las credenciales mediante bcrypt y genera un token JWT.
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - correo
 *               - contrasena
 *             properties:
 *               correo:
 *                 type: string
 *                 format: email
 *                 example: lector@biblioteca.com
 *               contrasena:
 *                 type: string
 *                 format: password
 *     responses:
 *       200:
 *         description: Inicio de sesion exitoso
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 mensaje:
 *                   type: string
 *                 token:
 *                   type: string
 *                 usuario:
 *                   type: object
 *                   properties:
 *                     id_usuario:
 *                       type: integer
 *                     nombre:
 *                       type: string
 *                     correo:
 *                       type: string
 *                     rol:
 *                       type: string
 *                       enum:
 *                         - lector
 *                         - bibliotecario
 *                         - administrador
 *                         - auditor
 *       401:
 *         description: Credenciales incorrectas
 *       422:
 *         description: Datos incompletos o incorrectos
 *       500:
 *         description: Error interno del servidor
 */


// Inicio de sesion
router.post('/login', async (req, res) => {

    const { correo, contrasena } = req.body || {};

    // Validar los datos recibidos
    if (
        typeof correo !== 'string' ||
        typeof contrasena !== 'string' ||
        !correo.trim() ||
        !contrasena
    ) {
        return res.status(422).json({
            error: 'El correo y la contrasena son obligatorios'
        });
    }

    try {

        // Buscar el usuario en PostgreSQL
        const resultado = await poolLogin.query(
            `SELECT id_usuario, correo, contrasena,
                    nombre, activo, documento, tipo_rol
             FROM biblioteca.usuario_login
             WHERE correo = $1`,
            [correo.trim()]
        );

        // Verificar que el usuario exista
        if (resultado.rows.length === 0) {
            return res.status(401).json({
                error: 'Credenciales incorrectas'
            });
        }

        const usuario = resultado.rows[0];

        // Comparar la contrasena con el hash bcrypt
        const contrasenaValida = await bcrypt.compare(
            contrasena,
            usuario.contrasena
        );

        if (!contrasenaValida || !usuario.activo) {
            return res.status(401).json({
                error: 'Credenciales incorrectas'
            });
        }

        // Generar el token JWT
        const token = jwt.sign(
            {
                id_usuario: usuario.id_usuario,
                rol: usuario.tipo_rol
            },
            process.env.JWT_SECRET,
            {
                algorithm: 'HS256',
                expiresIn: process.env.JWT_EXPIRES_IN || '2h'
            }
        );

        // Respuesta del inicio de sesion
        return res.status(200).json({
            mensaje: 'Inicio de sesion exitoso',
            token: token,
            usuario: {
                id_usuario: usuario.id_usuario,
                nombre: usuario.nombre,
                correo: usuario.correo,
                rol: usuario.tipo_rol
            }
        });

    } catch (error) {

        console.error('Error de autenticacion:', error.message);

        return res.status(500).json({
            error: 'Error interno del servidor'
        });
    }
});

module.exports = router;