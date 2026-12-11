function crearTabla(columnas, filas) {
    const tabla = document.createElement("table");
    tabla.className = "tabla-datos";
    const encabezado = tabla.createTHead().insertRow();

    columnas.forEach(columna => {
        const celda = document.createElement("th");
        celda.textContent = columna.nombre;
        encabezado.appendChild(celda);
    });

    const cuerpo = tabla.createTBody();

    filas.forEach(fila => {
        const tr = cuerpo.insertRow();

        columnas.forEach(columna => {
            const celda = tr.insertCell();
            const valor = fila[columna.campo];

            celda.textContent = valor ?? "—";
        });
    });

    return tabla;
}
function crearTarjetaTabla(tabla) {
    const tarjeta = document.createElement("section");
    tarjeta.className = "tabla-card";

    const desplazamiento = document.createElement("div");
    desplazamiento.className = "tabla-scroll";
    desplazamiento.appendChild(tabla);
    tarjeta.appendChild(desplazamiento);

    return tarjeta;
}

async function mostrarCatalogo() {
    contenido.innerHTML = "<h1>Catálogo de libros</h1><p>Cargando...</p>";

    try {
        const libros = await peticionAPI("/libros/");

        contenido.innerHTML = "<h1>Catálogo de libros</h1>";

        if (libros.length === 0) {
            contenido.append("No hay libros registrados.");
            return;
        }

        contenido.appendChild(crearTarjetaTabla(crearTabla([
            { campo: "titulo", nombre: "Título" },
            { campo: "autor", nombre: "Autor" },
            { campo: "categoria", nombre: "Categoría" },
            { campo: "disponibles", nombre: "Disponibles" }
        ], libros)));
    } catch (error) {
        contenido.textContent = "No se pudo cargar el catálogo: " + error.message;
    }
}

async function mostrarHistorial() {
    contenido.innerHTML = "<h1>Mis préstamos</h1><p>Cargando...</p>";

    try {
        const prestamos = await peticionAPI("/prestamos/historial");

        contenido.innerHTML = "<h1>Mis préstamos</h1>";

        if (prestamos.length === 0) {
            contenido.append("Aún no tienes préstamos.");
            return;
        }

        const tabla = crearTabla([
            { campo: "titulo", nombre: "Libro" },
            { campo: "fecha_prestamo", nombre: "Fecha del préstamo" },
            { campo: "fecha_limite", nombre: "Fecha límite" },
            { campo: "fecha_devolucion", nombre: "Fecha de devolución" },
            { campo: "estado", nombre: "Estado" }
        ], prestamos);

        contenido.appendChild(crearTarjetaTabla(tabla));
    } catch (error) {
        contenido.textContent = "No se pudo cargar el historial: " + error.message;
    }
}
