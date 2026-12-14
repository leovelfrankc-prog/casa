import {
    VistaInicio,
    VistaCompras,
    VistaResumenMensual,
    Progress,
    BusEvents
} from "../REGISTRO.js";

const URL_API_APPS_SCRIPT =
    "https://script.google.com/macros/s/AKfycby7iaBBROOoevvatzpYaOY9ObDXVRr8E_2_-Y2amx7w3Le0w0AdzZDzEJzojZ-MLSBdyg/exec";

export class Motor {

    constructor(urlApi = URL_API_APPS_SCRIPT) {
        this.urlApi = urlApi;
        this.idUsuario = "USR-0001";

        this.vistaActual = null;
        this._progresoCarga = null;
        this._intervaloCarga = null;

        // Bus global entre vistas
        this.bus = new BusEvents();
        this._registrarEventosBus();

        // Caché global de arranque
        this.datosInicio = {
            facturasPendientes: [],
            detallesFacturas: [],
            tareas: [],
            pagosPendientes: [],
            facturasResumen: []
        };

        this.listo = false;

        console.log("[Motor] Iniciando...");

        this.vistas = new Map([
            ["Inicio", new VistaInicio(this)],
            ["Compras", new VistaCompras(this)],
            ["Resumen", new VistaResumenMensual(this)]
        ]);

        this.crearMenu();
        this.inicio();
    }

    // ============================================
    // BUS GLOBAL (atajos)
    // ============================================

    on(evento, callback) {
        this.bus.on(evento, callback);
        return () => this.bus.off(evento, callback);
    }

    off(evento, callback) {
        this.bus.off(evento, callback);
    }

    once(evento, callback) {
        this.bus.once(evento, callback);
    }

    emit(evento, datos = null) {
        this.bus.emit(evento, datos);
    }

    _registrarEventosBus() {
        this.bus.on("compra:guardada", async (payload = {}) => {
            const resultado = payload?.resultado || {};

            const nuevasFacturasPendientes =
                resultado.facturasPendientes ?? this.datosInicio.facturasPendientes;

            const nuevosDetallesFacturas =
                resultado.detallesFacturas ??
                resultado.detalle ??
                this.datosInicio.detallesFacturas;

            this.datosInicio = {
                ...this.datosInicio,
                facturasPendientes: nuevasFacturasPendientes,
                detallesFacturas: nuevosDetallesFacturas
            };

            const vistaInicio = this.vistas.get("Inicio");
            if (vistaInicio && typeof vistaInicio.aplicarDatosInicio === "function") {
                vistaInicio.aplicarDatosInicio(this.datosInicio);
            }

            await this.cambiarVista("Inicio");
        });

        this.bus.on("resumen:cerrado", async (payload = {}) => {
            const resultado = payload?.resultado || {};

            const nuevosPagos =
                resultado.pagosPendientes ??
                resultado.pagos ??
                this.datosInicio.pagosPendientes;

            this.datosInicio = {
                ...this.datosInicio,
                pagosPendientes: nuevosPagos,
                ...(resultado.facturasPendientes !== undefined
                    ? { facturasPendientes: resultado.facturasPendientes }
                    : {}),
                ...(resultado.detallesFacturas !== undefined || resultado.detalle !== undefined
                    ? {
                          detallesFacturas:
                              resultado.detallesFacturas ?? resultado.detalle
                      }
                    : {}),
                ...(resultado.tareas !== undefined ? { tareas: resultado.tareas } : {}),
                facturasResumen: resultado.facturasResumen ?? null
            };

            const vistaInicio = this.vistas.get("Inicio");
            if (vistaInicio && typeof vistaInicio.aplicarDatosInicio === "function") {
                vistaInicio.aplicarDatosInicio(this.datosInicio);
            }

            await this.cambiarVista("Inicio");
        });
    }

    // ============================================
    // ARRANQUE
    // ============================================

    _detenerAnimacionCarga() {
        if (this._intervaloCarga) {
            clearInterval(this._intervaloCarga);
            this._intervaloCarga = null;
        }
    }

    mostrarCargando(texto = "Cargando...", valorInicial = 15) {
        const app = document.getElementById("app");
        if (!app) return;

        this._detenerAnimacionCarga();
        app.replaceChildren();

        const wrap = document.createElement("div");
        wrap.className = "container py-5 text-center text-muted";

        const progress = new Progress({
            valor: valorInicial,
            color: "primary",
            striped: true,
            animado: true,
            altura: "20px",
            className: "progress mb-3"
        });

        const label = document.createElement("p");
        label.className = "mb-0";
        label.textContent = texto;

        wrap.appendChild(progress.elemento);
        wrap.appendChild(label);
        app.appendChild(wrap);

        this._progresoCarga = progress;

        this._intervaloCarga = setInterval(() => {
            if (!this._progresoCarga) return;
            if (this._progresoCarga.valor < 85) {
                this._progresoCarga.incrementar(5);
            }
        }, 250);
    }

