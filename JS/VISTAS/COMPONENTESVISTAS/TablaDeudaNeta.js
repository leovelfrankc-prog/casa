import { Tabla } from "../../REGISTRO.js";

export class TablaDeudaNeta extends Tabla {

    constructor(config = {}, bus = null) {
        super({
            striped: true,
            hover: true,
            bordered: true,
            small: true,
            ...config
        });

        this.bus = bus;

        this.elemento.classList.add("caption-top");
        const caption = document.createElement("caption");
        caption.textContent = config.titulo || "Deuda neta entre usuarios";
        caption.className = "fw-bold fs-5 text-dark";
        this.elemento.insertBefore(caption, this.elemento.firstChild);
    }

    /**
     * @param {string[]} nombres - mismos en filas y columnas
     * @param {Object} matriz - matriz[deudor][acreedor] = monto neto
     *   (cuánto debe `deudor` a `acreedor` después del neteo)
     */
    cargarMatriz(nombres = [], matriz = {}) {
        // Primera columna = "De \ A", luego cada usuario
        this.establecerEncabezados(["De \\ A", ...nombres]);
        this.limpiarCuerpo();

        nombres.forEach((deudor) => {
            const celdas = [deudor];

            nombres.forEach((acreedor) => {
                if (deudor === acreedor) {
                    celdas.push("—");
                    return;
                }
                const monto = Number(matriz?.[deudor]?.[acreedor] ?? 0);
                celdas.push(monto > 0 ? monto.toFixed(2) : "—");
            });

            this.agregarFila(celdas);
        });

        return this;
    }
}
