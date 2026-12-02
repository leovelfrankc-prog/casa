import { Vista,TablaFacturasPendientes,ModalDetalleFactura } from "../REGISTRO.js";


export class VistaInicio extends Vista {
    constructor() {
        super("section");

        this.tablaPendientes = this.registrarComponente(
            new TablaFacturasPendientes({}, this.bus)
        );

        this.modalDetalle = this.registrarComponente(
            new ModalDetalleFactura({}, this.bus)
        );

        this.registrarEventos({
            "factura:revisar": (factura) => this.abrirDetalleFactura(factura),
            "factura:participacionCambiada": (payload) => this.alCambiarParticipacion(payload)
        });
    }

    abrirDetalleFactura(factura) {
        // Aquí puedes cargar los detalles de la factura desde tu estado/backend
        const detalles = factura.detalles || [];
        this.modalDetalle.cargarDetalle(factura, detalles).mostrarModal();
    }

    alCambiarParticipacion(payload) {
        console.log("Participación actualizada:", payload);
    }

    render(facturas = []) {
        this.tablaPendientes.cargarFacturas(facturas);
        return this.elemento;
    }
}
