import {
    Modal,
    Contenedor,
    Componente,
    Boton,
    Tabla
} from "../../REGISTRO.js";

export class ModalDetalleFactura extends Modal {

    constructor(config = {}, bus = null) {
        super({
            id: config.id || "modalDetalleFactura",
            titulo: "Detalle de factura",
            ...config
        });

        this.bus = bus;
        this.facturaActual = null;
        this.detallesActuales = [];
        this._guardando = false;

        this.onCambiarParticipacion =
            typeof config.onCambiarParticipacion === "function"
                ? config.onCambiarParticipacion
                : null;

        this.botonesFila = [];

        this.establecerTamaño("lg");
        this._construirCuerpo();
        this._construirConfirmacion();
        this._construirBotonesPie();
    }

    _construirCuerpo() {
        const envoltorio = new Contenedor("div");

        this.resumenEl = new Componente("p");
        this.resumenEl.elemento.className = "text-muted mb-3";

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

        envoltorio.agregar(this.resumenEl);
        envoltorio.agregar(this.tablaDetalle);

        this.establecerCuerpo(envoltorio);
    }

    _construirConfirmacion() {
        this.modalConfirmacion = new Modal({
            id: "modalConfirmacionDetalle",
            titulo: "Confirmar cambios",
            cerrarAlClickFuera: false,
            cerrarConEscape: false
        });

        this.modalConfirmacion.establecerTamaño("sm");

        const texto = new Componente("p");
        texto.elemento.textContent =
            "¿Deseas guardar los cambios de participación de esta factura?";

        this.modalConfirmacion.establecerCuerpo(texto);

        this.modalConfirmacion.agregarBotonesAceptarCancelar({
            textoAceptar: "Aceptar",
            textoCancelar: "Cancelar",
            onAceptar: () => {
                if (this._guardando) return;

                this._establecerEstadoGuardando(true);

                if (this.bus) {
                    this.bus.emit("factura:guardarDetalle", {
                        factura: this.facturaActual,
                        detalles: this.detallesActuales || []
                    });
                }
            },
            onCancelar: () => {
                if (!this._guardando) {
                    this.modalConfirmacion.cerrar();
                }
            },
            cerrarAlAceptar: false,
            cerrarAlCancelar: false
        });
    }

    _construirBotonesPie() {
        if (typeof this.agregarBotonesAceptarCancelar === "function") {
            this.agregarBotonesAceptarCancelar({
                textoAceptar: "Guardar",
                textoCancelar: "Cerrar",
                onAceptar: () => this.pedirConfirmacion(),
                onCancelar: () => {
                    if (!this._guardando) {
                        this.cerrar();
                    }
                },
                cerrarAlAceptar: false,
                cerrarAlCancelar: false
            });
            return;
        }

        // Fallback: botones manuales
        const zonaBotones = new Contenedor("div", {
            className: "d-flex justify-content-end gap-2 mt-3"
        });

        const btnCerrar = new Boton({
            texto: "Cerrar",
            className: "btn btn-outline-secondary"
        });
        btnCerrar.elemento.addEventListener("click", () => {
            if (!this._guardando) {
                this.cerrar();
            }
        });

        const btnGuardar = new Boton({
            texto: "Guardar",
            className: "btn btn-primary"
        });
        btnGuardar.elemento.addEventListener("click", () => this.pedirConfirmacion());

        zonaBotones.agregar(btnCerrar).agregar(btnGuardar);

        const cuerpo =
            this.elemento?.querySelector?.(".modal-body") || this.elemento;

        if (cuerpo && typeof zonaBotones.obtenerElemento === "function") {
            cuerpo.appendChild(zonaBotones.obtenerElemento());
        }
    }

