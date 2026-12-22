/* LaVuelta2026 - Alejandro Rivada Rodríguez - UO295528@uniovi.es */

class Buscador {
    constructor() {
        this.entrada = document.querySelector("search input");

        document.querySelector("search label img")
            .addEventListener("click", this.buscar.bind(this));

        this.entrada.addEventListener("keypress", (event) => {
            if (event.key === "Enter") {
                this.buscar();
            }
        });
    }

    buscar() {
        this.limpiar_busqueda();

        const resultados = [];
        const texto_buscar = this.entrada.value.trim();

        if (texto_buscar === "") {
            return;
        }

        const regexp = new RegExp(texto_buscar, "gi");

        const nodos = document.createTreeWalker(document.querySelector("body"), NodeFilter.SHOW_TEXT);
        let nodo = nodos.nextNode();

        while (nodo !== null) {
            regexp.lastIndex = 0;
            if (regexp.test(nodo.textContent)) {
                resultados.push(nodo);
            }
            nodo = nodos.nextNode();
        }

        resultados.forEach(node => {
            const partes = node.textContent.split(new RegExp(`(${texto_buscar})`, 'gi'));
            node.replaceWith(...partes.map((parte, indice) => {
                if (indice % 2 === 0) return document.createTextNode(parte);
                const marca = document.createElement('mark');
                marca.textContent = parte;
                return marca;
            }));
        });

        const primero = document.querySelector("main mark");
        if (primero !== null) {
            primero.scrollIntoView({ behavior: "smooth", block: "center" });
        }
    }

    limpiar_busqueda() {
        document.querySelectorAll("mark").forEach(marca => {
            marca.replaceWith(document.createTextNode(marca.textContent));
        });
        document.body.normalize();
    }
}

const buscador = new Buscador();
