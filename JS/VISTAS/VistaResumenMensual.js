import {
    Vista,
    Boton,
    Modal,
    Componente,
    TablaResumenMensual,
    ModalDetalleResumen,
    ModalDeudaNeta
} from "../REGISTRO.js";

export class VistaResumenMensual extends Vista {

    constructor(motor) {
        super();

        this.motor = motor;
        this.bus = motor?.bus || this.bus || null;

        this.filasResumen = [];
        this.nombresParticipantes = [];
        this.detallePorFactura = {};

        // Resultado de procesarDeudaNeta
        this.deudaNetaNombres = [];
        this.deudaNetaMatriz = {};

        this.tablaResumen = this.registrarComponente(
            new TablaResumenMensual({}, this.bus)
        );

        this.modalDetalle = this.registrarComponente(
            new ModalDetalleResumen({}, this.bus)
        );

        this.modalDeudaNeta = this.registrarComponente(
            new ModalDeudaNeta({}, this.bus)
        );

        this._construirModalConfirmacionCerrar();

        this.registrarEventos({
            "resumen:ver": (fila) => this.abrirDetalle(fila)
        });

        this.inicializar();
    }

    _construirModalConfirmacionCerrar() {
        this.modalConfirmacionCerrar = this.registrarComponente(
            new Modal({
                id: "modalConfirmacionCerrarResumen",
                titulo: "Cerrar resumen mensual"
            })
        );

        this.modalConfirmacionCerrar.establecerTamaño("sm");

        const texto = new Componente("p");
        texto.elemento.textContent =
            "¿Seguro que deseas cerrar el resumen mensual? Esta acción no se puede deshacer.";
        this.modalConfirmacionCerrar.establecerCuerpo(texto);

        this.modalConfirmacionCerrar.agregarBotonesAceptarCancelar({
            textoAceptar: "Aceptar",
            textoCancelar: "Cancelar",
            onAceptar: () => this._ejecutarCerrar(),
            onCancelar: () => this.modalConfirmacionCerrar.cerrar(),
            cerrarAlAceptar: false
        });
    }

    inicializar() {
        this.aplicarConfiguracion({
            className: "container py-3 d-flex flex-column gap-3"
        });

        // Contenedor de botones de acción
        const zonaBotones = document.createElement("div");
        zonaBotones.className = "d-flex flex-wrap gap-2 align-self-start";

        this.btnDeudaNeta = new Boton({
            texto: "Ver deuda neta",
            className: "btn btn-outline-primary"
        });
        this.btnDeudaNeta.elemento.addEventListener("click", () => {
            this.abrirDeudaNeta();
        });

        this.btnCerrar = new Boton({
            texto: "Cerrar",
            className: "btn btn-outline-danger"
        });
        this.btnCerrar.elemento.addEventListener("click", () => {
            this.abrirConfirmacionCerrar();
        });

        zonaBotones.appendChild(this.btnDeudaNeta.obtenerElemento());
        zonaBotones.appendChild(this.btnCerrar.obtenerElemento());

        this.elemento.insertBefore(zonaBotones, this.elemento.firstChild);

        console.log("[VistaResumenMensual] Inicializada");
    }

    abrirConfirmacionCerrar() {
        this.modalConfirmacionCerrar.abrir();
    }

    async _ejecutarCerrar() {
        try {
            this.btnCerrar.elemento.disabled = true;

            const resultado = await this.motor.enviarAccion("cerrar", {
                idUsuario: this.motor?.idUsuario || "USR-0001"
            });

            this.modalConfirmacionCerrar.cerrar();

            if (this.motor?.datosInicio) {
                delete this.motor.datosInicio.facturasResumen;
            }

            this.filasResumen = [];
            this.nombresParticipantes = [];
            this.detallePorFactura = {};
            this.deudaNetaNombres = [];
            this.deudaNetaMatriz = {};
            this.tablaResumen.cargarResumen([], []);

            console.log("[VistaResumenMensual] Cerrado OK", resultado);

            if (this.bus && typeof this.bus.emit === "function") {
                this.bus.emit("resumen:cerrado", { resultado });
            } else if (typeof this.motor?.emit === "function") {
                this.motor.emit("resumen:cerrado", { resultado });
            }

        } catch (error) {
            console.error("[VistaResumenMensual] Error al cerrar", error);
            alert("No se pudo cerrar el resumen. Inténtalo de nuevo.");
        } finally {
            this.btnCerrar.elemento.disabled = false;
        }
    }

    async activar() {
        console.log("[VistaResumenMensual] Activando...");

        if (this._cargarDesdeMotorSiExiste()) {
            return;
        }

        await this.cargarDatos(false);
    }

    _normalizarImporte(valor) {
        if (valor == null || valor === "") return null;
        if (typeof valor === "number" && Number.isFinite(valor)) return valor;
        const n = Number(
            String(valor).replace(/[^0-9.,-]/g, "").replace(",", ".")
        );
        return Number.isFinite(n) ? n : null;
    }

