import {
    Modal,
    Contenedor,
    Componente,
    Boton,
    Tabla
} from "../../REGISTRO.js";

export class ModalDetalleFactura extends Modal {

    constructor(config = {}, bus = null) {
        super({
            id: config.id || "modalDetalleFactura",
            titulo: "Detalle de factura",
            ...config
        });

        this.bus = bus;
        this.facturaActual = null;
        this.onCambiarParticipacion =
            typeof config.onCambiarParticipacion === "function"
                ? config.onCambiarParticipacion
                : null;

        this.botonesFila = [];

        this.establecerTamaño("lg");
        this._construirCuerpo();
        this._construirConfirmacion();
        this._construirBotonesPie();
    }

    _construirCuerpo() {
        const envoltorio = new Contenedor("div");

        this.resumenEl = new Componente("p");
        this.resumenEl.elemento.className = "text-muted mb-3";

        this.tablaDetalle = new Tabla({
            striped: true,
            hover: true,
            small: true
        });

        this.tablaDetalle.establecerEncabezados([
            "Descripción",
            "Cantidad",
            "Subtotal",
            "Participación"
        ]);

        envoltorio.agregar(this.resumenEl);
        envoltorio.agregar(this.tablaDetalle);
        this.establecerCuerpo(envoltorio);
    }

    _construirConfirmacion() {
        this.modalConfirmacion = new Modal({
            id: "modalConfirmacionDetalle",
            titulo: "Confirmar cambios"
        });

        this.modalConfirmacion.establecerTamaño("sm");

        const texto = new Componente("p");
        texto.elemento.textContent =
            "¿Deseas guardar los cambios de participación de esta factura?";

        this.modalConfirmacion.establecerCuerpo(texto);

        // Ajusta el nombre del método si en tu Modal se llama distinto
        this.modalConfirmacion.agregarBotonesAceptarCancelar({
            textoAceptar: "Aceptar",
            textoCancelar: "Cancelar",
            onAceptar: () => {
                // Por ahora solo prueba
                alert("Funciona: se confirmaron los cambios");

                // Más adelante aquí llamarás al motor / API
                // this.bus?.emit("factura:guardarParticipacion", {
                //   factura: this.facturaActual
                // });

                this.modalConfirmacion.cerrar();
                // this.cerrar(); // si también quieres cerrar el detalle
            },
            cerrarAlAceptar: false
        });
    }

    _construirBotonesPie() {
        // Si tu Modal ya tiene pie, usa el método que tengas.
        // Opción A: con agregarBotonesAceptarCancelar del propio modal de detalle
        if (typeof this.agregarBotonesAceptarCancelar === "function") {
            this.agregarBotonesAceptarCancelar({
                textoAceptar: "Guardar",
                textoCancelar: "Cerrar",
                onAceptar: () => this.pedirConfirmacion(),
                onCancelar: () => this.cerrar(),
                cerrarAlAceptar: false
            });
            return;
        }

        // Opción B: botón manual en el cuerpo
        const zonaBotones = new Contenedor("div", {
            className: "d-flex justify-content-end gap-2 mt-3"
        });

        const btnCerrar = new Boton({
            texto: "Cerrar",
            className: "btn btn-outline-secondary"
        });
        btnCerrar.elemento.addEventListener("click", () => this.cerrar());

        const btnGuardar = new Boton({
            texto: "Guardar",
            className: "btn btn-primary"
        });
        btnGuardar.elemento.addEventListener("click", () => this.pedirConfirmacion());

        zonaBotones.agregar(btnCerrar).agregar(btnGuardar);

        // Añadir al cuerpo actual
        const cuerpo = this.elemento?.querySelector(".modal-body") || this.elemento;
        if (cuerpo && zonaBotones.obtenerElemento) {
            cuerpo.appendChild(zonaBotones.obtenerElemento());
        }
    }

    pedirConfirmacion() {
        if (!this.facturaActual) {
            alert("No hay factura cargada.");
            return;
        }
        this.modalConfirmacion.abrir();
    }

    // ... deja el resto de métodos igual (cargarDetalle, mostrarModal, limpiar, etc.)
}
