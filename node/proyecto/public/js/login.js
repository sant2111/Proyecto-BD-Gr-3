
const formulario = document.getElementById("formLogin");
const correo = document.getElementById("correo");
const contrasena = document.getElementById("contrasena");
const mensaje = document.getElementById("mensaje");
const botonLogin = document.getElementById("botonLogin");
const mostrarContrasena = document.getElementById("mostrarContrasena");

// Mostrar u ocultar la contraseña
mostrarContrasena.addEventListener("click", function () {

    if (contrasena.type === "password") {
        contrasena.type = "text";
        mostrarContrasena.setAttribute(
            "aria-label", "Ocultar contraseña"
        );
    } else {
        contrasena.type = "password";
        mostrarContrasena.setAttribute(
            "aria-label", "Mostrar contraseña"
        );
    }

});

// Procesar el inicio de sesión
formulario.addEventListener("submit", async function (evento) {

    evento.preventDefault();

    mensaje.textContent = "";
    mensaje.className = "mensaje";

    botonLogin.disabled = true;
    botonLogin.textContent = "Ingresando...";

    const datos = {
        correo: correo.value.trim(),
        contrasena: contrasena.value
    };

    try {

        const respuesta = await peticionAPI(
            "/auth/login",
            "POST",
            datos
        );

        if (!respuesta.token || !respuesta.usuario) {
            throw new Error("Respuesta de autenticación inválida");
        }

        guardarSesion(
            respuesta.token,
            respuesta.usuario
        );

        mensaje.textContent = "Inicio de sesión correcto.";
        mensaje.className = "mensaje exito";

        contrasena.value = "";

        setTimeout(function () {
            window.location.href = "/biblioteca/panel.html";
        }, 700);

    } catch (error) {

        mensaje.textContent = error.message;
        mensaje.className = "mensaje error";

        botonLogin.disabled = false;
        botonLogin.textContent = "Iniciar sesión";
    }

});
