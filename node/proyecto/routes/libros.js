const express = require('express');

const {
    autenticar,
    autorizar
} = require('../middleware/auth');

const router = express.Router();

// Validar los datos de un libro
function datosValidos(libro) {

    return (
        typeof libro.titulo === 'string' &&
        libro.titulo.trim().length > 0 &&
        libro.titulo.length <= 200 &&

        typeof libro.autor === 'string' &&
        libro.autor.trim().length > 0 &&
        libro.autor.length <= 120 &&

        typeof libro.categoria === 'string' &&
        libro.categoria.trim().length > 0 &&
        libro.categoria.length <= 40 &&

        Number.isInteger(libro.anio_publicacion) &&
        libro.anio_publicacion >= 1450 &&
        libro.anio_publicacion <= 2100
    );
}

// Manejar errores de PostgreSQL
function manejarError(error, res) {

    if (error.code === '23505') {
        return res.status(409).json({
            error: 'El libro ya existe'
        });
    }

    if (error.code === '23503') {
        return res.status(409).json({
            error: 'El libro tiene registros asociados'
        });
    }

    if (['23514', '23502', '22001', '22P02'].includes(error.code)) {
        return res.status(422).json({
            error: 'Los datos ingresados no son validos'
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

// 1. Consultar todos los libros
router.get(
    '/',
    autenticar,
    autorizar('lector', 'bibliotecario'),
    async (req, res) => {

        try {

            const resultado = await req.pool.query(
                `SELECT *
                 FROM biblioteca.libro_disponibilidad
                 ORDER BY titulo`
            );

            return res.json(resultado.rows);

        } catch (error) {
            return manejarError(error, res);
        }
    }
);

// 2. Consultar un libro por ISBN
router.get(
    '/:isbn',
    autenticar,
    autorizar('lector', 'bibliotecario'),
    async (req, res) => {

        try {

            const resultado = await req.pool.query(
                `SELECT *
                 FROM biblioteca.libro_disponibilidad
                 WHERE isbn = $1`,
                [req.params.isbn]
            );

            if (resultado.rows.length === 0) {
                return res.status(404).json({
                    error: 'Libro no encontrado'
                });
            }

            return res.json(resultado.rows[0]);

        } catch (error) {
            return manejarError(error, res);
        }
    }
);

// 3. Registrar un libro
router.post(
    '/',
    autenticar,
    autorizar('bibliotecario'),
    async (req, res) => {

        const libro = req.body || {};

        if (
            typeof libro.isbn !== 'string' ||
            !/^[0-9]{13}$/.test(libro.isbn) ||
            !datosValidos(libro)
        ) {
            return res.status(422).json({
                error: 'Datos del libro incorrectos o incompletos'
            });
        }

        try {

            const resultado = await req.pool.query(
                `INSERT INTO biblioteca.libro
                 (isbn, titulo, autor, categoria, anio_publicacion)
                 VALUES ($1, $2, $3, $4, $5)
                 RETURNING *`,
                [
                    libro.isbn,
                    libro.titulo,
                    libro.autor,
                    libro.categoria,
                    libro.anio_publicacion
                ]
            );

            return res.status(201).json({
                mensaje: 'Libro registrado correctamente',
                libro: resultado.rows[0]
            });

        } catch (error) {
            return manejarError(error, res);
        }
    }
);

// 4. Actualizar un libro
router.put(
    '/:isbn',
    autenticar,
    autorizar('bibliotecario'),
    async (req, res) => {

        const libro = req.body || {};

        if (!datosValidos(libro)) {
            return res.status(422).json({
                error: 'Datos del libro incorrectos o incompletos'
            });
        }

        try {

            const resultado = await req.pool.query(
                `UPDATE biblioteca.libro
                 SET titulo = $1,
                     autor = $2,
                     categoria = $3,
                     anio_publicacion = $4
                 WHERE isbn = $5
                 RETURNING *`,
                [
                    libro.titulo,
                    libro.autor,
                    libro.categoria,
                    libro.anio_publicacion,
                    req.params.isbn
                ]
            );

            if (resultado.rowCount === 0) {
                return res.status(404).json({
                    error: 'Libro no encontrado'
                });
            }

            return res.json({
                mensaje: 'Libro actualizado correctamente',
                libro: resultado.rows[0]
            });

        } catch (error) {
            return manejarError(error, res);
        }
    }
);

// 5. Eliminar un libro
router.delete(
    '/:isbn',
    autenticar,
    autorizar('bibliotecario'),
    async (req, res) => {

        try {

            const resultado = await req.pool.query(
                `DELETE FROM biblioteca.libro
                 WHERE isbn = $1
                 RETURNING isbn`,
                [req.params.isbn]
            );

            if (resultado.rowCount === 0) {
                return res.status(404).json({
                    error: 'Libro no encontrado'
                });
            }

            return res.json({
                mensaje: 'Libro eliminado correctamente'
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
 *     Libro:
 *       type: object
 *       required:
 *         - isbn
 *         - titulo
 *         - autor
 *         - categoria
 *         - anio_publicacion
 *       properties:
 *         isbn:
 *           type: string
 *           pattern: '^[0-9]{13}$'
 *           example: '9780131103627'
 *         titulo:
 *           type: string
 *           maxLength: 200
 *           example: Lenguaje de programacion C
 *         autor:
 *           type: string
 *           maxLength: 120
 *           example: Dennis Ritchie
 *         categoria:
 *           type: string
 *           maxLength: 40
 *           example: Programacion
 *         anio_publicacion:
 *           type: integer
 *           minimum: 1450
 *           maximum: 2100
 *           example: 1988
 *     LibroDisponible:
 *       type: object
 *       properties:
 *         isbn:
 *           type: string
 *         titulo:
 *           type: string
 *         autor:
 *           type: string
 *         categoria:
 *           type: string
 *         ejemplares:
 *           type: integer
 *           example: 4
 *         prestados:
 *           type: integer
 *           example: 3
 *         disponibles:
 *           type: integer
 *           example: 1
 *
 * /libros:
 *   get:
 *     tags: [Libros]
 *     summary: Consultar catalogo de libros
 *     description: Disponible para lectores y bibliotecarios.
 *     responses:
 *       200:
 *         description: Catalogo de libros con disponibilidad
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/LibroDisponible'
 *       401:
 *         description: Token ausente o invalido
 *       403:
 *         description: Perfil no autorizado
 *       500:
 *         description: Error interno del servidor
 *   post:
 *     tags: [Libros]
 *     summary: Registrar un libro
 *     description: Exclusivo del bibliotecario.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Libro'
 *     responses:
 *       201:
 *         description: Libro registrado correctamente
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Permisos insuficientes
 *       409:
 *         description: El libro ya existe
 *       422:
 *         description: Datos incorrectos o incompletos
 *       500:
 *         description: Error interno del servidor
 *
 * /libros/{isbn}:
 *   parameters:
 *     - in: path
 *       name: isbn
 *       required: true
 *       description: ISBN del libro
 *       schema:
 *         type: string
 *         pattern: '^[0-9]{13}$'
 *       example: '9780131103627'
 *   get:
 *     tags: [Libros]
 *     summary: Consultar un libro por ISBN
 *     description: Disponible para lectores y bibliotecarios.
 *     responses:
 *       200:
 *         description: Libro encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/LibroDisponible'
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
 *   put:
 *     tags: [Libros]
 *     summary: Actualizar un libro
 *     description: Exclusivo del bibliotecario. No modifica el ISBN.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - titulo
 *               - autor
 *               - categoria
 *               - anio_publicacion
 *             properties:
 *               titulo:
 *                 type: string
 *                 maxLength: 200
 *                 example: Lenguaje de programacion C
 *               autor:
 *                 type: string
 *                 maxLength: 120
 *                 example: Dennis Ritchie
 *               categoria:
 *                 type: string
 *                 maxLength: 40
 *                 example: Programacion
 *               anio_publicacion:
 *                 type: integer
 *                 minimum: 1450
 *                 maximum: 2100
 *                 example: 1988
 *     responses:
 *       200:
 *         description: Libro actualizado correctamente
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Permisos insuficientes
 *       404:
 *         description: Libro no encontrado
 *       422:
 *         description: Datos incorrectos
 *       500:
 *         description: Error interno del servidor
 *   delete:
 *     tags: [Libros]
 *     summary: Eliminar un libro
 *     description: Exclusivo del bibliotecario.
 *     responses:
 *       200:
 *         description: Libro eliminado correctamente
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Permisos insuficientes
 *       404:
 *         description: Libro no encontrado
 *       409:
 *         description: El libro tiene registros asociados que impiden eliminarlo
 *       422:
 *         description: ISBN incorrecto
 *       500:
 *         description: Error interno del servidor
 */