# Sistema de Gestión de Biblioteca — Proyecto Integrador

**Curso 750006C Bases de Datos · Universidad del Valle · Grupo 3**

Sistema de gestión de libros, ejemplares, lectores, préstamos, devoluciones y reportes. Hito 6: seguridad, API REST, interfaz gráfica por perfiles y verificación final.

## Arquitectura

Navegador → API REST (Node.js y Express) → PostgreSQL 16. La interfaz HTML, CSS y JavaScript consume exclusivamente la API. pgAdmin permite la administración independiente de la base de datos.

## Instalación

Requisitos: Git, Docker y Docker Compose. No es necesario instalar Node.js ni PostgreSQL localmente.

```bash
git clone https://github.com/sant2111/Proyecto-BD-Gr-3.git
cd Proyecto-BD-Gr-3
```

En PowerShell, generar un archivo de configuración local para una instalación nueva:

```powershell
$claves = @('DB_PASSWORD_LECTOR','DB_PASSWORD_BIBLIOTECARIO','DB_PASSWORD_ADMINISTRADOR','DB_PASSWORD_AUDITOR','DB_PASSWORD_LOGIN','JWT_SECRET')
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$contenido = Get-Content node/proyecto/.env.example
foreach ($clave in $claves) {
    $bytes = New-Object byte[] 32
    $rng.GetBytes($bytes)
    $valor = [BitConverter]::ToString($bytes).Replace('-','').ToLowerInvariant()
    $contenido = $contenido -replace "^$clave=.*$", "$clave=$valor"
}
if (-not (Test-Path node/proyecto/.env)) {
    $contenido | Set-Content node/proyecto/.env -Encoding ASCII
}
$rng.Dispose()
```

No publicar `.env`. En instalaciones existentes conservar las contraseñas correspondientes a los roles de la base de datos; generar nuevas claves no modifica automáticamente los roles de un volumen existente.

```bash
docker compose up -d --build
docker compose ps
docker compose logs api
```

Los scripts de `postgres/init/` se ejecutan automáticamente al inicializar un volumen vacío. No eliminar un volumen que contenga datos importantes.

| Servicio | Acceso |
| --- | --- |
| Aplicación | http://localhost:3001/biblioteca/ |
| API | http://localhost:3001/ |
| Scalar | http://localhost:3001/docs |
| OpenAPI JSON | http://localhost:3001/openapi.json |
| pgAdmin | http://localhost:5051 |
| PostgreSQL | localhost:5433 |

pgAdmin: `admin@admin.com`, contraseña `admin`. Servidor interno `postgres`, puerto 5432, base y usuario `curso`, contraseña `curso`. Estas credenciales son únicamente para el entorno académico local; no utilizar en producción.

## Perfiles de demostración

Contraseña inicial de las cuatro cuentas: `Biblioteca123`.

| Perfil | Correo | Funciones |
| --- | --- | --- |
| Lector | lector@biblioteca.com | Catálogo, disponibilidad e historial propio |
| Bibliotecario | bibliotecario@biblioteca.com | Libros, ejemplares, lectores, cuentas de lectores, préstamos y devoluciones |
| Administrador | administrador@biblioteca.com | Crear, editar y desactivar cuentas de bibliotecarios |
| Auditor | auditor@biblioteca.com | Libros más prestados, lectores destacados, mora y lista de notificaciones |

Las notificaciones son una simulación de interfaz; no se envían mensajes reales.

## Seguridad y API REST

La autenticación utiliza bcrypt para las contraseñas y JWT para las sesiones. La API valida la identidad, el estado de la cuenta y el perfil antes de acceder a las operaciones protegidas. Se utilizan conexiones separadas para los roles `gr3_lector`, `gr3_bibliotecario`, `gr3_administrador`, `gr3_auditor` y `gr3_login`, con permisos limitados según su función. El historial propio se restringe mediante la identidad autenticada en la API; las credenciales de PostgreSQL no se entregan al navegador.

Consultar la [matriz de permisos](docs/matriz-permisos-hito5.md) y la documentación interactiva de Scalar para conocer las rutas, parámetros, cuerpos JSON, autenticación Bearer y respuestas. La API incluye operaciones de autenticación, libros, ejemplares, lectores, usuarios, préstamos, devoluciones y reportes. Se contemplan respuestas de error 401, 403, 404, 409 y 422 según la operación.

