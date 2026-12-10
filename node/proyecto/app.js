require('dotenv').config();

const express = require('express');
const cors = require('cors');
const especificacion = require('./openapi');

const {
    poolLector,
    poolBibliotecario,
    poolAdministrador,
    poolAuditor,
    poolLogin
} = require('./db');

const app = express();

const PORT = Number(process.env.PORT) || 3001;

// Configuracion del servidor

app.use(cors());
app.use(express.json());

// Interfaz gráfica del sistema de biblioteca
app.use(
    "/biblioteca",
    express.static(require("path").join(__dirname, "public"))
);

// Especificacion OpenAPI en formato JSON
app.get('/openapi.json', (req, res) => {

    res.json(especificacion);
});

// Rutas de autenticacion
const rutasAuth = require('./routes/auth');

app.use('/auth', rutasAuth);

// Rutas de libros
const rutasLibros = require('./routes/libros');

app.use('/libros', rutasLibros);

// Rutas de ejemplares
const rutasEjemplares = require('./routes/ejemplares');

app.use('/ejemplares', rutasEjemplares);

// Rutas de lectores
const rutasLectores = require('./routes/lectores');

app.use('/lectores', rutasLectores);

// Rutas de usuarios
const rutasUsuarios = require('./routes/usuarios');

app.use('/usuarios', rutasUsuarios);

// Rutas de prestamos y devoluciones
const rutasPrestamos = require('./routes/prestamos');

app.use('/prestamos', rutasPrestamos);

// Rutas de reportes del auditor
const rutasReportes = require('./routes/reportes');

app.use('/reportes', rutasReportes);

// Ruta principal

app.get('/', (req, res) => {
    res.json({
        proyecto: 'Sistema de gestion de biblioteca',
        grupo: 3,
        hito: 5,
        mensaje: 'API funcionando correctamente'
    });
});

// Verificar las conexiones con PostgreSQL

async function verificarConexiones() {

    const conexiones = [
        ['Lector', poolLector],
        ['Bibliotecario', poolBibliotecario],
        ['Administrador', poolAdministrador],
        ['Auditor', poolAuditor],
        ['Login', poolLogin]
    ];

    let errores = 0;

    for (const [nombre, pool] of conexiones) {

        try {

            const resultado = await pool.query(
                'SELECT current_user, current_database()'
            );

            console.log(
                nombre + ': conexion correcta - ' +
                resultado.rows[0].current_user
            );

        } catch (error) {

            errores++;

            console.error(
                nombre + ': error de conexion - ' +
                error.message
            );
        }
    }

    if (errores > 0) {
        throw new Error(
            'No se pudieron establecer todas las conexiones'
        );
    }
}

// Iniciar el servidor

async function iniciarServidor() {

    try {

        await verificarConexiones();

        app.listen(PORT, '0.0.0.0', () => {
            console.log(
                'API disponible en el puerto ' + PORT
            );
        });

    } catch (error) {

        console.error(error.message);
        process.exit(1);
    }
}

async function iniciarServidor() {

    try {

        await verificarConexiones();

        // Importar Scalar
        const { apiReference } = await import(
            '@scalar/express-api-reference'
        );

        // Documentacion interactiva
        app.use('/docs', apiReference({

            url: '/openapi.json',

            theme: 'default'
        }));

        app.listen(PORT, '0.0.0.0', () => {

            console.log(
                'API disponible en el puerto ' + PORT
            );

            console.log(
                'Documentacion: http://localhost:' +
                PORT + '/docs'
            );
        });

    } catch (error) {

        console.error(error.message);

        process.exit(1);
    }
}
iniciarServidor();