import { Tabla, Boton } from "../../REGISTRO.js";

export class TablaPagosPendientes extends Tabla {

    constructor(config = {}, bus = null) {
        super({
            striped: true,
            hover: true,
            ...config
        });

        this.bus = bus;
        this.botones = [];

        this.elemento.classList.add("caption-top");
        const caption = document.createElement("caption");
        caption.textContent = config.titulo || "Pagos pendientes";
        caption.className = "fw-bold fs-5 text-dark";
        this.elemento.insertBefore(caption, this.elemento.firstChild);

        this.establecerEncabezados([
            "ID pago",
            "De",
            "A",
            "Importe",
            "Acciones"
        ]);
    }

    _formatearImporte(valor) {
        const num = Number(valor);
        if (!Number.isFinite(num)) return "$0.00";
        return `$${num.toFixed(2)}`;
    }

    cargarPagos(pagos = []) {
        this._limpiarBotones();

        const filasNormalizadas = (Array.isArray(pagos) ? pagos : []).map((pago) => {
            const de = String(pago.de ?? pago.deudor ?? "").trim();
            const a = String(pago.a ?? pago.acreedor ?? "").trim();
            const importeNum = Number(pago.importe ?? 0);

            return {
                ...pago,
                idPago: String(pago.idPago ?? "").trim(),
                deudor: pago.deudor ?? de,
                acreedor: pago.acreedor ?? a,
                de,
                a,
                importe: this._formatearImporte(importeNum),
                importeNumerico: Number.isFinite(importeNum) ? importeNum : 0
            };
        });

        this.cargarDatos(
            filasNormalizadas,
            ["idPago", "de", "a", "importe"],
            (pago) => {
                const btn = new Boton({
                    texto: "Pagar",
                    className: "btn btn-sm btn-primary",
                    eventos: {
                        click: () => {
                            if (this.bus) {
                                this.bus.emit("pago:pagar", pago);
                            }
                        }
                    }
                });
                this.botones.push(btn);
                return btn;
            }
        );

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
