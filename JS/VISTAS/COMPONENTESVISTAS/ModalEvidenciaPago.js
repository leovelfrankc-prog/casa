import { Modal, Componente, Contenedor } from "../../REGISTRO.js";

export class ModalEvidenciaPago extends Modal {
    constructor(config = {}, bus = null) {
        super({
            titulo: "Evidencia de pago",
            ...config
        });

        this.bus = bus;
        this.motor = config.motor || null;
        this.onConfirmar = typeof config.onConfirmar === "function" ? config.onConfirmar : null;
        this.pagoActual = null;
        this.urlEvidenciaActual = "";

        this.establecerTamaño("lg");
        this._construirContenido();
        this._construirBotonesPrincipales();
        this._construirModalConfirmacion();
    }

    // ------------------------------------------------------------------
    // Estructura principal
    // ------------------------------------------------------------------
    _construirContenido() {
        this.infoPago = new Componente("div", {
            className: "small text-muted mb-2"
        });

        this.contenedorImagen = new Contenedor("div", {
            className: "d-flex flex-column align-items-center justify-content-center bg-light border rounded p-2 w-100"
        });
        this.contenedorImagen.elemento.style.minHeight = "200px";
        this.contenedorImagen.elemento.style.maxHeight = "65vh";
        this.contenedorImagen.elemento.style.maxWidth = "100%";
        this.contenedorImagen.elemento.style.overflow = "hidden";

        this.imgEvidencia = new Componente("img", {
            className: "rounded",
            atributos: {
                alt: "Comprobante de evidencia de pago"
            }
        });
        this.imgEvidencia.elemento.style.display = "none";
        this.imgEvidencia.elemento.style.maxWidth = "100%";
        this.imgEvidencia.elemento.style.maxHeight = "60vh";
        this.imgEvidencia.elemento.style.width = "auto";
        this.imgEvidencia.elemento.style.height = "auto";
        this.imgEvidencia.elemento.style.objectFit = "contain";

        this.estadoImagen = new Componente("div", {
            className: "text-muted small py-4 text-center",
            texto: "Sin evidencia cargada"
        });

        this.contenedorImagen
            .agregar(this.estadoImagen)
            .agregar(this.imgEvidencia);

        const cuerpo = new Contenedor("div", {
            className: "w-100"
        });
        cuerpo.elemento.style.maxWidth = "100%";
        cuerpo.elemento.style.overflow = "hidden";

        cuerpo
            .agregar(this.infoPago)
            .agregar(this.contenedorImagen);

        this.establecerCuerpo(cuerpo);

        this.imgEvidencia.elemento.addEventListener("load", () => {
            this.estadoImagen.elemento.style.display = "none";
            this.imgEvidencia.elemento.style.display = "block";
        });

        this.imgEvidencia.elemento.addEventListener("error", () => {
            this.imgEvidencia.elemento.style.display = "none";
            this.estadoImagen.elemento.textContent = "No se pudo cargar la imagen de evidencia.";
            this.estadoImagen.elemento.style.display = "block";
        });
    }
    _construirBotonesPrincipales() {
        this.agregarBotonesAceptarCancelar({
            textoCancelar: "Cancelar",
            textoAceptar: "Confirmar",
            claseCancelar: "btn btn-secondary",
            claseAceptar: "btn btn-success",
            cerrarAlAceptar: false,
            cerrarAlCancelar: true,
            onCancelar: () => {
                this.bus?.emit("pago:evidenciaCancelada", {
                    pago: this.pagoActual,
                    url: this.urlEvidenciaActual
                });
            },
            onAceptar: () => {
                this._abrirConfirmacion();
            }
        });
    }

