import { Modal, Componente, Contenedor } from "../../REGISTRO.js";


export class ModalPago extends Modal {
    constructor(config = {}, bus = null) {
        super({
            titulo: "Realizar pago",
            ...config
        });

        this.bus = bus;
        this.motor = config.motor || null;
        this.pagoActual = null;

        this._construirContenido();
        this._construirBotonesPrincipales();
        this._construirModalConfirmacion();
    }

    _construirContenido() {
        this.detallePago = new Componente("div", {
            className: "mb-3 small"
        });

        this.inputEvidencia = new Componente("input", {
            className: "form-control",
            atributos: {
                type: "text",
                placeholder: "URL o referencia de evidencia (opcional)"
            }
        });

        const cuerpo = new Contenedor("div");
        cuerpo
            .agregar(this.detallePago)
            .agregar(new Componente("label", {
                className: "form-label",
                texto: "Evidencia de pago"
            }))
            .agregar(this.inputEvidencia);

        this.establecerCuerpo(cuerpo);
    }

    _construirBotonesPrincipales() {
        this.agregarBotonesAceptarCancelar({
            textoCancelar: "Cancelar",
            textoAceptar: "Pagar",
            claseCancelar: "btn btn-secondary",
            claseAceptar: "btn btn-primary",
            cerrarAlAceptar: false,
            cerrarAlCancelar: true,
            onAceptar: () => this._abrirConfirmacion()
        });
    }

    _construirModalConfirmacion() {
        this.modalConfirmacion = new Modal({
            titulo: "Confirmar pago",
            cerrarAlClickFuera: false
        });

        this.textoConfirmacion = new Componente("p", {
            className: "mb-0",
            texto: "¿Deseas registrar este pago?"
        });

        this.modalConfirmacion.establecerCuerpo(this.textoConfirmacion);

        this.modalConfirmacion.agregarBotonesAceptarCancelar({
            textoCancelar: "Cancelar",
            textoAceptar: "Aceptar",
            claseCancelar: "btn btn-secondary",
            claseAceptar: "btn btn-success",
            cerrarAlCancelar: true,
            cerrarAlAceptar: true,
            onAceptar: () => this._confirmarPagoOptimista()
        });

        this.modalConfirmacion.elemento.style.zIndex = "1065";
    }

    _abrirConfirmacion() {
        const idPago = this.pagoActual?.idPago ? ` (${this.pagoActual.idPago})` : "";
        const importe = this.pagoActual?.importe ? ` por ${this.pagoActual.importe}` : "";
        this.textoConfirmacion.elemento.textContent =
            `¿Confirmas que deseas realizar el pago${idPago}${importe}?`;

        this.modalConfirmacion.abrir();
        this.modalConfirmacion.elemento.style.zIndex = "1065";
    }

    _confirmarPagoOptimista() {
        const idPago = String(this.pagoActual?.idPago ?? "").trim();
        if (!idPago) return;

        const evidencia = String(this.inputEvidencia.elemento?.value ?? "").trim();
        const payload = {
            ...(this.pagoActual || {}),
            idPago,
            evidencia: evidencia || this.pagoActual?.evidencia || ""
        };

        // 1. Actualización optimista en primer plano
        this.bus?.emit("pago:pagadoLocal", { idPago, pago: payload });
        this.cerrar();

        // 2. Llamada al backend ("pagar") en segundo plano
        this.bus?.emit("pago:ejecutar", {
            idPago,
            pago: payload,
            motor: this.motor
        });
    }

    abrirConPago(pago = {}) {
        this.pagoActual = pago || null;

        const idPago = pago?.idPago ?? "-";
        const de = pago?.de ?? pago?.deudor ?? "-";
        const a = pago?.a ?? pago?.acreedor ?? "-";
        const importe = pago?.importe ?? "$0.00";

        this.detallePago.elemento.innerHTML =
            `<div><strong>ID Pago:</strong> ${idPago}</div>` +
            `<div><strong>De:</strong> ${de} → <strong>A:</strong> ${a}</div>` +
            `<div><strong>Importe:</strong> ${importe}</div>`;

        if (this.inputEvidencia?.elemento) {
            this.inputEvidencia.elemento.value = String(pago?.evidencia ?? "").trim();
        }

        this.abrir();
        return this;
    }

    destruir() {
        if (this.modalConfirmacion) {
            this.modalConfirmacion.cerrar();
            this.modalConfirmacion.elemento?.remove();
        }
        return super.destruir();
    }
}
