import {
    Vista,
    TablaResumenMensual,
    TablaDeudaNeta,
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

        this.tablaDeudaNeta = this.registrarComponente(
            new TablaDeudaNeta({}, this.bus)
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
            className: "container py-3 d-flex flex-column gap-4"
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
        const n = Number(
            String(valor).replace(/[^0-9.,-]/g, "").replace(",", ".")
        );
        return Number.isFinite(n) ? n : null;
    }

    _claveFactura(id) {
        return String(id ?? "").trim();
    }

    _normalizarDetalles(mapa = {}) {
        const out = {};
        Object.keys(mapa || {}).forEach((k) => {
            out[this._claveFactura(k)] = mapa[k];
        });
        return out;
    }

    /**
     * Calcula deuda neta entre usuarios a partir del resumen.
     * Cada entrada de participantes[nombre] = monto que ese usuario
     * debe al responsable de la factura.
     *
     * @returns {{ nombres: string[], matriz: Object }}
     * matriz[deudor][acreedor] = monto neto (> 0 si deudor debe a acreedor)
     */
    procesarDeudaNeta(filas = []) {
        const bruta = {};
        const nombresSet = new Set();

        const sumar = (deudor, acreedor, monto) => {
            if (!bruta[deudor]) bruta[deudor] = {};
            bruta[deudor][acreedor] =
                (Number(bruta[deudor][acreedor]) || 0) + monto;
        };

        filas.forEach((fila) => {
            const acreedor = String(fila.responsable ?? "").trim();
            if (!acreedor) return;
            nombresSet.add(acreedor);

            const partes = fila.participantes || {};
            Object.entries(partes).forEach(([deudorRaw, montoRaw]) => {
                const deudor = String(deudorRaw ?? "").trim();
                const monto = Number(montoRaw);
                if (!deudor || !Number.isFinite(monto) || monto <= 0) return;
                if (deudor === acreedor) return;

                nombresSet.add(deudor);
                sumar(deudor, acreedor, monto);
            });
        });

        const nombres = [...nombresSet].sort();
        const matriz = {};

        nombres.forEach((a) => {
            matriz[a] = {};
            nombres.forEach((b) => {
                if (a === b) {
                    matriz[a][b] = 0;
                    return;
                }
                const ab = Number(bruta?.[a]?.[b] ?? 0);
                const ba = Number(bruta?.[b]?.[a] ?? 0);
                const neto = Math.round((ab - ba) * 100) / 100;
                matriz[a][b] = neto > 0 ? neto : 0;
            });
        });

        return { nombres, matriz };
    }

    async cargarDatos() {
        try {
            console.log("[VistaResumenMensual] Solicitando resumenMensual...");

            const data =
                (await this.motor.enviarAccion("resumenMensual", {})) || {};

            console.log("[VistaResumenMensual] Respuesta cruda:", data);

            const filas = Array.isArray(data.filas) ? data.filas : [];
            this.nombresParticipantes = Array.isArray(data.nombresParticipantes)
                ? data.nombresParticipantes
                : [];

            this.detallePorFactura = this._normalizarDetalles(
                data.detallesPorFactura || {}
            );

            this.filasResumen = filas.map((f) => ({
                ...f,
                idFactura: this._claveFactura(f.idFactura),
                importe: this._normalizarImporte(f.importe),
                participantes: f.participantes || {}
            }));

            this.tablaResumen.cargarResumen(
                this.filasResumen,
                this.nombresParticipantes
            );

            const { nombres, matriz } = this.procesarDeudaNeta(
                this.filasResumen
            );
            this.tablaDeudaNeta.cargarMatriz(nombres, matriz);

            console.log("[VistaResumenMensual] Deuda neta:", { nombres, matriz });
        } catch (error) {
            console.error("[VistaResumenMensual] Error cargando datos", error);
            this.filasResumen = [];
            this.nombresParticipantes = [];
            this.detallePorFactura = {};
            this.tablaResumen.cargarResumen([], []);
            this.tablaDeudaNeta.cargarMatriz([], {});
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
