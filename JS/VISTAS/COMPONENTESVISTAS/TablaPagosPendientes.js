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
        if (!tablaEl || !tablaEl.parentNode || !this.controles?.elemento) return;

        if (!this._controlesInsertados || !this.controles.elemento.parentNode) {
            tablaEl.parentNode.insertBefore(this.controles.elemento, tablaEl);
            this._controlesInsertados = true;
        }
    }

    _formatearImporte(valor) {
        if (typeof valor === "string" && valor.trim().startsWith("$")) {
            return valor.trim();
        }
        const num = Number(valor);
        if (!Number.isFinite(num)) return "$0.00";
        return `$${num.toFixed(2)}`;
    }

    _normalizarLista(lista = []) {
        return (Array.isArray(lista) ? lista : []).map((pago) => {
            const de = String(pago?.de ?? pago?.deudor ?? pago?.nombreDeudor ?? "").trim();
            const a = String(pago?.a ?? pago?.acreedor ?? pago?.nombreAcreedor ?? "-").trim();
            const importeNum = Number(
                typeof pago?.importe === "string"
                    ? pago.importe.replace(/[^0-9.-]/g, "")
                    : (pago?.importe ?? 0)
            );

            return {
                ...pago,
                idPago: String(pago?.idPago ?? "").trim(),
                deudor: pago?.deudor ?? de,
                acreedor: pago?.acreedor ?? a,
                de,
                a,
                importe: this._formatearImporte(pago?.importe ?? importeNum),
                importeNumerico: Number.isFinite(importeNum) ? importeNum : 0,
                evidencia: String(pago?.evidencia ?? pago?.urlEvidencia ?? "").trim()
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

        this._renderizarVistaActual();
        return this;
    }

    _renderizarVistaActual() {
        this._asegurarControlesEnDOM();
        this._limpiarBotones();

        const esPorPagar = this.vistaActual === "porPagar";
        const filas = esPorPagar ? this.pagosPorPagar : this.pagosPorCobrar;

        if (this.btnToggleVista?.elemento) {
            this.btnToggleVista.elemento.textContent = esPorPagar
                ? "Ver por cobrar"
                : "Ver por pagar";
        }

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

        // Si la tabla se montó después de cargarDatos, asegura que el botón quede insertado
        this._asegurarControlesEnDOM();
    }

    _alternarVista() {
        this.vistaActual = this.vistaActual === "porPagar" ? "porCobrar" : "porPagar";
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