## Carga de datos CSV

Los scripts de carga se ejecutan con el rol bibliotecario. Los datos de demostración iniciales se crean automáticamente; la carga adicional es opcional.

```bash
docker compose exec postgres sh -c 'export PGPASSWORD="$DB_PASSWORD_BIBLIOTECARIO"; psql -h 127.0.0.1 -U gr3_bibliotecario -d curso -v ON_ERROR_STOP=1 -v archivo=/scripts/datos/libros_semilla.csv -f /scripts/carga-libros.sql < /scripts/datos/libros_semilla.csv'
docker compose exec postgres sh -c 'export PGPASSWORD="$DB_PASSWORD_BIBLIOTECARIO"; psql -h 127.0.0.1 -U gr3_bibliotecario -d curso -v ON_ERROR_STOP=1 -v archivo=/scripts/datos/lectores_semilla.csv -f /scripts/carga-lectores.sql < /scripts/datos/lectores_semilla.csv'
```

Los registros inválidos se almacenan en `biblioteca.rechazo_carga`. Los scripts están diseñados para el formato de los archivos semilla del proyecto, no para cualquier variante de CSV.

## Reglas de negocio

- `registrar_prestamo`: verifica lector y ejemplar, disponibilidad y plazo de 14 días.
- `validar_prestamo`: función del trigger que bloquea nuevos préstamos a lectores en mora o con tres préstamos abiertos.
- `validar_prestamo_antes_insertar`: trigger que aplica las restricciones incluso ante inserciones directas.
- `registrar_devolucion`: registra la devolución de un préstamo abierto.
- `libro_disponibilidad`: consulta ejemplares totales, prestados y disponibles, incluyendo el año de publicación.

## Estructura del repositorio

```text
Proyecto-BD-Gr-3/
  docker-compose.yml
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
    scripts/       # Cargas CSV y pruebas SQL
  node/proyecto/
    app.js         # Servidor Express
    db.js          # Conexiones por rol
    openapi.js     # Documentación API
    middleware/    # Autenticación y autorización
    routes/        # Operaciones REST
    public/        # Interfaz gráfica
    .env.example   # Plantilla de configuración
  docs/
  evidencias/
```

## Verificación

Para verificar la aplicación, iniciar sesión con cada perfil y comprobar sus funciones y restricciones. Registrar un préstamo desde el bibliotecario, consultar el historial del lector, registrar una devolución y revisar los reportes del auditor. Comprobar también la creación, edición y desactivación de bibliotecarios desde el administrador.

Las pruebas SQL de permisos están en `postgres/scripts/pruebas-roles.sql`. Ejecutarlas en un entorno independiente con datos de prueba compatibles con sus fixtures. No ejecutar scripts de reinicio de datos sobre una base de uso habitual.

### Documentación y evidencias

- [Definición del proyecto](docs/definicion-proyecto-final.md)
- [Verificación Hito 2](docs/verificacion-hito2.md)
- [Normalización Hito 3](docs/normalizacion-hito3.pdf)
- [Verificación Hito 4](evidencias/10_verificacion_hito4.txt)
- [Capturas Hito 4](evidencias/hito4/)
- [Matriz de permisos Hito 5](docs/matriz-permisos-hito5.md)
- [Verificación Hito 6](docs/verificacion-hito6-admin-auditor.md)
- [Presentación final](Sustentacion%20Proyecto%20Biblioteca%20Grupo3.pptx)
- [Directorio de evidencias](evidencias/)

En el Hito 4 se verificaron los préstamos válidos, el plazo de 14 días, el rechazo de ejemplares ocupados, lectores en mora, cuarto préstamo abierto y referencias inexistentes. La prueba histórica se realizó en `biblioteca_hito4_prueba`, con 20 lectores, 32 libros y 94 ejemplares. El script `pruebas-programacion.sql` reinicia préstamos y está restringido a esa base de pruebas.

## Detener el entorno

```bash
docker compose stop
# O retirar los contenedores conservando los volúmenes:
docker compose down
```

No usar `docker compose down -v` si se desean conservar los datos.


