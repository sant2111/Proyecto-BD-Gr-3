-- =====================================================
-- ROLES Y PRIVILEGIOS


-- 1. Eliminar configuraciones anteriores de los roles

DO $$
DECLARE
    nombre_rol TEXT;
BEGIN
    FOREACH nombre_rol IN ARRAY ARRAY[
        'gr3_lector',
        'gr3_bibliotecario',
        'gr3_administrador',
        'gr3_auditor',
        'gr3_login'
    ]
    LOOP
        IF EXISTS (
            SELECT 1 FROM pg_roles
            WHERE rolname = nombre_rol
        ) THEN
            EXECUTE format(
                'DROP OWNED BY %I', nombre_rol
            );

            EXECUTE format(
                'DROP ROLE %I', nombre_rol
            );
        END IF;
    END LOOP;
END;
$$;

-- 2. Crear los roles del proyecto

CREATE ROLE gr3_lector
LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;

CREATE ROLE gr3_bibliotecario
LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;

CREATE ROLE gr3_administrador
LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;

CREATE ROLE gr3_auditor
LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;

CREATE ROLE gr3_login
LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;


-- =====================================================
-- 3. RESTRINGIR PERMISOS GENERALES
-- =====================================================

REVOKE ALL ON SCHEMA biblioteca FROM PUBLIC;

REVOKE ALL ON ALL TABLES
IN SCHEMA biblioteca FROM PUBLIC;

REVOKE ALL ON ALL SEQUENCES
IN SCHEMA biblioteca FROM PUBLIC;

REVOKE ALL ON ALL ROUTINES
IN SCHEMA biblioteca FROM PUBLIC;

-- Permitir conexion a la base de datos

GRANT CONNECT ON DATABASE curso TO
    gr3_lector,
    gr3_bibliotecario,
    gr3_administrador,
    gr3_auditor,
    gr3_login;

-- Permitir acceso al esquema

GRANT USAGE ON SCHEMA biblioteca TO
    gr3_lector,
    gr3_bibliotecario,
    gr3_administrador,
    gr3_auditor,
    gr3_login;

-- Proteger los objetos creados posteriormente por curso

ALTER DEFAULT PRIVILEGES IN SCHEMA biblioteca
REVOKE ALL ON TABLES FROM PUBLIC;

ALTER DEFAULT PRIVILEGES IN SCHEMA biblioteca
REVOKE ALL ON SEQUENCES FROM PUBLIC;

ALTER DEFAULT PRIVILEGES
REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;


-- =====================================================
-- 4. PERMISOS DEL LECTOR
-- =====================================================

-- Consultar catalogo y disponibilidad

GRANT SELECT ON biblioteca.libro_disponibilidad
TO gr3_lector;

-- Consultar historial de prestamos

GRANT EXECUTE ON FUNCTION
biblioteca.historial_lector(VARCHAR)
TO gr3_lector;



-- =====================================================
-- 5. PERMISOS DEL BIBLIOTECARIO
-- =====================================================

-- Gestionar libros, ejemplares y lectores

GRANT SELECT, INSERT, UPDATE, DELETE
ON biblioteca.libro,
   biblioteca.ejemplar,
   biblioteca.lector
TO gr3_bibliotecario;

-- Consultar prestamos y disponibilidad

GRANT SELECT
ON biblioteca.prestamo,
   biblioteca.prestamo_con_estado,
   biblioteca.libro_disponibilidad
TO gr3_bibliotecario;

-- Registrar prestamos

GRANT EXECUTE ON PROCEDURE
biblioteca.registrar_prestamo(
    VARCHAR, VARCHAR, INTEGER
)
TO gr3_bibliotecario;

-- Registrar devoluciones

GRANT EXECUTE ON PROCEDURE
biblioteca.registrar_devolucion(INTEGER)
TO gr3_bibliotecario;

-- Gestionar cuentas de lectores sin consultar hashes

GRANT SELECT (
    id_usuario,
    id_rol,
    correo,
    nombre,
    telefono,
    activo,
    documento
)
ON biblioteca.cuentas_lectores
TO gr3_bibliotecario;

GRANT INSERT (
    id_usuario,
    id_rol,
    correo,
    contrasena,
    nombre,
    telefono,
    activo,
    documento
)
ON biblioteca.cuentas_lectores
TO gr3_bibliotecario;

GRANT UPDATE (
    correo,
    contrasena,
    nombre,
    telefono,
    activo
)
ON biblioteca.cuentas_lectores
TO gr3_bibliotecario;

-- Permisos para carga de archivos CSV

GRANT SELECT, INSERT, UPDATE, DELETE, TRUNCATE
ON biblioteca.stg_linea,
   biblioteca.stg_libro,
   biblioteca.stg_lector
TO gr3_bibliotecario;

GRANT SELECT, INSERT
ON biblioteca.rechazo_carga
TO gr3_bibliotecario;

GRANT USAGE, SELECT
ON SEQUENCE biblioteca.stg_linea_n_seq,
            biblioteca.rechazo_carga_id_seq
TO gr3_bibliotecario;


-- =====================================================
-- 6. PERMISOS DEL ADMINISTRADOR
-- =====================================================

GRANT SELECT ON biblioteca.rol
TO gr3_administrador;

-- Consultar cuentas sin mostrar contrasenas

GRANT SELECT (
    id_usuario,
    id_rol,
    correo,
    nombre,
    telefono,
    activo
)
ON biblioteca.cuentas_bibliotecarios
TO gr3_administrador;

-- Crear cuentas de bibliotecarios

GRANT INSERT (
    id_usuario,
    id_rol,
    correo,
    contrasena,
    nombre,
    telefono,
    activo
)
ON biblioteca.cuentas_bibliotecarios
TO gr3_administrador;

-- Modificar y desactivar cuentas

GRANT UPDATE (
    correo,
    contrasena,
    nombre,
    telefono,
    activo
)
ON biblioteca.cuentas_bibliotecarios
TO gr3_administrador;



-- =====================================================
-- 7. PERMISOS DEL AUDITOR
-- =====================================================

GRANT SELECT ON
    biblioteca.reporte_libros_prestados,
    biblioteca.reporte_lectores_destacados,
    biblioteca.reporte_lectores_mora,
    biblioteca.reporte_notificaciones_mora
TO gr3_auditor;


-- =====================================================
-- 8. PERMISOS DEL LOGIN
-- =====================================================

GRANT SELECT ON biblioteca.usuario_login
TO gr3_login;


-- =====================================================
-- 9. CONFIGURAR SEARCH_PATH
-- =====================================================

ALTER ROLE gr3_lector
IN DATABASE curso SET search_path TO biblioteca;

ALTER ROLE gr3_bibliotecario
IN DATABASE curso SET search_path TO biblioteca;

ALTER ROLE gr3_administrador
IN DATABASE curso SET search_path TO biblioteca;

ALTER ROLE gr3_auditor
IN DATABASE curso SET search_path TO biblioteca;

ALTER ROLE gr3_login
IN DATABASE curso SET search_path TO biblioteca;