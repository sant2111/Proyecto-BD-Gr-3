function formatearFechaAuditor(fechaIso) {
    if (!fechaIso) return "—";

    const fecha = String(fechaIso).match(
        /^(\d{4})-(\d{2})-(\d{2})/
    );

    if (!fecha) return String(fechaIso);

    return `${fecha[3]}/${fecha[2]}/${fecha[1]}`;
}


// Funciones auxiliares para las tablas

function agregarCeldaAuditor(fila, valor, clase = "") {
    const celda = fila.insertCell();

    if (clase) {
        const span = document.createElement("span");
        span.className = clase;
        span.textContent = valor ?? "—";
        celda.appendChild(span);
    } else {
        celda.textContent = valor ?? "—";
    }

    return celda;
}


function mensajeTablaAuditor(tbody, columnas, mensaje) {
    tbody.replaceChildren();

    const celda = tbody.insertRow().insertCell();
    celda.colSpan = columnas;
    celda.textContent = mensaje;
}


// REPORTE 1: Los 20 libros más prestados

async function mostrarLibrosPrestados() {
    contenido.innerHTML = `
        <h1>Reporte: Libros Más Prestados</h1>
        <p class="subtitulo">
            Top 20 de títulos con mayor cantidad de préstamos históricos y activos.
        </p>

        <div id="mensajeAuditor" class="mensaje" role="alert"></div>

        <div class="tarjeta">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                <h3 style="margin: 0;">Ranking de circulación</h3>

                <button type="button" class="boton-secundario"
                    onclick="mostrarLibrosPrestados()">
                    Actualizar
                </button>
            </div>

            <div style="overflow-x: auto;">
                <table class="tabla-datos">
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>ISBN</th>
                            <th>Título</th>
                            <th>Autor</th>
                            <th>Total Préstamos</th>
                        </tr>
                    </thead>

                    <tbody id="tablaLibrosPrestados">
                        <tr>
                            <td colspan="5">Consultando reporte...</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;

    const tbody = document.getElementById("tablaLibrosPrestados");

    try {
        const filas = await peticionAPI(
            "/reportes/libros-prestados", "GET"
        );

        tbody.replaceChildren();

        if (!filas || filas.length === 0) {
            mensajeTablaAuditor(
                tbody, 5,
                "No hay registros de préstamos todavía."
            );
            return;
        }

        filas.forEach((f, idx) => {
            const fila = tbody.insertRow();

            agregarCeldaAuditor(fila, idx + 1);
            agregarCeldaAuditor(fila, f.isbn);
            agregarCeldaAuditor(fila, f.titulo);
            agregarCeldaAuditor(fila, f.autor);

            agregarCeldaAuditor(
                fila,
                f.total_prestamos,
                "badge badge-activo"
            );
        });

    } catch (error) {
        mensajeTablaAuditor(
            tbody, 5, "Error: " + error.message
        );
    }
}


// REPORTE 2: Lectores destacados

async function mostrarLectoresDestacados() {
    contenido.innerHTML = `
        <h1>Reporte: Lectores Destacados</h1>

        <p class="subtitulo">
            Lectores con mayor número de préstamos devueltos
            (incluye empates en el primer lugar).
        </p>

        <div class="tarjeta">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                <h3 style="margin: 0;">Cuadro de honor de lectura</h3>

                <button type="button" class="boton-secundario"
                    onclick="mostrarLectoresDestacados()">
                    Actualizar
                </button>
            </div>

            <div style="overflow-x: auto;">
                <table class="tabla-datos">
                    <thead>
                        <tr>
                            <th>Documento</th>
                            <th>Nombres</th>
                            <th>Apellidos</th>
                            <th>Préstamos Completados</th>
                        </tr>
                    </thead>

                    <tbody id="tablaLectoresDestacados">
                        <tr>
                            <td colspan="4">Consultando reporte...</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;

    const tbody = document.getElementById("tablaLectoresDestacados");

    try {
        const filas = await peticionAPI(
            "/reportes/lectores-destacados", "GET"
        );

        tbody.replaceChildren();

        if (!filas || filas.length === 0) {
            mensajeTablaAuditor(
                tbody, 4,
                "Aún no hay lectores con préstamos devueltos."
            );
            return;
        }

        for (const f of filas) {
            const fila = tbody.insertRow();

            agregarCeldaAuditor(fila, f.documento);
            agregarCeldaAuditor(fila, f.nombres);
            agregarCeldaAuditor(fila, f.apellidos);

            agregarCeldaAuditor(
                fila,
                f.prestamos_completados + " libros",
                "badge badge-activo"
            );
        }

    } catch (error) {
        mensajeTablaAuditor(
            tbody, 4, "Error: " + error.message
        );
    }
}


// REPORTE 3: Lectores en mora

