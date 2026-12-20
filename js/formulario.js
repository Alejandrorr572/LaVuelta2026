/* LaVuelta2026 - Alejandro Rivada Rodríguez - UO295528@uniovi.es */

class Formulario {
    constructor() {
        this.puntuacion = 0;
        this.dureza = "";
        this.descripcion = "";
        this.usuario = "";
        this.parrafoCalificacion = null;

        document.querySelector('form button[type="submit"]')
            .addEventListener("click", this.analizar.bind(this));
    }

    analizar(event) {
        event.preventDefault();
        this.puntuacion = 0;
        this.formulario = event.target.closest("form");
        const form = this.formulario;

        if (Number(form.querySelector('input[name="numero_etapa"]').value) === 17) {
            this.puntuacion++;
        }

        if (form.querySelector('input[name="fecha_etapa"]').value === "2026-09-09") {
            this.puntuacion++;
        }

        if (form.querySelector('select[name="ciudad_salida"]').value === "dos_hermanas") {
            this.puntuacion++;
        }

        if (form.querySelector('select[name="ciudad_meta"]').value === "sevilla") {
            this.puntuacion++;
        }

        const tipo = form.querySelector('input[name="tipo_etapa"]:checked');
        if (tipo !== null && tipo.value === "llana") {
            this.puntuacion++;
        }

        const hitos = form.querySelectorAll('input[name="hitos"]:checked');
        if (hitos.length === 1 && hitos[0].value === "sprint_bonificado") {
            this.puntuacion++;
        }

        this.dureza = form.querySelector('input[name="dureza_etapa"]').value;

        if (Number(form.querySelector('input[name="longitud_etapa"]').value) === 185.1) {
            this.puntuacion++;
        }

        if (Number(form.querySelector('input[name="desnivel_etapa"]').value) === 890) {
            this.puntuacion++;
        }

        this.descripcion = form.querySelector('textarea[name="descripcion_etapa"]').value;
        this.usuario = form.querySelector('input[name="nombre_usuario"]').value;

        this.calificar();
    }

    calificar() {
        if (this.parrafoCalificacion !== null) {
            this.parrafoCalificacion.remove();
        }

        this.parrafoCalificacion = document.createElement("p");
        this.parrafoCalificacion.textContent = this.usuario + " has obtenido " + this.puntuacion
            + " puntos, la dureza que has asignado a la etapa es " + this.dureza
            + " y tu descripción " + this.descripcion;

        this.formulario.insertAdjacentElement("afterend", this.parrafoCalificacion);
    }
}

const formulario = new Formulario();
