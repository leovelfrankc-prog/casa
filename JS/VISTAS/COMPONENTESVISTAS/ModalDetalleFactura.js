import {
    Modal,
    Contenedor,
    Componente,
    Boton,
    Tabla
} from "../../JS/REGISTRO.js";


export class ModalDetalleFactura extends Modal {

    constructor(
        config = {},
        bus = null
    ) {

        super({
            id:
                config.id ||
                "modalDetalleFactura",

            titulo:
                "Detalle de factura",

            ...config
        });

        this.bus = bus;

        this.facturaActual = null;

        this.onCambiarParticipacion =
            typeof config.onCambiarParticipacion === "function"
                ? config.onCambiarParticipacion
                : null;

        this.botonesFila = [];

        this.establecerTamaño("lg");

        this._construirCuerpo();
    }

    _construirCuerpo() {

        const envoltorio =
            new Contenedor("div");

        this.resumenEl =
            new Componente("p");

        this.resumenEl.elemento.className =
            "text-muted mb-3";

        this.tablaDetalle =
            new Tabla({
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

        envoltorio.agregar(
            this.resumenEl
        );

        envoltorio.agregar(
            this.tablaDetalle
        );

        this.establecerCuerpo(
            envoltorio
        );
    }

    cargarDetalle(
        factura,
        detalles = []
    ) {

        this.facturaActual = factura;

        this._limpiarBotonesFila();

        if (factura) {

            this.establecerTitulo(
                `Factura #${factura.id ?? ""} - ${factura.concepto ?? ""}`
            );

            this.resumenEl.elemento.textContent =
                `Fecha: ${factura.fecha ?? "-"} | Total: ${factura.total ?? "-"}`;

        } else {

            this.establecerTitulo(
                "Detalle de factura"
            );

            this.resumenEl.elemento.textContent =
                "";

        }

        const filas =
            detalles.map(item => {

                const participa =
                    Boolean(
                        item.participa
                    );

                const btnParticipacion =
                    new Boton({

                        texto:
                            participa
                                ? "Participa (Sí)"
                                : "No participa",

                        className:
                            participa
                                ? "btn btn-sm btn-success"
                                : "btn btn-sm btn-outline-secondary",

                        eventos: {

                            click: () => {

                                const nuevoEstado =
                                    !Boolean(
                                        item.participa
                                    );

                                item.participa =
                                    nuevoEstado;

                                btnParticipacion.establecerTexto(
                                    nuevoEstado
                                        ? "Participa (Sí)"
                                        : "No participa"
                                );

                                btnParticipacion.elemento.className =
                                    nuevoEstado
                                        ? "btn btn-sm btn-success"
                                        : "btn btn-sm btn-outline-secondary";

                                const payload = {
                                    factura:
                                        this.facturaActual,

                                    detalle:
                                        item,

                                    participa:
                                        nuevoEstado
                                };

                                if (
                                    this.onCambiarParticipacion
                                ) {

                                    this.onCambiarParticipacion(
                                        payload
                                    );

                                }

                                if (
                                    this.bus
                                ) {

                                    this.bus.emit(
                                        "factura:participacionCambiada",
                                        payload
                                    );

                                }

                            }

                        }

                    });

                this.botonesFila.push(
                    btnParticipacion
                );

                return [

                    item.descripcion ??
                    item.concepto ??
                    "",

                    item.cantidad ?? 1,

                    item.subtotal ??
                    item.monto ??
                    0,

                    btnParticipacion

                ];

            });

        this.tablaDetalle
            .limpiarCuerpo()
            .agregarFilas(
                filas
            );

        return this;
    }

    mostrarModal() {

        this.abrir();

        return this;

    }

    limpiar() {

        this.facturaActual = null;

        this.resumenEl.elemento.textContent =
            "";

        this._limpiarBotonesFila();

        this.tablaDetalle.limpiarCuerpo();

        return this;
    }

    _limpiarBotonesFila() {

        for (
            const btn
            of this.botonesFila
        ) {

            if (
                btn &&
                typeof btn.destruir === "function"
            ) {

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
            this.tablaDetalle &&
            typeof this.tablaDetalle.destruir ===
            "function"
        ) {

            this.tablaDetalle.destruir();

        }

        return super.destruir();

    }

}
