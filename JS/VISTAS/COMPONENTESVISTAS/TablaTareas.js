import { Tabla, Boton, Modal, Contenedor, Componente } from "../../REGISTRO.js";

export class TablaListaTareas extends Tabla {

    constructor(config = {}, bus = null) {
        super({
            striped: true,
            hover: true,
            ...config
        });

        this.bus = bus;
        this.botones = [];
        this.vistaActual = "usuario";          // "usuario" | "casa"
        this.idUsuarioActual = config.idUsuario || null;
        this.tipoTareaActual = "usuario";

        // ------------------------------------------------------------------
        // Contenedor principal (controles + tabla)
        // ------------------------------------------------------------------
        this.wrapper = new Contenedor("div", {
            className: "tabla-lista-tareas"
        });

        // Controles
        this.controles = new Contenedor("div", {
            className: "d-flex flex-wrap gap-2 mb-3 align-items-center"
        });

        this.btnToggleVista = new Boton({
            texto: "Ver tareas de casa",
            className: "btn btn-sm btn-outline-primary",
            eventos: {
                click: () => this._alternarVista()
            }
        });

        this.btnAgregarMiTarea = new Boton({
            texto: "Agregar mi tarea",
            className: "btn btn-sm btn-primary",
            eventos: {
                click: () => this._abrirModalAgregar("usuario")
            }
        });

        this.btnAgregarTareaCasa = new Boton({
            texto: "Agregar tarea casa",
            className: "btn btn-sm btn-secondary",
            eventos: {
                click: () => this._abrirModalAgregar("casa")
            }
        });

        this.controles
            .agregar(this.btnToggleVista)
            .agregar(this.btnAgregarMiTarea)
            .agregar(this.btnAgregarTareaCasa);

        // Caption de la tabla
        this.elemento.classList.add("caption-top");
        const caption = document.createElement("caption");
        caption.textContent = config.titulo || "Lista de tareas";
        caption.className = "fw-bold fs-5 text-dark";
        this.elemento.insertBefore(caption, this.elemento.firstChild);

        this.establecerEncabezados([
            "ID tarea",
            "Tarea",
            "Acciones"
        ]);

        // Armamos el wrapper: controles + tabla
        this.wrapper
            .agregar(this.controles)
            .agregar(this);                 // "this" es la Tabla

        // Modal
        this._crearModal();
    }

    // ------------------------------------------------------------------
    // Importante: cuando alguien pida el elemento de la tabla,
    // devolvemos el wrapper completo
    // ------------------------------------------------------------------
    get elemento() {
        // Si alguien accede a .elemento antes de que exista el wrapper
        return this.wrapper ? this.wrapper.elemento : super.elemento;
    }

    // Si tu clase base Tabla tiene un método para obtener el elemento real:
    get tablaElemento() {
        return super.elemento;
    }

    // ------------------------------------------------------------------
    // Carga de datos
    // ------------------------------------------------------------------
    cargarTareas(tareas = []) {
        this._limpiarBotones();

        this.cargarDatos(
            tareas,
            ["idTarea", "tarea"],
            (tarea) => {
                const btn = new Boton({
                    texto: "Ejecutada",
                    className: "btn btn-sm btn-success",
                    eventos: {
                        click: () => {
                            this.bus?.emit("tarea:ejecutada", tarea);
                        }
                    }
                });
                this.botones.push(btn);
                return btn;
            }
        );

        return this;
    }

    // ------------------------------------------------------------------
    // Alternar vista
    // ------------------------------------------------------------------
    _alternarVista() {
        if (this.vistaActual === "usuario") {
            this.vistaActual = "casa";
            this.btnToggleVista.elemento.textContent = "Ver mis tareas";
            this.bus?.emit("tareas:cambiarVista", { vista: "casa" });
        } else {
            this.vistaActual = "usuario";
            this.btnToggleVista.elemento.textContent = "Ver tareas de casa";
            this.bus?.emit("tareas:cambiarVista", {
                vista: "usuario",
                idUsuario: this.idUsuarioActual
            });
        }
    }

    // ------------------------------------------------------------------
    // Modal
    // ------------------------------------------------------------------
    _crearModal() {
        this.modal = new Modal({
            titulo: "Nueva tarea"
        });

        this.inputDesc = new Componente("textarea", {
            className: "form-control",
            atributos: {
                rows: "3",
                placeholder: "Escribe la tarea..."
            }
        });

        this.lblTipo = new Componente("div", {
            className: "form-text text-muted mt-2"
        });

        const cuerpo = new Contenedor("div");
        cuerpo
            .agregar(new Componente("label", {
                className: "form-label",
                texto: "Descripción de la tarea"
            }))
            .agregar(this.inputDesc)
            .agregar(this.lblTipo);

        this.modal.establecerCuerpo(cuerpo);

        this.modal.agregarBotonesAceptarCancelar({
            textoAceptar: "Guardar",
            textoCancelar: "Cancelar",
            claseAceptar: "btn btn-primary",
            claseCancelar: "btn btn-secondary",
            onAceptar: () => this._guardarTarea(),
            onCancelar: () => {},
            cerrarAlAceptar: false
        });
    }

    _abrirModalAgregar(tipo) {
        this.tipoTareaActual = tipo;

        this.inputDesc.elemento.value = "";
        this.inputDesc.elemento.classList.remove("is-invalid");

        this.lblTipo.elemento.textContent = tipo === "casa"
            ? "Se creará como tarea común de la casa"
            : "Se creará como tu tarea personal";

        this.modal.establecerTitulo(
            tipo === "casa" ? "Nueva tarea de casa" : "Nueva tarea personal"
        );

        this.modal.abrir();
        setTimeout(() => this.inputDesc.elemento.focus(), 250);
    }

    _guardarTarea() {
        const descripcion = this.inputDesc.elemento.value.trim();

        if (!descripcion) {
            this.inputDesc.elemento.classList.add("is-invalid");
            return;
        }

        this.inputDesc.elemento.classList.remove("is-invalid");

        const payload = {
            tarea: descripcion,
            tipo: this.tipoTareaActual,
            idUsuario: this.tipoTareaActual === "casa"
                ? "casa"
                : this.idUsuarioActual
        };

        this.bus?.emit("tarea:agregar", payload);
        this.modal.cerrar();
    }

    // ------------------------------------------------------------------
    // Limpieza
    // ------------------------------------------------------------------
    _limpiarBotones() {
        for (const btn of this.botones) {
            if (btn && typeof btn.destruir === "function") btn.destruir();
        }
        this.botones = [];
    }

    destruir() {
        this._limpiarBotones();

        [this.btnToggleVista, this.btnAgregarMiTarea, this.btnAgregarTareaCasa]
            .forEach(b => b?.destruir?.());

        if (this.modal) {
            this.modal.cerrar();
            if (typeof this.modal.destruir === "function") {
                this.modal.destruir();
            } else {
                this.modal.elemento?.remove();
            }
        }

        // Eliminamos el wrapper completo
        this.wrapper?.elemento?.remove();

        return super.destruir();
    }
}
