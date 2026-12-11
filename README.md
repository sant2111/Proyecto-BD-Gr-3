# Sistema de Gestión de Biblioteca — Proyecto Integrador

**Curso 750006C Bases de Datos · Universidad del Valle · Grupo 3**

Sistema de gestión de catálogo, lectores, ejemplares, préstamos, devoluciones y reportes. Hito 5: seguridad de PostgreSQL y API REST.

## Requisitos

- Docker y Docker Compose.
- Git (para clonar el repositorio).
- PowerShell para los comandos de configuración de Windows.

No se requiere instalar Node.js ni PostgreSQL directamente en el equipo.

## Instalación desde cero

```powershell
git clone https://github.com/sant2111/Proyecto-BD-Gr-3.git
cd Proyecto-BD-Gr-3
```

Crear la configuración local una sola vez. El siguiente bloque genera cinco contraseñas independientes y una clave JWT sin mostrarlas. No ejecutarlo sobre una instalación existente: cambiar el archivo no cambia automáticamente las contraseñas de una base ya inicializada.

```powershell
if (Test-Path ./node/proyecto/.env) {
    throw 'Ya existe .env. Conserve la configuración existente.'
}
$contenido = Get-Content ./node/proyecto/.env.example -Raw
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
foreach ($variable in @('DB_PASSWORD_LECTOR','DB_PASSWORD_BIBLIOTECARIO','DB_PASSWORD_ADMINISTRADOR','DB_PASSWORD_AUDITOR','DB_PASSWORD_LOGIN','JWT_SECRET')) {
    $bytes = New-Object byte[] 32
    $rng.GetBytes($bytes)
    $clave = [BitConverter]::ToString($bytes).Replace('-','').ToLowerInvariant()
    $contenido = $contenido -replace "(?m)^${variable}=.*$", "${variable}=$clave"
}
$rng.Dispose()
[IO.File]::WriteAllText((Join-Path (Get-Location).Path 'node/proyecto/.env'), $contenido, [System.Text.UTF8Encoding]::new($false))
```

Iniciar los servicios:

```powershell
docker compose up -d --build
docker compose ps
docker compose logs api
```

En un volumen vacío PostgreSQL ejecuta los archivos de `postgres/init/` en orden. La API comprueba sus cinco conexiones antes de iniciar. Los volúmenes existentes conservan sus datos y no vuelven a ejecutar automáticamente los scripts de inicialización.

## Acceso a los servicios

| Servicio | Dirección local |
|---|---|
| API REST | http://localhost:3001 |
| Documentación Scalar | http://localhost:3001/docs |
| OpenAPI JSON | http://localhost:3001/openapi.json |
| pgAdmin | http://localhost:5051 |
| PostgreSQL | localhost:5433 |

pgAdmin: `admin@admin.com`, contraseña `admin`. Servidor PostgreSQL: host `postgres` desde pgAdmin, puerto `5432`, base `curso`, usuario `curso`, contraseña `curso`. Estas credenciales administrativas son exclusivamente para el entorno académico local.

## Cuentas de demostración

| Perfil | Correo | Contraseña de demostración |
|---|---|---|
| Lector | lector@biblioteca.com | Biblioteca123 |
| Bibliotecario | bibliotecario@biblioteca.com | Biblioteca123 |
| Administrador | administrador@biblioteca.com | Biblioteca123 |
| Auditor | auditor@biblioteca.com | Biblioteca123 |

Las cuentas se crean en la inicialización de una base vacía. Sus contraseñas se almacenan mediante bcrypt con costo 12. Los datos iniciales incluyen dos lectores, tres libros, ocho ejemplares y ningún préstamo.

## Arquitectura y seguridad

```text
Cliente HTTP / Scalar -> API Express -> PostgreSQL
                         JWT y autorización -> pool según perfil
```

| Rol PostgreSQL | Permisos principales |
|---|---|
| gr3_lector | Consultar catálogo y ejecutar función de historial |
| gr3_bibliotecario | Gestionar libros, ejemplares, lectores, cuentas de lectores, préstamos, devoluciones y carga CSV |
| gr3_administrador | Gestionar cuentas de bibliotecarios |
| gr3_auditor | Consultar las cuatro vistas de reportes |
| gr3_login | Consultar la vista de autenticación |

Los roles no son superusuarios ni pueden crear bases o roles. Las conexiones usan credenciales independientes almacenadas con SCRAM-SHA-256. La API emplea consultas parametrizadas, bcrypt, JWT y comprobación de cuenta activa. El historial del lector se limita al documento de la identidad autenticada en la API; la función SQL recibe un documento como parámetro, por lo que las credenciales del pool no deben entregarse al cliente.

Consultar [matriz de permisos](docs/matriz-permisos-hito5.md).

## Uso de la API

