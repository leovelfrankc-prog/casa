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

    _normalizarImporte(valor) {
        if (valor == null || valor === "") return null;
        if (typeof valor === "number" && Number.isFinite(valor)) return valor;
        const n = Number(String(valor).replace(/[^0-9.,-]/g, "").replace(",", "."));
        return Number.isFinite(n) ? n : null;
    }

    _claveFactura(id) {
        return String(id ?? "").trim();
    }

    /**
     * Unifica claves de detallesPorFactura a string trim.
     */
    _normalizarDetalles(mapa = {}) {
        const out = {};
        Object.keys(mapa || {}).forEach((k) => {
            out[this._claveFactura(k)] = mapa[k];
        });
        return out;
    }

    async cargarDatos() {
        try {
            console.log("[VistaResumenMensual] Solicitando resumenMensual...");

            const data = await this.motor.enviarAccion("resumenMensual", {}) || {};

            console.log("[VistaResumenMensual] Respuesta cruda:", data);

            const filas = Array.isArray(data.filas) ? data.filas : [];
            this.nombresParticipantes = Array.isArray(data.nombresParticipantes)
                ? data.nombresParticipantes
                : [];

            this.detallePorFactura = this._normalizarDetalles(
                data.detallesPorFactura || {}
            );

            // Normalizar filas (importe + id)
            this.filasResumen = filas.map((f) => ({
                ...f,
                idFactura: this._claveFactura(f.idFactura),
                importe: this._normalizarImporte(f.importe),
                participantes: f.participantes || {}
            }));

            console.log("[VistaResumenMensual] Filas normalizadas:", this.filasResumen);
            console.log(
                "[VistaResumenMensual] Claves detalle:",
                Object.keys(this.detallePorFactura)
            );

            this.tablaResumen.cargarResumen(
                this.filasResumen,
                this.nombresParticipantes
            );
        } catch (error) {
            console.error("[VistaResumenMensual] Error cargando datos", error);
            this.filasResumen = [];
            this.nombresParticipantes = [];
            this.detallePorFactura = {};
            this.tablaResumen.cargarResumen([], []);
        }
    }

    abrirDetalle(fila) {
        const id = this._claveFactura(fila?.idFactura);
        const det = this.detallePorFactura[id] || {
            lineas: [],
            nombresParticipantes: this.nombresParticipantes || []
        };

        const lineas = Array.isArray(det.lineas) ? det.lineas : [];
        const nombres =
            det.nombresParticipantes || this.nombresParticipantes || [];

        console.log("[VistaResumenMensual] Abrir detalle", {
            id,
            lineas: lineas.length,
            nombres,
            det
        });

        this.modalDetalle
            .cargar(
                {
                    ...fila,
                    idFactura: id,
                    importe: this._normalizarImporte(fila?.importe)
                },
                lineas,
                nombres
            )
            .mostrarModal();
    }
}
