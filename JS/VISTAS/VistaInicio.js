import {
    Vista,
    TablaFacturasPendientes,
    ModalDetalleFactura,
    TablaListaTareas,
    TablaPagosPendientes,
    ModalConfirmacionTarea,
    ModalEvidenciaPago,
    ModalPago
} from "../REGISTRO.js";

export class VistaInicio extends Vista {

    constructor(motor) {
        super();

        this.motor = motor;

        this.facturasPendientes = [];
        this.detallesFacturas = [];
        this.tareas = [];
        this.pagosPendientes = {
            porPagar: [],
            porCobrar: []
        };
        this._backupPagos = null;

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
            new ModalPago({ motor: this.motor }, this.bus)
        );

        this.modalEvidenciaPago = this.registrarComponente(
            new ModalEvidenciaPago({ motor: this.motor }, this.bus)
        );

        this.registrarEventos({
            // Facturas
            "factura:revisar": (factura) =>
                this.abrirDetalleFactura(factura),

            "factura:participacionCambiada": (payload) =>
                this.alCambiarParticipacion(payload),

            "factura:guardarDetalle": (payload) =>
                this.guardarDetalleFactura(payload),

            // Tareas
            "tareas:cambiarVista": (payload) =>
                this.cambiarVistaTareas(payload),

            "tarea:agregar": (payload) =>
                this.agregarTarea(payload),

            "tarea:ejecutadaLocal": (payload) =>
                this.tareaEjecutadaLocal(payload),

            "tarea:ejecutar": (payload) =>
                this.ejecutarTareaEnBack(payload),

            // Pagos
            "pago:pagar": (pago) =>
                this.modalPago.abrirConPago(pago),

            "pago:revisar": (pago) =>
                this.abrirEvidenciaPago(pago),

            "pago:pagadoLocal": (payload) =>
                this.pagoEjecutadoLocal(payload),

            "pago:ejecutar": (payload) =>
                this.ejecutarPagoEnBack(payload),

            "pago:confirmado": (payload) =>
                this.alPagoConfirmado(payload),

            "pago:enviado": (payload) =>
                this.alPagoEnviado(payload)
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
    _normalizarPagos(fuentePagos) {
        if (fuentePagos && typeof fuentePagos === "object" && !Array.isArray(fuentePagos)) {
            return {
                porPagar: Array.isArray(fuentePagos.porPagar) ? fuentePagos.porPagar : [],
                porCobrar: Array.isArray(fuentePagos.porCobrar) ? fuentePagos.porCobrar : []
            };
        }

        if (Array.isArray(fuentePagos)) {
            return {
                porPagar: fuentePagos,
                porCobrar: []
            };
        }

        return {
            porPagar: [],
            porCobrar: []
        };
    }

    _normalizarDatos(fuente = {}) {
        const cacheMotor = this.motor?.datosInicio || {};

        const pagosRaw =
            fuente.pagosPendientes ??
            cacheMotor.pagosPendientes ??
            this.pagosPendientes;

        return {
            facturasPendientes:
                fuente.facturasPendientes ?? cacheMotor.facturasPendientes ?? this.facturasPendientes ?? [],
            detallesFacturas:
                fuente.detallesFacturas ?? cacheMotor.detallesFacturas ?? this.detallesFacturas ?? [],
            tareas:
                fuente.tareas ?? cacheMotor.tareas ?? this.tareas ?? [],
            pagosPendientes: this._normalizarPagos(pagosRaw)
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
        this.pagosPendientes = normalizados.pagosPendientes;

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
            porPagar: this.pagosPendientes.porPagar.length,
            porCobrar: this.pagosPendientes.porCobrar.length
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
            this.tablaTareas.cargarTareas([...tareas], {
                idUsuario: this.motor?.idUsuario,
                vista: this.tablaTareas.vistaActual
            });
        }

        if (this.tablaPagos && typeof this.tablaPagos.cargarPagos === "function") {
            const pagos = this.motor?.datosInicio?.pagosPendientes ?? this.pagosPendientes;
            this.tablaPagos.cargarPagos(this._normalizarPagos(pagos));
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

        const hayPagos =
            (this.pagosPendientes?.porPagar?.length || 0) +
            (this.pagosPendientes?.porCobrar?.length || 0);

        if (
            this.facturasPendientes.length ||
            this.tareas.length ||
            hayPagos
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

    _obtenerBotonesDetalleFactura() {
        const botones = [];

        const candidatosPrincipales = [
            this.modalDetalle?.botonGuardar,
            this.modalDetalle?.btnGuardar,
            this.modalDetalle?.botonAceptar,
            this.modalDetalle?.modalConfirmacion?.botonAceptar
        ];

        for (const comp of candidatosPrincipales) {
            if (comp?.elemento && !botones.some((b) => b.elemento === comp.elemento)) {
                botones.push(comp);
            }
        }

        const modalesActivos = document.querySelectorAll(".modal.show");
        modalesActivos.forEach((modalEl) => {
            const btnPrimario = modalEl.querySelector(
                ".modal-footer .btn-primary, .modal-footer button:last-child"
            );
            if (btnPrimario && !botones.some((b) => b.elemento === btnPrimario)) {
                botones.push({
                    elemento: btnPrimario,
                    deshabilitar: () => { btnPrimario.disabled = true; },
                    habilitar: () => { btnPrimario.disabled = false; },
                    establecerTexto: (txt) => { btnPrimario.textContent = txt; },
                    obtenerTexto: () => btnPrimario.textContent
                });
            }
        });

        return botones;
    }

    async guardarDetalleFactura(payload) {
        const botones = this._obtenerBotonesDetalleFactura();
        const textosOriginales = botones.map((b) => b.obtenerTexto?.() ?? b.elemento?.textContent ?? "");

        try {
            const factura = payload?.factura;
            const detalles = payload?.detalles || [];
            const idFactura = factura?.id ?? factura?.idFactura;

            if (!idFactura) {
                alert("No hay factura para guardar.");
                return;
            }

            botones.forEach((btn) => {
                btn.deshabilitar?.();
                btn.establecerTexto?.("Guardando...");
            });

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

            if (typeof this.modalDetalle?.modalConfirmacion?.cerrar === "function") {
                this.modalDetalle.modalConfirmacion.cerrar();
            }
            if (typeof this.modalDetalle?.cerrar === "function") {
                this.modalDetalle.cerrar();
            }
        } catch (error) {
            console.error("[VistaInicio] Error al guardar detalle", error);
            alert(`No se pudo guardar: ${error.message || error}`);
        } finally {
            botones.forEach((btn, idx) => {
                btn.habilitar?.();
                if (textosOriginales[idx]) {
                    btn.establecerTexto?.(textosOriginales[idx]);
                }
            });
        }
    }

    // ------------------------------------------------------------------
    // Tareas
    // ------------------------------------------------------------------
    cambiarVistaTareas({ vista } = {}) {
        console.log("[VistaInicio] Vista de tareas cambiada a:", vista);
    }

    _sincronizarTareas(lista) {
        this.tareas = Array.isArray(lista) ? [...lista] : [];
        if (this.motor?.datosInicio) {
            this.motor.datosInicio.tareas = this.tareas;
        }
        if (this.tablaTareas) {
            this.tablaTareas.cargarTareas([...this.tareas], {
                vista: this.tablaTareas.vistaActual,
                idUsuario: this.motor?.idUsuario
            });
        }
    }

    _fusionarTareas(locales = [], remoto = [], idTemporal = "", nuevaTarea = null) {
        const mapa = new Map();
        const clave = (t) =>
            String(t?.idTarea ?? t?.id_Tarea ?? t?.id ?? "").trim();

        for (const t of locales) {
            const id = clave(t);
            if (!id || id === idTemporal) continue;
            mapa.set(id, { ...t, idTarea: id });
        }

        for (const t of remoto) {
            const id = clave(t);
            if (!id || id === idTemporal) continue;
            const prev = mapa.get(id) || {};
            mapa.set(id, {
                ...prev,
                ...t,
                idTarea: id,
                idUsuario: String(
                    t.idUsuario ?? t.id_Usuario ?? prev.idUsuario ?? ""
                ).trim(),
                tarea: String(
                    t.tarea ?? t.descripcion ?? prev.tarea ?? ""
                ).trim()
            });
        }

        const remotoTraeNueva = remoto.some(t => {
            const sameDesc =
                String(t.tarea ?? t.descripcion ?? "").trim() ===
                String(nuevaTarea?.tarea ?? "").trim();
            const sameUser =
                String(t.idUsuario ?? t.id_Usuario ?? "").trim().toLowerCase() ===
                String(nuevaTarea?.idUsuario ?? "").trim().toLowerCase();
            return sameDesc && sameUser;
        });

        if (!remotoTraeNueva && nuevaTarea) {
            mapa.set(idTemporal, { ...nuevaTarea, idTarea: idTemporal });
        }

        return [...mapa.values()];
    }

    async agregarTarea(payload = {}) {
        try {
            const descripcion = String(payload.tarea ?? "").trim();
            if (!descripcion) {
                alert("La descripción de la tarea es obligatoria.");
                return;
            }

            const esCasa =
                payload.tipo === "casa" ||
                String(payload.idUsuario ?? "").trim().toLowerCase() === "casa";

            const idUsuario = esCasa
                ? "casa"
                : String(this.motor?.idUsuario ?? "").trim();

            if (!idUsuario) {
                alert("No se pudo determinar el usuario de la tarea.");
                return;
            }

            const idTemporal = `TAR-TEMP-${Date.now()}`;
            const nuevaTarea = {
                idTarea: idTemporal,
                idUsuario,
                tarea: descripcion,
                estado: "pendiente",
                tipo: esCasa ? "casa" : "usuario"
            };

            const backupTareas = [...(this.tareas || [])];
            this._sincronizarTareas([...backupTareas, nuevaTarea]);

            try {
                const resultado = await this.motor.enviarAccion("crearTarea", {
                    idUsuario,
                    tipo: esCasa ? "casa" : "usuario",
                    tarea: descripcion
                });

                if (Array.isArray(resultado)) {
                    this._sincronizarTareas(
                        this._fusionarTareas(backupTareas, resultado, idTemporal, nuevaTarea)
                    );
                } else if (Array.isArray(resultado?.tareas)) {
                    this._sincronizarTareas(
                        this._fusionarTareas(backupTareas, resultado.tareas, idTemporal, nuevaTarea)
                    );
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
                            rawBackend.idUsuario ?? rawBackend.id_Usuario ?? idUsuario
                        ).trim(),
                        tarea: String(
                            rawBackend.tarea ?? rawBackend.descripcion ?? descripcion
                        ).trim()
                    };
                    const actualizadas = (this.tareas || []).map(t => {
                        const idActual = String(t.idTarea ?? t.id_Tarea ?? t.id ?? "").trim();
                        return idActual === idTemporal ? tareaReal : t;
                    });
                    this._sincronizarTareas(actualizadas);
                }
            } catch (errorBack) {
                console.error("[VistaInicio] Error backend tarea:", errorBack);
                this._sincronizarTareas(backupTareas);
                alert(errorBack?.message || "No se pudo crear la tarea. Se restauró la lista.");
            }
        } catch (error) {
            console.error("[VistaInicio] Error al agregar tarea", error);
            alert(error.message || "No se pudo crear la tarea");
        }
    }

    tareaEjecutadaLocal({ idTarea } = {}) {
        if (!idTarea) return;
        const id = String(idTarea).trim();
        this.tareas = (this.tareas || []).filter(t =>
            String(t.idTarea ?? t.id_Tarea ?? t.id ?? "").trim() !== id
        );
        if (this.motor?.datosInicio) {
            this.motor.datosInicio.tareas = this.tareas;
        }
    }

    async ejecutarTareaEnBack({ idTarea, onError } = {}) {
        if (!idTarea) return;
        try {
            await this.motor.enviarAccion("ejecutartarea", {
                idTarea: String(idTarea).trim()
            });
        } catch (error) {
            if (typeof onError === "function") onError(error);
            else alert(error?.message || "No se pudo ejecutar la tarea");
        }
    }

    // ------------------------------------------------------------------
    // Pagos
    // ------------------------------------------------------------------
    abrirEvidenciaPago(pago = {}) {
        const urlEvidencia = String(
            pago?.urlEvidencia ?? pago?.evidencia ?? pago?.url ?? pago?.comprobante ?? ""
        ).trim();

        console.log("[VistaInicio] abrirEvidenciaPago -> pago:", pago);
        console.log("[VistaInicio] abrirEvidenciaPago -> urlEvidencia:", urlEvidencia);

        this.modalEvidenciaPago.abrirEvidencia(urlEvidencia, pago);
    }

    pagoEjecutadoLocal({ idPago } = {}) {
        const id = String(idPago ?? "").trim();
        if (!id) return;

        const actual = this._normalizarPagos(
            this.motor?.datosInicio?.pagosPendientes ?? this.pagosPendientes
        );

        this._backupPagos = {
            porPagar: [...actual.porPagar],
            porCobrar: [...actual.porCobrar]
        };

        this.pagosPendientes = {
            porPagar: actual.porPagar.filter(
                (p) => String(p.idPago ?? "").trim() !== id
            ),
            porCobrar: [...actual.porCobrar]
        };

        if (this.motor?.datosInicio) {
            this.motor.datosInicio.pagosPendientes = this.pagosPendientes;
        }

        this.tablaPagos?.cargarPagos(this.pagosPendientes);
    }

    async ejecutarPagoEnBack({ idPago, pago } = {}) {
        const id = String(idPago ?? pago?.idPago ?? "").trim();
        if (!id) return;

        try {
            const resultado = await this.motor.enviarAccion("pagar", {
                idPago: id,
                idUsuario: this.motor?.idUsuario,
                evidencia: pago?.evidencia ?? "",
                pago
            });

            if (resultado?.pagosPendientes) {
                this.pagosPendientes = this._normalizarPagos(resultado.pagosPendientes);
            } else if (resultado?.porPagar || resultado?.porCobrar) {
                this.pagosPendientes = this._normalizarPagos(resultado);
            }

            if (this.motor?.datosInicio) {
                this.motor.datosInicio.pagosPendientes = this.pagosPendientes;
            }

            this.tablaPagos?.cargarPagos(this.pagosPendientes);
            this._backupPagos = null;
        } catch (error) {
            console.error("[VistaInicio] Error al ejecutar pago en backend:", error);

            if (this._backupPagos) {
                this.pagosPendientes = this._normalizarPagos(this._backupPagos);
                if (this.motor?.datosInicio) {
                    this.motor.datosInicio.pagosPendientes = this.pagosPendientes;
                }
                this.tablaPagos?.cargarPagos(this.pagosPendientes);
                this._backupPagos = null;
            }

            alert(error?.message || "No se pudo registrar el pago. Se restauró la lista.");
        }
    }

    alPagoConfirmado(payload = {}) {
        const respuesta = payload?.respuesta;
        const pagoConfirmado = payload?.pago || {};
        const idPago = String(
            pagoConfirmado.idPago ?? payload?.idPago ?? ""
        ).trim();

        if (respuesta?.pagosPendientes) {
            this.pagosPendientes = this._normalizarPagos(respuesta.pagosPendientes);
        } else if (respuesta?.porPagar || respuesta?.porCobrar) {
            this.pagosPendientes = this._normalizarPagos(respuesta);
        } else if (idPago) {
            this.pagosPendientes = {
                porPagar: (this.pagosPendientes?.porPagar || []).filter(
                    (p) => String(p.idPago ?? "").trim() !== idPago
                ),
                porCobrar: (this.pagosPendientes?.porCobrar || []).filter(
                    (p) => String(p.idPago ?? "").trim() !== idPago
                )
            };
        }

        if (this.motor?.datosInicio) {
            this.motor.datosInicio.pagosPendientes = this.pagosPendientes;
        }

        if (this.tablaPagos && typeof this.tablaPagos.cargarPagos === "function") {
            this.tablaPagos.cargarPagos(this._normalizarPagos(this.pagosPendientes));
        }

        console.log("[VistaInicio] Pago confirmado y lista actualizada:", idPago);
    }

    alPagoEnviado(payload) {
        console.log("[VistaInicio] Pago enviado", payload);

        if (payload?.pagosPendientes) {
            this.pagosPendientes = this._normalizarPagos(payload.pagosPendientes);
            if (this.motor?.datosInicio) {
                this.motor.datosInicio.pagosPendientes = this.pagosPendientes;
            }
            this.tablaPagos?.cargarPagos(this.pagosPendientes);
            return;
        }

        const idPago = String(payload?.idPago ?? payload?.pago?.idPago ?? "").trim();
        if (idPago) {
            this.pagosPendientes = {
                porPagar: (this.pagosPendientes.porPagar || []).filter(
                    p => String(p.idPago ?? "").trim() !== idPago
                ),
                porCobrar: [...(this.pagosPendientes.porCobrar || [])]
            };
            if (this.motor?.datosInicio) {
                this.motor.datosInicio.pagosPendientes = this.pagosPendientes;
            }
            this.tablaPagos?.cargarPagos(this.pagosPendientes);
        }
    }
}
