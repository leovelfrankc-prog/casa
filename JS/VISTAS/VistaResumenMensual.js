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
     * Convierte el resumen del back:
     * [{ idFactura, responsable, deudor, monto, fecha?, importe? }]
     * en filas:
     * [{ idFactura, fecha, responsable, importe, participantes: { Nombre: monto } }]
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

        const nombresParticipantes = [...nombresSet].sort();
        const filas = [...porFactura.values()];

        return { filas, nombresParticipantes };
    }

    async cargarDatos() {
        try {
            const resumenCrudo = await this.motor.enviarAccion(
                "resumenDeudasPorFactura",
                {}
            );

            // Si más adelante el back manda metadatos (fecha, importe),
            // puedes pasar un mapa facturasMeta aquí.
            const { filas, nombresParticipantes } = this.normalizarResumen(
                Array.isArray(resumenCrudo) ? resumenCrudo : [],
                {}
            );

            this.filasResumen = filas;
            this.nombresParticipantes = nombresParticipantes;

            this.detallePorFactura = {};
            filas.forEach((f) => {
                const deudas = Object.entries(f.participantes || {}).map(
                    ([deudor, monto]) => ({ deudor, monto })
                );
                this.detallePorFactura[f.idFactura] = {
                    lineas: [],
                    deudas
                };
            });

            this.tablaResumen.cargarResumen(filas, nombresParticipantes);
        } catch (error) {
            console.error("[VistaResumenMensual] Error cargando datos", error);

            // Datos de desarrollo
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
            const nombres = ["Ana", "Luis", "Pedro"];

            this.filasResumen = demo;
            this.nombresParticipantes = nombres;
            this.detallePorFactura = {
                "FAC-0001": {
                    lineas: [
                        {
                            producto: "Leche",
                            cantidad: 2,
                            importe: 40,
                            participantes: ["Luis", "Ana"]
                        }
                    ],
                    deudas: [
                        { deudor: "Ana", monto: 25 },
                        { deudor: "Pedro", monto: 25 }
                    ]
                },
                "FAC-0002": {
                    lineas: [],
                    deudas: [
                        { deudor: "Luis", monto: 40 },
                        { deudor: "Pedro", monto: 20 }
                    ]
                }
            };

            this.tablaResumen.cargarResumen(demo, nombres);
        }
    }

    abrirDetalle(fila) {
        const det = this.detallePorFactura[fila.idFactura] || {
            lineas: [],
            deudas: Object.entries(fila.participantes || {}).map(
                ([deudor, monto]) => ({ deudor, monto })
            )
        };

        this.modalDetalle
            .cargar(fila, det.lineas, det.deudas)
            .mostrarModal();
    }
}
