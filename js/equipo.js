/* LaVuelta2026 - Alejandro Rivada Rodríguez - UO295528@uniovi.es */

class Ciclista {
    constructor(dorsal, nacionalidad, nacionalidadCodigo, nombre, apellidos, fechaNacimiento) {
        this.dorsal = dorsal;
        this.nacionalidad = nacionalidad;
        this.nacionalidadCodigo = nacionalidadCodigo;
        this.nombre = nombre;
        this.apellidos = apellidos;
        this.fechaNacimiento = fechaNacimiento;
    }

    getNombreCompleto() {
        return this.nombre + " – " + this.apellidos;
    }

    getDorsal() {
        return this.dorsal;
    }

    getInformacionAdicional() {
        return this.fechaNacimiento + ", " + this.nacionalidad;
    }
}

class Equipo {
    constructor(nombre, codigoUCI, pais) {
        this.nombre = nombre;
        this.codigoUCI = codigoUCI;
        this.pais = pais;
        this.director = "";
        this.categoria = "";
        this.paginaWeb = "";
        this.alineacion = [];
    }

    rellenarAtributos(director, categoria, paginaWeb) {
        this.director = director;
        this.categoria = categoria;
        this.paginaWeb = paginaWeb;
    }

    datosBasicos() {
        return this.nombre + " (" + this.codigoUCI + ")";
    }

    getPais() {
        return this.pais;
    }

    getInformacionSecundaria() {
        return "<ul>"
            + "<li>Director: " + this.director + "</li>"
            + "<li>Categoría: " + this.categoria + "</li>"
            + "</ul>";
    }

    getPaginaWeb() {
        const parrafo = document.createElement("p");
        const enlace = document.createElement("a");
        enlace.href = this.paginaWeb;
        enlace.title = "Ficha del equipo en la web oficial de La Vuelta";
        enlace.textContent = "Ficha de " + this.nombre + " en La Vuelta 2026";
        parrafo.appendChild(enlace);
        document.querySelector("main > section").appendChild(parrafo);
    }

    async leerEquipo() {
        const respuesta = await fetch("js/lavuelta.json");
        if (!respuesta.ok) {
            throw new Error("No se ha podido leer lavuelta.json (" + respuesta.status + ")");
        }
        const datos = await respuesta.json();
        const equipoLeido = datos.equipos.find(e => e.codigo_uci === this.codigoUCI);
        this.alinearCiclistas(equipoLeido);
    }

    alinearCiclistas(equipoLeido) {
        equipoLeido.corredores.forEach(corredor => {
            this.alineacion.push(new Ciclista(
                corredor.dorsal,
                corredor.nacionalidad,
                corredor.nacionalidad_codigo,
                corredor.nombre,
                corredor.apellidos,
                corredor.fecha_nacimiento
            ));
        });
    }

    mostrarAlineacion() {
        const seccionAlineacion = document.querySelector("main > section:last-of-type");
        const ordenados = [...this.alineacion].sort((a, b) => a.getDorsal() - b.getDorsal());

        ordenados.forEach(ciclista => {
            const articulo = document.createElement("article");

            const nombre = document.createElement("h4");
            nombre.textContent = ciclista.getNombreCompleto();

            const imagen = document.createElement("img");
            imagen.src = "multimedia/image/ciclista_icono.png";
            imagen.width = 128;
            imagen.height = 128;
            imagen.alt = "Icono de un ciclista genérico";

            const dorsal = document.createElement("p");
            dorsal.textContent = "Dorsal: " + ciclista.getDorsal();

            const informacion = document.createElement("p");
            informacion.textContent = ciclista.getInformacionAdicional();

            articulo.appendChild(nombre);
            articulo.appendChild(imagen);
            articulo.appendChild(dorsal);
            articulo.appendChild(informacion);
            seccionAlineacion.appendChild(articulo);
        });
    }
}

const equipo = new Equipo("Team Visma | Lease a Bike", "TVL", "Países Bajos");
equipo.rellenarAtributos("Maarten Wynants", "UCI WorldTeam", "https://www.lavuelta.es/es/equipo/TVL/team-visma-lease-a-bike");

const seccion = document.createElement("section");
const encabezado = document.createElement("h3");
encabezado.textContent = equipo.datosBasicos() + " - " + equipo.getPais();
seccion.appendChild(encabezado);
seccion.insertAdjacentHTML("beforeend", equipo.getInformacionSecundaria());

document.querySelector("main > h2").insertAdjacentElement("afterend", seccion);

equipo.getPaginaWeb();
equipo.leerEquipo().then(() => equipo.mostrarAlineacion());
