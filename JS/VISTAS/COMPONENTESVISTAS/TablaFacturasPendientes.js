import {
    Tabla,
    Boton,
    Contenedor,
    Componente
} from "../../REGISTRO.js";

export class TablaFacturasPendientes extends Contenedor {

    constructor(config = {}, bus = null) {
        super("div", {
            className: config.className || "card shadow-sm mb-3"
        });

        this.bus = bus;

        this.onRevisar =
            typeof config.onRevisar === "function"
                ? config.onRevisar
                : null;

        this.botones = [];

        // Título
        const cabecera = new Contenedor("div", {
            className: "card-header bg-white"
        });

        const titulo = new Componente("h5");
        titulo.elemento.className = "mb-0 fw-bold";
        titulo.elemento.textContent =
            config.titulo || "Facturas pendientes por revisar";

        cabecera.agregar(titulo);

        // Cuerpo con la tabla
        const cuerpo = new Contenedor("div", {
            className: "card-body p-0"
        });

        this.tabla = new Tabla({
            striped: true,
            hover: true,
            className: "mb-0",
            ...(config.tabla || {})
        });

        this.tabla.establecerEncabezados([
            "ID",
            "Fecha",
            "Comercio / Concepto",
            "Total",
            "Acciones"
        ]);

        cuerpo.agregar(this.tabla);

        this.agregar(cabecera).agregar(cuerpo);
    }

    cargarFacturas(
        facturas = [],
        claves = ["id", "fecha", "concepto", "total"]
    ) {
        this._limpiarBotones();

        this.tabla.cargarDatos(
            facturas,
            claves,
            (factura) => {
                const btnRevisar = new Boton({
                    texto: "Revisar",
                    className: "btn btn-sm btn-primary",
                    eventos: {
                        click: () => {
                            if (this.onRevisar) {
                                this.onRevisar(factura);
                            }
                            if (this.bus) {
                                this.bus.emit("factura:revisar", factura);
                            }
                        }
                    }
                });

                this.botones.push(btnRevisar);
                return btnRevisar;
            }
        );

        return this;
    }

    limpiar() {
        this._limpiarBotones();
        this.tabla.limpiarCuerpo();
        return this;
    }

    _limpiarBotones() {
        for (const btn of this.botones) {
            if (btn && typeof btn.destruir === "function") {
                btn.destruir();
            }
        }
        this.botones = [];
    }

    // Compatibilidad si algo llama métodos de Tabla
    establecerEncabezados(headers) {
        this.tabla.establecerEncabezados(headers);
        return this;
    }

    limpiarCuerpo() {
        this.tabla.limpiarCuerpo();
        return this;
    }

    destruir() {
        this._limpiarBotones();

        if (this.tabla && typeof this.tabla.destruir === "function") {
            this.tabla.destruir();
        }

        return super.destruir();
    }
}