    // ------------------------------------------------------------------
    // Modal de confirmación ("Cancelar" / "Aceptar")
    // ------------------------------------------------------------------
    _construirModalConfirmacion() {
        this.modalConfirmacion = new Modal({
            titulo: "Confirmar pago",
            cerrarAlClickFuera: false
        });

        this.textoConfirmacion = new Componente("p", {
            className: "mb-0",
            texto: "¿Deseas confirmar este pago?"
        });

        this.modalConfirmacion.establecerCuerpo(this.textoConfirmacion);

        this.modalConfirmacion.agregarBotonesAceptarCancelar({
            textoCancelar: "Cancelar",
            textoAceptar: "Aceptar",
            claseCancelar: "btn btn-secondary",
            claseAceptar: "btn btn-primary",
            cerrarAlCancelar: true,
            cerrarAlAceptar: true,
            onCancelar: () => {
                // Vuelve a mostrar el modal de evidencia si sigue abierto
                if (this.estaAbierto) {
                    this.elemento.style.zIndex = "1055";
                }
            },
            onAceptar: () => {
                this._ejecutarConfirmacionEnBack();
            }
        });

        // Asegura que el modal de confirmación quede por encima del modal principal
        this.modalConfirmacion.elemento.style.zIndex = "1065";
    }

    _abrirConfirmacion() {
        const idPago = this.pagoActual?.idPago ? ` (${this.pagoActual.idPago})` : "";
        const importe = this.pagoActual?.importe ? ` por ${this.pagoActual.importe}` : "";
        this.textoConfirmacion.elemento.textContent =
            `¿Confirmas que deseas validar el pago${idPago}${importe}?`;

        this.modalConfirmacion.abrir();
        this.modalConfirmacion.elemento.style.zIndex = "1065";
    }

    // ------------------------------------------------------------------
    // Envío al backend ("confirmarpago")
    // ------------------------------------------------------------------
    async _ejecutarConfirmacionEnBack() {
        const payload = {
            ...(this.pagoActual || {}),
            idPago: String(this.pagoActual?.idPago ?? "").trim(),
            urlEvidencia: this.urlEvidenciaActual
        };

        try {
            let respuesta = null;

            if (this.onConfirmar) {
                respuesta = await this.onConfirmar(payload);
            } else if (this.motor && typeof this.motor.enviarAccion === "function") {
                respuesta = await this.motor.enviarAccion("confirmarpago", payload);
            }

            this.bus?.emit("pago:confirmado", {
                pago: payload,
                respuesta
            });

            this.cerrar();
        } catch (error) {
            console.error("[ModalEvidenciaPago] Error al confirmar pago:", error);
            this.bus?.emit("pago:errorConfirmacion", {
                pago: payload,
                error
            });
            alert(error?.message || "No se pudo confirmar el pago.");
        }
    }

    // ------------------------------------------------------------------
    // API pública
    // ------------------------------------------------------------------
    abrirEvidencia(urlImagen, pago = null) {
        this.pagoActual = pago;
        this.urlEvidenciaActual = String(urlImagen ?? pago?.urlEvidencia ?? pago?.evidencia ?? "").trim();

        const idPago = pago?.idPago ? `ID: ${pago.idPago}` : "";
        const deA = (pago?.de || pago?.deudor || pago?.a || pago?.acreedor)
            ? `De: ${pago.de ?? pago.deudor ?? "-"} → A: ${pago.a ?? pago.acreedor ?? "-"}`
            : "";
        const importe = pago?.importe ? `Importe: ${pago.importe}` : "";

        this.infoPago.elemento.textContent = [idPago, deA, importe].filter(Boolean).join(" | ");

        if (this.urlEvidenciaActual) {
            this.imgEvidencia.elemento.style.display = "none";
            this.estadoImagen.elemento.textContent = "Cargando evidencia...";
            this.estadoImagen.elemento.style.display = "block";
            this.imgEvidencia.elemento.src = this.urlEvidenciaActual;
        } else {
            this.imgEvidencia.elemento.removeAttribute("src");
            this.imgEvidencia.elemento.style.display = "none";
            this.estadoImagen.elemento.textContent = "No se proporcionó URL de evidencia.";
            this.estadoImagen.elemento.style.display = "block";
        }

        this.abrir();
        return this;
    }

    destruir() {
        if (this.modalConfirmacion) {
            this.modalConfirmacion.cerrar();
            this.modalConfirmacion.elemento?.remove();
        }
        if (this.elemento?.parentNode) {
            this.elemento.remove();
        }
        return this;
    }
}
