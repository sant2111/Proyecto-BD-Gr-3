const express = require('express');

const {
    autenticar,
    autorizar
} = require('../middleware/auth');

const router = express.Router();

// Todas las operaciones requieren el perfil bibliotecario
router.use(autenticar, autorizar('bibliotecario'));

// Validar ISBN
function isbnValido(isbn) {
    return typeof isbn === 'string' &&
        /^[0-9]{13}$/.test(isbn);
}

// Validar identificador del ejemplar
function idValido(id) {
    return Number.isInteger(id) &&
        id > 0 &&
        id <= 2147483647;
}

// Validar tipo de ejemplar
function tipoValido(tipo) {
    return typeof tipo === 'string' &&
        tipo.trim().length > 0 &&
        tipo.length <= 255;
}

// Manejar errores de PostgreSQL
function manejarError(error, res) {

    if (error.code === '23505') {
        return res.status(409).json({
            error: 'El ejemplar ya existe'
        });
    }

    if (error.code === '23503') {
        return res.status(409).json({
            error: 'El libro no existe o el ejemplar tiene prestamos asociados'
        });
    }

    if (['23514', '23502', '22001', '22P02', '22003'].includes(error.code)) {
        return res.status(422).json({
            error: 'Datos del ejemplar incorrectos'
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

// 1. Consultar los ejemplares de un libro
router.get('/:isbn', async (req, res) => {

    const isbn = req.params.isbn;

    if (!isbnValido(isbn)) {
        return res.status(422).json({
            error: 'ISBN incorrecto'
        });
    }

    try {

        const libro = await req.pool.query(
            `SELECT isbn
             FROM biblioteca.libro
             WHERE isbn = $1`,
            [isbn]
        );

        if (libro.rowCount === 0) {
            return res.status(404).json({
                error: 'Libro no encontrado'
            });
        }

        const resultado = await req.pool.query(
            `SELECT e.isbn,
                    e.id_ejemplar,
                    e.tipo,
                    NOT EXISTS (
                        SELECT 1
                        FROM biblioteca.prestamo p
                        WHERE p.isbn = e.isbn
                        AND p.id_ejemplar = e.id_ejemplar
                        AND p.fecha_devolucion IS NULL
                    ) AS disponible
             FROM biblioteca.ejemplar e
             WHERE e.isbn = $1
             ORDER BY e.id_ejemplar`,
            [isbn]
        );

        return res.json(resultado.rows);

    } catch (error) {
        return manejarError(error, res);
    }
});

// 2. Registrar un ejemplar
router.post('/', async (req, res) => {

    const { isbn, id_ejemplar, tipo } = req.body || {};

    if (
        !isbnValido(isbn) ||
        !idValido(id_ejemplar) ||
        !tipoValido(tipo)
    ) {
        return res.status(422).json({
            error: 'Datos del ejemplar incorrectos o incompletos'
        });
    }

    try {

        const resultado = await req.pool.query(
            `INSERT INTO biblioteca.ejemplar
             (isbn, id_ejemplar, tipo)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [isbn, id_ejemplar, tipo.trim()]
        );

        return res.status(201).json({
            mensaje: 'Ejemplar registrado correctamente',
            ejemplar: resultado.rows[0]
        });

    } catch (error) {
        return manejarError(error, res);
    }
});

// 3. Actualizar un ejemplar
router.put('/:isbn/:id', async (req, res) => {

    const isbn = req.params.isbn;
    const id = Number(req.params.id);
    const { tipo } = req.body || {};

    if (
        !isbnValido(isbn) ||
        !idValido(id) ||
        !tipoValido(tipo)
    ) {
        return res.status(422).json({
            error: 'Datos del ejemplar incorrectos'
        });
    }

    try {

        const resultado = await req.pool.query(
            `UPDATE biblioteca.ejemplar
             SET tipo = $1
             WHERE isbn = $2
             AND id_ejemplar = $3
             RETURNING *`,
            [tipo.trim(), isbn, id]
        );

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                error: 'Ejemplar no encontrado'
            });
        }

        return res.json({
            mensaje: 'Ejemplar actualizado correctamente',
            ejemplar: resultado.rows[0]
        });

    } catch (error) {
        return manejarError(error, res);
    }
});

// 4. Eliminar un ejemplar
router.delete('/:isbn/:id', async (req, res) => {

    const isbn = req.params.isbn;
    const id = Number(req.params.id);

    if (!isbnValido(isbn) || !idValido(id)) {
        return res.status(422).json({
            error: 'Identificador incorrecto'
        });
    }

    try {

        const resultado = await req.pool.query(
            `DELETE FROM biblioteca.ejemplar
             WHERE isbn = $1
             AND id_ejemplar = $2
             RETURNING *`,
            [isbn, id]
        );

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                error: 'Ejemplar no encontrado'
            });
        }

        return res.json({
            mensaje: 'Ejemplar eliminado correctamente'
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
 *     Ejemplar:
 *       type: object
 *       required:
 *         - isbn
 *         - id_ejemplar
 *         - tipo
 *       properties:
 *         isbn:
 *           type: string
 *           pattern: '^[0-9]{13}$'
 *           example: '9780131103627'
 *         id_ejemplar:
 *           type: integer
 *           minimum: 1
 *           example: 1
 *         tipo:
 *           type: string
 *           maxLength: 255
 *           example: Fisico
 *
 * /ejemplares:
 *   post:
 *     tags: [Ejemplares]
 *     summary: Registrar un ejemplar
 *     description: Exclusivo del bibliotecario.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Ejemplar'
 *     responses:
 *       201:
 *         description: Ejemplar registrado correctamente
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Permisos insuficientes
 *       409:
 *         description: Ejemplar duplicado o libro inexistente
 *       422:
 *         description: Datos incorrectos
 *       500:
 *         description: Error interno del servidor
 *
 * /ejemplares/{isbn}:
 *   get:
 *     tags: [Ejemplares]
 *     summary: Consultar ejemplares de un libro
 *     description: Exclusivo del bibliotecario.
 *     parameters:
 *       - in: path
 *         name: isbn
 *         required: true
 *         schema:
 *           type: string
 *           pattern: '^[0-9]{13}$'
 *         example: '9780131103627'
 *     responses:
 *       200:
 *         description: Lista de ejemplares y su disponibilidad
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 allOf:
 *                   - $ref: '#/components/schemas/Ejemplar'
 *                   - type: object
 *                     properties:
 *                       disponible:
 *                         type: boolean
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Permisos insuficientes
 *       404:
 *         description: Libro no encontrado
 *       422:
 *         description: ISBN incorrecto
 *       500:
 *         description: Error interno del servidor
 *
 * /ejemplares/{isbn}/{id}:
 *   parameters:
 *     - in: path
 *       name: isbn
 *       required: true
 *       schema:
 *         type: string
 *         pattern: '^[0-9]{13}$'
 *       example: '9780131103627'
 *     - in: path
 *       name: id
 *       required: true
 *       schema:
 *         type: integer
 *         minimum: 1
 *       example: 1
 *   put:
 *     tags: [Ejemplares]
 *     summary: Actualizar un ejemplar
 *     description: Exclusivo del bibliotecario.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [tipo]
 *             properties:
 *               tipo:
 *                 type: string
 *                 maxLength: 255
 *                 example: Digital
 *     responses:
 *       200:
 *         description: Ejemplar actualizado correctamente
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Permisos insuficientes
 *       404:
 *         description: Ejemplar no encontrado
 *       422:
 *         description: Datos incorrectos
 *       500:
 *         description: Error interno del servidor
 *   delete:
 *     tags: [Ejemplares]
 *     summary: Eliminar un ejemplar
 *     description: Exclusivo del bibliotecario.
 *     responses:
 *       200:
 *         description: Ejemplar eliminado correctamente
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Permisos insuficientes
 *       404:
 *         description: Ejemplar no encontrado
 *       409:
 *         description: El ejemplar tiene prestamos asociados
 *       422:
 *         description: Datos incorrectos
 *       500:
 *         description: Error interno del servidor
 */