#!/bin/sh

set -eu

psql -v ON_ERROR_STOP=1 \
    --username "$POSTGRES_USER" \
    --dbname "$POSTGRES_DB" \
    -v clave_lector="${DB_PASSWORD_LECTOR:?}" \
    -v clave_bibliotecario="${DB_PASSWORD_BIBLIOTECARIO:?}" \
    -v clave_administrador="${DB_PASSWORD_ADMINISTRADOR:?}" \
    -v clave_auditor="${DB_PASSWORD_AUDITOR:?}" \
    -v clave_login="${DB_PASSWORD_LOGIN:?}" <<'SQL'

ALTER ROLE gr3_lector
PASSWORD :'clave_lector';

ALTER ROLE gr3_bibliotecario
PASSWORD :'clave_bibliotecario';

ALTER ROLE gr3_administrador
PASSWORD :'clave_administrador';

ALTER ROLE gr3_auditor
PASSWORD :'clave_auditor';

ALTER ROLE gr3_login
PASSWORD :'clave_login';

SQL

echo "Contraseñas de los roles configuradas correctamente."