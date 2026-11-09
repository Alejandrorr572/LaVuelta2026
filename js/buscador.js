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
        const texto = this.entrada.value.trim();

        if (texto === "") {
            return;
        }

        const textoEscapado = texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regexp = new RegExp(textoEscapado, "gi");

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
            if (node.parentElement !== null) {
                var new_text = node.textContent.replaceAll(regexp, "<mark>$&</mark>");
                node.parentElement.innerHTML = new_text;
            }
        });
    }

    limpiar_busqueda() {
        document.querySelectorAll("mark").forEach(marca => {
            marca.replaceWith(document.createTextNode(marca.textContent));
        });
        document.body.normalize();
    }
}

const buscador = new Buscador();
