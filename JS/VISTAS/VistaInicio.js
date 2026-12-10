import {
    Vista,
    TablaFacturasPendientes,
    ModalDetalleFactura,
    TablaListaTareas,
    TablaPagosPendientes,
    ModalConfirmacionTarea,
    ModalPago
} from "../REGISTRO.js";

export class VistaInicio extends Vista {

    constructor(motor) {
        super();

        this.motor = motor;

        this.facturasPendientes = [];
        this.detallesFacturas = [];
        this.tareas = [];
        this.pagosPendientes = [];

        this.tablaPendientes = this.registrarComponente(
            new TablaFacturasPendientes({}, this.bus)
        );

        this.tablaTareas = this.registrarComponente(
            new TablaListaTareas(
                { idUsuario: this.motor?.idUsuario || null },
                this.bus
            )
        );

        this.tablaPagos = this.registrarComponente(
            new TablaPagosPendientes({}, this.bus)
        );

        this.modalDetalle = this.registrarComponente(
            new ModalDetalleFactura({}, this.bus)
        );

        this.modalConfirmacionTarea = this.registrarComponente(
            new ModalConfirmacionTarea({}, this.bus)
        );

        this.modalPago = this.registrarComponente(
            new ModalPago({}, this.bus)
        );

        this.registrarEventos({
            // ----- Facturas -----
            "factura:revisar": (factura) =>
                this.abrirDetalleFactura(factura),

            "factura:participacionCambiada": (payload) =>
                this.alCambiarParticipacion(payload),

            "factura:guardarDetalle": (payload) =>
                this.guardarDetalleFactura(payload),

            // ----- Tareas -----
            "tareas:cambiarVista": (payload) =>
                this.cambiarVistaTareas(payload),

            "tarea:agregar": (payload) =>
                this.agregarTarea(payload),

            // Actualización optimista (primer plano)
            "tarea:ejecutadaLocal": (payload) =>
                this.tareaEjecutadaLocal(payload),

            // Llamada al backend en segundo plano
            "tarea:ejecutar": (payload) =>
                this.ejecutarTareaEnBack(payload),

            // ----- Pagos -----
            "pago:pagar": (pago) =>
                this.modalPago.abrirConPago(pago),

            "pago:enviado": (payload) =>
                console.log("[VistaInicio] Pago enviado", payload)
        });

        this.inicializar();
    }

    inicializar() {
        this.aplicarConfiguracion({
            className: "container py-3 d-flex flex-column gap-4"
        });
        console.log("[VistaInicio] Inicializada");
    }

    // ------------------------------------------------------------------
    // Normalización y carga de datos
    // ------------------------------------------------------------------
    _normalizarDatos(fuente = {}) {
        const cacheMotor = this.motor?.datosInicio || {};
        return {
            facturasPendientes:
                fuente.facturasPendientes ?? cacheMotor.facturasPendientes ?? this.facturasPendientes ?? [],
            detallesFacturas:
                fuente.detallesFacturas ?? cacheMotor.detallesFacturas ?? this.detallesFacturas ?? [],
            tareas:
                fuente.tareas ?? cacheMotor.tareas ?? this.tareas ?? [],
            pagosPendientes:
                fuente.pagosPendientes ?? cacheMotor.pagosPendientes ?? this.pagosPendientes ?? []
        };
    }

    aplicarDatosInicio(datos = {}) {
        const normalizados = this._normalizarDatos(datos);

        this.facturasPendientes = normalizados.facturasPendientes;
        this.detallesFacturas = normalizados.detallesFacturas;
        this.tareas = normalizados.tareas;
        this.pagosPendientes = normalizados.pagosPendientes;

        // Aseguramos idUsuario en la tabla de tareas
        if (this.tablaTareas && this.motor?.idUsuario) {
            this.tablaTareas.setIdUsuario(this.motor.idUsuario);
        }

        if (this.motor) {
            this.motor.datosInicio = {
                ...(this.motor.datosInicio || {}),
                ...normalizados
            };
        }

        console.log("[VistaInicio] Datos de inicio aplicados", {
            facturas: this.facturasPendientes.length,
            detalles: this.detallesFacturas.length,
            tareas: this.tareas.length,
            pagos: this.pagosPendientes.length
        });
    }

