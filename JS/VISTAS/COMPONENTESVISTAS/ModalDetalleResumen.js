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
        this.resumenEl.elemento.className = "text-muted small mb-3";

        this.tablaDetalle = new Tabla({
            striped: true,
            hover: true,
            small: true,
            className: "table table-striped table-hover table-sm align-middle mb-0 text-nowrap"
        });

        // Contenedor con scroll horizontal real para móviles
        this.contenedorTabla = new Contenedor("div", {
            className: "table-responsive border rounded",
            atributos: {
                style: "max-height: 60vh; overflow: auto; -webkit-overflow-scrolling: touch;"
            }
        });
        this.contenedorTabla.agregar(this.tablaDetalle);

        const cuerpo = new Contenedor("div", {
            className: "w-100"
        });
        cuerpo
            .agregar(this.resumenEl)
            .agregar(this.contenedorTabla);

        this.establecerCuerpo(cuerpo);

        const btnCerrar = new Boton({
            texto: "Cerrar",
            className: "btn btn-secondary",
            eventos: {
                click: () => this.cerrar()
            }
        });

        this.agregarBotones(btnCerrar);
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

        // Reiniciar posición del scroll al abrir una factura distinta
        if (this.contenedorTabla?.elemento) {
            this.contenedorTabla.elemento.scrollLeft = 0;
            this.contenedorTabla.elemento.scrollTop = 0;
        }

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
