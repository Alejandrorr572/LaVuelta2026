/* LaVuelta2026 - Alejandro Rivada Rodríguez - UO295528@uniovi.es */

class Etapa {
    constructor() {
        this.xml = null;
        $("#archivoXML").on("change", this.cargarArchivo.bind(this));
    }

    cargarArchivo(evento) {
        const archivo = evento.target.files[0];

        if (archivo === undefined) {
            return;
        }

        const lector = new FileReader();

        lector.onload = () => {
            this.xml = $.parseXML(lector.result);
            this.procesarXML();
        };

        lector.onerror = () => {
            $("main").append($("<p>").text("No se ha podido leer el archivo " + archivo.name + "."));
        };

        lector.readAsText(archivo);
    }

    procesarXML() {
        this.actualizarTitulo();
        this.generarInformacionGeneral();
        this.generarClasificaciones();
        this.generarMultimedia();
        this.generarAltimetria();

        const cargador = new CargadorKML();
        cargador.leerArchivoKML();

        this.limpiarSelector();
    }

    actualizarTitulo() {
        const etapa = $(this.xml);
        const numero = etapa.find("numero").text();
        const salida = etapa.find("ciudad_comienzo").text();
        const meta = etapa.find("ciudad_fin").text();
        const fecha = etapa.find("fecha").text().replaceAll("-", "/");

        $("main > h2").text("Etapa " + numero + ": " + salida + " a " + meta + " (" + fecha + ")");
    }

    generarInformacionGeneral() {
        const etapa = $(this.xml);
        const longitud = etapa.find("longitud_etapa");
        const desnivel = etapa.find("desnivel");

        const seccion = $("<section>");
        seccion.append($("<h3>").text("Datos"));

        const datos = $("<ul>");
        datos.append($("<li>").text("Longitud: " + longitud.text() + " " + longitud.attr("tipo_unidad")));
        datos.append($("<li>").text("Desnivel: " + desnivel.text() + " " + desnivel.attr("tipo_unidad")));
        datos.append($("<li>").text("Tiempo del ganador: " + etapa.find("mejor_tiempo").text()));
        datos.append($("<li>").text("Coordenadas de la salida: " + this.formatearCoordenadas(etapa.find("lugar_salida > coordenadas"))));
        datos.append($("<li>").text("Coordenadas de la meta: " + this.formatearCoordenadas(etapa.find("lugar_meta > coordenadas"))));
        seccion.append(datos);

        seccion.append($("<h4>").text("Referencias"));

        const referencias = $("<ul>");
        etapa.find("referencia").each((indice, referencia) => {
            const url = $(referencia).text();
            const enlace = $("<a>").attr({ href: url, target: "_blank" }).text(url);
            referencias.append($("<li>").append(enlace));
        });
        seccion.append(referencias);

        $("main").append(seccion);
    }

    formatearCoordenadas(coordenadas) {
        const altitud = coordenadas.find("altitud");
        return "latitud " + coordenadas.find("latitud").text() + "°"
            + ", longitud " + coordenadas.find("longitud").text() + "°"
            + ", altitud " + altitud.text() + " " + altitud.attr("unidades");
    }

    generarClasificaciones() {
        const clasificacion = $(this.xml).find("clasificacion");

        const seccion = $("<section>");
        seccion.append($("<h3>").text("Clasificaciones"));

        seccion.append($("<h4>").text("Clasificación de la etapa"));
        seccion.append(this.generarListaClasificacion(clasificacion.find("clasificacion_etapa > corredor"), "nombre_corredor"));

        seccion.append($("<h4>").text("Clasificación general"));
        seccion.append(this.generarListaClasificacion(clasificacion.find("clasificacion_general > corredor"), "nombre_corredor"));

        seccion.append($("<h4>").text("Clasificación general por equipos"));
        seccion.append(this.generarListaClasificacion(clasificacion.find("clasificacion_equipos > equipo"), "nombre_equipo"));

        $("main").append(seccion);
    }

    generarListaClasificacion(participantes, etiquetaNombre) {
        const lista = $("<ol>");

        participantes.each((indice, participante) => {
            const datos = $(participante);
            const diferencia = datos.find("diferencia");
            let texto = datos.find(etiquetaNombre).text() + " - " + datos.find("tiempo").text();

            if (diferencia.length > 0) {
                texto += " (" + diferencia.text() + ")";
            }

            lista.append($("<li>").text(texto));
        });

        return lista;
    }

