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

        // Pasamos el idUsuario desde el principio (si ya existe)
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
            "factura:revisar": (factura) =>
                this.abrirDetalleFactura(factura),

            "factura:participacionCambiada": (payload) =>
                this.alCambiarParticipacion(payload),

            "factura:guardarDetalle": (payload) =>
                this.guardarDetalleFactura(payload),

            "tarea:ejecutada": (tarea) =>
                this.modalConfirmacionTarea.abrirConTarea(tarea),

            "tarea:confirmada": (tarea) =>
                this.confirmarTareaEjecutada(tarea),

            "pago:pagar": (pago) =>
                this.modalPago.abrirConPago(pago),

            "pago:enviado": (payload) =>
                console.log("[VistaInicio] Pago enviado", payload),

            // ----- Nuevos eventos de tareas -----
            "tareas:cambiarVista": (payload) =>
                this.cambiarVistaTareas(payload),

            "tarea:agregar": (payload) =>
                this.agregarTarea(payload)
        });

        this.inicializar();
    }

    inicializar() {
        this.aplicarConfiguracion({
            className: "container py-3 d-flex flex-column gap-4"
        });
        console.log("[VistaInicio] Inicializada");
    }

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

    /**
     * Llamado por Motor.inicio() o al sincronizar datos desde el motor.
     */
    aplicarDatosInicio(datos = {}) {
        const normalizados = this._normalizarDatos(datos);

        this.facturasPendientes = normalizados.facturasPendientes;
        this.detallesFacturas = normalizados.detallesFacturas;
        this.tareas = normalizados.tareas;
        this.pagosPendientes = normalizados.pagosPendientes;

        // Aseguramos que la tabla de tareas tenga el idUsuario actual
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

    /**
     * Pinta las tablas con lo que ya tiene la vista / motor.
     */
    renderizarTablas() {
        if (this.tablaPendientes) {
            this.tablaPendientes.cargarFacturas(this.facturasPendientes);
        }
        if (this.tablaTareas && typeof this.tablaTareas.cargarTareas === "function") {
            this.tablaTareas.cargarTareas(this.tareas);
        }
        if (this.tablaPagos && typeof this.tablaPagos.cargarPagos === "function") {
            this.tablaPagos.cargarPagos(this.pagosPendientes);
        }
    }

    async activar() {
        console.log("[VistaInicio] Activando...");

        // Garantizamos idUsuario en la tabla
        if (this.tablaTareas && this.motor?.idUsuario) {
            this.tablaTareas.setIdUsuario(this.motor.idUsuario);
        }

        // Si el motor ya cargó en inicio(), tomamos siempre los datos frescos del motor
        if (this.motor?.listo && this.motor.datosInicio) {
            this.aplicarDatosInicio(this.motor.datosInicio);
            this.renderizarTablas();
            return;
        }

        // Si ya hay datos en la vista
        if (
            this.facturasPendientes.length ||
            this.tareas.length ||
            this.pagosPendientes.length
        ) {
            this.renderizarTablas();
            return;
        }

        // Fallback: pedir al back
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

            if (
                this.modalDetalle &&
                typeof this.modalDetalle.cerrar === "function"
            ) {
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
    async cambiarVistaTareas({ vista, idUsuario } = {}) {
        try {
            const id = vista === "casa"
                ? "casa"
                : (idUsuario || this.motor?.idUsuario);

            console.log("[VistaInicio] Cambiando vista de tareas →", id);

            const resultado = await this.motor.enviarAccion("obtenerTareasPendientes", {
                idUsuario: id
            });

            // Aceptamos tanto { tareas: [...] } como un array directo
            this.tareas = Array.isArray(resultado)
                ? resultado
                : (resultado?.tareas || []);

            this.tablaTareas.cargarTareas(this.tareas);
        } catch (error) {
            console.error("[VistaInicio] Error al cambiar vista de tareas", error);
            alert(error.message || "No se pudieron cargar las tareas");
        }
    }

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

            // Actualizamos la lista con lo que devuelva el backend
            // (si el backend devuelve la lista completa) o recargamos la vista actual
            if (Array.isArray(resultado)) {
                this.tareas = resultado;
            } else if (resultado?.tareas) {
                this.tareas = resultado.tareas;
            } else {
                // Si no devuelve lista, pedimos de nuevo según la vista actual
                const vistaActual = this.tablaTareas?.vistaActual || "usuario";
                await this.cambiarVistaTareas({
                    vista: vistaActual,
                    idUsuario: this.motor?.idUsuario
                });
                return;
            }

            this.tablaTareas.cargarTareas(this.tareas);
        } catch (error) {
            console.error("[VistaInicio] Error al crear tarea", error);
            alert(error.message || "No se pudo crear la tarea");
        }
    }

    async confirmarTareaEjecutada(tarea) {
        try {
            const idTarea = tarea?.idTarea || tarea?.id;
            if (!idTarea) return;

            console.log("[VistaInicio] Confirmando tarea ejecutada", idTarea);

            const resultado = await this.motor.enviarAccion("cambiarEstadoTarea", {
                idTarea,
                nuevoEstado: "ejecutada"   // o el estado que uses
            });

            // Refrescamos la lista actual
            const vistaActual = this.tablaTareas?.vistaActual || "usuario";
            await this.cambiarVistaTareas({
                vista: vistaActual,
                idUsuario: this.motor?.idUsuario
            });

            // Si el modal de confirmación tiene método cerrar:
            if (typeof this.modalConfirmacionTarea?.cerrar === "function") {
                this.modalConfirmacionTarea.cerrar();
            }
        } catch (error) {
            console.error("[VistaInicio] Error al confirmar tarea", error);
            alert(error.message || "No se pudo actualizar la tarea");
        }
    }
}
