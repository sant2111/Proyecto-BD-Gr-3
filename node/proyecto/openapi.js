const swaggerJsdoc = require('swagger-jsdoc');

const path = require('path');

const opciones = {

    definition: {

        openapi: '3.0.3',

        info: {

            title: 'API Biblioteca - Grupo 3',

            version: '1.0.0',

            description:
                'API REST del sistema de gestion de biblioteca. ' +
                'Proyecto final de Bases de Datos - Hito 5.',

            contact: {
                name: 'Grupo 3 - Universidad del Valle'
            }
        },

       servers: [
         {
        url: '/',
        description: 'Servidor local Docker'
         }
        ],

        tags: [
            { name: 'Autenticacion' },
            { name: 'Libros' },
            { name: 'Ejemplares' },
            { name: 'Lectores' },
            { name: 'Usuarios' },
            { name: 'Prestamos' },
            { name: 'Devoluciones' },
            { name: 'Reportes' }
        ],

        components: {

            securitySchemes: {

                bearerAuth: {

                    type: 'http',

                    scheme: 'bearer',

                    bearerFormat: 'JWT',

                    description:
                        'Token obtenido mediante POST /auth/login'
                }
            },

            schemas: {

                Error: {

                    type: 'object',

                    properties: {

                        error: {
                            type: 'string'
                        }
                    }
                },

                Mensaje: {

                    type: 'object',

                    properties: {

                        mensaje: {
                            type: 'string'
                        }
                    }
                }
            }
        },

        security: [
            {
                bearerAuth: []
            }
        ]
    },

    apis: [
        path.join(__dirname, 'routes', '*.js')
    ],

    failOnErrors: true
};

const especificacion = swaggerJsdoc(opciones);

module.exports = especificacion;