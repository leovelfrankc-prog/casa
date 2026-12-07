import { Modal, Tabla, Contenedor, Componente, Boton } from "../../REGISTRO.js";

export class ModalDetalleResumen extends Modal {

    constructor(config = {}, bus = null) {
        super({
            id: config.id || "modalDetalleResumen",
            titulo: "Detalle de factura",
            ...config
        });

        this.bus = bus;
        this.establecerTamaño("lg");

        this.resumenEl = new Componente("p");
        this.resumenEl.elemento.className = "text-muted mb-3";

        this.tablaDetalle = new Tabla({
            striped: true,
            hover: true,
            small: true
        });

        const cuerpo = new Contenedor("div");
        cuerpo
            .agregar(this.resumenEl)
            .agregar(this.tablaDetalle);

        this.establecerCuerpo(cuerpo);

        this.agregarBotonesAceptarCancelar({
            textoAceptar: "Cerrar",
            textoCancelar: "Cerrar",
            onAceptar: () => this.cerrar(),
            onCancelar: () => this.cerrar(),
            cerrarAlAceptar: true
        });
    }

    /**
     * @param {object} factura - { idFactura, fecha, responsable, importe }
     * @param {Array} lineas - [{
     *   idDetalle,
     *   detalle,          // nombre del producto
     *   precio,
     *   cantidad,
     *   importe,
     *   participantes: { "Ana": true } | { "Ana": 12.5 } | ["Ana","Luis"]
     * }]
     * @param {string[]} nombresParticipantes - columnas dinámicas
     */
    cargar(factura, lineas = [], nombresParticipantes = []) {
        this.establecerTitulo(
            `Factura ${factura?.idFactura ?? ""} — ${factura?.responsable ?? ""}`
        );

        this.resumenEl.elemento.textContent =
            `Fecha: ${factura?.fecha ?? "—"} | ` +
            `Responsable: ${factura?.responsable ?? "—"} | ` +
            `Importe: ${
                factura?.importe != null
                    ? Number(factura.importe).toFixed(2)
                    : "—"
            }`;

        // Si no vienen nombres, se deducen de las líneas
        let participantes = [...nombresParticipantes];
        if (!participantes.length) {
            const set = new Set();
            lineas.forEach((l) => {
                const p = l.participantes;
                if (Array.isArray(p)) {
                    p.forEach((n) => set.add(String(n)));
                } else if (p && typeof p === "object") {
                    Object.keys(p).forEach((n) => set.add(n));
                }
            });
            participantes = [...set].sort();
        }

        const encabezados = [
            "ID detalle",
            "Detalle",
            "Precio",
            "Cantidad",
            "Importe",
            ...participantes
        ];
        this.tablaDetalle.establecerEncabezados(encabezados);
        this.tablaDetalle.limpiarCuerpo();

        lineas.forEach((l) => {
            const celdas = [
                l.idDetalle ?? "",
                l.detalle ?? l.producto ?? "",
                l.precio != null ? Number(l.precio).toFixed(2) : "—",
                l.cantidad ?? "",
                l.importe != null ? Number(l.importe).toFixed(2) : "—"
            ];

            const mapa = this._normalizarParticipantesLinea(l.participantes);

            participantes.forEach((nombre) => {
                const valor = mapa[nombre];
                if (valor === undefined || valor === null || valor === false) {
                    celdas.push("—");
                } else if (valor === true) {
                    celdas.push("Sí");
                } else if (typeof valor === "number" || !Number.isNaN(Number(valor))) {
                    const n = Number(valor);
                    celdas.push(n > 0 ? n.toFixed(2) : "—");
                } else {
                    celdas.push(String(valor));
                }
            });

            this.tablaDetalle.agregarFila(celdas);
        });

        return this;
    }

    /**
     * Acepta:
     * - ["Ana", "Luis"]
     * - { Ana: true, Luis: false }
     * - { Ana: 12.5, Luis: 0 }
     */
    _normalizarParticipantesLinea(participantes) {
        if (!participantes) return {};

        if (Array.isArray(participantes)) {
            const mapa = {};
            participantes.forEach((n) => {
                mapa[String(n)] = true;
            });
            return mapa;
        }

        if (typeof participantes === "object") {
            return { ...participantes };
        }

        return {};
    }

    mostrarModal() {
        this.abrir();
        return this;
    }
}
