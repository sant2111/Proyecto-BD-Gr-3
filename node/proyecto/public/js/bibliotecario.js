function gestionarTabla(config) {
    contenido.replaceChildren();

    const titulo = document.createElement("h1");
    titulo.textContent = config.titulo;
    contenido.appendChild(titulo);

    const mensaje = document.createElement("p");
    const formularioContenedor = document.createElement("div");
    const tarjetaTabla = document.createElement("section");
    tarjetaTabla.className = "tabla-card";
    const tablaContenedor = document.createElement("div");
    tablaContenedor.className = "tabla-scroll";
    tarjetaTabla.appendChild(tablaContenedor);

    contenido.append(mensaje, formularioContenedor, tarjetaTabla);

    function mostrarMensaje(texto) {
        mensaje.textContent = texto;
    }

    function abrirFormulario(item = null) {
        const campos = item ? config.camposEditar : config.camposCrear;
        if (!campos) return;

        formularioContenedor.replaceChildren();
        const formulario = document.createElement("form");

        campos.forEach(campo => {
            const etiqueta = document.createElement("label");
            etiqueta.textContent = campo.etiqueta + " ";

            const input = document.createElement("input");
            input.name = campo.nombre;
            input.type = campo.tipo || "text";
            input.required = Boolean(campo.requerido);
            if (campo.maxLength !== undefined) {
            input.maxLength = campo.maxLength;
             }
            input.min = campo.min ?? "";
            input.max = campo.max ?? "";
            input.pattern = campo.pattern || "";
            input.value = item?.[campo.nombre] ?? campo.valorInicial ?? "";

            if (campo.soloLectura) input.readOnly = true;

            etiqueta.appendChild(input);
            formulario.appendChild(etiqueta);
            formulario.appendChild(document.createElement("br"));
        });

        const guardar = document.createElement("button");
        guardar.type = "submit";
        guardar.textContent = item ? "Guardar cambios" : "Registrar";
        formulario.appendChild(guardar);

        const cancelar = document.createElement("button");
        cancelar.type = "button";
        cancelar.textContent = "Cancelar";
        cancelar.addEventListener("click", () => {
            formularioContenedor.replaceChildren();
        });
        formulario.appendChild(cancelar);

        formulario.addEventListener("submit", async evento => {
            evento.preventDefault();

            const datos = new FormData(formulario);
            const cuerpo = {};

            campos.forEach(campo => {
                const texto = String(datos.get(campo.nombre) ?? "");
                const valor = campo.tipo === "password" ? texto : texto.trim();

                if (campo.opcional && valor === "") return;

                cuerpo[campo.nombre] =
                    campo.tipo === "number" ? Number(valor) : valor;
            });

            try {
                const resultado = item
                    ? await config.actualizar(item, cuerpo)
                    : await config.crear(cuerpo);

                mostrarMensaje(resultado?.mensaje || "Guardado correctamente.");
                formularioContenedor.replaceChildren();
                await cargarDatos();
            } catch (error) {
                mostrarMensaje(error.message);
            }
        });

        formularioContenedor.appendChild(formulario);
    }

    if (config.camposCrear) {
        const botonNuevo = document.createElement("button");
        botonNuevo.type = "button";
        botonNuevo.className = "boton-nuevo-registro";
        botonNuevo.textContent = config.textoNuevo || "Nuevo";
        botonNuevo.addEventListener("click", () => abrirFormulario());
        contenido.insertBefore(botonNuevo, mensaje);
    }

    function dibujarTabla(filas) {
        tablaContenedor.replaceChildren();

        if (!filas.length) {
            tablaContenedor.textContent = config.vacio || "No hay registros.";
            return;
        }

        const tabla = document.createElement("table");
        tabla.className = "tabla-datos";
        const encabezado = tabla.createTHead().insertRow();

        config.columnas.forEach(columna => {
            const celda = document.createElement("th");
            celda.textContent = columna.titulo;
            encabezado.appendChild(celda);
        });

        if (config.actualizar || config.eliminar || config.accion) {
            const celda = document.createElement("th");
            celda.textContent = "Acciones";
            encabezado.appendChild(celda);
        }

        const cuerpo = tabla.createTBody();

        filas.forEach(fila => {
            const tr = cuerpo.insertRow();

            config.columnas.forEach(columna => {
                const celda = tr.insertCell();
                const valor = fila[columna.campo];

                celda.textContent = columna.formatear
                    ? columna.formatear(valor, fila)
                    : valor ?? "—";
            });

            if (config.actualizar || config.eliminar || config.accion) {
                const acciones = tr.insertCell();

                if (config.actualizar) {
                    const editar = document.createElement("button");
                    editar.type = "button";
                    editar.className = "boton-accion";
                    editar.textContent = "Editar";
                    editar.addEventListener("click", () => abrirFormulario(fila));
                    acciones.appendChild(editar);
                }

                if (config.eliminar) {
                    const eliminar = document.createElement("button");
                    eliminar.type = "button";
                    eliminar.className = "boton-accion boton-peligro";
                    eliminar.textContent = config.textoEliminar || "Eliminar";
                    eliminar.addEventListener("click", async () => {
                        if (!window.confirm("¿Confirmas esta acción?")) return;

                        try {
                            const resultado = await config.eliminar(fila);
                            mostrarMensaje(
                                resultado?.mensaje || "Acción realizada."
                            );
                            await cargarDatos();
                        } catch (error) {
                            mostrarMensaje(error.message);
                        }
                    });
                    acciones.appendChild(eliminar);
                }

                if (config.accion) {
                    config.accion(fila, acciones, cargarDatos, mostrarMensaje);
                }
            }
        });

        tablaContenedor.appendChild(tabla);
    }

    async function cargarDatos() {
        tablaContenedor.textContent = "Cargando...";

        try {
            const filas = await config.cargar();
            dibujarTabla(filas);
        } catch (error) {
            tablaContenedor.textContent = "Error: " + error.message;
        }
    }

    cargarDatos();
}

