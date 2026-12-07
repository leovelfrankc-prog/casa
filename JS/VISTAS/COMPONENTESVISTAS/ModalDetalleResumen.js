import { Modal, Tabla, Contenedor, Componente } from "../../REGISTRO.js";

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

        this.tablaProductos = new Tabla({
            striped: true,
            hover: true,
            small: true
        });
        this.tablaProductos.establecerEncabezados([
            "Producto",
            "Cantidad",
            "Importe",
            "Participantes"
        ]);

        this.tablaDeudas = new Tabla({
            striped: true,
            hover: true,
            small: true
        });
        this.tablaDeudas.establecerEncabezados([
            "Deudor",
            "Monto"
        ]);

        const tituloProd = new Componente("h6");
        tituloProd.elemento.className = "fw-bold mt-2";
        tituloProd.elemento.textContent = "Productos / líneas";

        const tituloDeudas = new Componente("h6");
        tituloDeudas.elemento.className = "fw-bold mt-3";
        tituloDeudas.elemento.textContent = "Deudas por participante";

        const cuerpo = new Contenedor("div");
        cuerpo
            .agregar(this.resumenEl)
            .agregar(tituloProd)
            .agregar(this.tablaProductos)
            .agregar(tituloDeudas)
            .agregar(this.tablaDeudas);

        this.establecerCuerpo(cuerpo);

        this.agregarBotonesAceptarCancelar({
            textoAceptar: "Cerrar",
            textoCancelar: "Cerrar",
            onAceptar: () => this.cerrar(),
            onCancelar: () => this.cerrar(),
            cerrarAlAceptar: true
        });
        // Si solo quieres un botón, puedes dejar solo Aceptar y ocultar cancelar después
    }

    /**
     * @param {object} factura - { idFactura, fecha, responsable }
     * @param {Array} lineas - [{ producto, cantidad, importe, participantes: string[] }]
     * @param {Array} deudas - [{ deudor, monto }]
     */
    cargar(factura, lineas = [], deudas = []) {
        this.establecerTitulo(
            `Factura ${factura?.idFactura ?? ""} — ${factura?.responsable ?? ""}`
        );

        this.resumenEl.elemento.textContent =
            `Fecha: ${factura?.fecha ?? "—"} | Responsable: ${factura?.responsable ?? "—"}`;

        this.tablaProductos.limpiarCuerpo();
        lineas.forEach((l) => {
            this.tablaProductos.agregarFila([
                l.producto ?? "",
                l.cantidad ?? "",
                Number(l.importe ?? 0).toFixed(2),
                Array.isArray(l.participantes)
                    ? l.participantes.join(", ")
                    : (l.participantes || "—")
            ]);
        });

        this.tablaDeudas.limpiarCuerpo();
        deudas.forEach((d) => {
            this.tablaDeudas.agregarFila([
                d.deudor ?? "",
                Number(d.monto ?? 0).toFixed(2)
            ]);
        });

        return this;
    }

    mostrarModal() {
        this.abrir();
        return this;
    }
}
