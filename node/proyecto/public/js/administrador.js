async function gestionarBibliotecarios() {
    contenido.innerHTML = `
        <h1>Gestión de Bibliotecarios</h1>
        <p class="subtitulo">Cree, edite o desactive las cuentas del personal bibliotecario.</p>

        <div id="mensajeAdmin" class="mensaje" role="alert"></div>

        <div class="tarjeta" style="margin-bottom: 25px;">
            <h3 id="tituloFormBiblio">Registrar nuevo bibliotecario</h3>
            <form id="formBibliotecario">
                <input type="hidden" id="editIdUsuario" value="">

                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px;">
                    <div>
                        <label for="biblioNombre">Nombre completo</label>
                        <input type="text" id="biblioNombre" placeholder="Ej: Marta Gómez" maxlength="255" required>
                    </div>

                    <div>
                        <label for="biblioCorreo">Correo electrónico</label>
                        <input type="email" id="biblioCorreo" placeholder="marta@biblioteca.com" maxlength="255" required>
                    </div>

                    <div>
                        <label for="biblioTelefono">Teléfono (7 a 15 dígitos)</label>
                        <input type="text" id="biblioTelefono" placeholder="3001234567" pattern="[0-9]{7,15}" required>
                    </div>

                    <div>
                        <label for="biblioContrasena" id="labelContrasena">Contraseña (mín. 8 caracteres)</label>
                        <input type="password" id="biblioContrasena" placeholder="********" minlength="8" maxlength="72" required>
                    </div>
                </div>

                <div style="display: flex; gap: 10px; margin-top: 5px;">
                    <button type="submit" id="btnGuardarBiblio" class="boton-principal" style="width: auto; padding: 12px 24px;">
                        Crear cuenta
                    </button>
                    <button type="button" id="btnCancelarEdicion" class="boton-secundario" style="display: none;">
                        Cancelar edición
                    </button>
                </div>
            </form>
        </div>

        <div class="tarjeta">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                <h3 style="margin: 0;">Cuentas de bibliotecarios registradas</h3>
                <button type="button" id="btnRecargarBiblio" class="boton-secundario">Actualizar lista</button>
            </div>

            <div style="overflow-x: auto;">
                <table class="tabla-datos">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Nombre</th>
                            <th>Correo</th>
                            <th>Teléfono</th>
                            <th>Estado</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody id="tablaBibliotecarios">
                        <tr><td colspan="6">Cargando cuentas...</td></tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;

    const form = document.getElementById("formBibliotecario");
    const btnCancelar = document.getElementById("btnCancelarEdicion");
    const btnRecargar = document.getElementById("btnRecargarBiblio");

    form.addEventListener("submit", guardarBibliotecario);
    btnCancelar.addEventListener("click", resetearFormularioBiblio);
    btnRecargar.addEventListener("click", cargarTablaBibliotecarios);

    await cargarTablaBibliotecarios();
}

function mostrarMensajeAdmin(texto, tipo = "exito") {
    const box = document.getElementById("mensajeAdmin");
    if (!box) return;
    box.textContent = texto;
    box.className = `mensaje ${tipo}`;
}

function resetearFormularioBiblio() {
    document.getElementById("editIdUsuario").value = "";
    document.getElementById("formBibliotecario").reset();
    document.getElementById("tituloFormBiblio").textContent = "Registrar nuevo bibliotecario";
    document.getElementById("btnGuardarBiblio").textContent = "Crear cuenta";
    document.getElementById("labelContrasena").textContent = "Contraseña (mín. 8 caracteres)";
    const inputPass = document.getElementById("biblioContrasena");
    inputPass.required = true;
    inputPass.placeholder = "********";
    document.getElementById("btnCancelarEdicion").style.display = "none";
}

async function cargarTablaBibliotecarios() {
    const tbody = document.getElementById("tablaBibliotecarios");
    try {
        const usuarios = await peticionAPI("/usuarios", "GET");

        if (!usuarios || usuarios.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6">No hay cuentas de bibliotecario registradas.</td></tr>`;
            return;
        }

        tbody.innerHTML = usuarios.map((u) => `
            <tr>
                <td>${u.id_usuario}</td>
                <td>${u.nombre}</td>
                <td>${u.correo}</td>
                <td>${u.telefono || "—"}</td>
                <td>
                    <span class="badge ${u.activo ? "badge-activo" : "badge-inactivo"}">
                        ${u.activo ? "Activa" : "Desactivada"}
                    </span>
                </td>
                <td style="display: flex; gap: 8px; flex-wrap: wrap;">
                    <button
                        type="button"
                        class="boton-secundario"
                        onclick='prepararEdicionBiblio(${JSON.stringify(u)})'>
                        Editar
                    </button>
                    ${u.activo ? `
                        <button
                            type="button"
                            class="boton-peligro"
                            onclick="desactivarBibliotecario(${u.id_usuario}, '${u.nombre.replace(/'/g, "\\'")}')">
                            Desactivar
                        </button>
                    ` : ""}
                </td>
            </tr>
        `).join("");
    } catch (error) {
        tbody.innerHTML = `<tr><td colspan="6">Error al cargar: ${error.message}</td></tr>`;
        mostrarMensajeAdmin(error.message, "error");
    }
}