    renderizarTablas() {
        if (this.tablaPendientes) {
            this.tablaPendientes.cargarFacturas(this.facturasPendientes);
        }
        if (this.tablaTareas && typeof this.tablaTareas.cargarTareas === "function") {
            // Le pasamos TODAS las tareas; la tabla filtra según la vista actual
            this.tablaTareas.cargarTareas(this.tareas);
        }
        if (this.tablaPagos && typeof this.tablaPagos.cargarPagos === "function") {
            this.tablaPagos.cargarPagos(this.pagosPendientes);
        }
    }

    async activar() {
        console.log("[VistaInicio] Activando...");

        if (this.tablaTareas && this.motor?.idUsuario) {
            this.tablaTareas.setIdUsuario(this.motor.idUsuario);
        }

        if (this.motor?.listo && this.motor.datosInicio) {
            this.aplicarDatosInicio(this.motor.datosInicio);
            this.renderizarTablas();
            return;
        }

        if (
            this.facturasPendientes.length ||
            this.tareas.length ||
            this.pagosPendientes.length
        ) {
            this.renderizarTablas();
            return;
        }

        await this.cargarDatos();
    }

    async cargarDatos() {
        try {
            console.log("[VistaInicio] Solicitando datos...");

            const resultado = await this.motor.enviarAccion("iniciar", {
                idUsuario: this.motor.idUsuario
            });

            this.aplicarDatosInicio(resultado || {});
            if (this.motor) {
                this.motor.listo = true;
            }

            this.renderizarTablas();
        } catch (error) {
            console.error("[VistaInicio] Error cargando datos", error);
        }
    }

    // ------------------------------------------------------------------
    // Facturas
    // ------------------------------------------------------------------
    abrirDetalleFactura(factura) {
        const idFactura = String(factura?.id ?? factura?.idFactura ?? "").trim();
        const detalles = this.detallesFacturas.filter(
            (item) => String(item.idFactura ?? "").trim() === idFactura
        );

        this.modalDetalle
            .cargarDetalle(factura, detalles)
            .mostrarModal();
    }

    alCambiarParticipacion(payload) {
        console.log("[VistaInicio] Participación actualizada", payload);
    }

    async guardarDetalleFactura(payload) {
        try {
            const factura = payload?.factura;
            const detalles = payload?.detalles || [];
            const idFactura = factura?.id ?? factura?.idFactura;

            if (!idFactura) {
                alert("No hay factura para guardar.");
                return;
            }

            const resultado = await this.motor.enviarAccion(
                "actualizarestadofactura",
                {
                    idFactura,
                    idUsuario: this.motor.idUsuario,
                    detalles: detalles.map((d) => ({
                        idDetalle: d.idDetalle,
                        participa: Boolean(d.participa)
                    }))
                }
            );

            this.aplicarDatosInicio(resultado || {});
            this.renderizarTablas();

            if (typeof this.modalDetalle?.cerrar === "function") {
                this.modalDetalle.cerrar();
            }
        } catch (error) {
            console.error("[VistaInicio] Error al guardar detalle", error);
            alert(`No se pudo guardar: ${error.message || error}`);
        }
    }

    // ------------------------------------------------------------------
    // Tareas
    // ------------------------------------------------------------------