    generarMultimedia() {
        const etapa = $(this.xml);
        const nombre = etapa.find("nombre").first().text();

        const seccion = $("<section>");
        seccion.append($("<h3>").text("Multimedia"));

        etapa.find("fotografia").each((indice, fotografia) => {
            seccion.append($("<img>").attr({
                src: $(fotografia).attr("fuente"),
                alt: "Fotografía " + (indice + 1) + " de la etapa " + nombre
            }));
        });

        etapa.find("video").each((indice, video) => {
            const fuente = $(video).attr("fuente");
            const elemento = $("<video>").attr("controls", "controls");
            elemento.append($("<source>").attr({ src: fuente, type: this.obtenerTipo(fuente) }));
            elemento.append("Tu navegador no soporta la etiqueta de video.");
            seccion.append(elemento);
        });

        etapa.find("sonido").each((indice, sonido) => {
            const fuente = $(sonido).attr("fuente");
            const elemento = $("<audio>").attr("controls", "controls");
            elemento.append($("<source>").attr({ src: fuente, type: this.obtenerTipo(fuente) }));
            elemento.append("Tu navegador no soporta la etiqueta de audio.");
            seccion.append(elemento);
        });

        $("main").append(seccion);
    }

    obtenerTipo(fuente) {
        const tipos = {
            mp4: "video/mp4",
            webm: "video/webm",
            mp3: "audio/mpeg",
            wav: "audio/wav",
            ogg: "audio/ogg"
        };
        const extension = fuente.split(".").pop().toLowerCase();
        return tipos[extension];
    }

    generarAltimetria() {
        const seccion = $("<section>");
        seccion.append($("<h3>").text("Altimetría"));
        seccion.append($("<img>").attr({
            src: "xml/altimetria.svg",
            alt: "Gráfico de la altimetría de la etapa",
            width: 640,
            height: 274
        }));

        $("main").append(seccion);
    }

    limpiarSelector() {
        $("label[for='archivoXML'], #archivoXML").remove();
    }
}

class CargadorKML {
    constructor() {
        this.ruta_kml = "xml/etapa.kml";
        this.xml = null;
        this.puntos_kml = [];
        this.salida = null;
    }

    leerArchivoKML() {
        fetch(this.ruta_kml)
            .then(respuesta => {
                if (!respuesta.ok) {
                    throw new Error("No se ha podido leer " + this.ruta_kml + " (" + respuesta.status + ")");
                }
                return respuesta.text();
            })
            .then(texto => {
                this.xml = texto;
                this.procesarArchivoKML();
                this.insertarCapaKML();
            })
            .catch(() => {
                $("main").append($("<p>").text("No se ha podido cargar el mapa dinámico de la etapa."));
            });
    }

    procesarArchivoKML() {
        const documento = new DOMParser().parseFromString(this.xml, "application/xml");
        const coordenadas = $(documento).find("LineString > coordinates").text().trim().split(/\s+/);

        this.puntos_kml = coordenadas.map(punto => {
            const [longitud, latitud] = punto.split(",").map(Number);
            return [latitud, longitud];
        });

        this.salida = this.puntos_kml[0];
    }

    insertarCapaKML() {
        const contenedor = $("<div>");
        $("main").append($("<h3>").text("Mapa dinámico"));
        $("main").append(contenedor);

        const mapa = L.map(contenedor[0]);

        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: "&copy; <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap</a>"
        }).addTo(mapa);

        L.polyline(this.puntos_kml, { color: "red", weight: 4 }).addTo(mapa);

        L.marker(this.salida, { alt: "Salida de la etapa" })
            .addTo(mapa)
            .bindPopup("Salida de la etapa");

        const [latitudSalida, longitudSalida] = this.salida;
        const limites = L.latLngBounds(this.puntos_kml.flatMap(([latitud, longitud]) => [
            [latitud, longitud],
            [2 * latitudSalida - latitud, 2 * longitudSalida - longitud]
        ]));

        mapa.setView(this.salida, mapa.getBoundsZoom(limites));
    }
}

const etapa = new Etapa();
