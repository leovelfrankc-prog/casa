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
            new TablaFacturasPendientes({}, this.bus)
        );

        this.modalDetalle = this.registrarComponente(
            new ModalDetalleFactura({}, this.bus)
        );

        this.registrarEventos({
            "factura:revisar": (factura) =>
                this.abrirDetalleFactura(factura),

            "factura:participacionCambiada": (payload) =>
                this.alCambiarParticipacion(payload),

            "factura:guardarDetalle": (payload) =>
                this.guardarDetalleFactura(payload)
        });

        this.inicializar();
    }

    inicializar() {
        this.aplicarConfiguracion({
            className: "container py-3"
        });

        console.log("[VistaInicio] Inicializada");
    }

    async activar() {
        console.log("[VistaInicio] Activando...");
        await this.cargarDatos();
    }

    async cargarDatos() {
        try {
            console.log("[VistaInicio] Solicitando datos...");

            const resultado = await this.motor.enviarAccion("iniciar", {
                idUsuario: this.motor.idUsuario
            });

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

            this.facturasPendientes = resultado.facturasPendientes || [];
            this.detallesFacturas = resultado.detallesFacturas || [];

            this.tablaPendientes.cargarFacturas(this.facturasPendientes);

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
