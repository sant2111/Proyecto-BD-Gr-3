const express = require('express');

const {
    autenticar,
    autorizar
} = require('../middleware/auth');

const router = express.Router();

// Solo el bibliotecario puede gestionar lectores
router.use(autenticar, autorizar('bibliotecario'));

// Validar documento
function documentoValido(documento) {
    return typeof documento === 'string' &&
        /^[0-9]{6,15}$/.test(documento);
}

// Validar los datos del lector
function datosValidos(lector) {

    return (
        typeof lector.nombres === 'string' &&
        lector.nombres.trim().length > 0 &&
        lector.nombres.length <= 100 &&

        typeof lector.apellidos === 'string' &&
        lector.apellidos.trim().length > 0 &&
        lector.apellidos.length <= 100 &&

        typeof lector.correo === 'string' &&
        lector.correo.length <= 255 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lector.correo) &&

        typeof lector.telefono === 'string' &&
        /^[0-9]{7,15}$/.test(lector.telefono)
    );
}

// Manejar errores de PostgreSQL
function manejarError(error, res) {

    if (error.code === '23505') {
        return res.status(409).json({
            error: 'El documento o correo ya existe'
        });
    }

    if (error.code === '23503') {
        return res.status(409).json({
            error: 'El lector tiene prestamos o cuentas asociadas'
        });
    }

    if (['23514', '23502', '22001', '22P02'].includes(error.code)) {
        return res.status(422).json({
            error: 'Datos del lector incorrectos'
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

// 1. Consultar todos los lectores
router.get('/', async (req, res) => {

    try {

        const resultado = await req.pool.query(
            `SELECT *
             FROM biblioteca.lector
             ORDER BY apellidos, nombres`
        );

        return res.json(resultado.rows);

    } catch (error) {
        return manejarError(error, res);
    }
});

// 2. Consultar un lector por documento
router.get('/:documento', async (req, res) => {

    const documento = req.params.documento;

    if (!documentoValido(documento)) {
        return res.status(422).json({
            error: 'Documento incorrecto'
        });
    }

    try {

        const resultado = await req.pool.query(
            `SELECT *
             FROM biblioteca.lector
             WHERE documento = $1`,
            [documento]
        );

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                error: 'Lector no encontrado'
            });
        }

        return res.json(resultado.rows[0]);

    } catch (error) {
        return manejarError(error, res);
    }
});

// 3. Registrar un lector
router.post('/', async (req, res) => {

    const lector = req.body || {};

    if (
        !documentoValido(lector.documento) ||
        !datosValidos(lector)
    ) {
        return res.status(422).json({
            error: 'Datos del lector incorrectos o incompletos'
        });
    }

    try {

        const resultado = await req.pool.query(
            `INSERT INTO biblioteca.lector
             (documento, nombres, apellidos, correo, telefono)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [
                lector.documento,
                lector.nombres.trim(),
                lector.apellidos.trim(),
                lector.correo.trim(),
                lector.telefono
            ]
        );

        return res.status(201).json({
            mensaje: 'Lector registrado correctamente',
            lector: resultado.rows[0]
        });

    } catch (error) {
        return manejarError(error, res);
    }
});

// 4. Actualizar un lector
router.put('/:documento', async (req, res) => {

    const documento = req.params.documento;
    const lector = req.body || {};

    if (
        !documentoValido(documento) ||
        !datosValidos(lector)
    ) {
        return res.status(422).json({
            error: 'Datos del lector incorrectos o incompletos'
        });
    }

    try {

        const resultado = await req.pool.query(
            `UPDATE biblioteca.lector
             SET nombres = $1,
                 apellidos = $2,
                 correo = $3,
                 telefono = $4
             WHERE documento = $5
             RETURNING *`,
            [
                lector.nombres.trim(),
                lector.apellidos.trim(),
                lector.correo.trim(),
                lector.telefono,
                documento
            ]
        );

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                error: 'Lector no encontrado'
            });
        }

        return res.json({
            mensaje: 'Lector actualizado correctamente',
            lector: resultado.rows[0]
        });

    } catch (error) {
        return manejarError(error, res);
    }
});

// 5. Eliminar un lector
router.delete('/:documento', async (req, res) => {

    const documento = req.params.documento;

    if (!documentoValido(documento)) {
        return res.status(422).json({
            error: 'Documento incorrecto'
        });
    }

    try {

        const resultado = await req.pool.query(
            `DELETE FROM biblioteca.lector
             WHERE documento = $1
             RETURNING documento`,
            [documento]
        );

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                error: 'Lector no encontrado'
            });
        }

        return res.json({
            mensaje: 'Lector eliminado correctamente'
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
 *     DatosLector:
 *       type: object
 *       required: [nombres, apellidos, correo, telefono]
 *       properties:
 *         nombres:
 *           type: string
 *           maxLength: 100
 *           example: Maria Fernanda
 *         apellidos:
 *           type: string
 *           maxLength: 100
 *           example: Lopez
 *         correo:
 *           type: string
 *           format: email
 *           maxLength: 255
 *           example: maria@ejemplo.com
 *         telefono:
 *           type: string
 *           pattern: '^[0-9]{7,15}$'
 *           example: '3201234567'
 *     Lector:
 *       allOf:
 *         - $ref: '#/components/schemas/DatosLector'
 *         - type: object
 *           required: [documento]
 *           properties:
 *             documento:
 *               type: string
 *               pattern: '^[0-9]{6,15}$'
 *               example: '1000000002'
 *
 * /lectores:
 *   get:
 *     tags: [Lectores]
 *     summary: Consultar todos los lectores
 *     description: Exclusivo del bibliotecario.
 *     responses:
 *       200:
 *         description: Lista de lectores registrados
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Lector'
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Permisos insuficientes
 *       500:
 *         description: Error interno del servidor
 *   post:
 *     tags: [Lectores]
 *     summary: Registrar un lector
 *     description: Exclusivo del bibliotecario.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Lector'
 *     responses:
 *       201:
 *         description: Lector registrado correctamente
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Permisos insuficientes
 *       409:
 *         description: Documento o correo duplicado
 *       422:
 *         description: Datos incorrectos o incompletos
 *       500:
 *         description: Error interno del servidor
 *
 * /lectores/{documento}:
 *   parameters:
 *     - in: path
 *       name: documento
 *       required: true
 *       schema:
 *         type: string
 *         pattern: '^[0-9]{6,15}$'
 *       example: '1000000002'
 *   get:
 *     tags: [Lectores]
 *     summary: Consultar un lector por documento
 *     description: Exclusivo del bibliotecario.
 *     responses:
 *       200:
 *         description: Lector encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Lector'
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Permisos insuficientes
 *       404:
 *         description: Lector no encontrado
 *       422:
 *         description: Documento incorrecto
 *       500:
 *         description: Error interno del servidor
 *   put:
 *     tags: [Lectores]
 *     summary: Actualizar los datos de un lector
 *     description: Exclusivo del bibliotecario. No modifica el documento.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/DatosLector'
 *     responses:
 *       200:
 *         description: Lector actualizado correctamente
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Permisos insuficientes
 *       404:
 *         description: Lector no encontrado
 *       409:
 *         description: Correo duplicado
 *       422:
 *         description: Datos incorrectos
 *       500:
 *         description: Error interno del servidor
 *   delete:
 *     tags: [Lectores]
 *     summary: Eliminar un lector
 *     description: Exclusivo del bibliotecario.
 *     responses:
 *       200:
 *         description: Lector eliminado correctamente
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Permisos insuficientes
 *       404:
 *         description: Lector no encontrado
 *       409:
 *         description: El lector tiene prestamos o cuentas asociadas
 *       422:
 *         description: Documento incorrecto
 *       500:
 *         description: Error interno del servidor
 */