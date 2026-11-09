/* LaVuelta2026 - Alejandro Rivada Rodríguez - UO295528@uniovi.es */

class Ciudad {
    constructor(nombre, pais, gentilicio) {
        this.nombre = nombre;
        this.pais = pais;
        this.gentilicio = gentilicio;
        this.poblacion = 0;
        this.latitud = 0;
        this.longitud = 0;
        this.altitud = 0;
    }

    rellenarAtributos(poblacion, latitud, longitud, altitud) {
        this.poblacion = poblacion;
        this.latitud = latitud;
        this.longitud = longitud;
        this.altitud = altitud;
    }

    getCiudad() {
        return this.nombre;
    }

    getPais() {
        return this.pais;
    }

    getInformacionSecundaria() {
        return "<ul>"
            + "<li>Gentilicio: " + this.gentilicio + "</li>"
            + "<li>Población: " + this.poblacion.toLocaleString("es-ES") + " habitantes</li>"
            + "</ul>";
    }

    escribeCoordenadas() {
        const parrafo = document.createElement("p");
        parrafo.textContent = "Coordenadas del centro de la ciudad: latitud " + this.latitud
            + "º, longitud " + this.longitud
            + "º, altitud " + this.altitud + " m";
        document.querySelector("main > section").appendChild(parrafo);
    }
}

const ciudad = new Ciudad("Dos Hermanas", "España", "Nazareno/a");
ciudad.rellenarAtributos(142519, 37.28333, -5.91667, 42);

const seccion = document.createElement("section");
const encabezado = document.createElement("h3");
encabezado.textContent = ciudad.getCiudad() + " - " + ciudad.getPais();
seccion.appendChild(encabezado);
seccion.insertAdjacentHTML("beforeend", ciudad.getInformacionSecundaria());

document.querySelector("main > h2").insertAdjacentElement("afterend", seccion);

ciudad.escribeCoordenadas();
