require('dotenv').config();

const { Pool } = require('pg');

// Configuracion general de PostgreSQL

const configuracion = {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    database: process.env.DB_NAME,
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000
};

// Pool del lector

const poolLector = new Pool({
    ...configuracion,
    user: 'gr3_lector',
    password: process.env.DB_PASSWORD_LECTOR
});

// Pool del bibliotecario

const poolBibliotecario = new Pool({
    ...configuracion,
    user: 'gr3_bibliotecario',
    password: process.env.DB_PASSWORD_BIBLIOTECARIO
});

// Pool del administrador

const poolAdministrador = new Pool({
    ...configuracion,
    user: 'gr3_administrador',
    password: process.env.DB_PASSWORD_ADMINISTRADOR
});

// Pool del auditor

const poolAuditor = new Pool({
    ...configuracion,
    user: 'gr3_auditor',
    password: process.env.DB_PASSWORD_AUDITOR
});

// Pool de autenticacion

const poolLogin = new Pool({
    ...configuracion,
    user: 'gr3_login',
    password: process.env.DB_PASSWORD_LOGIN
});

// Seleccionar el pool segun el perfil

function obtenerPool(rol) {
    switch (rol) {
        case 'lector':
            return poolLector;

        case 'bibliotecario':
            return poolBibliotecario;

        case 'administrador':
            return poolAdministrador;

        case 'auditor':
            return poolAuditor;

        default:
            throw new Error('Rol no autorizado');
    }
}

// Exportar conexiones

module.exports = {
    poolLector,
    poolBibliotecario,
    poolAdministrador,
    poolAuditor,
    poolLogin,
    obtenerPool
};