function gestionarLibros() {
    gestionarTabla({
        titulo: "Gestión de libros",
        textoNuevo: "Registrar libro",
        cargar: () => peticionAPI("/libros/"),
        columnas: [
            { campo: "isbn", titulo: "ISBN" },
            { campo: "titulo", titulo: "Título" },
            { campo: "autor", titulo: "Autor" },
            { campo: "categoria", titulo: "Categoría" },
            { campo: "ejemplares", titulo: "Ejemplares" },
            { campo: "disponibles", titulo: "Disponibles" }
        ],
        camposCrear: [
            { nombre: "isbn", etiqueta: "ISBN (13 dígitos)", requerido: true, pattern: "[0-9]{13}", maxLength: 13 },
            { nombre: "titulo", etiqueta: "Título", requerido: true, maxLength: 200 },
            { nombre: "autor", etiqueta: "Autor", requerido: true, maxLength: 120 },
            { nombre: "categoria", etiqueta: "Categoría", requerido: true, maxLength: 40 },
            { nombre: "anio_publicacion", etiqueta: "Año", tipo: "number", requerido: true, min: 1450, max: 2100 }
        ],
        camposEditar: [
            { nombre: "titulo", etiqueta: "Título", requerido: true, maxLength: 200 },
            { nombre: "autor", etiqueta: "Autor", requerido: true, maxLength: 120 },
            { nombre: "categoria", etiqueta: "Categoría", requerido: true, maxLength: 40 },
            { nombre: "anio_publicacion", etiqueta: "Año", tipo: "number", requerido: true, min: 1450, max: 2100 }
        ],
        crear: libro => peticionAPI("/libros/", "POST", libro),
        actualizar: (libro, datos) =>
            peticionAPI("/libros/" + encodeURIComponent(libro.isbn), "PUT", datos),
        eliminar: libro =>
            peticionAPI("/libros/" + encodeURIComponent(libro.isbn), "DELETE")
    });
}

