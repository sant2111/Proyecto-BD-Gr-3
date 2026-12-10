SET search_path TO biblioteca;

-- Secuencia para generar identificadores de usuarios
CREATE SEQUENCE IF NOT EXISTS biblioteca.usuario_id_usuario_seq
AS INTEGER;

ALTER SEQUENCE biblioteca.usuario_id_usuario_seq
OWNED BY biblioteca.usuario.id_usuario;

-- Asignar un identificador automaticamente
ALTER TABLE biblioteca.usuario
ALTER COLUMN id_usuario
SET DEFAULT nextval(
    'biblioteca.usuario_id_usuario_seq'::regclass
);

-- Sincronizar la secuencia con los usuarios existentes
SELECT setval(
    'biblioteca.usuario_id_usuario_seq',
    GREATEST(
        COALESCE(
            (SELECT MAX(id_usuario) FROM biblioteca.usuario),
            0
        ) + 1,
        (SELECT last_value +
            CASE WHEN is_called THEN 1 ELSE 0 END
         FROM biblioteca.usuario_id_usuario_seq)
    ),
    FALSE
);

-- Permitir generar identificadores
GRANT USAGE ON SEQUENCE
biblioteca.usuario_id_usuario_seq
TO gr3_administrador, gr3_bibliotecario;

-- Impedir almacenar contrasenas en texto plano
ALTER TABLE biblioteca.usuario
DROP CONSTRAINT IF EXISTS usuario_contrasena_bcrypt_ck;

ALTER TABLE biblioteca.usuario
ADD CONSTRAINT usuario_contrasena_bcrypt_ck
CHECK (
    contrasena ~ '^\$2[aby]\$(0[4-9]|[12][0-9]|3[01])\$[./A-Za-z0-9]{53}$'
);