function prepararEdicionBiblio(usuario) {
    document.getElementById("editIdUsuario").value = usuario.id_usuario;
    document.getElementById("biblioNombre").value = usuario.nombre;
    document.getElementById("biblioCorreo").value = usuario.correo;
    document.getElementById("biblioTelefono").value = usuario.telefono || "";

    const inputPass = document.getElementById("biblioContrasena");
    inputPass.value = "";
    inputPass.required = false;
    inputPass.placeholder = "Dejar vacío para mantener la actual";

    document.getElementById("tituloFormBiblio").textContent = `Editando bibliotecario #${usuario.id_usuario}`;
    document.getElementById("labelContrasena").textContent = "Nueva contraseña (opcional)";
    document.getElementById("btnGuardarBiblio").textContent = "Guardar cambios";
    document.getElementById("btnCancelarEdicion").style.display = "inline-block";
    document.getElementById("biblioNombre").focus();
}

async function guardarBibliotecario(evento) {
    evento.preventDefault();

    const id = document.getElementById("editIdUsuario").value;
    const nombre = document.getElementById("biblioNombre").value.trim();
    const correo = document.getElementById("biblioCorreo").value.trim();
    const telefono = document.getElementById("biblioTelefono").value.trim();
    const contrasena = document.getElementById("biblioContrasena").value;

    const payload = { nombre, correo, telefono };
    if (contrasena) {
        payload.contrasena = contrasena;
    }

    try {
        if (id) {
            const resp = await peticionAPI(`/usuarios/${id}`, "PUT", payload);
            mostrarMensajeAdmin(resp.mensaje || "Bibliotecario actualizado correctamente", "exito");
        } else {
            const resp = await peticionAPI("/usuarios", "POST", payload);
            mostrarMensajeAdmin(resp.mensaje || "Bibliotecario creado correctamente", "exito");
        }

        resetearFormularioBiblio();
        await cargarTablaBibliotecarios();
    } catch (error) {
        mostrarMensajeAdmin(error.message, "error");
    }
}

async function desactivarBibliotecario(id, nombre) {
    if (!confirm(`¿Seguro que deseas desactivar la cuenta de ${nombre}? Perderá el acceso al sistema.`)) {
        return;
    }

    try {
        const resp = await peticionAPI(`/usuarios/${id}`, "DELETE");
        mostrarMensajeAdmin(resp.mensaje || "Cuenta desactivada correctamente", "exito");
        await cargarTablaBibliotecarios();
    } catch (error) {
        mostrarMensajeAdmin(error.message, "error");
    }
}