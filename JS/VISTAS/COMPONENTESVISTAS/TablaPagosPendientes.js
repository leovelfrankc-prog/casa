import { Tabla, Boton, Contenedor } from "../../REGISTRO.js";

export class TablaPagosPendientes extends Tabla {

    constructor(config = {}, bus = null) {
        super({
            striped: true,
            hover: true,
            ...config
        });

        this.bus = bus;
        this.botones = [];
        this.vistaActual = "porPagar"; // "porPagar" | "porCobrar"
        this._controlesInsertados = false;

        this.pagosPorPagar = [];
        this.pagosPorCobrar = [];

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

        this._crearControles();
    }

    _crearControles() {
        this.controles = new Contenedor("div", {
            className: "d-flex flex-wrap gap-2 mb-3 align-items-center"
        });

        this.btnToggleVista = new Boton({
            texto: "Ver por cobrar",
            className: "btn btn-sm btn-outline-primary",
            eventos: {
                click: () => this._alternarVista()
            }
        });

        this.controles.agregar(this.btnToggleVista);
    }

    _asegurarControlesEnDOM() {
        const tablaEl = this.elemento;
        if (!tablaEl || !tablaEl.parentNode) return;

        if (!this._controlesInsertados || !this.controles.elemento.parentNode) {
            tablaEl.parentNode.insertBefore(this.controles.elemento, tablaEl);
            this._controlesInsertados = true;
        }
    }

    _formatearImporte(valor) {
        const num = Number(valor);
        if (!Number.isFinite(num)) return "$0.00";
        return `$${num.toFixed(2)}`;
    }

    _normalizarLista(lista = []) {
        return (Array.isArray(lista) ? lista : []).map((pago) => {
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
    }

    cargarPagos(pagos = { porPagar: [], porCobrar: [] }) {
        if (Array.isArray(pagos)) {
            this.pagosPorPagar = this._normalizarLista(pagos);
            this.pagosPorCobrar = [];
        } else if (pagos && typeof pagos === "object") {
            this.pagosPorPagar = this._normalizarLista(pagos.porPagar);
            this.pagosPorCobrar = this._normalizarLista(pagos.porCobrar);
        } else {
            this.pagosPorPagar = [];
            this.pagosPorCobrar = [];
        }

        this._asegurarControlesEnDOM();
        this._renderizarVistaActual();
        return this;
    }

    _renderizarVistaActual() {
        this._asegurarControlesEnDOM();
        this._limpiarBotones();

        const esPorPagar = this.vistaActual === "porPagar";
        const filas = esPorPagar ? this.pagosPorPagar : this.pagosPorCobrar;

        this.cargarDatos(
            filas,
            ["idPago", "de", "a", "importe"],
            (pago) => {
                const btn = new Boton({
                    texto: esPorPagar ? "Pagar" : "Revisar",
                    className: esPorPagar
                        ? "btn btn-sm btn-primary"
                        : "btn btn-sm btn-outline-success",
                    eventos: {
                        click: () => {
                            if (!this.bus) return;
                            if (esPorPagar) {
                                this.bus.emit("pago:pagar", pago);
                            } else {
                                this.bus.emit("pago:revisar", pago);
                            }
                        }
                    }
                });
                this.botones.push(btn);
                return btn;
            }
        );
    }

    _alternarVista() {
        if (this.vistaActual === "porPagar") {
            this.vistaActual = "porCobrar";
            this.btnToggleVista.elemento.textContent = "Ver por pagar";
        } else {
            this.vistaActual = "porPagar";
            this.btnToggleVista.elemento.textContent = "Ver por cobrar";
        }

        this._renderizarVistaActual();

        this.bus?.emit("pagos:cambiarVista", {
            vista: this.vistaActual
        });
    }

    _limpiarBotones() {
        for (const btn of this.botones) {
            if (btn && typeof btn.destruir === "function") btn.destruir();
        }
        this.botones = [];
    }

    destruir() {
        this._limpiarBotones();
        this.btnToggleVista?.destruir?.();
        if (this.controles?.elemento?.parentNode) {
            this.controles.elemento.remove();
        }
        return super.destruir();
    }
}
