
const API_URL = window.location.origin;

// Obtener el token de la sesión
function obtenerToken() {
    return sessionStorage.getItem("token");
}

// Obtener los datos del usuario
function obtenerUsuario() {
    const usuario = sessionStorage.getItem("usuario");

    return usuario ? JSON.parse(usuario) : null;
}

// Guardar la sesión
function guardarSesion(token, usuario) {
    sessionStorage.setItem("token", token);
    sessionStorage.setItem("usuario", JSON.stringify(usuario));
}

// Cerrar la sesión
function cerrarSesion() {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("usuario");

    window.location.href = "/biblioteca/index.html";
}

// Realizar peticiones a la API
async function peticionAPI(ruta, metodo = "GET", datos = null) {

    const headers = {
        "Content-Type": "application/json"
    };

    const token = obtenerToken();

    if (token && ruta !== "/auth/login") {
        headers.Authorization = `Bearer ${token}`;
    }

    const opciones = {
        method: metodo,
        headers: headers
    };

    if (datos !== null) {
        opciones.body = JSON.stringify(datos);
    }

    const respuesta = await fetch(API_URL + ruta, opciones);

    const resultado = await respuesta.json().catch(() => null);

    if (!respuesta.ok) {

        if (respuesta.status === 401 && ruta !== "/auth/login") {
            cerrarSesion();
        }

        throw new Error(
            resultado?.error ||
            resultado?.mensaje ||
            "Error en la solicitud"
        );
    }

    return resultado;
}