async function mostrarLectoresMora() {
    contenido.innerHTML = `
        <h1>Reporte: Préstamos en Mora</h1>

        <p class="subtitulo">
            Listado de préstamos vencidos que aún no han sido
            devueltos, ordenados por días de atraso.
        </p>

        <div class="tarjeta">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                <h3 style="margin: 0;">Detalle de préstamos vencidos</h3>

                <div style="display: flex; gap: 10px;">
                    <button type="button" class="boton-secundario"
                        onclick="mostrarLectoresMora()">
                        Actualizar
                    </button>

                    <button type="button" class="boton-principal"
                        style="width: auto; padding: 10px 16px;"
                        onclick="mostrarSeccion('notificaciones')">
                        Ir a Notificaciones de Mora
                    </button>
                </div>
            </div>

            <div style="overflow-x: auto;">
                <table class="tabla-datos">
                    <thead>
                        <tr>
                            <th>ID Préstamo</th>
                            <th>Documento</th>
                            <th>Lector</th>
                            <th>Libro</th>
                            <th>Fecha Préstamo</th>
                            <th>Fecha Límite</th>
                            <th>Días de Mora</th>
                        </tr>
                    </thead>

                    <tbody id="tablaLectoresMora">
                        <tr>
                            <td colspan="7">
                                Consultando préstamos vencidos...
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;

    const tbody = document.getElementById("tablaLectoresMora");

    try {
        const filas = await peticionAPI(
            "/reportes/lectores-mora", "GET"
        );

        tbody.replaceChildren();

        if (!filas || filas.length === 0) {
            mensajeTablaAuditor(
                tbody, 7,
                "Excelente: no hay préstamos en mora actualmente."
            );
            return;
        }

        for (const f of filas) {
            const fila = tbody.insertRow();

            agregarCeldaAuditor(fila, "#" + f.id_prestamo);
            agregarCeldaAuditor(fila, f.documento);

            agregarCeldaAuditor(
                fila, `${f.nombres} ${f.apellidos}`
            );

            agregarCeldaAuditor(fila, f.titulo);

            agregarCeldaAuditor(
                fila, formatearFechaAuditor(f.fecha_prestamo)
            );

            agregarCeldaAuditor(
                fila, formatearFechaAuditor(f.fecha_limite)
            );

            agregarCeldaAuditor(
                fila,
                f.dias_mora + " días",
                "badge badge-inactivo"
            );
        }

    } catch (error) {
        mensajeTablaAuditor(
            tbody, 7, "Error: " + error.message
        );
    }
}


// REPORTE 4: Notificaciones de lectores en mora

async function mostrarNotificaciones() {
    contenido.innerHTML = `
        <h1>Notificaciones de Mora</h1>

        <p class="subtitulo">
            Datos de contacto de lectores con préstamos vencidos.
            Los botones de notificación son demostrativos.
        </p>

        <div id="mensajeNotif" class="mensaje" role="alert"></div>

        <div class="tarjeta">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; flex-wrap: wrap; gap: 10px;">

                <h3 style="margin: 0;">
                    Lectores pendientes por notificar
                </h3>

                <div style="display: flex; gap: 10px;">
                    <button type="button" class="boton-secundario"
                        onclick="mostrarNotificaciones()">
                        Actualizar
                    </button>

                    <button type="button" id="btnNotificarTodos"
                        class="boton-principal"
                        style="width: auto; padding: 10px 18px;"
                        disabled>
                        Notificar a todos los morosos
                    </button>
                </div>
            </div>

            <div style="overflow-x: auto;">
                <table class="tabla-datos">
                    <thead>
                        <tr>
                            <th>Documento</th>
                            <th>Lector</th>
                            <th>Correo</th>
                            <th>Teléfono</th>
                            <th>Préstamos en Mora</th>
                            <th>Acción</th>
                        </tr>
                    </thead>

                    <tbody id="tablaNotificacionesMora">
                        <tr>
                            <td colspan="6">
                                Consultando contactos...
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;

    const tbody = document.getElementById("tablaNotificacionesMora");
    const btnTodos = document.getElementById("btnNotificarTodos");

    try {
        const filas = await peticionAPI(
            "/reportes/notificaciones-mora", "GET"
        );

        tbody.replaceChildren();

        if (!filas || filas.length === 0) {
            mensajeTablaAuditor(
                tbody, 6,
                "No hay lectores en mora para notificar."
            );

            btnTodos.disabled = true;
            return;
        }

        for (const f of filas) {
            const fila = tbody.insertRow();

            agregarCeldaAuditor(fila, f.documento);

            agregarCeldaAuditor(
                fila, `${f.nombres} ${f.apellidos}`
            );

            agregarCeldaAuditor(fila, f.correo);
            agregarCeldaAuditor(fila, f.telefono || "—");

            agregarCeldaAuditor(
                fila,
                f.prestamos_en_mora,
                "badge badge-inactivo"
            );

            const celdaAccion = fila.insertCell();

            const boton = document.createElement("button");

            boton.type = "button";
            boton.className = "boton-secundario";
            boton.textContent = "Notificar mora";

            boton.addEventListener("click", () => {
                notificarLectorIndividual(
                    `${f.nombres} ${f.apellidos}`,
                    f.correo,
                    f.telefono,
                    f.prestamos_en_mora
                );
            });

            celdaAccion.appendChild(boton);
        }

        btnTodos.disabled = false;

        btnTodos.addEventListener("click", () => {
            const msg = document.getElementById("mensajeNotif");

            msg.textContent =
                `Simulación de notificación para ${filas.length} lector(es). No se enviaron mensajes reales.`;

            msg.className = "mensaje exito";
        });

    } catch (error) {
        btnTodos.disabled = true;

        mensajeTablaAuditor(
            tbody, 6, "Error: " + error.message
        );
    }
}


function notificarLectorIndividual(nombre, correo, telefono, cantidad) {
    const msg = document.getElementById("mensajeNotif");

    if (!msg) return;

    msg.textContent =
        `Simulación de aviso de mora para ${nombre} ` +
        `(${correo}${telefono ? " · Tel: " + telefono : ""}) ` +
        `por ${cantidad} préstamo(s) vencido(s). ` +
        "No se envió ningún mensaje real.";

    msg.className = "mensaje exito";
}