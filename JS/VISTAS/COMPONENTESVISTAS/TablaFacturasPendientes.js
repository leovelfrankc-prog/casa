import {
    Tabla,
    Boton
} from "../../JS/REGISTRO.js";

export class TablaFacturasPendientes extends Tabla {

    constructor(config = {}, bus = null) {

        super({
            striped: true,
            hover: true,
            ...config
        });

        this.bus = bus;

        this.onRevisar =
            typeof config.onRevisar === "function"
                ? config.onRevisar
                : null;

        this.botones = [];

        this.establecerEncabezados([
            "ID",
            "Fecha",
            "Comercio / Concepto",
            "Total",
            "Acciones"
        ]);
    }

    cargarFacturas(
        facturas = [],
        claves = [
            "id",
            "fecha",
            "concepto",
            "total"
        ]
    ) {

        this._limpiarBotones();

        this.cargarDatos(
            facturas,
            claves,
            factura => {

                const btnRevisar =
                    new Boton({
                        texto: "Revisar",
                        className:
                            "btn btn-sm btn-primary",

                        eventos: {
                            click: () => {

                                if (
                                    this.onRevisar
                                ) {

                                    this.onRevisar(
                                        factura
                                    );

                                }

                                if (
                                    this.bus
                                ) {

                                    this.bus.emit(
                                        "factura:revisar",
                                        factura
                                    );

                                }

                            }
                        }
                    });

                this.botones.push(
                    btnRevisar
                );

                return btnRevisar;
            }
        );

        return this;
    }

    limpiar() {

        this._limpiarBotones();

        this.limpiarCuerpo();

        return this;

    }

    _limpiarBotones() {

        for (const btn of this.botones) {

            if (
                btn &&
                typeof btn.destruir === "function"
            ) {

                btn.destruir();

            }

        }

        this.botones = [];

    }

    destruir() {

        this._limpiarBotones();

        return super.destruir();

    }

}
