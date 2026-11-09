/* LaVuelta2026 - Alejandro Rivada Rodríguez - UO295528@uniovi.es */

class Menu {
    constructor() {
        this.boton = document.querySelector("header > button");
        this.menu = document.querySelector("header > nav");
        this.boton.addEventListener("click", this.desplegar.bind(this));
    }

    desplegar() {
        const nav = document.querySelector("nav");
        const abierto = nav.classList.toggle("abierto");
        this.boton.textContent = abierto ? "x" : "☰";
        this.boton.setAttribute("aria-expanded", abierto ? "true" : "false");
    }
}

const menu = new Menu();
