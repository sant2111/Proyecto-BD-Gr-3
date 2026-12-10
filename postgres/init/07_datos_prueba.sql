-- =====================================================
-- DATOS INICIALES DE DEMOSTRACION
-- =====================================================

BEGIN;

SET search_path TO biblioteca, public;

-- Extension para generar contrasenas bcrypt

CREATE EXTENSION IF NOT EXISTS pgcrypto
WITH SCHEMA public;


-- =====================================================
-- 1. LECTORES DE PRUEBA
-- =====================================================

INSERT INTO biblioteca.lector (
    documento,
    nombres,
    apellidos,
    correo,
    telefono
)
VALUES
(
    '1000000001',
    'Juan',
    'Perez',
    'lector@biblioteca.com',
    '3001234567'
),
(
    '1000000002',
    'Maria Fernanda',
    'Lopez',
    'maria@ejemplo.com',
    '3201234567'
)
ON CONFLICT (documento) DO NOTHING;


-- =====================================================
-- 2. CUENTAS DE USUARIO
-- =====================================================

-- Contrasena de demostracion: Biblioteca123
-- Las contrasenas se almacenan mediante bcrypt.
-- Factor de costo: 12.

INSERT INTO biblioteca.usuario (
    id_rol,
    correo,
    contrasena,
    nombre,
    telefono,
    activo,
    documento
)
VALUES
(
    1,
    'lector@biblioteca.com',
    public.crypt(
        'Biblioteca123',
        public.gen_salt('bf', 12)
    ),
    'Juan Perez',
    '3001234567',
    TRUE,
    '1000000001'
),
(
    2,
    'bibliotecario@biblioteca.com',
    public.crypt(
        'Biblioteca123',
        public.gen_salt('bf', 12)
    ),
    'Bibliotecario de prueba',
    '3001234568',
    TRUE,
    NULL
),
(
    3,
    'administrador@biblioteca.com',
    public.crypt(
        'Biblioteca123',
        public.gen_salt('bf', 12)
    ),
    'Administrador de prueba',
    '3001234569',
    TRUE,
    NULL
),
(
    4,
    'auditor@biblioteca.com',
    public.crypt(
        'Biblioteca123',
        public.gen_salt('bf', 12)
    ),
    'Auditor de prueba',
    '3001234570',
    TRUE,
    NULL
)
ON CONFLICT (correo) DO NOTHING;


-- =====================================================
-- 3. LIBROS DE PRUEBA
-- =====================================================

INSERT INTO biblioteca.libro (
    isbn,
    titulo,
    autor,
    categoria,
    anio_publicacion
)
VALUES
(
    '9780131103627',
    'Lenguaje de programacion C',
    'Dennis Ritchie',
    'Programacion',
    1988
),
(
    '9780132350884',
    'Clean Code',
    'Robert C. Martin',
    'Programacion',
    2008
),
(
    '9780262033848',
    'Introduction to Algorithms',
    'Thomas H. Cormen',
    'Algoritmos',
    2009
)
ON CONFLICT (isbn) DO NOTHING;


-- =====================================================
-- 4. EJEMPLARES DE PRUEBA
-- =====================================================

INSERT INTO biblioteca.ejemplar (
    isbn,
    id_ejemplar,
    tipo
)
VALUES
    ('9780131103627', 1, 'Fisico'),
    ('9780131103627', 2, 'Fisico'),
    ('9780131103627', 3, 'Fisico'),
    ('9780131103627', 4, 'Fisico'),
    ('9780132350884', 1, 'Fisico'),
    ('9780132350884', 2, 'Fisico'),
    ('9780262033848', 1, 'Fisico'),
    ('9780262033848', 2, 'Fisico')
ON CONFLICT (isbn, id_ejemplar) DO NOTHING;

COMMIT;