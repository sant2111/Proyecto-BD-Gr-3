const express = require('express');

const {
    autenticar,
    autorizar
} = require('../middleware/auth');

const router = express.Router();

// Solo el auditor puede consultar los reportes
router.use(
    autenticar,
    autorizar('auditor')
);

// Manejo de errores
function manejarError(error, res) {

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


// REPORTE 1: Los 20 libros mas prestados

router.get('/libros-prestados', async (req, res) => {

    try {

        const resultado = await req.pool.query(`
            SELECT *
            FROM biblioteca.reporte_libros_prestados
            ORDER BY total_prestamos DESC, isbn
            LIMIT 20
        `);

        return res.json(resultado.rows);

    } catch (error) {

        return manejarError(error, res);
    }
});


// REPORTE 2: Lectores destacados

router.get('/lectores-destacados', async (req, res) => {

    try {

        const resultado = await req.pool.query(`
            SELECT *
            FROM biblioteca.reporte_lectores_destacados
            ORDER BY documento
        `);

        return res.json(resultado.rows);

    } catch (error) {

        return manejarError(error, res);
    }
});


// REPORTE 3: Lectores en mora

router.get('/lectores-mora', async (req, res) => {

    try {

        const resultado = await req.pool.query(`
            SELECT *
            FROM biblioteca.reporte_lectores_mora
            ORDER BY dias_mora DESC
        `);

        return res.json(resultado.rows);

    } catch (error) {

        return manejarError(error, res);
    }
});


// REPORTE 4: Notificaciones de lectores en mora

router.get('/notificaciones-mora', async (req, res) => {

    try {

        const resultado = await req.pool.query(`
            SELECT *
            FROM biblioteca.reporte_notificaciones_mora
            ORDER BY documento
        `);

        return res.json(resultado.rows);

    } catch (error) {

        return manejarError(error, res);
    }
});


module.exports = router;


/**
 * @openapi
 * components:
 *   schemas:
 *     ReporteLibro:
 *       type: object
 *       properties:
 *         isbn:
 *           type: string
 *           example: '9780131103627'
 *         titulo:
 *           type: string
 *           example: Lenguaje de programacion C
 *         autor:
 *           type: string
 *           example: Dennis Ritchie
 *         total_prestamos:
 *           type: string
 *           example: '4'
 *
 *     ReporteLectorDestacado:
 *       type: object
 *       properties:
 *         documento:
 *           type: string
 *           example: '1000000001'
 *         nombres:
 *           type: string
 *           example: Juan
 *         apellidos:
 *           type: string
 *           example: Perez
 *         prestamos_completados:
 *           type: string
 *           example: '1'
 *
 *     ReporteLectorMora:
 *       type: object
 *       properties:
 *         documento:
 *           type: string
 *           example: '1000000002'
 *         nombres:
 *           type: string
 *           example: Maria Fernanda
 *         apellidos:
 *           type: string
 *           example: Lopez
 *         id_prestamo:
 *           type: integer
 *           example: 9
 *         titulo:
 *           type: string
 *         fecha_prestamo:
 *           type: string
 *           format: date-time
 *         fecha_limite:
 *           type: string
 *           format: date-time
 *         dias_mora:
 *           type: integer
 *           example: 6
 *
 *     ReporteNotificacionMora:
 *       type: object
 *       properties:
 *         documento:
 *           type: string
 *         nombres:
 *           type: string
 *         apellidos:
 *           type: string
 *         correo:
 *           type: string
 *           format: email
 *           example: maria@ejemplo.com
 *         telefono:
 *           type: string
 *           example: '3201234567'
 *         prestamos_en_mora:
 *           type: string
 *           example: '1'
 *
 * /reportes/libros-prestados:
 *   get:
 *     tags: [Reportes]
 *     summary: Consultar los 20 libros mas prestados
 *     description: Exclusivo del auditor. Incluye los prestamos historicos y actuales.
 *     responses:
 *       200:
 *         description: Libros ordenados por cantidad de prestamos
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/ReporteLibro'
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Permisos insuficientes
 *       500:
 *         description: Error interno del servidor
 *
 * /reportes/lectores-destacados:
 *   get:
 *     tags: [Reportes]
 *     summary: Consultar lectores destacados
 *     description: Exclusivo del auditor. Devuelve los lectores con mayor cantidad de prestamos completados, incluyendo empates.
 *     responses:
 *       200:
 *         description: Lista de lectores destacados
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/ReporteLectorDestacado'
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Permisos insuficientes
 *       500:
 *         description: Error interno del servidor
 *
 * /reportes/lectores-mora:
 *   get:
 *     tags: [Reportes]
 *     summary: Consultar lectores en mora
 *     description: Exclusivo del auditor. Muestra los prestamos vencidos que no han sido devueltos.
 *     responses:
 *       200:
 *         description: Lista de prestamos en mora
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/ReporteLectorMora'
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Permisos insuficientes
 *       500:
 *         description: Error interno del servidor
 *
 * /reportes/notificaciones-mora:
 *   get:
 *     tags: [Reportes]
 *     summary: Consultar contactos de lectores en mora
 *     description: Exclusivo del auditor. Devuelve los datos necesarios para notificaciones, sin enviar mensajes ni correos.
 *     responses:
 *       200:
 *         description: Lista de contactos de lectores en mora
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/ReporteNotificacionMora'
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Permisos insuficientes
 *       500:
 *         description: Error interno del servidor
 */