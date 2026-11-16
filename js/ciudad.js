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
        this.apikey = "6e8e93461765cdde142d2ea1c908eb6f";
        this.meteorologia = {};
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

    getMeteorologia() {
        $.ajax({
            url: "https://api.openweathermap.org/data/2.5/weather",
            dataType: "xml",
            data: {
                lat: this.latitud,
                lon: this.longitud,
                appid: this.apikey,
                mode: "xml",
                units: "metric",
                lang: "es"
            },
            success: (datos) => {
                this.procesarXML(datos);
                this.mostrarMeteorologia();
            },
            error: () => {
                $("main").append($("<p>").text("No se ha podido obtener la información meteorológica."));
            }
        });
    }

    procesarXML(datos) {
        const xml = $(datos);
        const desfase = Number(xml.find("timezone").text()) * 1000;

        const horaLocal = (horaUTC) => {
            const fecha = new Date(Date.parse(horaUTC + "Z") + desfase);
            return fecha.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
        };

        this.meteorologia = {
            temperatura: xml.find("temperature").attr("value"),
            sensacion: xml.find("feels_like").attr("value"),
            humedad: xml.find("humidity").attr("value"),
            presion: xml.find("pressure").attr("value"),
            velocidadViento: xml.find("wind > speed").attr("value"),
            direccionViento: xml.find("wind > direction").attr("value"),
            codigoViento: xml.find("wind > direction").attr("code"),
            salidaSol: horaLocal(xml.find("sun").attr("rise")),
            puestaSol: horaLocal(xml.find("sun").attr("set")),
            descripcion: xml.find("weather").attr("value"),
            icono: xml.find("weather").attr("icon")
        };
    }

    mostrarMeteorologia() {
        const datos = this.meteorologia;
        const hoy = new Date().toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });

        const seccion = $("<section>");
        seccion.append($("<h3>").text("El tiempo meteorológico hoy (" + hoy + ")"));
        seccion.append($("<img>").attr({
            src: "https://openweathermap.org/img/wn/" + datos.icono + "@2x.png",
            alt: "Icono del tiempo actual: " + datos.descripcion,
            width: 100,
            height: 100
        }));

        const lista = $("<ul>");
        lista.append($("<li>").text("Temperatura actual: " + datos.temperatura + " ºC"));
        lista.append($("<li>").text("Sensación térmica: " + datos.sensacion + " ºC"));
        lista.append($("<li>").text("Humedad: " + datos.humedad + " %"));
        lista.append($("<li>").text("Presión atmosférica: " + datos.presion + " hPa"));
        lista.append($("<li>").text("Velocidad del viento: " + datos.velocidadViento + " m/s"));
        lista.append($("<li>").text("Dirección del viento: " + datos.direccionViento + "º (" + datos.codigoViento + ")"));
        lista.append($("<li>").text("Salida del sol: " + datos.salidaSol));
        lista.append($("<li>").text("Puesta del sol: " + datos.puestaSol));
        seccion.append(lista);

        $("main").append(seccion);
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
ciudad.getMeteorologia();