    _claveFactura(id) {
        return String(id ?? "").trim();
    }

    _normalizarDetalles(mapa = {}) {
        const out = {};
        Object.keys(mapa || {}).forEach((k) => {
            out[this._claveFactura(k)] = mapa[k];
        });
        return out;
    }

    _tieneDatosValidos(data) {
        if (!data || typeof data !== "object" || Array.isArray(data)) return false;
        return Array.isArray(data.filas) && data.filas.length > 0;
    }

    _cargarDesdeMotorSiExiste() {
        const resumenMotor = this.motor?.datosInicio?.facturasResumen;
        if (!this._tieneDatosValidos(resumenMotor)) {
            return false;
        }

        console.log("[VistaResumenMensual] Carga instantánea desde Motor");
        this.aplicarDatosResumen(resumenMotor);
        return true;
    }

    aplicarDatosResumen(data = {}) {
        const filas = Array.isArray(data.filas) ? data.filas : [];
        this.nombresParticipantes = Array.isArray(data.nombresParticipantes)
            ? data.nombresParticipantes
            : [];
        this.detallePorFactura = this._normalizarDetalles(
            data.detallesPorFactura || {}
        );

        this.filasResumen = filas.map((f) => ({
            ...f,
            idFactura: this._claveFactura(f.idFactura),
            importe: this._normalizarImporte(f.importe),
            participantes: f.participantes || {}
        }));

        this.tablaResumen.cargarResumen(
            this.filasResumen,
            this.nombresParticipantes
        );

        const { nombres, matriz } = this.procesarDeudaNeta(this.filasResumen);
        this.deudaNetaNombres = nombres;
        this.deudaNetaMatriz = matriz;
    }

    procesarDeudaNeta(filas = []) {
        const bruta = {};
        const nombresSet = new Set();

        const sumar = (deudor, acreedor, monto) => {
            if (!bruta[deudor]) bruta[deudor] = {};
            bruta[deudor][acreedor] =
                (Number(bruta[deudor][acreedor]) || 0) + monto;
        };

        filas.forEach((fila) => {
            const acreedor = String(fila.responsable ?? "").trim();
            if (!acreedor) return;
            nombresSet.add(acreedor);

            Object.entries(fila.participantes || {}).forEach(
                ([deudorRaw, montoRaw]) => {
                    const deudor = String(deudorRaw ?? "").trim();
                    const monto = Number(montoRaw);
                    if (!deudor || !Number.isFinite(monto) || monto <= 0) return;
                    if (deudor === acreedor) return;

                    nombresSet.add(deudor);
                    sumar(deudor, acreedor, monto);
                }
            );
        });

        const nombres = [...nombresSet].sort();
        const matriz = {};

        nombres.forEach((a) => {
            matriz[a] = {};
            nombres.forEach((b) => {
                if (a === b) {
                    matriz[a][b] = 0;
                    return;
                }
                const ab = Number(bruta?.[a]?.[b] ?? 0);
                const ba = Number(bruta?.[b]?.[a] ?? 0);
                const neto = Math.round((ab - ba) * 100) / 100;
                matriz[a][b] = neto > 0 ? neto : 0;
            });
        });

        return { nombres, matriz };
    }

    async cargarDatos(forzar = false) {
        try {
            if (!forzar && this._cargarDesdeMotorSiExiste()) {
                return;
            }

            const data =
                (await this.motor.enviarAccion("resumenMensual", {})) || {};

            this.aplicarDatosResumen(data);

            if (this.motor) {
                this.motor.datosInicio = {
                    ...(this.motor.datosInicio || {}),
                    facturasResumen: {
                        filas: data.filas || [],
                        nombresParticipantes: data.nombresParticipantes || [],
                        detallesPorFactura: data.detallesPorFactura || {}
                    }
                };
            }

        } catch (error) {
            console.error("[VistaResumenMensual] Error cargando datos", error);
            this.filasResumen = [];
            this.nombresParticipantes = [];
            this.detallePorFactura = {};
            this.deudaNetaNombres = [];
            this.deudaNetaMatriz = {};
            this.tablaResumen.cargarResumen([], []);
        }
    }

    abrirDeudaNeta() {
        this.modalDeudaNeta
            .cargarMatriz(this.deudaNetaNombres, this.deudaNetaMatriz)
            .mostrarModal();
    }

    abrirDetalle(fila) {
        const id = this._claveFactura(fila?.idFactura);
        const det = this.detallePorFactura[id] || {
            lineas: [],
            nombresParticipantes: this.nombresParticipantes || []
        };

        this.modalDetalle
            .cargar(
                {
                    ...fila,
                    idFactura: id,
                    importe: this._normalizarImporte(fila?.importe)
                },
                det.lineas || [],
                det.nombresParticipantes || this.nombresParticipantes || []
            )
            .mostrarModal();
    }
}
