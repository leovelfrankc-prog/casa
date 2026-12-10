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
        this.vistaActual = "casa"; // por defecto casa
        this.idUsuarioActual = config.idUsuario || null;
        this.tipoTareaActual = "usuario";
        this._controlesInsertados = false;
        this._ultimaListaRaw = [];

        // Las dos listas que usaremos para renderizar
        this.tareasCasa = [];
        this.tareasUsuario = [];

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
        const tablaEl = this.elemento;
        if (!tablaEl || !tablaEl.parentNode) return;

        if (!this._controlesInsertados || !this.controles.elemento.parentNode) {
            tablaEl.parentNode.insertBefore(this.controles.elemento, tablaEl);
            this._controlesInsertados = true;
        }
    }

    // ------------------------------------------------------------------
    // Normalización de tareas
    // ------------------------------------------------------------------
    _normalizarTarea(raw = {}) {
    const idTarea = String(
        raw.idTarea ?? raw.id_Tarea ?? raw.id ?? ""
    ).trim();

    const descripcion = String(
        raw.tarea ?? raw.descripcion ?? raw.nombre ?? raw.titulo ?? ""
    ).trim();

    const asignadoRaw = String(
        raw.idUsuario ?? raw.id_Usuario ?? raw.usuario ?? raw.asignado ?? ""
    ).trim();

    const tipoRaw = String(
        raw.tipo ?? raw.ambito ?? raw.destino ?? ""
    ).trim().toLowerCase();

    // Si el backend no envía idUsuario ni tipo, se trata como tarea común ("casa")
    const esCasa =
        (!asignadoRaw && !tipoRaw) ||
        asignadoRaw.toLowerCase() === "casa" ||
        tipoRaw === "casa";

    return {
        ...raw,
        idTarea,
        tarea: descripcion,
        idUsuario: asignadoRaw || "casa",
        _asignadoLower: (asignadoRaw || "casa").toLowerCase(),
        _esCasa: esCasa
    };
}
    // ------------------------------------------------------------------
    // API pública
    // ------------------------------------------------------------------
    setIdUsuario(idUsuario) {
        this.idUsuarioActual = idUsuario || null;
        if (this._ultimaListaRaw.length) {
            this._recalcularListas(this._ultimaListaRaw);
            this._renderizarVistaActual();
        }
        return this;
    }

    _recalcularListas(todasLasTareas = []) {
        const lista = (Array.isArray(todasLasTareas) ? todasLasTareas : [])
            .map(t => this._normalizarTarea(t));

        const idUsuario = String(this.idUsuarioActual ?? "").trim().toLowerCase();

        // Tareas comunes de la casa
        this.tareasCasa = lista.filter(t => t._esCasa);

        // Tareas propias del usuario + tareas de casa
        this.tareasUsuario = lista.filter(t => {
            if (t._esCasa) return true;
            return Boolean(idUsuario) && t._asignadoLower === idUsuario;
        });
    }

    /**
     * Punto de entrada principal.
     * Recibe TODAS las tareas y construye las dos listas internas.
     */
    cargarTareas(todasLasTareas = []) {
        this._ultimaListaRaw = Array.isArray(todasLasTareas) ? [...todasLasTareas] : [];
        this._recalcularListas(this._ultimaListaRaw);
        this._asegurarControlesEnDOM();
        this._renderizarVistaActual();
        return this;
    }

    _renderizarVistaActual() {
        this._asegurarControlesEnDOM();

        const tareasAMostrar = this.vistaActual === "casa"
            ? this.tareasCasa
            : this.tareasUsuario;

        this._limpiarBotones();

        this.cargarDatos(
            tareasAMostrar,
            ["idTarea", "tarea"],
            (tarea) => {
                const btn = new Boton({
                    texto: "Ejecutar",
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

    // ------------------------------------------------------------------
    // Alternar vista (solo cambia qué lista se pinta)
    // ------------------------------------------------------------------
    _alternarVista() {
        if (this.vistaActual === "casa") {
            this.vistaActual = "usuario";
            this.btnToggleVista.elemento.textContent = "Ver tareas de casa";
        } else {
            this.vistaActual = "casa";
            this.btnToggleVista.elemento.textContent = "Ver mis tareas";
        }

        this._renderizarVistaActual();

        this.bus?.emit("tareas:cambiarVista", {
            vista: this.vistaActual,
            idUsuario: this.vistaActual === "usuario" ? this.idUsuarioActual : "casa"
        });
    }

    // ------------------------------------------------------------------
    // Ejecutar tarea (optimista)
    // ------------------------------------------------------------------
    _ejecutarTarea(tarea) {
        const idTarea = String(tarea?.idTarea ?? "").trim();
        if (!idTarea) return;

        const backupCasa = [...this.tareasCasa];
        const backupUsuario = [...this.tareasUsuario];
        const backupRaw = [...this._ultimaListaRaw];

        this.tareasCasa = this.tareasCasa.filter(
            t => String(t.idTarea ?? "").trim() !== idTarea
        );
        this.tareasUsuario = this.tareasUsuario.filter(
            t => String(t.idTarea ?? "").trim() !== idTarea
        );
        this._ultimaListaRaw = this._ultimaListaRaw.filter(
            t => String(t.idTarea ?? t.id_Tarea ?? t.id ?? "").trim() !== idTarea
        );

        this._renderizarVistaActual();

        this.bus?.emit("tarea:ejecutadaLocal", { idTarea, tarea });

        this.bus?.emit("tarea:ejecutar", {
            idTarea,
            tarea,
            onError: (error) => {
                console.error("[TablaListaTareas] Error al ejecutar", error);
                this.tareasCasa = backupCasa;
                this.tareasUsuario = backupUsuario;
                this._ultimaListaRaw = backupRaw;
                this._renderizarVistaActual();
                alert(error?.message || "No se pudo ejecutar la tarea");
            }
        });
    }

    // ------------------------------------------------------------------
    // Modal agregar
    // ------------------------------------------------------------------
    _crearModal() {
        this.modal = new Modal({ titulo: "Nueva tarea" });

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
