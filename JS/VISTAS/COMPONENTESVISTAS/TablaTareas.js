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
        this.vistaActual = "casa";                 // ← por defecto casa
        this.idUsuarioActual = config.idUsuario || null;
        this.tipoTareaActual = "usuario";
        this._controlesInsertados = false;

        // Todas las tareas que conoce esta tabla (vienen del motor)
        this._todasLasTareas = [];

        // Caption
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

        this._crearControles();
        this._crearModal();
    }

    // ------------------------------------------------------------------
    // Controles
    // ------------------------------------------------------------------
    _crearControles() {
        this.controles = new Contenedor("div", {
            className: "d-flex flex-wrap gap-2 mb-3 align-items-center"
        });

        // Como empezamos en "casa", el botón invita a ver las del usuario
        this.btnToggleVista = new Boton({
            texto: "Ver mis tareas",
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
    }

    _asegurarControlesEnDOM() {
        if (this._controlesInsertados) return;

        const tablaEl = this.elemento;
        if (!tablaEl || !tablaEl.parentNode) return;

        tablaEl.parentNode.insertBefore(this.controles.elemento, tablaEl);
        this._controlesInsertados = true;
    }

    // ------------------------------------------------------------------
    // API pública
    // ------------------------------------------------------------------
    setIdUsuario(idUsuario) {
        this.idUsuarioActual = idUsuario || null;
        return this;
    }

    /**
     * Recibe TODAS las tareas del motor y muestra según la vista actual.
     */
    cargarTareas(tareas = []) {
        this._asegurarControlesEnDOM();
        this._todasLasTareas = Array.isArray(tareas) ? [...tareas] : [];
        this._renderizarVistaActual();
        return this;
    }

    /**
     * Filtra y pinta según this.vistaActual
     */
    _renderizarVistaActual() {
        const tareasFiltradas = this._filtrarTareas(this.vistaActual);
        this._limpiarBotones();

        this.cargarDatos(
            tareasFiltradas,
            ["idTarea", "tarea"],
            (tarea) => {
                const btn = new Boton({
                    texto: "Ejecutar",                         // ← nombre correcto
                    className: "btn btn-sm btn-success",
                    eventos: {
                        click: () => this._ejecutarTarea(tarea)
                    }
                });
                this.botones.push(btn);
                return btn;
            }
        );
    }

    _filtrarTareas(vista) {
        if (vista === "casa") {
            return this._todasLasTareas.filter(t =>
                String(t.idUsuario ?? "").trim().toLowerCase() === "casa"
            );
        }

        // vista === "usuario"
        const id = String(this.idUsuarioActual ?? "").trim().toLowerCase();
        if (!id) return [];

        return this._todasLasTareas.filter(t => {
            const asignado = String(t.idUsuario ?? "").trim().toLowerCase();
            // Incluye las del usuario + las de casa (como definimos al inicio)
            return asignado === id || asignado === "casa";
        });
    }

    // ------------------------------------------------------------------
    // Alternar vista
    // ------------------------------------------------------------------
    _alternarVista() {
        if (this.vistaActual === "casa") {
            this.vistaActual = "usuario";
            this.btnToggleVista.elemento.textContent = "Ver tareas de casa";
        } else {
            this.vistaActual = "casa";
            this.btnToggleVista.elemento.textContent = "Ver mis tareas";
        }

        // 1. Cambio instantáneo (filtrado local)
        this._renderizarVistaActual();

        // 2. Aviso al resto de la app (VistaInicio puede pedir datos frescos si quiere)
        this.bus?.emit("tareas:cambiarVista", {
            vista: this.vistaActual,
            idUsuario: this.vistaActual === "usuario" ? this.idUsuarioActual : "casa"
        });
    }

    // ------------------------------------------------------------------
    // Ejecutar tarea (optimista + back en segundo plano)
    // ------------------------------------------------------------------
    _ejecutarTarea(tarea) {
        const idTarea = String(tarea?.idTarea ?? "").trim();
        if (!idTarea) return;

        // ----- Primer plano: actualización optimista -----
        const backup = [...this._todasLasTareas];

        // Quitamos la tarea de la lista local
        this._todasLasTareas = this._todasLasTareas.filter(t =>
            String(t.idTarea ?? "").trim() !== idTarea
        );

        // Re-render inmediato
        this._renderizarVistaActual();

        // Avisamos a la vista/motor para que actualice su caché
        this.bus?.emit("tarea:ejecutadaLocal", {
            idTarea,
            tarea
        });

        // ----- Segundo plano: llamada al backend -----
        this.bus?.emit("tarea:ejecutar", {
            idTarea,
            tarea,
            // Callback de error para poder revertir
            onError: (error) => {
                console.error("[TablaListaTareas] Error al ejecutar tarea", error);
                // Revertimos
                this._todasLasTareas = backup;
                this._renderizarVistaActual();
                alert(error?.message || "No se pudo ejecutar la tarea. Se restauró la lista.");
            }
        });
    }

    // ------------------------------------------------------------------
    // Modal agregar tarea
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

        if (this.controles?.elemento?.parentNode) {
            this.controles.elemento.remove();
        }

        if (this.modal) {
            this.modal.cerrar();
            if (typeof this.modal.destruir === "function") {
                this.modal.destruir();
            } else {
                this.modal.elemento?.remove();
            }
        }

        return super.destruir();
    }
}
