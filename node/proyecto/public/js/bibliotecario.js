function bibElemento(tipo, texto = "") {
    const elemento = document.createElement(tipo);
    elemento.textContent = texto;
    return elemento;
}

function bibBoton(texto, accion) {
    const boton = bibElemento("button", texto);
    boton.type = "button";
    boton.className = "bib-boton";
    boton.addEventListener("click", accion);
    return boton;
}

function bibModulo(titulo) {
    contenido.replaceChildren();

    const modulo = bibElemento("section");
    modulo.className = "bib-modulo";

    const encabezado = bibElemento("h1", titulo);
    const mensaje = bibElemento("p");
    const formulario = bibElemento("div");
    const resultado = bibElemento("div");

    resultado.className = "bib-resultado";

    modulo.append(encabezado, mensaje, formulario, resultado);
    contenido.appendChild(modulo);

    return { modulo, mensaje, formulario, resultado };
}

function bibMensaje(mensaje, texto, error = false) {
    mensaje.textContent = texto;
    mensaje.className = error ? "bib-error" : "bib-exito";
}

function bibTabla(destino, datos, columnas, acciones = []) {
    destino.replaceChildren();

    if (!datos.length) {
        destino.textContent = "No hay registros.";
        return;
    }

    const tabla = bibElemento("table");
    tabla.className = "bib-tabla";

    const encabezado = tabla.createTHead().insertRow();

    columnas.forEach(campo => {
        encabezado.appendChild(
            bibElemento("th", campo.replace(/_/g, " "))
        );
    });

    if (acciones.length) {
        encabezado.appendChild(bibElemento("th", "Acciones"));
    }

    const cuerpo = tabla.createTBody();

    datos.forEach(registro => {
        const fila = cuerpo.insertRow();

        columnas.forEach(campo => {
            let valor = registro[campo];

            if (valor === true) valor = "Si";
            else if (valor === false) valor = "No";
            else if (valor == null) valor = "-";
            else if (campo.startsWith("fecha")) {
                valor = String(valor).substring(0, 10);
            }

            fila.insertCell().textContent = valor;
        });

        if (acciones.length) {
            const celda = fila.insertCell();

            acciones.forEach(accion => {
                celda.appendChild(
                    bibBoton(accion.texto, () => accion.ejecutar(registro))
                );
            });
        }
    });

    destino.appendChild(tabla);
}

function bibFormulario(destino, campos, valores, guardar) {
    destino.replaceChildren();

    const formulario = bibElemento("form");
    formulario.className = "bib-formulario";

    const entradas = {};

    campos.forEach(campo => {
        const etiqueta = bibElemento("label", campo.etiqueta);
        const entrada = bibElemento("input");

        entrada.type = campo.tipo || "text";
        entrada.name = campo.nombre;
        entrada.required = !campo.opcional;
        entrada.value = valores[campo.nombre] ?? "";

        if (campo.patron) entrada.pattern = campo.patron;
        if (campo.min !== undefined) entrada.min = campo.min;
        if (campo.max !== undefined) entrada.max = campo.max;
        if (campo.longitud) entrada.maxLength = campo.longitud;
        if (campo.minLongitud) entrada.minLength = campo.minLongitud;

        if (campo.tipo === "password") {
            entrada.autocomplete = "new-password";
        }

        entradas[campo.nombre] = entrada;

        etiqueta.appendChild(entrada);
        formulario.appendChild(etiqueta);
    });

    const boton = bibElemento("button", "Guardar");
    boton.type = "submit";
    boton.className = "bib-boton";

    formulario.appendChild(boton);

    formulario.appendChild(
        bibBoton("Cancelar", () => destino.replaceChildren())
    );

    formulario.addEventListener("submit", async evento => {
        evento.preventDefault();

        const datos = {};

        campos.forEach(campo => {
            const valor = entradas[campo.nombre].value;

            if (campo.opcional && !valor) return;

            datos[campo.nombre] = campo.tipo === "number"
                ? Number(valor)
                : campo.tipo === "password"
                    ? valor
                    : valor.trim();
        });

        boton.disabled = true;

        try {
            await guardar(datos);
        } finally {
            boton.disabled = false;
        }
    });

    destino.appendChild(formulario);
}

function bibCampo(nombre, etiqueta, opciones = {}) {
    return { nombre, etiqueta, ...opciones };
}