Abrir Scalar en http://localhost:3001/docs. Ejecutar `POST /auth/login` con correo y contraseña de demostración, copiar el token y usarlo como Bearer token en las operaciones protegidas.

Ejemplo en PowerShell:

```powershell
$sesion = Invoke-RestMethod -Method Post -Uri http://localhost:3001/auth/login -ContentType 'application/json' -Body (@{correo='lector@biblioteca.com';contrasena='Biblioteca123'} | ConvertTo-Json)
$headers = @{Authorization="Bearer $($sesion.token)"}
Invoke-RestMethod -Uri http://localhost:3001/libros -Headers $headers
Invoke-RestMethod -Uri http://localhost:3001/prestamos/historial -Headers $headers
```

| Método | Ruta | Perfil |
|---|---|---|
| POST | /auth/login | Público |
| GET | /libros, /libros/:isbn | Lector, bibliotecario |
| POST | /libros | Bibliotecario |
| PUT, DELETE | /libros/:isbn | Bibliotecario |
| GET | /ejemplares/:isbn | Bibliotecario |
| POST | /ejemplares | Bibliotecario |
| PUT, DELETE | /ejemplares/:isbn/:id | Bibliotecario |
| GET, POST | /lectores | Bibliotecario |
| GET, PUT, DELETE | /lectores/:documento | Bibliotecario |
| GET, POST | /usuarios | Administrador, bibliotecario (cuentas de su ámbito) |
| GET, PUT, DELETE | /usuarios/:id | Administrador, bibliotecario (cuentas de su ámbito) |
| GET | /prestamos/historial | Lector |
| GET | /prestamos, /prestamos/:id | Bibliotecario |
| POST | /prestamos | Bibliotecario |
| PATCH | /prestamos/:id/devolucion | Bibliotecario |
| GET | /reportes/libros-prestados | Auditor |
| GET | /reportes/lectores-destacados | Auditor |
| GET | /reportes/lectores-mora | Auditor |
| GET | /reportes/notificaciones-mora | Auditor |

La eliminación de cuentas de usuario corresponde a una desactivación lógica. Los parámetros y cuerpos de las 29 operaciones están documentados en OpenAPI. Se verificaron respuestas 401, 403, 404, 409 y 422 en los casos correspondientes.

## Carga de datos CSV

Ejecutar como bibliotecario desde PowerShell:

```powershell
docker exec postgres_biblioteca sh -c 'export PGPASSWORD="$DB_PASSWORD_BIBLIOTECARIO"; psql -h 127.0.0.1 -U gr3_bibliotecario -d curso -v archivo=/scripts/datos/libros_semilla.csv -f /scripts/carga-libros.sql < /scripts/datos/libros_semilla.csv'
docker exec postgres_biblioteca sh -c 'export PGPASSWORD="$DB_PASSWORD_BIBLIOTECARIO"; psql -h 127.0.0.1 -U gr3_bibliotecario -d curso -v archivo=/scripts/datos/lectores_semilla.csv -f /scripts/carga-lectores.sql < /scripts/datos/lectores_semilla.csv'
```

Para probar archivos con errores, sustituir ambos nombres del CSV en cada comando por `libros_semilla_con_errores.csv` o `lectores_semilla_con_errores.csv`, respectivamente. Se recomienda hacerlo en el entorno de prueba. Los scripts registran rechazos y omiten registros existentes. Están diseñados para los archivos semilla del curso; no implementan un analizador CSV general para campos con comas entrecomilladas.

## Lógica en la base de datos

| Objeto | Regla |
|---|---|
| registrar_prestamo | Valida lector y ejemplar, disponibilidad y plazo de 14 días |
| validar_prestamo | Bloquea la fila del lector y verifica mora y máximo de tres préstamos abiertos |
| validar_prestamo_antes_insertar | Aplica las reglas antes de insertar préstamos |
| registrar_devolucion | Registra la devolución de un préstamo abierto |
| historial_lector | Consulta el historial por documento |
| libro_disponibilidad | Calcula ejemplares totales, prestados y disponibles |
| prestamo_con_estado | Calcula estado activo, devuelto o en mora |

## Entorno independiente de prueba

```powershell
docker compose -p biblioteca-gr3-prueba -f docker-compose.prueba.yml up -d --build
docker compose -p biblioteca-gr3-prueba -f docker-compose.prueba.yml ps
```

API: http://localhost:3002/docs; pgAdmin: http://localhost:5052; PostgreSQL: localhost:5434. Usa volúmenes independientes y comparte la configuración local `.env`. La instalación limpia fue comprobada con los cuatro perfiles de demostración. Para repetir la carga CSV en este entorno, cambiar el nombre del contenedor a `postgres_biblioteca_prueba`.

## Verificación del Hito 4

