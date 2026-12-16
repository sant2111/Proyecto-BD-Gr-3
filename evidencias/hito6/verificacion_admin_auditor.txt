# Verificacion Hito 6: Administrador y Auditor

## 1. Gestion de cuentas de bibliotecarios (Administrador)
- Consulta inicial (GET /usuarios): 4 cuentas registradas.
- Registro de cuenta (POST /usuarios): usuario #8 (laura.martinez.708@biblioteca.com) creado con estado activo = True.
- Actualizacion de datos (PUT /usuarios/8): nombre actualizado a Laura Martinez Perez y telefono 3154829105.
- Desactivacion de cuenta (DELETE /usuarios/8): estado actualizado a activo = False.
- Intento de inicio de sesion con cuenta desactivada (POST /auth/login): rechazado con HTTP 401.

## 2. Consulta de reportes (Auditor)
- Libros mas prestados (GET /reportes/libros-prestados): 1 registros devueltos.
- Lectores destacados (GET /reportes/lectores-destacados): 1 registros devueltos.
- Prestamos en mora (GET /reportes/lectores-mora): 1 registros devueltos.
- Notificaciones de mora (GET /reportes/notificaciones-mora): 1 registros devueltos.

## 3. Control de permisos por rol
- Auditor intentando consultar cuentas (GET /usuarios): denegado (HTTP 403).
- Auditor intentando registrar un libro (POST /libros): denegado (HTTP 403).
- Administrador intentando consultar prestamos (GET /prestamos): denegado (HTTP 403).

## 4. Verificacion directa en PostgreSQL
```sql
SET
 total_top_libros 
------------------
                1
(1 row)

 total_mora 
------------
          1
(1 row)

RESET
SET
 id_usuario |              correo               |         nombre          | activo 
------------+-----------------------------------+-------------------------+--------
          2 | bibliotecario@biblioteca.com      | Bibliotecario de prueba | t
          5 | carlos@biblioteca.com             | Carlos Ruiz             | f
          6 | fabiana@biblioteca.com            | Fabiana                 | f
          7 | laura.martinez.950@biblioteca.com | Laura Martinez Perez    | f
          8 | laura.martinez.708@biblioteca.com | Laura Martinez Perez    | f
(5 rows)

RESET
```
