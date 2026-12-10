-- =====================================================
-- PRUEBAS DE ROLES Y PRIVILEGIOS
-- =====================================================

\pset pager off
\set ON_ERROR_STOP off

-- Todas las modificaciones de prueba se revertiran.

BEGIN;

-- =====================================================
-- 1. PREPARACION DE DATOS DE PRUEBA
-- =====================================================

INSERT INTO biblioteca.libro
(isbn, titulo, autor, categoria, anio_publicacion)
VALUES
('9780131103627', 'Lenguaje de programacion C',
 'Dennis Ritchie', 'Programacion', 1988);

INSERT INTO biblioteca.ejemplar
(isbn, id_ejemplar, tipo)
VALUES
('9780131103627', 1, 'Fisico');

INSERT INTO biblioteca.lector
(documento, nombres, apellidos, correo, telefono)
VALUES
('1234567890', 'Juan', 'Perez',
 'juan@ejemplo.com', '3001234567');

-- =====================================================
-- 2. PRUEBAS DEL LECTOR
-- =====================================================

\echo '===== PRUEBAS DEL LECTOR ====='

SET ROLE gr3_lector;

-- Permitida 1: consultar catalogo.

SELECT * FROM biblioteca.libro_disponibilidad;

-- Permitida 2: consultar historial.

SELECT * FROM biblioteca.historial_lector('1234567890');

-- Prohibida 1: consultar directamente los prestamos.

SAVEPOINT prueba;

SELECT * FROM biblioteca.prestamo;

ROLLBACK TO SAVEPOINT prueba;

-- Prohibida 2: eliminar libros.

SAVEPOINT prueba;

DELETE FROM biblioteca.libro
WHERE isbn = '9780131103627';

ROLLBACK TO SAVEPOINT prueba;

RESET ROLE;

-- =====================================================
-- 3. PRUEBAS DEL BIBLIOTECARIO
-- =====================================================

\echo '===== PRUEBAS DEL BIBLIOTECARIO ====='

SET ROLE gr3_bibliotecario;

-- Permitida 1: consultar lectores.

SELECT * FROM biblioteca.lector;

-- Permitida 2: registrar un prestamo.

CALL biblioteca.registrar_prestamo(
    '1234567890',
    '9780131103627',
    1
);

-- Verificar el prestamo registrado.

SELECT * FROM biblioteca.prestamo_con_estado;

-- Verificar disponibilidad.

SELECT * FROM biblioteca.libro_disponibilidad;

-- Prueba adicional: impedir un prestamo duplicado.

SAVEPOINT prueba;

CALL biblioteca.registrar_prestamo(
    '1234567890',
    '9780131103627',
    1
);

ROLLBACK TO SAVEPOINT prueba;

-- Permitida 3: registrar una devolucion.

SELECT id_prestamo AS prestamo_prueba
FROM biblioteca.prestamo
WHERE documento = '1234567890'
AND isbn = '9780131103627'
AND fecha_devolucion IS NULL
\gset

CALL biblioteca.registrar_devolucion(:prestamo_prueba);

-- Verificar la devolucion.

SELECT * FROM biblioteca.prestamo_con_estado;

SELECT * FROM biblioteca.libro_disponibilidad;

-- Prohibida 1: consultar reportes del auditor.

SAVEPOINT prueba;

SELECT * FROM biblioteca.reporte_libros_prestados;

ROLLBACK TO SAVEPOINT prueba;

-- Prohibida 2: consultar contrasenas.

SAVEPOINT prueba;

SELECT contrasena FROM biblioteca.cuentas_lectores;

ROLLBACK TO SAVEPOINT prueba;

-- Prohibida 3: modificar directamente prestamos.

SAVEPOINT prueba;

UPDATE biblioteca.prestamo
SET fecha_devolucion = NULL;

ROLLBACK TO SAVEPOINT prueba;

RESET ROLE;

-- =====================================================
-- 4. PRUEBAS DEL ADMINISTRADOR
-- =====================================================

\echo '===== PRUEBAS DEL ADMINISTRADOR ====='

SET ROLE gr3_administrador;

-- Permitida 1: consultar perfiles.

SELECT * FROM biblioteca.rol;

-- Permitida 2: consultar cuentas de bibliotecarios.

SELECT id_usuario, correo, nombre, activo
FROM biblioteca.cuentas_bibliotecarios;

-- Prohibida 1: consultar contrasenas.

SAVEPOINT prueba;

SELECT contrasena
FROM biblioteca.cuentas_bibliotecarios;

ROLLBACK TO SAVEPOINT prueba;

-- Prohibida 2: consultar libros.

SAVEPOINT prueba;

SELECT * FROM biblioteca.libro;

ROLLBACK TO SAVEPOINT prueba;

RESET ROLE;

-- =====================================================
-- 5. PRUEBAS DEL AUDITOR
-- =====================================================

\echo '===== PRUEBAS DEL AUDITOR ====='

SET ROLE gr3_auditor;

-- Permitidas: consultar los cuatro reportes.

SELECT * FROM biblioteca.reporte_libros_prestados;

SELECT * FROM biblioteca.reporte_lectores_destacados;

SELECT * FROM biblioteca.reporte_lectores_mora;

SELECT * FROM biblioteca.reporte_notificaciones_mora;

-- Prohibida 1: eliminar prestamos.

SAVEPOINT prueba;

DELETE FROM biblioteca.prestamo;

ROLLBACK TO SAVEPOINT prueba;

-- Prohibida 2: consultar usuarios.

SAVEPOINT prueba;

SELECT * FROM biblioteca.usuario;

ROLLBACK TO SAVEPOINT prueba;

RESET ROLE;

-- =====================================================
-- 6. PRUEBAS DEL LOGIN
-- =====================================================

\echo '===== PRUEBAS DEL LOGIN ====='

SET ROLE gr3_login;

-- Permitida 1: consultar cuentas para autenticacion.

SELECT id_usuario, correo, tipo_rol, activo
FROM biblioteca.usuario_login;

-- Permitida 2: comprobar acceso a la columna del hash.

SELECT has_column_privilege(
    current_user,
    'biblioteca.usuario_login',
    'contrasena',
    'SELECT'
);

-- Prohibida 1: modificar usuarios.

SAVEPOINT prueba;

UPDATE biblioteca.usuario
SET activo = FALSE;

ROLLBACK TO SAVEPOINT prueba;

-- Prohibida 2: consultar libros.

SAVEPOINT prueba;

SELECT * FROM biblioteca.libro;

ROLLBACK TO SAVEPOINT prueba;

RESET ROLE;

-- =====================================================
-- 7. FINALIZACION
-- =====================================================

ROLLBACK;

\echo '===== FIN DE LAS PRUEBAS ====='