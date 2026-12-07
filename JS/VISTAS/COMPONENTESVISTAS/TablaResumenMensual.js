import { Tabla, Boton } from "../../REGISTRO.js";

export class TablaResumenMensual extends Tabla {

    constructor(config = {}, bus = null) {
        super({
            striped: true,
            hover: true,
            ...config
        });

        this.bus = bus;
        this.botones = [];
        this.participantes = []; // nombres de columnas dinámicas

        this.elemento.classList.add("caption-top");
        const caption = document.createElement("caption");
        caption.textContent = config.titulo || "Resumen mensual de facturas";
        caption.className = "fw-bold fs-5 text-dark";
        this.elemento.insertBefore(caption, this.elemento.firstChild);
    }

    /**
     * @param {Array} filas
     *  [{
     *    idFactura,
     *    fecha,
     *    responsable,
     *    importe,
     *    participantes: { "Ana": 12.5, "Luis": 0 }  // monto por participante
     *  }]
     * @param {string[]} participantes - nombres para columnas dinámicas
     */
    cargarResumen(filas = [], participantes = []) {
        this._limpiarBotones();
        this.participantes = participantes;

        const encabezados = [
            "ID factura",
            "Fecha",
            "Responsable",
            "Importe",
            ...participantes,
            "Acciones"
        ];
        this.establecerEncabezados(encabezados);
        this.limpiarCuerpo();

        filas.forEach((fila) => {
            const celdas = [
                fila.idFactura ?? "",
                fila.fecha ?? "",
                fila.responsable ?? "",
                fila.importe != null && fila.importe !== ""
                    ? Number(fila.importe).toFixed(2)
                    : "—"
            ];

            // Columnas dinámicas: un campo por participante
            participantes.forEach((nombre) => {
                const valor = fila.participantes?.[nombre];
                if (valor === undefined || valor === null || valor === "") {
                    celdas.push("—");
                } else if (typeof valor === "number" || !Number.isNaN(Number(valor))) {
                    const n = Number(valor);
                    celdas.push(n > 0 ? n.toFixed(2) : "—");
                } else {
                    celdas.push(String(valor));
                }
            });

            const btnVer = new Boton({
                texto: "Ver",
                className: "btn btn-sm btn-outline-primary",
                eventos: {
                    click: () => {
                        if (this.bus) {
                            this.bus.emit("resumen:ver", fila);
                        }
                    }
                }
            });
            this.botones.push(btnVer);
            celdas.push(btnVer);

            this.agregarFila(celdas);
        });

        return this;
    }

    _limpiarBotones() {
        for (const btn of this.botones) {
            if (btn && typeof btn.destruir === "function") btn.destruir();
        }
        this.botones = [];
    }

    destruir() {
        this._limpiarBotones();
        return super.destruir();
    }
}
