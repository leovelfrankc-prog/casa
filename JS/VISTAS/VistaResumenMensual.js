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
        this.nombresUsuarios = [];
        this.detallePorFactura = {}; // idFactura -> { lineas, deudas }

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
    }

    async activar() {
        await this.cargarDatos();
    }

    /**
     * Agrupa deudas del back:
     * [{ idFactura, responsable, deudor, monto }]
     * en filas de tabla + lista de nombres de columnas.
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
                    fecha: meta.fecha ?? item.fecha ?? "",
                    responsable: item.responsable ?? meta.responsable ?? "",
                    deudas: {}
                });
            }

            const fila = porFactura.get(id);
            const deudor = String(item.deudor ?? "").trim();
            if (!deudor) return;

            nombresSet.add(deudor);
            fila.deudas[deudor] =
                (Number(fila.deudas[deudor]) || 0) + Number(item.monto || 0);
        });

        const nombresUsuarios = [...nombresSet].sort();
        const filas = [...porFactura.values()];

        return { filas, nombresUsuarios };
    }

    async cargarDatos() {
        try {
            // Preferible: una acción dedicada del back
            // que devuelva resumen + detalle. Mientras tanto:
            const resumenCrudo = await this.motor.enviarAccion(
                "resumenDeudasPorFactura",
                {}
            );

            // Opcional: metadatos de facturas (fecha, etc.)
            // const inicio = await this.motor.enviarAccion("iniciar", { idUsuario: this.motor.idUsuario });

            const { filas, nombresUsuarios } = this.normalizarResumen(
                Array.isArray(resumenCrudo) ? resumenCrudo : []
            );

            this.filasResumen = filas;
            this.nombresUsuarios = nombresUsuarios;

            // Demo de detalle si el back aún no lo manda
            this.detallePorFactura = {};
            filas.forEach((f) => {
                const deudas = Object.entries(f.deudas || {}).map(
                    ([deudor, monto]) => ({ deudor, monto })
                );
                this.detallePorFactura[f.idFactura] = {
                    lineas: [], // rellenar cuando el back envíe productos
                    deudas
                };
            });

            this.tablaResumen.cargarResumen(filas, nombresUsuarios);
        } catch (error) {
            console.error("[VistaResumenMensual] Error:", error);

            // Datos demo en desarrollo
            const demo = [
                {
                    idFactura: "FAC-0001",
                    fecha: "2026-12-01",
                    responsable: "Luis",
                    deudas: { Ana: 12.5, Pedro: 8 }
                },
                {
                    idFactura: "FAC-0002",
                    fecha: "2026-12-03",
                    responsable: "Ana",
                    deudas: { Luis: 20, Pedro: 5 }
                }
            ];
            const nombres = ["Ana", "Luis", "Pedro"];
            this.filasResumen = demo;
            this.nombresUsuarios = nombres;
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
                        { deudor: "Ana", monto: 12.5 },
                        { deudor: "Pedro", monto: 8 }
                    ]
                },
                "FAC-0002": {
                    lineas: [],
                    deudas: [
                        { deudor: "Luis", monto: 20 },
                        { deudor: "Pedro", monto: 5 }
                    ]
                }
            };
            this.tablaResumen.cargarResumen(demo, nombres);
        }
    }

    abrirDetalle(fila) {
        const det = this.detallePorFactura[fila.idFactura] || {
            lineas: [],
            deudas: Object.entries(fila.deudas || {}).map(([deudor, monto]) => ({
                deudor,
                monto
            }))
        };

        this.modalDetalle
            .cargar(fila, det.lineas, det.deudas)
            .mostrarModal();
    }
}
