function formatearFechaAuditor(fechaIso) {
    if (!fechaIso) return "—";
    return new Date(fechaIso).toLocaleDateString("es-CO", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    });
}

// ============================================================================
// REPORTE 1: Los 20 libros más prestados
// ============================================================================
async function mostrarLibrosPrestados() {
    contenido.innerHTML = `
        <h1>Reporte: Libros Más Prestados</h1>
        <p class="subtitulo">Top 20 de títulos con mayor cantidad de préstamos históricos y activos.</p>

        <div id="mensajeAuditor" class="mensaje" role="alert"></div>

        <div class="tarjeta">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                <h3 style="margin: 0;">Ranking de circulación</h3>
                <button type="button" class="boton-secundario" onclick="mostrarLibrosPrestados()">Actualizar</button>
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
                        <tr><td colspan="5">Consultando reporte...</td></tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;

    const tbody = document.getElementById("tablaLibrosPrestados");
    try {
        const filas = await peticionAPI("/reportes/libros-prestados", "GET");

        if (!filas || filas.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5">No hay registros de préstamos todavía.</td></tr>`;
            return;
        }

        tbody.innerHTML = filas.map((f, idx) => `
            <tr>
                <td><strong>${idx + 1}</strong></td>
                <td>${f.isbn}</td>
                <td>${f.titulo}</td>
                <td>${f.autor}</td>
                <td><span class="badge badge-activo">${f.total_prestamos}</span></td>
            </tr>
        `).join("");
    } catch (error) {
        tbody.innerHTML = `<tr><td colspan="5">Error: ${error.message}</td></tr>`;
    }
}

// ============================================================================
// REPORTE 2: Lectores destacados
// ============================================================================
async function mostrarLectoresDestacados() {
    contenido.innerHTML = `
        <h1>Reporte: Lectores Destacados</h1>
        <p class="subtitulo">Lectores con mayor número de préstamos devueltos (incluye empates en el primer lugar).</p>

        <div class="tarjeta">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                <h3 style="margin: 0;">Cuadro de honor de lectura</h3>
                <button type="button" class="boton-secundario" onclick="mostrarLectoresDestacados()">Actualizar</button>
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
                        <tr><td colspan="4">Consultando reporte...</td></tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;

    const tbody = document.getElementById("tablaLectoresDestacados");
    try {
        const filas = await peticionAPI("/reportes/lectores-destacados", "GET");

        if (!filas || filas.length === 0) {
            tbody.innerHTML = `<tr><td colspan="4">Aún no hay lectores con préstamos devueltos.</td></tr>`;
            return;
        }

        tbody.innerHTML = filas.map((f) => `
            <tr>
                <td>${f.documento}</td>
                <td>${f.nombres}</td>
                <td>${f.apellidos}</td>
                <td><span class="badge badge-activo">${f.prestamos_completados} libros</span></td>
            </tr>
        `).join("");
    } catch (error) {
        tbody.innerHTML = `<tr><td colspan="4">Error: ${error.message}</td></tr>`;
    }
}

// ============================================================================
// REPORTE 3: Lectores en mora
// ============================================================================
async function mostrarLectoresMora() {
    contenido.innerHTML = `
        <h1>Reporte: Préstamos en Mora</h1>
        <p class="subtitulo">Listado de préstamos vencidos que aún no han sido devueltos, ordenados por días de atraso.</p>

        <div class="tarjeta">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                <h3 style="margin: 0;">Detalle de préstamos vencidos</h3>
                <div style="display: flex; gap: 10px;">
                    <button type="button" class="boton-secundario" onclick="mostrarLectoresMora()">Actualizar</button>
                    <button type="button" class="boton-principal" style="width: auto; padding: 10px 16px;" onclick="mostrarNotificaciones()">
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
                        <tr><td colspan="7">Consultando préstamos vencidos...</td></tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;

    const tbody = document.getElementById("tablaLectoresMora");
    try {
        const filas = await peticionAPI("/reportes/lectores-mora", "GET");

        if (!filas || filas.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7">Excelente: no hay préstamos en mora actualmente.</td></tr>`;
            return;
        }

        tbody.innerHTML = filas.map((f) => `
            <tr>
                <td>#${f.id_prestamo}</td>
                <td>${f.documento}</td>
                <td>${f.nombres} ${f.apellidos}</td>
                <td>${f.titulo}</td>
                <td>${formatearFechaAuditor(f.fecha_prestamo)}</td>
                <td>${formatearFechaAuditor(f.fecha_limite)}</td>
                <td><span class="badge badge-inactivo">${f.dias_mora} días</span></td>
            </tr>
        `).join("");
    } catch (error) {
        tbody.innerHTML = `<tr><td colspan="7">Error: ${error.message}</td></tr>`;
    }
}

// ============================================================================
// REPORTE 4: Notificaciones de lectores en mora + Botón de notificación
// ============================================================================
async function mostrarNotificaciones() {
    contenido.innerHTML = `
        <h1>Notificaciones de Mora</h1>
        <p class="subtitulo">Datos de contacto de lectores con préstamos vencidos para envío de recordatorios.</p>

        <div id="mensajeNotif" class="mensaje" role="alert"></div>

        <div class="tarjeta">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; flex-wrap: wrap; gap: 10px;">
                <h3 style="margin: 0;">Lectores pendientes por notificar</h3>
                <div style="display: flex; gap: 10px;">
                    <button type="button" class="boton-secundario" onclick="mostrarNotificaciones()">Actualizar</button>
                    <button type="button" id="btnNotificarTodos" class="boton-principal" style="width: auto; padding: 10px 18px;">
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
                        <tr><td colspan="6">Consultando contactos...</td></tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;

    const tbody = document.getElementById("tablaNotificacionesMora");
    const btnTodos = document.getElementById("btnNotificarTodos");

    try {
        const filas = await peticionAPI("/reportes/notificaciones-mora", "GET");

        if (!filas || filas.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6">No hay lectores en mora para notificar.</td></tr>`;
            btnTodos.disabled = true;
            return;
        }

        btnTodos.addEventListener("click", () => {
            const msg = document.getElementById("mensajeNotif");
            msg.textContent = `Notificación de mora generada para los ${filas.length} lector(es) con préstamos vencidos.`;
            msg.className = "mensaje exito";
        });

        tbody.innerHTML = filas.map((f) => `
            <tr>
                <td>${f.documento}</td>
                <td>${f.nombres} ${f.apellidos}</td>
                <td>${f.correo}</td>
                <td>${f.telefono || "—"}</td>
                <td><span class="badge badge-inactivo">${f.prestamos_en_mora}</span></td>
                <td>
                    <button
                        type="button"
                        class="boton-secundario"
                        onclick="notificarLectorIndividual('${f.nombres} ${f.apellidos}', '${f.correo}', '${f.telefono || ""}', '${f.prestamos_en_mora}')">
                        Notificar mora
                    </button>
                </td>
            </tr>
        `).join("");
    } catch (error) {
        tbody.innerHTML = `<tr><td colspan="6">Error: ${error.message}</td></tr>`;
    }
}

function notificarLectorIndividual(nombre, correo, telefono, cantidad) {
    const msg = document.getElementById("mensajeNotif");
    msg.textContent = `Aviso de mora preparado para ${nombre} (${correo}${telefono ? " · Tel: " + telefono : ""}) por ${cantidad} préstamo(s) vencido(s).`;
    msg.className = "mensaje exito";
}