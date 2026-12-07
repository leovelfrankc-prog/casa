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
        this.nombresUsuarios = []; // columnas dinámicas (deudores)

        this.elemento.classList.add("caption-top");
        const caption = document.createElement("caption");
        caption.textContent = config.titulo || "Resumen mensual de facturas";
        caption.className = "fw-bold fs-5 text-dark";
        this.elemento.insertBefore(caption, this.elemento.firstChild);
    }

    /**
     * @param {Array} filas - [{ idFactura, fecha, responsable, deudas: { Nombre: monto } }]
     * @param {string[]} nombresUsuarios - nombres de columnas dinámicas
     */
    cargarResumen(filas = [], nombresUsuarios = []) {
        this._limpiarBotones();
        this.nombresUsuarios = nombresUsuarios;

        // Encabezados fijos + dinámicos + acciones
        const encabezados = [
            "ID factura",
            "Fecha",
            "Responsable",
            ...nombresUsuarios,
            "Acciones"
        ];
        this.establecerEncabezados(encabezados);

        this.limpiarCuerpo();

        filas.forEach((fila) => {
            const celdas = [
                fila.idFactura ?? "",
                fila.fecha ?? "",
                fila.responsable ?? ""
            ];

            // Monto que cada usuario adeuda al responsable
            nombresUsuarios.forEach((nombre) => {
                const monto = Number(fila.deudas?.[nombre] ?? 0);
                celdas.push(monto > 0 ? monto.toFixed(2) : "—");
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
