import {
    Modal,
    Contenedor,
    Boton,
    Tabla
} from "../../REGISTRO.js";

export class ModalValidacionCompra extends Modal {

    constructor(config = {}, bus = null) {
        super({
            id: config.id || "modalValidacionCompra",
            titulo: "✨ Validación de Gastos Extraídos",
            ...config
        });

        this.bus = bus;
        this.items = [];

        this.establecerTamaño("lg");
        this._construirCuerpo();
        this._construirBotones();
    }

    _construirCuerpo() {
        this.tablaResultados = new Tabla({
            bordered: true,
            small: true,
            hover: true
        });

        this.tablaResultados.establecerEncabezados([
            "Producto",
            "Cantidad",
            "Precio",
            "Importe",
            "Acciones"
        ]);

        this.establecerCuerpo(this.tablaResultados);
    }

    _construirBotones() {
        this.agregarBotonesAceptarCancelar({
            textoAceptar: "💾 Guardar",
            textoCancelar: "Cancelar",
            onAceptar: () => {
                if (this.bus) {
                    this.bus.emit("compra:guardar", {
                        items: this.items || []
                    });
                }
            },
            onCancelar: () => this.cerrar(),
            cerrarAlAceptar: false
        });
    }

    cargarItems(items = []) {
        this.items = items;
        this.poblarTabla();
        return this;
    }

    poblarTabla() {
        this.tablaResultados.limpiarCuerpo();

        this.items.forEach((item, index) => {
            const btnEditar = new Boton({
                texto: "✏️",
                className: "btn btn-outline-primary btn-sm me-1"
            });

            const btnEliminar = new Boton({
                texto: "🗑️",
                className: "btn btn-outline-danger btn-sm"
            });

            btnEditar.elemento.addEventListener("click", () => {
                if (this.bus) {
                    this.bus.emit("compra:editarItem", { index, item });
                }
            });

            btnEliminar.elemento.addEventListener("click", () => {
                if (this.bus) {
                    this.bus.emit("compra:eliminarItem", { index });
                }
            });

            const acciones = new Contenedor("div", {
                className: "d-flex gap-1"
            });
            acciones.agregar(btnEditar).agregar(btnEliminar);

            this.tablaResultados.agregarFila([
                item.producto,
                item.cantidad,
                Number(item.precio).toFixed(2),
                Number(item.importe).toFixed(2),
                acciones
            ]);
        });

        return this;
    }

    mostrarModal() {
        this.abrir();
        return this;
    }
}
