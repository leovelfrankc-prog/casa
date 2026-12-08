import {
    Vista,
    TablaFacturasPendientes,
    ModalDetalleFactura,
    TablaListaTareas,
    TablaPagosPendientes,
    ModalConfirmacionTarea,
    ModalPago
} from "../REGISTRO.js";

export class VistaInicio extends Vista {

    constructor(motor) {
        super();

        this.motor = motor;

        this.facturasPendientes = [];
        this.detallesFacturas = [];
        this.tareas = [];
        this.pagosPendientes = [];

        this.tablaPendientes = this.registrarComponente(
            new TablaFacturasPendientes({}, this.bus)
        );

        this.tablaTareas = this.registrarComponente(
            new TablaListaTareas({}, this.bus)
        );

        this.tablaPagos = this.registrarComponente(
            new TablaPagosPendientes({}, this.bus)
        );

        this.modalDetalle = this.registrarComponente(
            new ModalDetalleFactura({}, this.bus)
        );

        this.modalConfirmacionTarea = this.registrarComponente(
            new ModalConfirmacionTarea({}, this.bus)
        );

        this.modalPago = this.registrarComponente(
            new ModalPago({}, this.bus)
        );

        this.registrarEventos({
            "factura:revisar": (factura) =>
                this.abrirDetalleFactura(factura),

            "factura:participacionCambiada": (payload) =>
                this.alCambiarParticipacion(payload),

            "factura:guardarDetalle": (payload) =>
                this.guardarDetalleFactura(payload),

            "tarea:ejecutada": (tarea) =>
                this.modalConfirmacionTarea.abrirConTarea(tarea),

            "tarea:confirmada": (tarea) =>
                console.log("[VistaInicio] Tarea confirmada", tarea),

            "pago:pagar": (pago) =>
                this.modalPago.abrirConPago(pago),

            "pago:enviado": (payload) =>
                console.log("[VistaInicio] Pago enviado", payload)
        });

        this.inicializar();
    }

    inicializar() {
        this.aplicarConfiguracion({
            className: "container py-3 d-flex flex-column gap-4"
        });
        console.log("[VistaInicio] Inicializada");
    }

    /**
     * Llamado por Motor.inicio() cuando llegan los datos del back.
     */
    aplicarDatosInicio(datos = {}) {
        this.facturasPendientes = datos.facturasPendientes || [];
        this.detallesFacturas = datos.detallesFacturas || [];
        this.tareas = datos.tareas || [];
        this.pagosPendientes = datos.pagosPendientes || [];

        console.log("[VistaInicio] Datos de inicio aplicados", {
            facturas: this.facturasPendientes.length,
            detalles: this.detallesFacturas.length,
            tareas: this.tareas.length,
            pagos: this.pagosPendientes.length
        });
    }

    /**
     * Pinta las tablas con lo que ya tiene la vista / motor.
     */
    renderizarTablas() {
        if (this.tablaPendientes) {
            this.tablaPendientes.cargarFacturas(this.facturasPendientes);
        }
        if (this.tablaTareas && typeof this.tablaTareas.cargarTareas === "function") {
            this.tablaTareas.cargarTareas(this.tareas);
        }
        if (this.tablaPagos && typeof this.tablaPagos.cargarPagos === "function") {
            this.tablaPagos.cargarPagos(this.pagosPendientes);
        }
    }

    async activar() {
        console.log("[VistaInicio] Activando...");

        // Si el motor ya cargó en inicio(), usamos caché
        if (this.motor?.listo && this.motor.datosInicio) {
            this.aplicarDatosInicio(this.motor.datosInicio);
            this.renderizarTablas();
            return;
        }

        // Si ya hay datos en la vista (aplicarDatosInicio previo)
        if (
            this.facturasPendientes.length ||
            this.tareas.length ||
            this.pagosPendientes.length
        ) {
            this.renderizarTablas();
            return;
        }

        // Fallback: pedir al back
        await this.cargarDatos();
    }

    async cargarDatos() {
        try {
            console.log("[VistaInicio] Solicitando datos...");

            const resultado = await this.motor.enviarAccion("iniciar", {
                idUsuario: this.motor.idUsuario
            });

            this.aplicarDatosInicio({
                facturasPendientes: resultado?.facturasPendientes || [],
                detallesFacturas: resultado?.detallesFacturas || [],
                tareas: resultado?.tareas || [],
                pagosPendientes: resultado?.pagosPendientes || []
            });

            // Actualizar caché del motor
            if (this.motor) {
                this.motor.datosInicio = {
                    facturasPendientes: this.facturasPendientes,
                    detallesFacturas: this.detallesFacturas,
                    tareas: this.tareas,
                    pagosPendientes: this.pagosPendientes
                };
                this.motor.listo = true;
            }

            this.renderizarTablas();
        } catch (error) {
            console.error("[VistaInicio] Error cargando datos", error);
        }
    }

    abrirDetalleFactura(factura) {
        const detalles = this.detallesFacturas.filter(
            (item) => item.idFactura === factura.id
        );

        this.modalDetalle
            .cargarDetalle(factura, detalles)
            .mostrarModal();
    }

    alCambiarParticipacion(payload) {
        console.log("[VistaInicio] Participación actualizada", payload);
    }

    async guardarDetalleFactura(payload) {
        try {
            const factura = payload?.factura;
            const detalles = payload?.detalles || [];

            if (!factura?.id) {
                alert("No hay factura para guardar.");
                return;
            }

            const resultado = await this.motor.enviarAccion(
                "actualizarestadofactura",
                {
                    idFactura: factura.id,
                    idUsuario: this.motor.idUsuario,
                    detalles: detalles.map((d) => ({
                        idDetalle: d.idDetalle,
                        participa: Boolean(d.participa)
                    }))
                }
            );

            this.aplicarDatosInicio({
                facturasPendientes: resultado?.facturasPendientes || [],
                detallesFacturas: resultado?.detallesFacturas || [],
                tareas: this.tareas,
                pagosPendientes: this.pagosPendientes
            });

            if (this.motor) {
                this.motor.datosInicio = {
                    ...this.motor.datosInicio,
                    facturasPendientes: this.facturasPendientes,
                    detallesFacturas: this.detallesFacturas
                };
            }

            this.renderizarTablas();

            if (
                this.modalDetalle &&
                typeof this.modalDetalle.cerrar === "function"
            ) {
                this.modalDetalle.cerrar();
            }
        } catch (error) {
            console.error("[VistaInicio] Error al guardar detalle", error);
            alert(`No se pudo guardar: ${error.message || error}`);
        }
    }
}