    _establecerEstadoGuardando(guardando) {
        this._guardando = Boolean(guardando);

        const btnConfirmar = this.modalConfirmacion?.botonAceptar;
        const btnCancelarConfirmar = this.modalConfirmacion?.botonCancelar;
        const btnGuardarPrincipal = this.botonAceptar;
        const btnCerrarPrincipal = this.botonCancelar;

        if (btnConfirmar) {
            guardando ? btnConfirmar.deshabilitar() : btnConfirmar.habilitar();
            btnConfirmar.establecerTexto(guardando ? "Guardando..." : "Aceptar");
        }

        if (btnCancelarConfirmar) {
            guardando
                ? btnCancelarConfirmar.deshabilitar()
                : btnCancelarConfirmar.habilitar();
        }

        if (btnGuardarPrincipal) {
            guardando
                ? btnGuardarPrincipal.deshabilitar()
                : btnGuardarPrincipal.habilitar();
            btnGuardarPrincipal.establecerTexto(
                guardando ? "Guardando..." : "Guardar"
            );
        }

        if (btnCerrarPrincipal) {
            guardando
                ? btnCerrarPrincipal.deshabilitar()
                : btnCerrarPrincipal.habilitar();
        }

        if (this.botonCerrar) {
            guardando
                ? this.botonCerrar.deshabilitar()
                : this.botonCerrar.habilitar();
        }

        if (this.modalConfirmacion?.botonCerrar) {
            guardando
                ? this.modalConfirmacion.botonCerrar.deshabilitar()
                : this.modalConfirmacion.botonCerrar.habilitar();
        }
    }

    finalizarGuardado(exito = true) {
        this._establecerEstadoGuardando(false);

        if (exito) {
            if (this.modalConfirmacion?.estaVisible?.()) {
                this.modalConfirmacion.cerrar();
            }
            if (this.estaVisible?.()) {
                this.cerrar();
            }
        }
    }

    pedirConfirmacion() {
        if (this._guardando) return;

        if (!this.facturaActual) {
            alert("No hay factura cargada.");
            return;
        }
        this.modalConfirmacion.abrir();
    }

    cargarDetalle(factura, detalles = []) {
        this._establecerEstadoGuardando(false);
        this.facturaActual = factura;
        this.detallesActuales = detalles;

        this._limpiarBotonesFila();

        if (factura) {
            this.establecerTitulo(
                `Factura #${factura.id ?? ""} - ${factura.concepto ?? ""}`
            );

            this.resumenEl.elemento.textContent =
                `Fecha: ${factura.fecha ?? "-"} | Total: ${factura.total ?? "-"}`;
        } else {
            this.establecerTitulo("Detalle de factura");
            this.resumenEl.elemento.textContent = "";
        }

        const filas = detalles.map((item) => {
            const participa = Boolean(item.participa);

            const btnParticipacion = new Boton({
                texto: participa ? "Participa (Sí)" : "No participa",
                className: participa
                    ? "btn btn-sm btn-success"
                    : "btn btn-sm btn-outline-secondary",
                eventos: {
                    click: () => {
                        if (this._guardando) return;

                        const nuevoEstado = !Boolean(item.participa);
                        item.participa = nuevoEstado;

                        btnParticipacion.establecerTexto(
                            nuevoEstado ? "Participa (Sí)" : "No participa"
                        );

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
                            this.bus.emit(
                                "factura:participacionCambiada",
                                payload
                            );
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
        this.abrir();
        return this;
    }

    limpiar() {
        this._establecerEstadoGuardando(false);
        this.facturaActual = null;
        this.detallesActuales = [];
        this.resumenEl.elemento.textContent = "";
        this._limpiarBotonesFila();
        this.tablaDetalle.limpiarCuerpo();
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

        if (this.estaAbierto) {
            this.cerrar();
        }

        if (
            this.modalConfirmacion &&
            typeof this.modalConfirmacion.destruir === "function"
        ) {
            this.modalConfirmacion.destruir();
        }

        if (
            this.tablaDetalle &&
            typeof this.tablaDetalle.destruir === "function"
        ) {
            this.tablaDetalle.destruir();
        }

        return super.destruir();
    }
}