Crear una base independiente (una sola vez) para las pruebas históricas:

```powershell
docker compose exec postgres psql -U curso -d curso -c "CREATE DATABASE biblioteca_hito4_prueba;"
docker compose exec postgres psql -U curso -d biblioteca_hito4_prueba -v ON_ERROR_STOP=1 -f /docker-entrypoint-initdb.d/01_esquema.sql
docker compose exec postgres psql -U curso -d biblioteca_hito4_prueba -v ON_ERROR_STOP=1 -f /docker-entrypoint-initdb.d/02_programacion.sql
docker exec postgres_biblioteca sh -c 'psql -U curso -d biblioteca_hito4_prueba -v archivo=/scripts/datos/lectores_semilla.csv -f /scripts/carga-lectores.sql < /scripts/datos/lectores_semilla.csv'
docker exec postgres_biblioteca sh -c 'psql -U curso -d biblioteca_hito4_prueba -v archivo=/scripts/datos/libros_semilla.csv -f /scripts/carga-libros.sql < /scripts/datos/libros_semilla.csv'
docker compose exec postgres psql -U curso -d biblioteca_hito4_prueba -P pager=off -v ON_ERROR_STOP=1 -f /scripts/pruebas-programacion.sql
```

Las pruebas históricas aprobaron el préstamo válido, plazo de 14 días y rechazo de ejemplar ocupado, lector en mora, cuarto préstamo abierto, lector inexistente y ejemplar inexistente. Se verificaron 20 lectores, 32 libros y 94 ejemplares. No ejecutar el script de pruebas de programación sobre la base principal. Si se interrumpe, comprobar que el trigger quede habilitado.

- [Resultados Hito 4](evidencias/10_verificacion_hito4.txt)
- [Procedimiento y función](evidencias/hito4/01_procedimiento_funcion.png)
- [Pruebas funcionales](evidencias/hito4/02_verificacion_pruebas.png)
- [Trigger habilitado](evidencias/hito4/03_trigger_habilitado.png)

## Evidencias Hito 5

| Evidencia | Archivo |
|---|---|
| Permisos positivos y negativos | [11](evidencias/11_pruebas_roles.txt) |
| Conexiones API | [12](evidencias/12_conexiones_api.txt) |
| Especificación OpenAPI | [13](evidencias/13_openapi.json) |
| Docker Compose | [18](evidencias/18_docker_compose.txt), [19](evidencias/19_conexiones_compose.txt) |
| Instalación limpia | [20](evidencias/20_instalacion_limpia.txt), [21](evidencias/21_inicializacion_postgres.txt), [22](evidencias/22_api_instalacion_limpia.txt) |
| Carga CSV y rechazos | [23](evidencias/23_rechazos_csv.txt), [24](evidencias/24_resultados_carga_csv.txt), [25](evidencias/25_privilegios_bibliotecario.txt) |
| Roles y bcrypt | [26](evidencias/26_seguridad_roles.txt), [27](evidencias/27_verificacion_bcrypt.txt) |
| Conexiones tras rotación | [28](evidencias/28_conexiones_seguras.txt), [29](evidencias/29_conexiones_seguras_prueba.txt), [30](evidencias/30_seguridad_conexiones.txt) |

La carga en el entorno de prueba produjo 35 libros, 102 ejemplares, 20 lectores y 12 rechazos. Se verificaron cinco conexiones por entorno tras la rotación de credenciales.

## Estructura

```text
Proyecto-BD-Gr-3/
  docker-compose.yml
  docker-compose.prueba.yml
  pgadmin/servers.json
  postgres/
    init/
      01_esquema.sql
      02_programacion.sql
      03_seguridad.sql
      04_roles.sql
      05_cuentas.sql
      06_contrasenas.sh
      07_datos_prueba.sql
    scripts/
      carga-libros.sql
      carga-lectores.sql
      pruebas-programacion.sql
      pruebas-roles.sql
      datos/
  node/proyecto/
    app.js
    db.js
    openapi.js
    package.json
    Dockerfile
    .env.example
    middleware/
    routes/
  docs/
  evidencias/
```

## Detener los servicios

```powershell
docker compose stop
```

También se puede usar `docker compose down` para retirar los contenedores conservando los volúmenes. No usar `down -v` si se quieren conservar los datos. No volver a ejecutar `04_roles.sql` sobre una instalación activa sin planificar la restauración de permisos y credenciales.

## Alcance y limitaciones

Scalar es la documentación interactiva de la API, no la interfaz gráfica final de la biblioteca. El cliente final debe consumir exclusivamente la API. La configuración actual es académica y local; para producción se requieren, entre otras medidas, HTTPS, credenciales administrativas propias y gestión de secretos. No publicar `.env`, respaldos, tokens JWT ni hashes completos en GitHub.
