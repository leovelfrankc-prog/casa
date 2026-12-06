import {
    Tabla,
    Boton,
    Contenedor
} from "../../REGISTRO.js";

export class TablaFacturasPendientes extends Contenedor {

    constructor(config = {}, bus = null) {
        super("div", {
            className: "w-100"
        });

        this.bus = bus;
        this.onRevisar =
            typeof config.onRevisar === "function"
                ? config.onRevisar
                : null;
        this.botones = [];

        // Título
        const titulo = document.createElement("h5");
        titulo.className = "mb-3 fw-bold";
        titulo.textContent =
            config.titulo || "Facturas pendientes por revisar";
        this.elemento.appendChild(titulo);

        // Tabla (ya es <table class="table w-100 ...">)
        this.tabla = new Tabla({
            striped: true,
            hover: true
        });

        this.tabla.establecerEncabezados([
            "ID",
            "Fecha",
            "Comercio / Concepto",
            "Total",
            "Acciones"
        ]);

        // Sin div extra que comprima: la tabla va directa al contenedor
        this.agregar(this.tabla);
    }

    cargarFacturas(
        facturas = [],
        claves = ["id", "fecha", "concepto", "total"]
    ) {
        this._limpiarBotones();

        this.tabla.cargarDatos(facturas, claves, (factura) => {
            const btnRevisar = new Boton({
                texto: "Revisar",
                className: "btn btn-sm btn-primary",
                eventos: {
                    click: () => {
                        if (this.onRevisar) this.onRevisar(factura);
                        if (this.bus) this.bus.emit("factura:revisar", factura);
                    }
                }
            });
            this.botones.push(btnRevisar);
            return btnRevisar;
        });

        return this;
    }

    limpiar() {
        this._limpiarBotones();
        this.tabla.limpiarCuerpo();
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
        if (this.tabla && typeof this.tabla.destruir === "function") {
            this.tabla.destruir();
        }
        return super.destruir();
    }
}