function bibCRUD(config) {
    const vista = bibModulo(config.titulo);

    async function cargar() {
        try {
            const datos = await peticionAPI(config.lista);

            if (vista.modulo.isConnected) {
                bibTabla(
                    vista.resultado,
                    datos,
                    config.columnas,
                    acciones
                );
            }
        } catch (error) {
            bibMensaje(vista.mensaje, error.message, true);
        }
    }

    async function guardar(ruta, metodo, datos) {
        try {
            const respuesta = await peticionAPI(ruta, metodo, datos);

            vista.formulario.replaceChildren();

            bibMensaje(
                vista.mensaje,
                respuesta.mensaje || "Operacion correcta"
            );

            await cargar();

        } catch (error) {
            bibMensaje(vista.mensaje, error.message, true);
        }
    }

    const acciones = [
        {
            texto: "Editar",
            ejecutar: registro => {
                bibFormulario(
                    vista.formulario,
                    config.editar,
                    registro,
                    datos => guardar(
                        config.ruta(registro),
                        "PUT",
                        datos
                    )
                );
            }
        },
        {
            texto: config.textoEliminar || "Eliminar",
            ejecutar: async registro => {
                if (!confirm("Confirma esta operacion?")) return;

                await guardar(
                    config.ruta(registro),
                    "DELETE",
                    null
                );
            }
        }
    ];

    vista.modulo.insertBefore(
        bibBoton("Nuevo registro", () => {
            bibFormulario(
                vista.formulario,
                config.crear,
                config.valores || {},
                datos => guardar(config.base, "POST", datos)
            );
        }),
        vista.formulario
    );

    cargar();
}

// ==========================================
// 1. GESTION DE LIBROS
// ==========================================

function gestionarLibros() {

    const campos = [
        bibCampo("titulo", "Titulo", { longitud: 200 }),
        bibCampo("autor", "Autor", { longitud: 120 }),
        bibCampo("categoria", "Categoria", { longitud: 40 }),
        bibCampo("anio_publicacion", "Anio de publicacion", {
            tipo: "number", min: 1450, max: 2100
        })
    ];

    bibCRUD({
        titulo: "Gestion de libros",
        base: "/libros",
        lista: "/libros",
        ruta: libro => "/libros/" + encodeURIComponent(libro.isbn),
        columnas: [
            "isbn", "titulo", "autor", "categoria",
            "ejemplares", "prestados", "disponibles"
        ],
        crear: [
            bibCampo("isbn", "ISBN", { patron: "[0-9]{13}" }),
            ...campos
        ],
        editar: campos
    });
}

// ==========================================
// 2. GESTION DE EJEMPLARES
// ==========================================

async function gestionarEjemplares() {

    const vista = bibModulo("Gestion de ejemplares");

    try {
        const libros = await peticionAPI("/libros");

        if (!vista.modulo.isConnected) return;

        const selector = bibElemento("select");

        selector.appendChild(
            new Option("Seleccione un libro", "")
        );

        libros.forEach(libro => {
            selector.appendChild(
                new Option(libro.titulo + " - " + libro.isbn, libro.isbn)
            );
        });

        vista.formulario.appendChild(selector);

        vista.formulario.appendChild(
            bibBoton("Consultar ejemplares", () => {
                if (!selector.value) {
                    bibMensaje(vista.mensaje, "Seleccione un libro", true);
                    return;
                }

                bibEjemplares(selector.value);
            })
        );

    } catch (error) {
        bibMensaje(vista.mensaje, error.message, true);
    }
}

function bibEjemplares(isbn) {

    const tipo = bibCampo("tipo", "Tipo de ejemplar", {
        longitud: 255
    });

    bibCRUD({
        titulo: "Ejemplares del libro " + isbn,
        base: "/ejemplares",
        lista: "/ejemplares/" + encodeURIComponent(isbn),
        ruta: ejemplar => "/ejemplares/" +
            encodeURIComponent(isbn) + "/" + ejemplar.id_ejemplar,
        columnas: ["isbn", "id_ejemplar", "tipo", "disponible"],
        crear: [
            bibCampo("isbn", "ISBN", { patron: "[0-9]{13}" }),
            bibCampo("id_ejemplar", "Identificador", {
                tipo: "number", min: 1, max: 2147483647
            }),
            tipo
        ],
        valores: { isbn },
        editar: [tipo]
    });

    contenido.appendChild(
        bibBoton("Volver a libros", gestionarEjemplares)
    );
}

// ==========================================
// 3. GESTION DE LECTORES
// ==========================================