    /**
     * Cambio de vista (casa ↔ usuario).
     * La tabla ya filtró en local; aquí podemos refrescar desde el back si se desea.
     */
    async cambiarVistaTareas({ vista, idUsuario } = {}) {
        try {
            const id = vista === "casa"
                ? "casa"
                : (idUsuario || this.motor?.idUsuario);

            console.log("[VistaInicio] Cambiando vista de tareas →", id);

            // Opcional: pedir datos frescos al backend
            // Si prefieres solo filtrado local, puedes comentar este bloque.
            const resultado = await this.motor.enviarAccion("obtenerTareasPendientes", {
                idUsuario: id
            });

            const nuevasTareas = Array.isArray(resultado)
                ? resultado
                : (resultado?.tareas || []);

            // Fusionamos o reemplazamos según tu estrategia.
            // Aquí reemplazamos la lista completa que maneja el motor.
            this.tareas = nuevasTareas;

            if (this.motor?.datosInicio) {
                this.motor.datosInicio.tareas = this.tareas;
            }

            // Re-cargamos en la tabla (ella vuelve a filtrar según vistaActual)
            this.tablaTareas.cargarTareas(this.tareas);
        } catch (error) {
            console.error("[VistaInicio] Error al cambiar vista de tareas", error);
            // No mostramos alert agresivo; el filtrado local ya se ve
        }
    }

    /**
     * Alta de nueva tarea
     */
    async agregarTarea(payload = {}) {
        try {
            const { tarea, idUsuario } = payload;

            if (!tarea || !String(tarea).trim()) {
                alert("La descripción de la tarea es obligatoria.");
                return;
            }

            const id = idUsuario || this.motor?.idUsuario || "casa";

            console.log("[VistaInicio] Creando tarea", { idUsuario: id, tarea });

            const resultado = await this.motor.enviarAccion("crearTarea", {
                idUsuario: id,
                tarea: String(tarea).trim()
            });

            // El backend debería devolver la lista actualizada o la tarea creada
            if (Array.isArray(resultado)) {
                this.tareas = resultado;
            } else if (resultado?.tareas) {
                this.tareas = resultado.tareas;
            } else if (resultado?.tarea || resultado?.idTarea) {
                // Si solo devuelve la tarea nueva, la agregamos
                this.tareas = [...this.tareas, resultado.tarea || resultado];
            }

            if (this.motor?.datosInicio) {
                this.motor.datosInicio.tareas = this.tareas;
            }

            this.tablaTareas.cargarTareas(this.tareas);
        } catch (error) {
            console.error("[VistaInicio] Error al crear tarea", error);
            alert(error.message || "No se pudo crear la tarea");
        }
    }

    /**
     * Actualización optimista (primer plano)
     * La tabla ya quitó la tarea de su lista local.
     * Aquí mantenemos sincronizado el motor / caché de la vista.
     */
    tareaEjecutadaLocal({ idTarea } = {}) {
        if (!idTarea) return;

        const id = String(idTarea).trim();

        this.tareas = (this.tareas || []).filter(t =>
            String(t.idTarea ?? "").trim() !== id
        );

        if (this.motor?.datosInicio) {
            this.motor.datosInicio.tareas = this.tareas;
        }

        console.log("[VistaInicio] Tarea eliminada localmente (optimista):", id);
    }

    /**
     * Llamada al backend en segundo plano
     */
    async ejecutarTareaEnBack({ idTarea, onError } = {}) {
        if (!idTarea) return;

        try {
            console.log("[VistaInicio] Ejecutando tarea en backend:", idTarea);

            await this.motor.enviarAccion("ejecutartarea", {
                idTarea: String(idTarea).trim()
            });

            // Éxito: no hace falta hacer nada más (ya se actualizó en local)
            console.log("[VistaInicio] Tarea ejecutada correctamente en backend");
        } catch (error) {
            console.error("[VistaInicio] Error al ejecutar tarea en backend", error);

            // Revertimos el cambio optimista
            if (typeof onError === "function") {
                onError(error);
            } else {
                alert(error?.message || "No se pudo ejecutar la tarea");
            }
        }
    }
}