    completarCarga(texto = "Listo") {
        this._detenerAnimacionCarga();
        if (this._progresoCarga) {
            this._progresoCarga
                .establecerColor("success")
                .establecerValor(100)
                .establecerTexto("100%");
        }
        const app = document.getElementById("app");
        const label = app?.querySelector("p");
        if (label && texto) label.textContent = texto;
    }

    async inicio() {
        try {
            this.mostrarCargando("Cargando información...", 15);

            console.log("[Motor] Solicitud inicio al back...");

            const resultado = await this.enviarAccion("iniciar", {
                idUsuario: this.idUsuario
            });

            this.completarCarga("Información cargada");

            this.datosInicio = {
                facturasPendientes: resultado?.facturasPendientes || [],
                detallesFacturas: resultado?.detallesFacturas || [],
                tareas: resultado?.tareas || [],
                pagosPendientes: resultado?.pagosPendientes || [],
                facturasResumen: resultado?.facturasResumen || []
            };

            this.listo = true;

            const vistaInicio = this.vistas.get("Inicio");
            if (vistaInicio && typeof vistaInicio.aplicarDatosInicio === "function") {
                vistaInicio.aplicarDatosInicio(this.datosInicio);
            }

            console.log("[Motor] Datos de inicio listos", this.datosInicio);

            await this.cambiarVista("Inicio");

        } catch (error) {
            this._detenerAnimacionCarga();
            console.error("[Motor] Error en inicio:", error);

            const app = document.getElementById("app");
            if (app) {
                app.replaceChildren();
                const div = document.createElement("div");
                div.className = "container py-5 text-center text-danger";
                div.innerHTML = `
                    <p>No se pudo cargar la información.</p>
                    <p class="small">${error.message || error}</p>
                    <button type="button" class="btn btn-primary btn-sm" id="btnReintentarInicio">
                        Reintentar
                    </button>
                `;
                app.appendChild(div);
                div.querySelector("#btnReintentarInicio")?.addEventListener(
                    "click",
                    () => this.inicio()
                );
            }
        }
    }

    // ============================================
    // APPS SCRIPT
    // ============================================

    async enviarAccion(accion, datos = {}, token = null) {
        if (!accion || !String(accion).trim()) {
            throw new Error("Debes indicar una acción.");
        }

        const cuerpo = {
            accion: String(accion).trim(),
            datos,
            ...(token ? { token } : {})
        };

        console.log(`[Motor] Acción → ${accion}`);

        const respuesta = await fetch(this.urlApi, {
            method: "POST",
            redirect: "follow",
            headers: {
                "Content-Type": "text/plain;charset=utf-8"
            },
            body: JSON.stringify(cuerpo)
        });

        if (!respuesta.ok) {
            throw new Error(`Error HTTP ${respuesta.status}`);
        }

        const json = await respuesta.json();

        if (!json.ok) {
            throw new Error(json.error || "Error devuelto por Apps Script.");
        }

        return json.resultado;
    }

    // ============================================
    // VISTAS
    // ============================================

    obtenerVista(nombre) {
        return this.vistas.get(nombre);
    }

    obtenerVistaActual() {
        return this.vistaActual;
    }

    async cambiarVista(nombre) {
        console.group(`[Motor] cambiarVista("${nombre}")`);

        const vista = this.vistas.get(nombre);
        if (!vista) {
            console.error(`La vista "${nombre}" no existe`);
            console.groupEnd();
            return;
        }

        const app = document.getElementById("app");
        if (!app) {
            console.error("No existe #app");
            console.groupEnd();
            return;
        }

        app.replaceChildren(vista.obtenerElemento());
        this.vistaActual = nombre;

        console.log(`[Motor] Vista activa: ${nombre}`);

        if (typeof vista.activar === "function") {
            console.log(`[Motor] Activando ${nombre}`);
            await vista.activar();
        }

        console.groupEnd();
    }

    listarVistas() {
        console.log([...this.vistas.keys()]);
    }

    crearMenu() {
        const menuContainer = document.getElementById("menu-container");
        if (!menuContainer) {
            console.error("No se encontró #menu-container");
            return;
        }

        menuContainer.replaceChildren();

        this.vistas.forEach((vista, nombre) => {
            const boton = document.createElement("button");
            boton.type = "button";
            boton.textContent = nombre;
            boton.className = "btn btn-outline-light btn-sm";
            boton.addEventListener("click", () => this.cambiarVista(nombre));
            menuContainer.appendChild(boton);
        });
    }
}

window.session = new Motor();
