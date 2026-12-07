import {
    Vista,
    TablaResumenMensual,
    ModalDetalleResumen
} from "../REGISTRO.js";

export class VistaResumenMensual extends Vista {

    constructor(motor) {
        super();

        this.motor = motor;

        this.filasResumen = [];
        this.nombresParticipantes = [];
        this.detallePorFactura = {};

        this.tablaResumen = this.registrarComponente(
            new TablaResumenMensual({}, this.bus)
        );

        this.modalDetalle = this.registrarComponente(
            new ModalDetalleResumen({}, this.bus)
        );

        this.registrarEventos({
            "resumen:ver": (fila) => this.abrirDetalle(fila)
        });

        this.inicializar();
    }

    inicializar() {
        this.aplicarConfiguracion({
            className: "container py-3"
        });
        console.log("[VistaResumenMensual] Inicializada");
    }

    async activar() {
        console.log("[VistaResumenMensual] Activando...");
        await this.cargarDatos();
    }

    async cargarDatos() {
        try {
            console.log("[VistaResumenMensual] Solicitando resumenMensual...");

            const data = await this.motor.enviarAccion("resumenMensual", {});

            // El back ya devuelve la forma lista para la vista:
            // { filas, nombresParticipantes, detallesPorFactura }
            this.filasResumen = data.filas || [];
            this.nombresParticipantes = data.nombresParticipantes || [];
            this.detallePorFactura = data.detallesPorFactura || {};

            this.tablaResumen.cargarResumen(
                this.filasResumen,
                this.nombresParticipantes
            );

            console.log("[VistaResumenMensual] Datos cargados", {
                filas: this.filasResumen.length,
                participantes: this.nombresParticipantes
            });
        } catch (error) {
            console.error("[VistaResumenMensual] Error cargando datos", error);

            this.filasResumen = [];
            this.nombresParticipantes = [];
            this.detallePorFactura = {};
            this.tablaResumen.cargarResumen([], []);
        }
    }

    abrirDetalle(fila) {
        const det = this.detallePorFactura[fila.idFactura] || {
            lineas: [],
            nombresParticipantes: this.nombresParticipantes || []
        };

        this.modalDetalle
            .cargar(
                fila,
                det.lineas || [],
                det.nombresParticipantes || this.nombresParticipantes || []
            )
            .mostrarModal();
    }
}
