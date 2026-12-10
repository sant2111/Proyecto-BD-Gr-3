const express = require('express');

const {
    autenticar,
    autorizar
} = require('../middleware/auth');

const router = express.Router();

// Validar identificadores
function idValido(id) {
    return Number.isInteger(id) &&
        id > 0 &&
        id <= 2147483647;
}

// Validar los datos del prestamo
function datosValidos(prestamo) {

    return (
        typeof prestamo.documento === 'string' &&
        /^[0-9]{6,15}$/.test(prestamo.documento) &&

        typeof prestamo.isbn === 'string' &&
        /^[0-9]{13}$/.test(prestamo.isbn) &&

        idValido(prestamo.id_ejemplar)
    );
}

// Manejar errores de PostgreSQL
function manejarError(error, res) {

    if (error.code === '23505') {
        return res.status(409).json({
            error: 'El ejemplar ya tiene un prestamo abierto'
        });
    }

    if (error.code === '23503') {
        return res.status(409).json({
            error: 'El lector o ejemplar no existe'
        });
    }

    // Excepciones de los procedimientos y triggers
    if (error.code === 'P0001') {
        return res.status(409).json({
            error: error.message
        });
    }

    if (['23514', '23502', '22P02', '22003'].includes(error.code)) {
        return res.status(422).json({
            error: 'Datos del prestamo incorrectos'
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

// 1. Consultar el historial personal del lector
router.get(
    '/historial',
    autenticar,
    autorizar('lector'),
    async (req, res) => {

        // El documento se obtiene de la sesion autenticada
        const documento = req.usuario.documento;

        if (!documento) {
            return res.status(403).json({
                error: 'La cuenta no tiene un lector asociado'
            });
        }

        try {

            const resultado = await req.pool.query(
                `SELECT *
                 FROM biblioteca.historial_lector($1)`,
                [documento]
            );

            return res.json(resultado.rows);

        } catch (error) {
            return manejarError(error, res);
        }
    }
);

// 2. Consultar todos los prestamos
router.get(
    '/',
    autenticar,
    autorizar('bibliotecario'),
    async (req, res) => {

        try {

            const resultado = await req.pool.query(
                `SELECT *
                 FROM biblioteca.prestamo_con_estado
                 ORDER BY id_prestamo DESC`
            );

            return res.json(resultado.rows);

        } catch (error) {
            return manejarError(error, res);
        }
    }
);

// 3. Consultar un prestamo por identificador
router.get(
    '/:id',
    autenticar,
    autorizar('bibliotecario'),
    async (req, res) => {

        const id = Number(req.params.id);

        if (!idValido(id)) {
            return res.status(422).json({
                error: 'Identificador incorrecto'
            });
        }

        try {

            const resultado = await req.pool.query(
                `SELECT *
                 FROM biblioteca.prestamo_con_estado
                 WHERE id_prestamo = $1`,
                [id]
            );

            if (resultado.rowCount === 0) {
                return res.status(404).json({
                    error: 'Prestamo no encontrado'
                });
            }

            return res.json(resultado.rows[0]);

        } catch (error) {
            return manejarError(error, res);
        }
    }
);

// 4. Registrar un prestamo
router.post(
    '/',
    autenticar,
    autorizar('bibliotecario'),
    async (req, res) => {

        const prestamo = req.body || {};

        if (!datosValidos(prestamo)) {
            return res.status(422).json({
                error: 'Datos del prestamo incorrectos o incompletos'
            });
        }

        try {

            await req.pool.query(
                `CALL biblioteca.registrar_prestamo(
                    $1, $2, $3
                )`,
                [
                    prestamo.documento,
                    prestamo.isbn,
                    prestamo.id_ejemplar
                ]
            );

            return res.status(201).json({
                mensaje: 'Prestamo registrado correctamente'
            });

        } catch (error) {
            return manejarError(error, res);
        }
    }
);

// 5. Registrar una devolucion
router.patch(
    '/:id/devolucion',
    autenticar,
    autorizar('bibliotecario'),
    async (req, res) => {

        const id = Number(req.params.id);

        if (!idValido(id)) {
            return res.status(422).json({
                error: 'Identificador incorrecto'
            });
        }

        try {

            const resultado = await req.pool.query(
                `SELECT id_prestamo, fecha_devolucion
                 FROM biblioteca.prestamo
                 WHERE id_prestamo = $1`,
                [id]
            );

            if (resultado.rowCount === 0) {
                return res.status(404).json({
                    error: 'Prestamo no encontrado'
                });
            }

            if (resultado.rows[0].fecha_devolucion !== null) {
                return res.status(409).json({
                    error: 'El prestamo ya fue devuelto'
                });
            }

            await req.pool.query(
                `CALL biblioteca.registrar_devolucion($1)`,
                [id]
            );

            return res.json({
                mensaje: 'Devolucion registrada correctamente'
            });

        } catch (error) {
            return manejarError(error, res);
        }
    }
);

module.exports = router;

/**
 * @openapi
 * components:
 *   schemas:
 *     NuevoPrestamo:
 *       type: object
 *       required: [documento, isbn, id_ejemplar]
 *       properties:
 *         documento:
 *           type: string
 *           pattern: '^[0-9]{6,15}$'
 *           example: '1000000001'
 *         isbn:
 *           type: string
 *           pattern: '^[0-9]{13}$'
 *           example: '9780131103627'
 *         id_ejemplar:
 *           type: integer
 *           minimum: 1
 *           example: 1
 *
 *     Prestamo:
 *       allOf:
 *         - $ref: '#/components/schemas/NuevoPrestamo'
 *         - type: object
 *           properties:
 *             id_prestamo:
 *               type: integer
 *               example: 5
 *             fecha_prestamo:
 *               type: string
 *               format: date-time
 *             fecha_limite:
 *               type: string
 *               format: date-time
 *             fecha_devolucion:
 *               type: string
 *               format: date-time
 *               nullable: true
 *             estado:
 *               type: string
 *               enum: [activo, devuelto, en mora]
 *
 *     HistorialPrestamo:
 *       type: object
 *       properties:
 *         id_prestamo:
 *           type: integer
 *         isbn:
 *           type: string
 *         titulo:
 *           type: string
 *         fecha_prestamo:
 *           type: string
 *           format: date-time
 *         fecha_limite:
 *           type: string
 *           format: date-time
 *         fecha_devolucion:
 *           type: string
 *           format: date-time
 *           nullable: true
 *         estado:
 *           type: string
 *           enum: [activo, devuelto, en mora]
 *
 * /prestamos:
 *   get:
 *     tags: [Prestamos]
 *     summary: Consultar todos los prestamos
 *     description: Exclusivo del bibliotecario.
 *     responses:
 *       200:
 *         description: Lista de prestamos registrados
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Prestamo'
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Permisos insuficientes
 *       500:
 *         description: Error interno del servidor
 *   post:
 *     tags: [Prestamos]
 *     summary: Registrar un prestamo
 *     description: Exclusivo del bibliotecario. El lector no puede tener prestamos vencidos ni tres prestamos abiertos. El ejemplar debe estar disponible. El plazo es de 14 dias.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/NuevoPrestamo'
 *     responses:
 *       201:
 *         description: Prestamo registrado correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 mensaje:
 *                   type: string
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Permisos insuficientes
 *       409:
 *         description: Ejemplar ocupado, lector en mora, limite de prestamos alcanzado o registros inexistentes
 *       422:
 *         description: Datos incorrectos o incompletos
 *       500:
 *         description: Error interno del servidor
 *
 * /prestamos/historial:
 *   get:
 *     tags: [Prestamos]
 *     summary: Consultar historial personal
 *     description: Exclusivo del lector. El documento se obtiene de la cuenta autenticada.
 *     responses:
 *       200:
 *         description: Historial personal del lector
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/HistorialPrestamo'
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Perfil no autorizado o cuenta sin lector asociado
 *       500:
 *         description: Error interno del servidor
 *
 * /prestamos/{id}:
 *   get:
 *     tags: [Prestamos]
 *     summary: Consultar un prestamo por identificador
 *     description: Exclusivo del bibliotecario.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         example: 5
 *     responses:
 *       200:
 *         description: Prestamo encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Prestamo'
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Permisos insuficientes
 *       404:
 *         description: Prestamo no encontrado
 *       422:
 *         description: Identificador incorrecto
 *       500:
 *         description: Error interno del servidor
 *
 * /prestamos/{id}/devolucion:
 *   patch:
 *     tags: [Devoluciones]
 *     summary: Registrar la devolucion de un prestamo
 *     description: Exclusivo del bibliotecario. Registra la fecha de devolucion y libera el ejemplar.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         example: 6
 *     responses:
 *       200:
 *         description: Devolucion registrada correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 mensaje:
 *                   type: string
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Permisos insuficientes
 *       404:
 *         description: Prestamo no encontrado
 *       409:
 *         description: El prestamo ya fue devuelto
 *       422:
 *         description: Identificador incorrecto
 *       500:
 *         description: Error interno del servidor
 */