function gestionarLectores() {

    const campos = [
        bibCampo("nombres", "Nombres", { longitud: 100 }),
        bibCampo("apellidos", "Apellidos", { longitud: 100 }),
        bibCampo("correo", "Correo", {
            tipo: "email", longitud: 255
        }),
        bibCampo("telefono", "Telefono", {
            patron: "[0-9]{7,15}"
        })
    ];

    bibCRUD({
        titulo: "Gestion de lectores",
        base: "/lectores",
        lista: "/lectores",
        ruta: lector => "/lectores/" +
            encodeURIComponent(lector.documento),
        columnas: [
            "documento", "nombres", "apellidos",
            "correo", "telefono"
        ],
        crear: [
            bibCampo("documento", "Documento", {
                patron: "[0-9]{6,15}"
            }),
            ...campos
        ],
        editar: campos
    });
}

// ==========================================
// 4. CUENTAS DE LECTORES
// ==========================================

function gestionarCuentasLectores() {

    const campos = [
        bibCampo("nombre", "Nombre completo", { longitud: 255 }),
        bibCampo("correo", "Correo", {
            tipo: "email", longitud: 255
        }),
        bibCampo("telefono", "Telefono", {
            patron: "[0-9]{7,15}"
        })
    ];

    bibCRUD({
        titulo: "Cuentas de lectores",
        base: "/usuarios",
        lista: "/usuarios",
        ruta: cuenta => "/usuarios/" + cuenta.id_usuario,
        columnas: [
            "id_usuario", "documento", "nombre",
            "correo", "telefono", "activo"
        ],
        crear: [
            bibCampo("documento", "Documento del lector", {
                patron: "[0-9]{6,15}"
            }),
            ...campos,
            bibCampo("contrasena", "Contrasena", {
                tipo: "password", minLongitud: 8, longitud: 72
            })
        ],
        editar: [
            ...campos,
            bibCampo("contrasena", "Nueva contrasena (opcional)", {
                tipo: "password",
                minLongitud: 8,
                longitud: 72,
                opcional: true
            })
        ],
        textoEliminar: "Desactivar"
    });
}

// ==========================================
// 5. GESTION DE PRESTAMOS
// ==========================================

function gestionarPrestamos() {

    const vista = bibModulo("Gestion de prestamos");

    const columnas = [
        "id_prestamo", "documento", "isbn",
        "id_ejemplar", "fecha_prestamo",
        "fecha_limite", "fecha_devolucion", "estado"
    ];

    async function cargar() {
        try {
            const datos = await peticionAPI("/prestamos");
            bibTabla(vista.resultado, datos, columnas);
        } catch (error) {
            bibMensaje(vista.mensaje, error.message, true);
        }
    }

    vista.modulo.insertBefore(
        bibBoton("Registrar prestamo", () => {

            bibFormulario(
                vista.formulario,
                [
                    bibCampo("documento", "Documento del lector", {
                        patron: "[0-9]{6,15}"
                    }),
                    bibCampo("isbn", "ISBN del libro", {
                        patron: "[0-9]{13}"
                    }),
                    bibCampo("id_ejemplar", "ID del ejemplar", {
                        tipo: "number", min: 1, max: 2147483647
                    })
                ],
                {},
                async datos => {
                    try {
                        const respuesta = await peticionAPI(
                            "/prestamos", "POST", datos
                        );

                        vista.formulario.replaceChildren();

                        bibMensaje(vista.mensaje, respuesta.mensaje);

                        await cargar();

                    } catch (error) {
                        bibMensaje(vista.mensaje, error.message, true);
                    }
                }
            );
        }),
        vista.formulario
    );

    cargar();
}

// ==========================================
// 6. GESTION DE DEVOLUCIONES
// ==========================================

function gestionarDevoluciones() {

    const vista = bibModulo("Gestion de devoluciones");

    async function cargar() {

        try {
            const datos = await peticionAPI("/prestamos");

            const pendientes = datos.filter(
                prestamo => prestamo.fecha_devolucion == null
            );

            bibTabla(
                vista.resultado,
                pendientes,
                [
                    "id_prestamo", "documento", "isbn",
                    "id_ejemplar", "fecha_prestamo",
                    "fecha_limite", "estado"
                ],
                [
                    {
                        texto: "Registrar devolucion",
                        ejecutar: async prestamo => {

                            if (!confirm("Confirma la devolucion?")) return;

                            try {
                                const respuesta = await peticionAPI(
                                    "/prestamos/" +
                                    prestamo.id_prestamo +
                                    "/devolucion",
                                    "PATCH"
                                );

                                bibMensaje(
                                    vista.mensaje,
                                    respuesta.mensaje
                                );

                                await cargar();

                            } catch (error) {
                                bibMensaje(
                                    vista.mensaje,
                                    error.message,
                                    true
                                );
                            }
                        }
                    }
                ]
            );

        } catch (error) {
            bibMensaje(vista.mensaje, error.message, true);
        }
    }

    cargar();
}
