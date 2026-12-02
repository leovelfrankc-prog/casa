import { Contenedor,Componente,Boton,Tabla } from "../REGISTRO.js";


export class ModalDetalleFactura extends Contenedor {
    constructor(config = {}, bus = null) {
        super("div", {
            id: config.id || "modalDetalleFactura",
            className: config.className || "modal fade",
            atributos: {
                tabindex: "-1",
                "aria-hidden": "true",
                ...(config.atributos || {})
            }
        });

        this.bus = bus;
        this.facturaActual = null;
        this.onCambiarParticipacion = typeof config.onCambiarParticipacion === "function"
            ? config.onCambiarParticipacion
            : null;
        this.botonesFila = [];
        this._instanciaBootstrap = null;

        this._construirEstructura();
    }

    _construirEstructura() {
        const dialog = new Contenedor("div", { className: "modal-dialog modal-lg" });
        const content = new Contenedor("div", { className: "modal-content" });

        // Encabezado del modal
        const header = new Contenedor("div", { className: "modal-header" });
        this.tituloEl = new Componente("h5", { className: "modal-title" });
        this.tituloEl.elemento.textContent = "Detalle de factura";

        this.btnCerrarHeader = new Boton({
            texto: "",
            className: "btn-close",
            atributos: { "aria-label": "Cerrar" },
            eventos: { click: () => this.ocultarModal() }
        });

        header.agregar(this.tituloEl);
        header.agregar(this.btnCerrarHeader);

        // Cuerpo con tabla de detalle
        const body = new Contenedor("div", { className: "modal-body" });
        this.resumenEl = new Componente("p", { className: "text-muted mb-3" });

        this.tablaDetalle = new Tabla({
            striped: true,
            hover: true,
            small: true
        });
        this.tablaDetalle.establecerEncabezados([
            "Descripción",
            "Cantidad",
            "Subtotal",
            "Participación"
        ]);

        body.agregar(this.resumenEl);
        body.agregar(this.tablaDetalle);

        // Pie del modal
        const footer = new Contenedor("div", { className: "modal-footer" });
        this.btnCerrarFooter = new Boton({
            texto: "Cerrar",
            className: "btn btn-secondary",
            eventos: { click: () => this.ocultarModal() }
        });
        footer.agregar(this.btnCerrarFooter);

        content.agregar(header);
        content.agregar(body);
        content.agregar(footer);
        dialog.agregar(content);
        this.agregar(dialog);
    }

    cargarDetalle(factura, detalles = []) {
        this.facturaActual = factura || null;
        this._limpiarBotonesFila();

        if (factura) {
            this.tituloEl.elemento.textContent = `Factura #${factura.id ?? ""} — ${factura.concepto ?? ""}`;
            this.resumenEl.elemento.textContent = `Fecha: ${factura.fecha ?? "-"} | Total: ${factura.total ?? "-"}`;
        } else {
            this.tituloEl.elemento.textContent = "Detalle de factura";
            this.resumenEl.elemento.textContent = "";
        }

        const filas = detalles.map((item) => {
            const participa = Boolean(item.participa);
            const btnParticipacion = new Boton({
                texto: participa ? "Participa (Sí)" : "No participa",
                className: participa ? "btn btn-sm btn-success" : "btn btn-sm btn-outline-secondary",
                eventos: {
                    click: () => {
                        const nuevoEstado = !Boolean(item.participa);
                        item.participa = nuevoEstado;

                        btnParticipacion.elemento.textContent = nuevoEstado
                            ? "Participa (Sí)"
                            : "No participa";
                        btnParticipacion.elemento.className = nuevoEstado
                            ? "btn btn-sm btn-success"
                            : "btn btn-sm btn-outline-secondary";

                        const payload = {
                            factura: this.facturaActual,
                            detalle: item,
                            participa: nuevoEstado
                        };

                        if (this.onCambiarParticipacion) {
                            this.onCambiarParticipacion(payload);
                        }
                        if (this.bus) {
                            this.bus.emit("factura:participacionCambiada", payload);
                        }
                    }
                }
            });

            this.botonesFila.push(btnParticipacion);

            return [
                item.descripcion ?? item.concepto ?? "",
                item.cantidad ?? 1,
                item.subtotal ?? item.monto ?? 0,
                btnParticipacion
            ];
        });

        this.tablaDetalle.limpiarCuerpo().agregarFilas(filas);
        return this;
    }

    mostrarModal() {
        if (window.bootstrap && window.bootstrap.Modal) {
            this._instanciaBootstrap = window.bootstrap.Modal.getOrCreateInstance(this.elemento);
            this._instanciaBootstrap.show();
        } else {
            this.elemento.classList.add("show");
            this.elemento.style.display = "block";
            this.elemento.removeAttribute("aria-hidden");
        }
        return this;
    }

    ocultarModal() {
        if (this._instanciaBootstrap) {
            this._instanciaBootstrap.hide();
        } else {
            this.elemento.classList.remove("show");
            this.elemento.style.display = "none";
            this.elemento.setAttribute("aria-hidden", "true");
        }
        return this;
    }

    _limpiarBotonesFila() {
        for (const btn of this.botonesFila) {
            if (btn && typeof btn.destruir === "function") {
                btn.destruir();
            }
        }
        this.botonesFila = [];
    }

    destruir() {
        this._limpiarBotonesFila();
        if (this.btnCerrarHeader) this.btnCerrarHeader.destruir();
        if (this.btnCerrarFooter) this.btnCerrarFooter.destruir();
        if (this.tablaDetalle) this.tablaDetalle.destruir();
        if (this._instanciaBootstrap && typeof this._instanciaBootstrap.dispose === "function") {
            this._instanciaBootstrap.dispose();
            this._instanciaBootstrap = null;
        }
        return super.destruir();
    }
}
