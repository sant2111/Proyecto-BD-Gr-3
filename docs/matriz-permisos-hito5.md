
# Matriz de permisos - Hito 5

## Proyecto: Sistema de gestión de biblioteca
## Grupo 3

### 1. Objetivo

Implementar la seguridad de la base de datos mediante roles de
PostgreSQL, aplicando el principio de mínimo privilegio.

Cada perfil tendrá únicamente los permisos necesarios para
realizar las operaciones correspondientes a sus funciones.

### 2. Roles de PostgreSQL

| Rol | Descripción |
|---|---|
| gr3_lector | Consulta del catálogo e historial propio. |
| gr3_bibliotecario | Gestión de libros, lectores y préstamos. |
| gr3_administrador | Gestión de cuentas de bibliotecarios. |
| gr3_auditor | Consulta de reportes del sistema. |
| gr3_login | Rol técnico para la autenticación. |

### 3. Matriz de permisos

| Recurso | Lector | Bibliotecario | Administrador | Auditor | Login |
|---|---|---|---|---|---|
| libro | - | CRUD | - | - | - |
| ejemplar | - | CRUD | - | - | - |
| lector | - | CRUD | - | - | - |
| prestamo | - | SELECT | - | - | - |
| usuario | - | Restringido a lectores | Restringido a bibliotecarios | - | SELECT limitado |
| rol | - | - | SELECT | - | SELECT |
| rechazo_carga | - | SELECT, INSERT | - | - | - |
| stg_linea | - | Carga CSV | - | - | - |
| stg_libro | - | Carga CSV | - | - | - |
| stg_lector | - | Carga CSV | - | - | - |
| libro_disponibilidad | SELECT | SELECT | - | - | - |
| prestamo_con_estado | - | SELECT | - | - | - |
| Historial propio | EXECUTE | - | - | - | - |
| registrar_prestamo | - | EXECUTE | - | - | - |
| registrar_devolucion | - | EXECUTE | - | - | - |
| Reporte de libros más prestados | - | - | - | SELECT | - |
| Reporte de lectores con más préstamos completados | - | - | - | SELECT | - |
| Reporte de lectores en mora | - | - | - | SELECT | - |
| Reporte de notificaciones de mora | - | - | - | SELECT | - |

### 4. Convenciones

- SELECT: consultar registros.
- INSERT: insertar registros.
- UPDATE: actualizar registros.
- DELETE: eliminar registros.
- EXECUTE: ejecutar funciones o procedimientos.
- CRUD: crear, consultar, actualizar y eliminar.
- Restringido: acceso mediante operaciones controladas.
- Carga CSV: permisos necesarios para la importación de datos.
- Guion (-): no tiene permisos sobre el recurso.

### 5. Medidas de seguridad

- Aplicar el principio de mínimo privilegio.
- Utilizar GRANT y REVOKE para controlar los permisos.
- Evitar conexiones de la API mediante el usuario superusuario curso.
- Almacenar las contraseñas mediante hash bcrypt.
- Restringir el acceso a los hashes de las contraseñas.
- Permitir que cada lector consulte únicamente su propio historial.
- Restringir los reportes al perfil auditor.
- Controlar el acceso a las cuentas según el perfil autorizado.
- Limitar el acceso a las secuencias según las operaciones permitidas.
- Realizar pruebas de operaciones permitidas y denegadas.
- Establecer toda comunicación entre la interfaz y PostgreSQL
  mediante la API REST.

### 6. Justificación

La separación de roles permite proteger la información del sistema
y evitar que los usuarios realicen operaciones que no corresponden
a sus responsabilidades.

El bibliotecario se encarga de las operaciones de la biblioteca,
el administrador gestiona las cuentas autorizadas, el auditor
consulta los reportes y el lector accede a su información personal.

El rol técnico de login se utiliza exclusivamente para verificar
las credenciales de acceso al sistema.