function gestionarEjemplares() {
    gestionarTabla({
        titulo: "Gestión de ejemplares",
        textoNuevo: "Registrar ejemplar",
        cargar: async () => {
            const libros = await peticionAPI("/libros/");
            const listas = await Promise.all(
                libros.map(libro => peticionAPI(
                    "/ejemplares/" + encodeURIComponent(libro.isbn)
                ))
            );
            return listas.flat();
        },
        columnas: [
            { campo: "isbn", titulo: "ISBN" },
            { campo: "id_ejemplar", titulo: "N.º ejemplar" },
            { campo: "tipo", titulo: "Tipo" },
            {
                campo: "disponible",
                titulo: "Disponible",
                formatear: valor => valor ? "Sí" : "No"
            }
        ],
        camposCrear: [
            { nombre: "isbn", etiqueta: "ISBN (13 dígitos)", requerido: true, pattern: "[0-9]{13}", maxLength: 13 },
            { nombre: "id_ejemplar", etiqueta: "Número de ejemplar", tipo: "number", requerido: true, min: 1 },
            { nombre: "tipo", etiqueta: "Tipo", requerido: true, maxLength: 255 }
        ],
        camposEditar: [
            { nombre: "tipo", etiqueta: "Tipo", requerido: true, maxLength: 255 }
        ],
        crear: ejemplar => peticionAPI("/ejemplares/", "POST", ejemplar),
        actualizar: (ejemplar, datos) =>
            peticionAPI(
                `/ejemplares/${encodeURIComponent(ejemplar.isbn)}/${ejemplar.id_ejemplar}`,
                "PUT",
                datos
            ),
        eliminar: ejemplar =>
            peticionAPI(
                `/ejemplares/${encodeURIComponent(ejemplar.isbn)}/${ejemplar.id_ejemplar}`,
                "DELETE"
            )
    });
}

function gestionarLectores() {
    gestionarTabla({
        titulo: "Gestión de lectores",
        textoNuevo: "Registrar lector",
        cargar: () => peticionAPI("/lectores/"),
        columnas: [
            { campo: "documento", titulo: "Documento" },
            { campo: "nombres", titulo: "Nombres" },
            { campo: "apellidos", titulo: "Apellidos" },
            { campo: "correo", titulo: "Correo" },
            { campo: "telefono", titulo: "Teléfono" }
        ],
        camposCrear: [
            { nombre: "documento", etiqueta: "Documento", requerido: true, pattern: "[0-9]{6,15}", maxLength: 15 },
            { nombre: "nombres", etiqueta: "Nombres", requerido: true, maxLength: 100 },
            { nombre: "apellidos", etiqueta: "Apellidos", requerido: true, maxLength: 100 },
            { nombre: "correo", etiqueta: "Correo", tipo: "email", requerido: true, maxLength: 255 },
            { nombre: "telefono", etiqueta: "Teléfono", requerido: true, pattern: "[0-9]{7,15}", maxLength: 15 }
        ],
        camposEditar: [
            { nombre: "nombres", etiqueta: "Nombres", requerido: true, maxLength: 100 },
            { nombre: "apellidos", etiqueta: "Apellidos", requerido: true, maxLength: 100 },
            { nombre: "correo", etiqueta: "Correo", tipo: "email", requerido: true, maxLength: 255 },
            { nombre: "telefono", etiqueta: "Teléfono", requerido: true, pattern: "[0-9]{7,15}", maxLength: 15 }
        ],
        crear: lector => peticionAPI("/lectores/", "POST", lector),
        actualizar: (lector, datos) =>
            peticionAPI("/lectores/" + encodeURIComponent(lector.documento), "PUT", datos),
        eliminar: lector =>
            peticionAPI("/lectores/" + encodeURIComponent(lector.documento), "DELETE")
    });
}

