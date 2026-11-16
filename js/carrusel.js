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
        this.fotografias = [];

        $.each(datos.items, (indice, foto) => {
            if (this.fotografias.length > this.maximo) {
                return false;
            }

            const url = foto.media.m.replace("_m.", "_z.");
            const repetida = this.fotografias.some(fotografia => fotografia.url === url);

            if (!repetida) {
                this.fotografias.push({
                    url: url,
                    titulo: foto.title.trim() !== "" ? foto.title : "Fotografía de La Vuelta 2026"
                });
            }
        });

        this.maximo = this.fotografias.length - 1;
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
