/* LaVuelta2026 - Alejandro Rivada Rodríguez - UO295528@uniovi.es */

class Noticias {
    constructor(busqueda) {
        this.busqueda = busqueda;
        this.url = "https://api.thenewsapi.com/v1/news/all";
        this.apikey = "fCLbyMtLfQSYkKAFCkW8dGbUVKjmOMNr8tvm7zn3";
        this.noticias = [];
    }

    buscar() {
        const parametros = new URLSearchParams({
            api_token: this.apikey,
            search: this.busqueda,
            language: "es"
        });

        return fetch(this.url + "?" + parametros)
            .then(respuesta => {
                if (!respuesta.ok) {
                    throw new Error("Error en la petición a TheNewsApi (" + respuesta.status + ")");
                }
                return respuesta.json();
            });
    }

    procesarInformacion(datos) {
        this.noticias = datos.data.map(noticia => ({
            titular: noticia.title,
            entradilla: noticia.description || noticia.snippet,
            enlace: noticia.url,
            fuente: noticia.source
        }));
    }

    mostrarNoticias() {
        const seccion = $("<section>");
        seccion.append($("<h3>").text("Noticias"));

        if (this.noticias.length === 0) {
            seccion.append($("<p>").text("No se han encontrado noticias."));
        }

        this.noticias.forEach(noticia => {
            const enlace = $("<a>")
                .attr({ href: noticia.enlace, title: "Noticia completa en " + noticia.fuente })
                .text("Leer en " + noticia.fuente);

            const articulo = $("<article>");
            articulo.append($("<h4>").text(noticia.titular));
            articulo.append($("<p>").text(noticia.entradilla));
            articulo.append($("<p>").append(enlace));
            seccion.append(articulo);
        });

        $("main").append(seccion);
    }
}

const noticias = new Noticias("\"La Vuelta\" + 2026 + Visma");
noticias.buscar()
    .then(datos => {
        noticias.procesarInformacion(datos);
        noticias.mostrarNoticias();
    })
    .catch(() => {
        $("main").append($("<p>").text("No se han podido obtener las noticias."));
    });
