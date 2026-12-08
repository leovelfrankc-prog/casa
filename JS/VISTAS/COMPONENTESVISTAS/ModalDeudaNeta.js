import { Modal, TablaDeudaNeta } from "../../REGISTRO.js";

export class ModalDeudaNeta extends Modal {

    constructor(config = {}, bus = null) {
        super({
            id: config.id || "modalDeudaNeta",
            titulo: config.titulo || "Deuda neta entre usuarios",
            ...config
        });

        this.bus = bus;
        this.establecerTamaño("lg");

        this.tablaDeudaNeta = new TablaDeudaNeta({
            titulo: "" // el título va en el modal
        });

        this.establecerCuerpo(this.tablaDeudaNeta);

        this.agregarBotonesAceptarCancelar({
            textoAceptar: "Cerrar",
            textoCancelar: "Cerrar",
            onAceptar: () => this.cerrar(),
            onCancelar: () => this.cerrar(),
            cerrarAlAceptar: true
        });
    }

    cargarMatriz(nombres = [], matriz = {}) {
        this.tablaDeudaNeta.cargarMatriz(nombres, matriz);
        return this;
    }

    mostrarModal() {
        this.abrir();
        return this;
    }
}
