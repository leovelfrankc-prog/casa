import {
    Vista,
    TablaFacturasPendientes,
    ModalDetalleFactura
} from "../REGISTRO.js";

export class VistaInicio extends Vista {

    constructor(motor) {
        super();

        this.motor = motor;

        this.facturasPendientes = [];
        this.detallesFacturas = [];

        this.tablaPendientes = this.registrarComponente(
            new TablaFacturasPendientes({},this.bus)
        );

        this.modalDetalle = this.registrarComponente(
            new ModalDetalleFactura({},this.bus)
        );

        this.registrarEventos({
            "factura:revisar": factura =>
                this.abrirDetalleFactura(factura),

            "factura:participacionCambiada": payload =>
                this.alCambiarParticipacion(payload)
        });

        this.inicializar();
    }

    inicializar() {
        this.aplicarConfiguracion({
            className: "container py-3"
        });

        this.agregar(this.tablaPendientes);

        console.log("[VistaInicio] Inicializada");
    }

    async activar() {
        console.log("[VistaInicio] Activando...");
        await this.cargarDatos();
    }

    async cargarDatos() {
        try {
            console.log("[VistaInicio] Solicitando datos...");

            const resultado = await this.motor.enviarAccion(
                "iniciar",
                {
                    idUsuario: this.motor.idUsuario
                }
            );

            console.log("[VistaInicio] Datos recibidos", resultado);

            this.facturasPendientes = resultado.facturasPendientes || [];
            this.detallesFacturas = resultado.detallesFacturas || [];

            this.tablaPendientes.cargarFacturas(this.facturasPendientes);

        } catch (error) {
            console.error("[VistaInicio] Error cargando datos", error);
        }
    }

    abrirDetalleFactura(factura) {
        const detalles = this.detallesFacturas.filter(
            item => item.idFactura === factura.id
        );

        this.modalDetalle
            .cargarDetalle(factura, detalles)
            .mostrarModal();
    }

    alCambiarParticipacion(payload) {
        console.log("[VistaInicio] Participación actualizada", payload);
    }
}
