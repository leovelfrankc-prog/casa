import {
    Modal,
    Contenedor,
    Componente,
    InputArchivo
} from "../../REGISTRO.js";

export class ModalPago extends Modal {

    constructor(config = {}, bus = null) {
        super({
            id: config.id || "modalPago",
            titulo: "Registrar pago",
            ...config
        });

        this.bus = bus;
        this.pagoActual = null;

        this.establecerTamaño("md");
        this._construirCuerpo();
        this._construirBotones();
    }

    _construirCuerpo() {
        const envoltorio = new Contenedor("div");

        this.resumen = new Componente("p");
        this.resumen.elemento.className = "text-muted mb-3";
        this.resumen.elemento.textContent = "";

        const label = new Componente("label");
        label.elemento.className = "form-label fw-bold";
        label.elemento.textContent = "Foto del comprobante";

        this.inputArchivo = new InputArchivo({
            obligatorio: true,
            autoIniciar: false,
            facingMode: "environment"
        });

        envoltorio
            .agregar(this.resumen)
            .agregar(label)
            .agregar(this.inputArchivo);

        this.establecerCuerpo(envoltorio);
    }

    _construirBotones() {
        this.agregarBotonesAceptarCancelar({
            textoAceptar: "Enviar",
            textoCancelar: "Cancelar",
            onAceptar: () => this.enviar(),
            onCancelar: () => this.cerrar(),
            cerrarAlAceptar: false
        });
    }

    abrirConPago(pago) {
        this.pagoActual = pago;
        this.resumen.elemento.textContent =
            `Pago ${pago?.idPago || ""} | De: ${pago?.de || "—"} → A: ${pago?.a || "—"}`;

        if (this.inputArchivo && typeof this.inputArchivo.limpiar === "function") {
            this.inputArchivo.limpiar();
        }

        this.abrir();
        return this;
    }

    enviar() {
        // Modo desarrollo
        const nombre =
            typeof this.inputArchivo?.obtenerNombre === "function"
                ? this.inputArchivo.obtenerNombre()
                : "";

        alert(
            `Pago enviado (demo)\n` +
            `ID: ${this.pagoActual?.idPago || "—"}\n` +
            `De: ${this.pagoActual?.de || "—"}\n` +
            `A: ${this.pagoActual?.a || "—"}\n` +
            `Archivo: ${nombre || "(sin archivo)"}`
        );

        if (this.bus) {
            this.bus.emit("pago:enviado", {
                pago: this.pagoActual,
                nombreArchivo: nombre
            });
        }

        this.cerrar();
    }
}