function gestionarCuentasLectores() {
    gestionarTabla({
        titulo: "Cuentas de lectores",
        textoNuevo: "Crear cuenta",
        textoEliminar: "Desactivar",
        cargar: () => peticionAPI("/usuarios/"),
        columnas: [
            { campo: "id_usuario", titulo: "ID" },
            { campo: "documento", titulo: "Documento" },
            { campo: "nombre", titulo: "Nombre" },
            { campo: "correo", titulo: "Correo" },
            { campo: "telefono", titulo: "Teléfono" },
            {
                campo: "activo",
                titulo: "Estado",
                formatear: valor => valor ? "Activa" : "Inactiva"
            }
        ],
        camposCrear: [
            { nombre: "documento", etiqueta: "Documento del lector", requerido: true, pattern: "[0-9]{6,15}", maxLength: 15 },
            { nombre: "nombre", etiqueta: "Nombre", requerido: true, maxLength: 255 },
            { nombre: "correo", etiqueta: "Correo", tipo: "email", requerido: true, maxLength: 255 },
            { nombre: "telefono", etiqueta: "Teléfono", requerido: true, pattern: "[0-9]{7,15}", maxLength: 15 },
            { nombre: "contrasena", etiqueta: "Contraseña (mínimo 8 caracteres)", tipo: "password", requerido: true }
        ],
        camposEditar: [
            { nombre: "nombre", etiqueta: "Nombre", requerido: true, maxLength: 255 },
            { nombre: "correo", etiqueta: "Correo", tipo: "email", requerido: true, maxLength: 255 },
            { nombre: "telefono", etiqueta: "Teléfono", requerido: true, pattern: "[0-9]{7,15}", maxLength: 15 },
            { nombre: "contrasena", etiqueta: "Nueva contraseña (opcional)", tipo: "password", opcional: true }
        ],
        crear: cuenta => peticionAPI("/usuarios/", "POST", cuenta),
        actualizar: (cuenta, datos) =>
            peticionAPI("/usuarios/" + cuenta.id_usuario, "PUT", datos),
        eliminar: cuenta =>
            peticionAPI("/usuarios/" + cuenta.id_usuario, "DELETE")
    });
}

function gestionarPrestamos() {
    gestionarTabla({
        titulo: "Gestión de préstamos",
        textoNuevo: "Registrar préstamo",
        cargar: () => peticionAPI("/prestamos/"),
        columnas: [
            { campo: "id_prestamo", titulo: "N.º" },
            { campo: "documento", titulo: "Documento lector" },
            { campo: "isbn", titulo: "ISBN" },
            { campo: "id_ejemplar", titulo: "Ejemplar" },
            { campo: "fecha_prestamo", titulo: "Fecha préstamo" },
            { campo: "fecha_limite", titulo: "Fecha límite" },
            {
                campo: "estado",
                titulo: "Estado",
                formatear: (valor, fila) =>
                    fila.fecha_devolucion ? "Devuelto" : valor
            }
        ],
        camposCrear: [
            { nombre: "documento", etiqueta: "Documento del lector", requerido: true, pattern: "[0-9]{6,15}", maxLength: 15 },
            { nombre: "isbn", etiqueta: "ISBN (13 dígitos)", requerido: true, pattern: "[0-9]{13}", maxLength: 13 },
            { nombre: "id_ejemplar", etiqueta: "Número de ejemplar", tipo: "number", requerido: true, min: 1 }
        ],
        crear: prestamo => peticionAPI("/prestamos/", "POST", prestamo)
    });
}

function gestionarDevoluciones() {
    gestionarTabla({
        titulo: "Devoluciones pendientes",
        camposCrear: null,
        cargar: async () => {
            const prestamos = await peticionAPI("/prestamos/");
            return prestamos.filter(prestamo => !prestamo.fecha_devolucion);
        },
        columnas: [
            { campo: "id_prestamo", titulo: "N.º préstamo" },
            { campo: "documento", titulo: "Documento lector" },
            { campo: "isbn", titulo: "ISBN" },
            { campo: "id_ejemplar", titulo: "Ejemplar" },
            { campo: "fecha_limite", titulo: "Fecha límite" },
            { campo: "estado", titulo: "Estado" }
        ],
        accion: (prestamo, celda, recargar, mostrarMensaje) => {
            const boton = document.createElement("button");
            boton.type = "button";
            boton.textContent = "Registrar devolución";
            boton.addEventListener("click", async () => {
                if (!window.confirm("¿Registrar la devolución de este préstamo?")) return;

                try {
                    const resultado = await peticionAPI(
                        `/prestamos/${prestamo.id_prestamo}/devolucion`,
                        "PATCH"
                    );
                    mostrarMensaje(resultado.mensaje);
                    await recargar();
                } catch (error) {
                    mostrarMensaje(error.message);
                }
            });
            celda.appendChild(boton);
        }
    });
}
