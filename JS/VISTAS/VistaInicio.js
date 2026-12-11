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

    _sincronizarTareas(listaTareas) {
        this.tareas = Array.isArray(listaTareas) ? [...listaTareas] : [];

        if (this.motor) {
            this.motor.datosInicio = {
                ...(this.motor.datosInicio || {}),
                tareas: this.tareas
            };
        }

        if (this.tablaTareas) {
            const idMotor = String(this.motor?.idUsuario ?? "").trim();
            if (idMotor) {
                this.tablaTareas.setIdUsuario(idMotor);
            }
            if (typeof this.tablaTareas.cargarTareas === "function") {
                this.tablaTareas.cargarTareas([...this.tareas]);
            }
        }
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
     * Alta de nueva tarea (optimista)
     * payload: { tarea, idUsuario, tipo }
     */
async agregarTarea(payload = {}) {
        try {
            const descripcion = String(payload.tarea ?? "").trim();
            if (!descripcion) {
                alert("La descripción de la tarea es obligatoria.");
                return;
            }

            const tipoNormalizado =
                String(payload.tipo ?? "").trim().toLowerCase() === "casa"
                    ? "casa"
                    : "usuario";

            const idUsuarioReal = String(this.motor?.idUsuario ?? "").trim();
            if (!idUsuarioReal) {
                alert("No se pudo determinar el usuario de la tarea.");
                return;
            }

            const idTemporal = `TAR-TEMP-${Date.now()}`;
            const nuevaTarea = {
                idTarea: idTemporal,
                idUsuario: idUsuarioReal,
                tarea: descripcion,
                estado: "pendiente",
                tipo: tipoNormalizado
            };

            const backupTareas = [...(this.tareas || [])];
            this._sincronizarTareas([...backupTareas, nuevaTarea]);

            console.log("[VistaInicio] Tarea local:", nuevaTarea);

            try {
                const resultado = await this.motor.enviarAccion("crearTarea", {
                    idUsuario: idUsuarioReal,
                    tipo: tipoNormalizado,
                    tarea: descripcion
                });

                if (Array.isArray(resultado)) {
                    this._sincronizarTareas(resultado);
                } else if (Array.isArray(resultado?.tareas)) {
                    this._sincronizarTareas(resultado.tareas);
                } else if (
                    resultado &&
                    (resultado.tarea || resultado.idTarea || resultado.id_Tarea || resultado.id)
                ) {
                    const rawBackend = resultado.tarea || resultado;
                    const idReal = String(
                        rawBackend.idTarea ?? rawBackend.id_Tarea ?? rawBackend.id ?? idTemporal
                    ).trim();

                    const tareaReal = {
                        ...nuevaTarea,
                        ...rawBackend,
                        idTarea: idReal,
                        idUsuario: String(
                            rawBackend.idUsuario ?? rawBackend.id_Usuario ?? idUsuarioReal
                        ).trim(),
                        tipo:
                            String(rawBackend.tipo ?? "").trim().toLowerCase() === "casa"
                                ? "casa"
                                : tipoNormalizado,
                        tarea: String(rawBackend.tarea ?? rawBackend.descripcion ?? descripcion).trim()
                    };

                    const actualizadas = this.tareas.map(t => {
                        const idActual = String(t.idTarea ?? t.id_Tarea ?? t.id ?? "").trim();
                        return idActual === idTemporal ? tareaReal : t;
                    });

                    this._sincronizarTareas(actualizadas);
                }
            } catch (errorBack) {
                console.error("[VistaInicio] Error backend:", errorBack);
                this._sincronizarTareas(backupTareas);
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
        const filtradas = (this.tareas || []).filter(t =>
            String(t.idTarea ?? t.id_Tarea ?? t.id ?? "").trim() !== id
        );

        this.tareas = filtradas;
        if (this.motor?.datosInicio) {
            this.motor.datosInicio.tareas = this.tareas;
        }

        console.log("[VistaInicio] Tarea eliminada localmente (optimista):", id);
    }

    /**
     * Llamada al backend en segundo plano
     */
    async ejecutarTareaEnBack({ idTarea, tarea, onError } = {}) {
        if (!idTarea) return;

        const id = String(idTarea).trim();

        try {
            console.log("[VistaInicio] Ejecutando tarea en backend:", id);

            await this.motor.enviarAccion("ejecutartarea", {
                idTarea: id
            });

            console.log("[VistaInicio] Tarea ejecutada correctamente en backend");
        } catch (error) {
            console.error("[VistaInicio] Error al ejecutar tarea en backend", error);

            if (tarea) {
                const yaExiste = (this.tareas || []).some(t =>
                    String(t.idTarea ?? t.id_Tarea ?? t.id ?? "").trim() === id
                );
                if (!yaExiste) {
                    this._sincronizarTareas([...(this.tareas || []), tarea]);
                }
            }

            if (typeof onError === "function") {
                onError(error);
            } else {
                alert(error?.message || "No se pudo ejecutar la tarea");
            }
        }
    }
}
