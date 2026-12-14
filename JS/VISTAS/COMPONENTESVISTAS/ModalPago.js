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

        const id = pago?.idPago || "—";
        const de = pago?.de || pago?.nombreDeudor || pago?.deudor || "—";
        const a = pago?.a || pago?.nombreAcreedor || pago?.acreedor || "—";
        const importe =
            pago?.importe != null && pago?.importe !== ""
                ? Number(pago.importe).toFixed(2)
                : "—";

        this.resumen.elemento.textContent =
            `Pago ${id} | De: ${de} → A: ${a} | Importe: ${importe}`;

        if (this.inputArchivo && typeof this.inputArchivo.limpiar === "function") {
            this.inputArchivo.limpiar();
        }

        this.abrir();
        return this;
    }

    enviar() {
        const pago = this.pagoActual;
        const idPago = String(pago?.idPago ?? "").trim();

        if (!idPago) {
            alert("No hay pago seleccionado.");
            return;
        }

        if (
            this.inputArchivo &&
            typeof this.inputArchivo.esValido === "function" &&
            !this.inputArchivo.esValido()
        ) {
            alert("Debes adjuntar la foto del comprobante.");
            return;
        }

        const base64Raw =
            typeof this.inputArchivo?.obtenerBase64 === "function"
                ? this.inputArchivo.obtenerBase64()
                : null;

        const imagenBase64 = String(base64Raw || "").trim();
        if (!imagenBase64) {
            alert("Debes adjuntar la foto del comprobante.");
            return;
        }

        const nombreArchivo =
            typeof this.inputArchivo?.obtenerNombre === "function"
                ? this.inputArchivo.obtenerNombre() || `comprobante_${Date.now()}.jpg`
                : `comprobante_${Date.now()}.jpg`;

        // Solo señal: la vista se encarga del back
        if (this.bus) {
            this.bus.emit("pago:ejecutar", {
                idPago,
                pago: {
                    ...pago,
                    evidencia: imagenBase64,
                    nombreArchivo,
                    imagenBase64
                },
                evidencia: imagenBase64,
                nombreArchivo,
                imagenBase64
            });
        }

        this.cerrar();
    }
}
