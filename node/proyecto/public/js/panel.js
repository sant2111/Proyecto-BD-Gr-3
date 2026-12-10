
const usuario = obtenerUsuario();
const token = obtenerToken();

const menuPrincipal = document.getElementById("menuPrincipal");
const contenido = document.getElementById("contenido");

// Opciones disponibles para cada perfil

const menus = {

    lector: [
        { id: "catalogo", nombre: "Catálogo de libros" },
        { id: "historial", nombre: "Mis préstamos" }
    ],

    bibliotecario: [
        { id: "libros", nombre: "Gestionar libros" },
        { id: "ejemplares", nombre: "Gestionar ejemplares" },
        { id: "lectores", nombre: "Gestionar lectores" },
        { id: "cuentasLectores", nombre: "Cuentas de lectores" },
        { id: "prestamos", nombre: "Préstamos" },
        { id: "devoluciones", nombre: "Devoluciones" }
    ],

    administrador: [
        { id: "bibliotecarios", nombre: "Gestionar bibliotecarios" }
    ],

    auditor: [
        { id: "librosPrestados", nombre: "Libros más prestados" },
        { id: "lectoresDestacados", nombre: "Lectores destacados" },
        { id: "lectoresMora", nombre: "Lectores en mora" },
        { id: "notificaciones", nombre: "Notificaciones de mora" }
    ]

};

// Crear el menú lateral

function crearMenu() {

    menuPrincipal.innerHTML = "";

    const opciones = [
        { id: "inicio", nombre: "Inicio" },
        ...menus[usuario.rol]
    ];

    opciones.forEach(function (opcion) {

        const boton = document.createElement("button");

        boton.className = "opcion-menu";
        boton.textContent = opcion.nombre;
        boton.dataset.seccion = opcion.id;

        boton.addEventListener("click", function () {
            mostrarSeccion(opcion.id);
        });

        menuPrincipal.appendChild(boton);

    });

}

// Mostrar la página de inicio

function mostrarInicio() {

    contenido.innerHTML = `
        <h1 id="saludo"></h1>

        <p class="subtitulo">
            Sistema de gestión bibliotecaria
        </p>

        <div class="banner">
            <h2>Bienvenido a la biblioteca</h2>
            <p>
                Selecciona una opción para comenzar
                a utilizar el sistema.
            </p>
        </div>

        <div class="tarjetas" id="tarjetasInicio"></div>
    `;

    document.getElementById("saludo").textContent =
        "Bienvenido, " + usuario.nombre;

    const tarjetas = document.getElementById("tarjetasInicio");

    menus[usuario.rol].forEach(function (opcion) {

        const tarjeta = document.createElement("div");
        tarjeta.className = "tarjeta";

        const titulo = document.createElement("h3");
        titulo.textContent = opcion.nombre;

        const descripcion = document.createElement("p");
        descripcion.textContent =
            "Acceder a esta funcionalidad del sistema.";

        const boton = document.createElement("button");
        boton.className = "boton-secundario";
        boton.textContent = "Acceder";

        boton.addEventListener("click", function () {
            mostrarSeccion(opcion.id);
        });

        tarjeta.appendChild(titulo);
        tarjeta.appendChild(descripcion);
        tarjeta.appendChild(boton);

        tarjetas.appendChild(tarjeta);

    });

}

// Cambiar de sección


function mostrarSeccion(seccion) {

    const botones = document.querySelectorAll(".opcion-menu");

    botones.forEach(function (boton) {

        boton.classList.toggle(
            "activa",
            boton.dataset.seccion === seccion
        );

    });

    if (seccion === "inicio") {
        mostrarInicio();
        return;
    }

    const opcion = menus[usuario.rol].find(function (item) {
        return item.id === seccion;
    });

    if (!opcion) {
        contenido.textContent = "Acceso no autorizado.";
        return;
    }

    switch (seccion) {

        // LECTOR

        case "catalogo":
            mostrarCatalogo();
            break;

        case "historial":
            mostrarHistorial();
            break;

        // BIBLIOTECARIO

        case "libros":
            gestionarLibros();
            break;

        case "ejemplares":
            gestionarEjemplares();
            break;

        case "lectores":
            gestionarLectores();
            break;

        case "cuentasLectores":
            gestionarCuentasLectores();
            break;

        case "prestamos":
            gestionarPrestamos();
            break;

        case "devoluciones":
            gestionarDevoluciones();
            break;

        // ADMINISTRADOR

        case "bibliotecarios":
            gestionarBibliotecarios();
            break;

        // AUDITOR

        case "librosPrestados":
            mostrarLibrosPrestados();
            break;

        case "lectoresDestacados":
            mostrarLectoresDestacados();
            break;

        case "lectoresMora":
            mostrarLectoresMora();
            break;

        case "notificaciones":
            mostrarNotificaciones();
            break;

        default:
            contenido.textContent = "Sección no disponible.";

    }

}
;

    if (seccion === "inicio") {

        mostrarInicio();
        return;

    }

    const opcion = menus[usuario.rol].find(function (item) {
        return item.id === seccion;
    });

    if (!opcion) {
        contenido.textContent = "Acceso no autorizado.";
        return;
    }

    contenido.innerHTML = `
        <h1 id="tituloSeccion"></h1>

        <div class="tarjeta">
            <p>Módulo pendiente de implementación.</p>
        </div>
    `;

    document.getElementById("tituloSeccion").textContent =
        opcion.nombre;

}

// Inicializar el panel

if (!usuario || !token ||
    !Object.hasOwn(menus, usuario.rol)) {

    cerrarSesion();

} else {

    document.getElementById("nombreUsuario").textContent =
        usuario.nombre;

    document.getElementById("rolUsuario").textContent =
        "Perfil: " + usuario.rol;

    document.getElementById("salir").addEventListener(
        "click",
        cerrarSesion
    );

    crearMenu();
    mostrarSeccion("inicio");

}
