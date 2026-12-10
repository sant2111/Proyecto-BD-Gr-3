
-- HITO 5 - SEGURIDAD DE LA BASE DE DATOS


SET search_path TO biblioteca;

-- 1. Agregar estado de las cuentas
ALTER TABLE usuario
ADD COLUMN IF NOT EXISTS activo BOOLEAN NOT NULL DEFAULT TRUE;

-- 2. Asociar una cuenta con un lector
ALTER TABLE usuario
ADD COLUMN IF NOT EXISTS documento VARCHAR(15)
UNIQUE REFERENCES lector(documento);

-- 3. Registrar los perfiles del sistema
INSERT INTO rol (id_rol, tipo_rol)
VALUES
    (1, 'lector'),
    (2, 'bibliotecario'),
    (3, 'administrador'),
    (4, 'auditor')
ON CONFLICT DO NOTHING;


-- =====================================================
-- 4. PROCEDIMIENTO PARA REGISTRAR DEVOLUCIONES
-- =====================================================

CREATE OR REPLACE PROCEDURE biblioteca.registrar_devolucion(
    IN p_id_prestamo INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, biblioteca, pg_temp
AS $$
BEGIN

    UPDATE biblioteca.prestamo
    SET fecha_devolucion = CURRENT_DATE
    WHERE id_prestamo = p_id_prestamo
      AND fecha_devolucion IS NULL;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'El prestamo no existe o ya fue devuelto';
    END IF;

END;
$$;

REVOKE ALL ON PROCEDURE
biblioteca.registrar_devolucion(INTEGER)
FROM PUBLIC;



-- =====================================================
-- 5. CONSULTA DEL HISTORIAL DEL LECTOR
-- =====================================================

CREATE OR REPLACE FUNCTION biblioteca.historial_lector(
    p_documento VARCHAR(15)
)
RETURNS TABLE (
    id_prestamo INTEGER,
    isbn VARCHAR(13),
    titulo VARCHAR(200),
    fecha_prestamo DATE,
    fecha_limite DATE,
    fecha_devolucion DATE,
    estado TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, biblioteca, pg_temp
AS $$
    SELECT
        p.id_prestamo,
        p.isbn,
        l.titulo,
        p.fecha_prestamo,
        p.fecha_limite,
        p.fecha_devolucion,
        p.estado
    FROM biblioteca.prestamo_con_estado p
    INNER JOIN biblioteca.libro l
        ON p.isbn = l.isbn
    WHERE p.documento = p_documento
    ORDER BY p.fecha_prestamo DESC;
$$;

REVOKE ALL ON FUNCTION
biblioteca.historial_lector(VARCHAR)
FROM PUBLIC;




-- =====================================================
-- 6. REPORTE DE LOS 20 LIBROS MAS PRESTADOS
-- =====================================================

CREATE OR REPLACE VIEW biblioteca.reporte_libros_prestados AS
SELECT
    l.isbn,
    l.titulo,
    l.autor,
    COUNT(p.id_prestamo) AS total_prestamos
FROM biblioteca.libro l
INNER JOIN biblioteca.prestamo p
    ON l.isbn = p.isbn
GROUP BY l.isbn, l.titulo, l.autor
ORDER BY total_prestamos DESC, l.isbn
LIMIT 20;



-- =====================================================
-- 7. REPORTE DE LECTORES CON MAS PRESTAMOS COMPLETADOS
-- =====================================================

CREATE OR REPLACE VIEW biblioteca.reporte_lectores_destacados AS
WITH conteo AS (
    SELECT
        l.documento,
        l.nombres,
        l.apellidos,
        COUNT(p.id_prestamo) AS prestamos_completados
    FROM biblioteca.lector l
    INNER JOIN biblioteca.prestamo p
        ON l.documento = p.documento
    WHERE p.fecha_devolucion IS NOT NULL
    GROUP BY l.documento, l.nombres, l.apellidos
)
SELECT *
FROM conteo
WHERE prestamos_completados = (
    SELECT MAX(prestamos_completados)
    FROM conteo
);




-- =====================================================
-- 8. REPORTE DE LECTORES EN MORA
-- =====================================================

CREATE OR REPLACE VIEW biblioteca.reporte_lectores_mora AS
SELECT
    l.documento,
    l.nombres,
    l.apellidos,
    p.id_prestamo,
    b.titulo,
    p.fecha_prestamo,
    p.fecha_limite,
    CURRENT_DATE - p.fecha_limite AS dias_mora
FROM biblioteca.lector l
INNER JOIN biblioteca.prestamo p
    ON l.documento = p.documento
INNER JOIN biblioteca.libro b
    ON p.isbn = b.isbn
WHERE p.fecha_devolucion IS NULL
  AND p.fecha_limite < CURRENT_DATE
ORDER BY dias_mora DESC;



-- =====================================================
-- 9. REPORTE DE NOTIFICACIONES DE MORA
-- =====================================================

CREATE OR REPLACE VIEW biblioteca.reporte_notificaciones_mora AS
SELECT
    l.documento,
    l.nombres,
    l.apellidos,
    l.correo,
    l.telefono,
    COUNT(p.id_prestamo) AS prestamos_en_mora
FROM biblioteca.lector l
INNER JOIN biblioteca.prestamo p
    ON l.documento = p.documento
WHERE p.fecha_devolucion IS NULL
  AND p.fecha_limite < CURRENT_DATE
GROUP BY
    l.documento,
    l.nombres,
    l.apellidos,
    l.correo,
    l.telefono;


-- =====================================================
-- 10. GESTION DE CUENTAS DE BIBLIOTECARIOS
-- =====================================================

CREATE OR REPLACE VIEW biblioteca.cuentas_bibliotecarios AS
SELECT
    id_usuario,
    id_rol,
    correo,
    contrasena,
    nombre,
    telefono,
    activo
FROM biblioteca.usuario
WHERE id_rol = (
    SELECT id_rol
    FROM biblioteca.rol
    WHERE tipo_rol = 'bibliotecario'
)
WITH CASCADED CHECK OPTION;

REVOKE ALL ON biblioteca.cuentas_bibliotecarios
FROM PUBLIC;


-- =====================================================
-- 11. GESTION DE CUENTAS DE LECTORES
-- =====================================================

CREATE OR REPLACE VIEW biblioteca.cuentas_lectores AS
SELECT
    id_usuario,
    id_rol,
    correo,
    contrasena,
    nombre,
    telefono,
    activo,
    documento
FROM biblioteca.usuario
WHERE id_rol = (
    SELECT id_rol
    FROM biblioteca.rol
    WHERE tipo_rol = 'lector'
)
AND documento IS NOT NULL
WITH CASCADED CHECK OPTION;

REVOKE ALL ON biblioteca.cuentas_lectores
FROM PUBLIC;



-- =====================================================
-- 12. VISTA PARA AUTENTICACION
-- =====================================================

CREATE OR REPLACE VIEW biblioteca.usuario_login AS
SELECT
    u.id_usuario,
    u.correo,
    u.contrasena,
    u.nombre,
    u.activo,
    u.documento,
    r.tipo_rol
FROM biblioteca.usuario u
INNER JOIN biblioteca.rol r
    ON u.id_rol = r.id_rol;

REVOKE ALL ON biblioteca.usuario_login
FROM PUBLIC;



-- =====================================================
-- 13. PROTECCION DEL PROCEDIMIENTO DE PRESTAMOS
-- =====================================================

ALTER PROCEDURE biblioteca.registrar_prestamo(
    VARCHAR, VARCHAR, INTEGER
)
SECURITY DEFINER;

ALTER PROCEDURE biblioteca.registrar_prestamo(
    VARCHAR, VARCHAR, INTEGER
)
SET search_path TO pg_catalog, biblioteca, pg_temp;

REVOKE ALL ON PROCEDURE
biblioteca.registrar_prestamo(
    VARCHAR, VARCHAR, INTEGER
)
FROM PUBLIC;

REVOKE ALL ON FUNCTION
biblioteca.validar_prestamo()
FROM PUBLIC;