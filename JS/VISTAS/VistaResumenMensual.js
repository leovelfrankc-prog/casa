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

    /**
     * Back: [{ idFactura, responsable, deudor, monto, fecha?, importe? }]
     * → filas de tabla resumen + nombres de participantes
     */
    normalizarResumen(lista = [], facturasMeta = {}) {
        const porFactura = new Map();
        const nombresSet = new Set();

        lista.forEach((item) => {
            const id = String(item.idFactura ?? "").trim();
            if (!id) return;

            if (!porFactura.has(id)) {
                const meta = facturasMeta[id] || {};
                porFactura.set(id, {
                    idFactura: id,
                    fecha: item.fecha ?? meta.fecha ?? "",
                    responsable: item.responsable ?? meta.responsable ?? "",
                    importe:
                        item.importe ??
                        meta.importe ??
                        meta.total ??
                        null,
                    participantes: {}
                });
            }

            const fila = porFactura.get(id);
            const deudor = String(item.deudor ?? "").trim();
            if (!deudor) return;

            nombresSet.add(deudor);
            fila.participantes[deudor] =
                (Number(fila.participantes[deudor]) || 0) +
                Number(item.monto || 0);
        });

        return {
            filas: [...porFactura.values()],
            nombresParticipantes: [...nombresSet].sort()
        };
    }

    async cargarDatos() {
        try {
            const resumenCrudo = await this.motor.enviarAccion(
                "resumenDeudasPorFactura",
                {}
            );

            const { filas, nombresParticipantes } = this.normalizarResumen(
                Array.isArray(resumenCrudo) ? resumenCrudo : [],
                {}
            );

            this.filasResumen = filas;
            this.nombresParticipantes = nombresParticipantes;

            // Detalle por factura (líneas de producto).
            // Cuando el back envíe el detalle real, sustitúyelo aquí.
            this.detallePorFactura = {};
            filas.forEach((f) => {
                this.detallePorFactura[f.idFactura] = {
                    lineas: [],
                    nombresParticipantes
                };
            });

            this.tablaResumen.cargarResumen(filas, nombresParticipantes);
        } catch (error) {
            console.error("[VistaResumenMensual] Error cargando datos", error);

            // Datos de desarrollo
            const nombres = ["Ana", "Luis", "Pedro"];
            const demo = [
                {
                    idFactura: "FAC-0001",
                    fecha: "2026-12-01",
                    responsable: "Luis",
                    importe: 100,
                    participantes: { Ana: 25, Pedro: 25 }
                },
                {
                    idFactura: "FAC-0002",
                    fecha: "2026-12-03",
                    responsable: "Ana",
                    importe: 80,
                    participantes: { Luis: 40, Pedro: 20 }
                }
            ];

            this.filasResumen = demo;
            this.nombresParticipantes = nombres;

            this.detallePorFactura = {
                "FAC-0001": {
                    nombresParticipantes: nombres,
                    lineas: [
                        {
                            idDetalle: "DET-0001",
                            detalle: "Leche",
                            precio: 20,
                            cantidad: 2,
                            importe: 40,
                            participantes: { Ana: true, Luis: true, Pedro: false }
                        },
                        {
                            idDetalle: "DET-0002",
                            detalle: "Pan",
                            precio: 15,
                            cantidad: 4,
                            importe: 60,
                            participantes: { Ana: true, Pedro: true }
                        }
                    ]
                },
                "FAC-0002": {
                    nombresParticipantes: nombres,
                    lineas: [
                        {
                            idDetalle: "DET-0010",
                            detalle: "Internet",
                            precio: 80,
                            cantidad: 1,
                            importe: 80,
                            participantes: { Luis: true, Pedro: true, Ana: true }
                        }
                    ]
                }
            };

            this.tablaResumen.cargarResumen(demo, nombres);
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
