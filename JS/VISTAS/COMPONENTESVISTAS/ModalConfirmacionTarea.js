import { Modal, Componente } from "../../REGISTRO.js";

export class ModalConfirmacionTarea extends Modal {

    constructor(config = {}, bus = null) {
        super({
            id: config.id || "modalConfirmacionTarea",
            titulo: "Confirmar tarea",
            ...config
        });

        this.bus = bus;
        this.tareaActual = null;

        this.establecerTamaño("sm");

        this.texto = new Componente("p");
        this.texto.elemento.textContent =
            "¿Marcar esta tarea como ejecutada?";
        this.establecerCuerpo(this.texto);

        this.agregarBotonesAceptarCancelar({
            textoAceptar: "Aceptar",
            textoCancelar: "Cancelar",
            onAceptar: () => {
                // Modo desarrollo
                alert(
                    `Tarea ejecutada (demo)\nID: ${this.tareaActual?.idTarea || "—"}`
                );
                if (this.bus) {
                    this.bus.emit("tarea:confirmada", this.tareaActual);
                }
                this.cerrar();
            },
            onCancelar: () => this.cerrar(),
            cerrarAlAceptar: false
        });
    }

    abrirConTarea(tarea) {
        this.tareaActual = tarea;
        this.texto.elemento.textContent =
            `¿Marcar como ejecutada la tarea "${tarea?.tarea || ""}" (${tarea?.idTarea || ""})?`;
        this.abrir();
        return this;
    }
}
