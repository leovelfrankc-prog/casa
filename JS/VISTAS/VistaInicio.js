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

    async activar() {
        console.log("[VistaInicio] Activando...");
        await this.cargarDatos();
    }

    async cargarDatos() {
        try {
            const resultado = await this.motor.enviarAccion("iniciar", {
                idUsuario: this.motor.idUsuario
            });

            this.facturasPendientes = resultado.facturasPendientes || [];
            this.detallesFacturas = resultado.detallesFacturas || [];

            // Demo hasta que el back envíe estos datos
            this.tareas = resultado.tareas || [
                { idTarea: "TAR-0001", tarea: "Revisar despensa" },
                { idTarea: "TAR-0002", tarea: "Pagar luz" }
            ];

            this.pagosPendientes = resultado.pagosPendientes || [
                { idPago: "PAG-0001", de: "Ana", a: "Luis" },
                { idPago: "PAG-0002", de: "Luis", a: "Ana" }
            ];

            this.tablaPendientes.cargarFacturas(this.facturasPendientes);
            this.tablaTareas.cargarTareas(this.tareas);
            this.tablaPagos.cargarPagos(this.pagosPendientes);
        } catch (error) {
            console.error("[VistaInicio] Error cargando datos", error);

            // Aun con error de red, mostrar demos de las tablas nuevas
            this.tareas = [
                { idTarea: "TAR-0001", tarea: "Revisar despensa" }
            ];
            this.pagosPendientes = [
                { idPago: "PAG-0001", de: "Ana", a: "Luis" }
            ];
            this.tablaTareas.cargarTareas(this.tareas);
            this.tablaPagos.cargarPagos(this.pagosPendientes);
        }
    }

    abrirDetalleFactura(factura) {
        const detalles = this.detallesFacturas.filter(
            (item) => item.idFactura === factura.id
        );
        this.modalDetalle.cargarDetalle(factura, detalles).mostrarModal();
    }

    alCambiarParticipacion(payload) {
        console.log("[VistaInicio] Participación actualizada", payload);
    }

    async guardarDetalleFactura(payload) {
        // ... tu lógica actual de guardar factura ...
    }
}
