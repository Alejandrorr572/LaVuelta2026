/* LaVuelta2026 - Alejandro Rivada Rodríguez - UO295528@uniovi.es */

class Carrusel {
    constructor(busqueda) {
        this.busqueda = busqueda;
        this.actual = 0;
        this.maximo = 4;
        this.fotografias = [];
    }

    getFotografias() {
        $.ajax({
            url: "https://api.flickr.com/services/feeds/photos_public.gne",
            dataType: "jsonp",
            jsonp: "jsoncallback",
            data: {
                tags: this.busqueda,
                tagmode: "any",
                format: "json"
            },
            success: (datos) => {
                this.procesarJSONFotografias(datos);
                this.mostrarFotografias();
            },
            error: () => {
                $("main").append($("<p>").text("No se han podido obtener las fotografías de Flickr."));
            }
        });
    }

    procesarJSONFotografias(datos) {
        $.each(datos.items, (indice, foto) => {
            if (indice > this.maximo) {
                return false;
            }

            this.fotografias.push({
                url: foto.media.m.replace("_m.", "_z."),
                titulo: "Instantánea de LaVuelta: " + foto.title
            });
        });
    }

    mostrarFotografias() {
        if (this.fotografias.length === 0) {
            return;
        }

        const primera = this.fotografias[this.actual];

        const articulo = $("<article>");
        articulo.append($("<h2>").text("Instantáneas de LaVuelta"));
        articulo.append($("<img>").attr({ src: primera.url, alt: primera.titulo }));

        $("main > h2").after(articulo);

        setInterval(this.cambiarFotografia.bind(this), 3000);
    }

    cambiarFotografia() {
        this.actual = this.actual < this.maximo ? this.actual + 1 : 0;

        const fotografia = this.fotografias[this.actual];
        $("article h2 + img").attr({ src: fotografia.url, alt: fotografia.titulo });
    }
}
