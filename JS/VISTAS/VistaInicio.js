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

            "tarea:ejecutadaLocal": (payload) =>
                this.tareaEjecutadaLocal(payload),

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

        this.facturasPendientes = Array.isArray(normalizados.facturasPendientes)
            ? normalizados.facturasPendientes
            : [];
        this.detallesFacturas = Array.isArray(normalizados.detallesFacturas)
            ? normalizados.detallesFacturas
            : [];
        this.tareas = Array.isArray(normalizados.tareas)
            ? normalizados.tareas
            : [];
        this.pagosPendientes = Array.isArray(normalizados.pagosPendientes)
            ? normalizados.pagosPendientes
            : [];

        if (this.tablaTareas && this.motor?.idUsuario) {
            this.tablaTareas.setIdUsuario(this.motor.idUsuario);
        }

        if (this.motor) {
            this.motor.datosInicio = {
                ...(this.motor.datosInicio || {}),
                facturasPendientes: this.facturasPendientes,
                detallesFacturas: this.detallesFacturas,
                tareas: this.tareas,
                pagosPendientes: this.pagosPendientes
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
        if (this.tablaTareas && this.motor?.idUsuario) {
            this.tablaTareas.setIdUsuario(this.motor.idUsuario);
        }

        if (this.tablaPendientes) {
            this.tablaPendientes.cargarFacturas(this.facturasPendientes);
        }

        if (this.tablaTareas && typeof this.tablaTareas.cargarTareas === "function") {
            const tareas = this.motor?.datosInicio?.tareas ?? this.tareas ?? [];
            this.tablaTareas.cargarTareas(tareas);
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
     * Cambio de vista: SOLO local.
     * La tabla ya cambió internamente de lista (tareasCasa / tareasUsuario).
     */
    cambiarVistaTareas({ vista } = {}) {
        console.log("[VistaInicio] Vista de tareas cambiada a:", vista);
    }

    /**
     * Alta de nueva tarea
     */
/**
 * Alta de nueva tarea (optimista)
 * - Primer plano: se agrega a la lista y se re-pinta la tabla
 * - Segundo plano: se llama a crearTarea en el backend
 */
/**
 * Alta de tarea (optimista)
 * payload: { tarea, idUsuario, tipo }
 * - idUsuario ya viene de la vista activa de la tabla ("casa" | id del usuario)
 */
async agregarTarea(payload = {}) {
    try {
        const descripcion = String(payload.tarea ?? "").trim();
        if (!descripcion) {
            alert("La descripción de la tarea es obligatoria.");
            return;
        }

        // Prioridad: lo que manda la tabla (vista activa)
        let idUsuario = String(payload.idUsuario ?? "").trim();

        // Fallback por si acaso
        if (!idUsuario) {
            idUsuario = (payload.tipo === "usuario")
                ? String(this.motor?.idUsuario ?? "").trim()
                : "casa";
        }

        if (!idUsuario) {
            alert("No se pudo determinar el usuario de la tarea.");
            return;
        }

        const idTemporal = `TAR-TEMP-${Date.now()}`;

        const nuevaTarea = {
            idTarea: idTemporal,
            idUsuario,          // "casa" o id real del usuario
            tarea: descripcion,
            estado: "pendiente",
            tipo: idUsuario === "casa" ? "casa" : "usuario"
        };

        const backupTareas = [...(this.tareas || [])];

        // ----- Primer plano -----
        this.tareas = [...backupTareas, nuevaTarea];

        if (this.motor?.datosInicio) {
            this.motor.datosInicio.tareas = this.tareas;
        }

        // Importante: mismo array que usa el motor + forzar idUsuario en la tabla
        if (this.tablaTareas) {
            if (this.motor?.idUsuario) {
                this.tablaTareas.setIdUsuario(this.motor.idUsuario);
            }
            // Pasamos una copia nueva para que la tabla no dependa de referencias viejas
            this.tablaTareas.cargarTareas([...this.tareas]);
        }

        console.log("[VistaInicio] Tarea agregada localmente:", nuevaTarea);

        // ----- Segundo plano -----
        try {
            const resultado = await this.motor.enviarAccion("crearTarea", {
                idUsuario,
                tarea: descripcion
            });

            if (Array.isArray(resultado)) {
                this.tareas = resultado;
            } else if (Array.isArray(resultado?.tareas)) {
                this.tareas = resultado.tareas;
            } else if (resultado?.tarea || resultado?.idTarea) {
                const tareaReal = resultado.tarea || resultado;
                this.tareas = this.tareas.map(t =>
                    String(t.idTarea) === idTemporal ? { ...tareaReal } : t
                );
            }
            // Si el back no devuelve nada útil, dejamos la optimista

            if (this.motor?.datosInicio) {
                this.motor.datosInicio.tareas = this.tareas;
            }

            if (this.tablaTareas) {
                this.tablaTareas.cargarTareas([...this.tareas]);
            }

            console.log("[VistaInicio] Tarea creada en backend");
        } catch (errorBack) {
            console.error("[VistaInicio] Error backend al crear tarea", errorBack);

            this.tareas = backupTareas;
            if (this.motor?.datosInicio) {
                this.motor.datosInicio.tareas = this.tareas;
            }
            if (this.tablaTareas) {
                this.tablaTareas.cargarTareas([...this.tareas]);
            }

            alert(errorBack?.message || "No se pudo crear la tarea. Se restauró la lista.");
        }
    } catch (error) {
        console.error("[VistaInicio] Error al agregar tarea", error);
        alert(error.message || "No se pudo crear la tarea");
    }
}
    /**
     * Actualización optimista (primer plano)
     */
    tareaEjecutadaLocal({ idTarea } = {}) {
        if (!idTarea) return;

        const id = String(idTarea).trim();

        this.tareas = (this.tareas || []).filter(t =>
            String(t.idTarea ?? t.id_Tarea ?? t.id ?? "").trim() !== id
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

            console.log("[VistaInicio] Tarea ejecutada correctamente en backend");
        } catch (error) {
            console.error("[VistaInicio] Error al ejecutar tarea en backend", error);

            if (typeof onError === "function") {
                onError(error);
            } else {
                alert(error?.message || "No se pudo ejecutar la tarea");
            }
        }
    }
}
