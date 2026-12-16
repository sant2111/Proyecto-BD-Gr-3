async function mostrarCatalogo() {
    await cargarModuloLector(
        "Catálogo de libros",
        "/libros",
        [
            ["isbn", "ISBN"],
            ["titulo", "Título"],
            ["autor", "Autor"],
            ["categoria", "Categoría"],
            ["ejemplares", "Ejemplares"],
            ["prestados", "Prestados"],
            ["disponibles", "Disponibles"]
        ],
        true
    );
}

async function mostrarHistorial() {
    await cargarModuloLector(
        "Mis préstamos",
        "/prestamos/historial",
        null,
        false
    );
}

async function cargarModuloLector(titulo, ruta, columnas, buscar) {

    contenido.innerHTML = `
        <h1></h1>
        <div class="tarjeta modulo-lector">
            <p class="mensaje-lector">Cargando información...</p>
            <div class="resultado-lector"></div>
        </div>
    `;

    contenido.querySelector("h1").textContent = titulo;

    const modulo = contenido.querySelector(".modulo-lector");
    const mensaje = modulo.querySelector(".mensaje-lector");
    const resultado = modulo.querySelector(".resultado-lector");

    try {
        const datos = await peticionAPI(ruta);

        if (!Array.isArray(datos)) {
            throw new Error("Respuesta inesperada de la API");
        }

        if (!modulo.isConnected) return;

        mensaje.textContent = "Registros encontrados: " + datos.length;

        if (!columnas && datos.length > 0) {
            columnas = Object.keys(datos[0]).map(campo => [
                campo,
                campo.replace(/_/g, " ")
            ]);
        }

        columnas = columnas || [];

        if (buscar) {
            const buscador = document.createElement("input");

            buscador.type = "search";
            buscador.placeholder = "Buscar título, autor, categoría o ISBN";
            buscador.className = "buscador-lector";

            modulo.insertBefore(buscador, mensaje);

            buscador.addEventListener("input", function () {

                const texto = buscador.value.toLowerCase().trim();

                const filtrados = datos.filter(libro =>
                    ["isbn", "titulo", "autor", "categoria"].some(
                        campo => String(libro[campo] ?? "")
                            .toLowerCase().includes(texto)
                    )
                );

                mensaje.textContent =
                    "Registros encontrados: " + filtrados.length;

                tablaLector(resultado, filtrados, columnas);
            });
        }

        tablaLector(resultado, datos, columnas);

    } catch (error) {
        mensaje.textContent = error.message;
        mensaje.className = "mensaje error";
    }
}

function tablaLector(contenedor, datos, columnas) {

    contenedor.replaceChildren();

    if (datos.length === 0) {
        contenedor.textContent = "No hay registros para mostrar.";
        return;
    }

    const tabla = document.createElement("table");
    tabla.className = "tabla-lector";

    const encabezado = tabla.createTHead().insertRow();

    columnas.forEach(function (columna) {
        const th = document.createElement("th");
        th.textContent = columna[1];
        encabezado.appendChild(th);
    });

    const cuerpo = tabla.createTBody();

    datos.forEach(function (registro) {

        const fila = cuerpo.insertRow();

        columnas.forEach(function (columna) {

            const campo = columna[0];
            const celda = fila.insertCell();
            let valor = registro[campo];

            if (valor == null) {
                valor = "—";
            } else if (
                campo.startsWith("fecha") &&
                /^\d{4}-\d{2}-\d{2}/.test(String(valor))
            ) {
                valor = String(valor).substring(0, 10);
            }

            celda.textContent = valor;

            if (campo === "disponibles") {
                celda.className = Number(valor) > 0
                    ? "disponible-lector"
                    : "agotado-lector";
            }
        });
    });

    contenedor.appendChild(tabla);
}
