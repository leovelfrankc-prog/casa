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

        // Estado de instalación PWA
        this._deferredPrompt = null;
        this._bannerInstalacion = null;
        this._registrarEventosInstalacion();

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
    // INSTALACIÓN PWA (ANDROID / NAVEGADORES)
    // ============================================

    _registrarEventosInstalacion() {
        window.addEventListener("beforeinstallprompt", (event) => {
            event.preventDefault();
            this._deferredPrompt = event;
            console.log("[Motor] beforeinstallprompt capturado");

            // Si el usuario ya inició y no está instalada, mostrar el aviso nativo
            if (this.listo && !this._estaInstalada()) {
                this._mostrarAvisoInstalacionNativo();
            }
        });

        window.addEventListener("appinstalled", () => {
            console.log("[Motor] Aplicación instalada correctamente");
            this._deferredPrompt = null;
            this._ocultarAvisoInstalacion();
        });
    }

    _estaInstalada() {
        const esStandalone =
            window.matchMedia?.("(display-mode: standalone)")?.matches ||
            window.matchMedia?.("(display-mode: fullscreen)")?.matches ||
            window.matchMedia?.("(display-mode: minimal-ui)")?.matches;

        const esIosStandalone = Boolean(window.navigator.standalone);

        return Boolean(esStandalone || esIosStandalone);
    }

    _ocultarAvisoInstalacion() {
        if (this._bannerInstalacion) {
            this._bannerInstalacion.remove();
            this._bannerInstalacion = null;
        }
    }

    _mostrarAvisoInstalacionNativo() {
        if (this._estaInstalada()) {
            this._ocultarAvisoInstalacion();
            return;
        }

        if (this._bannerInstalacion) {
            return;
        }

        const overlay = document.createElement("div");
        overlay.id = "pwa-install-sheet";
        overlay.className = "position-fixed bottom-0 start-0 end-0 p-3 bg-white border-top shadow-lg";
        overlay.style.zIndex = "1080";
        overlay.style.borderTopLeftRadius = "18px";
        overlay.style.borderTopRightRadius = "18px";

        overlay.innerHTML = `
            <div class="container" style="max-width: 540px;">
                <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
                    <div class="d-flex align-items-center gap-3">
                        <img
                            src="./iconos/icon-192.png"
                            alt="Casa"
                            width="48"
                            height="48"
                            class="rounded-3 border flex-shrink-0"
                        >
                        <div>
                            <div class="fw-bold text-dark lh-sm">Instalar Casa</div>
                            <div class="small text-muted">leovelfrankc-prog.github.io</div>
                        </div>
                    </div>
                    <button
                        type="button"
                        class="btn-close"
                        aria-label="Cerrar"
                        id="btnCerrarAvisoInstalacion"
                    ></button>
                </div>

                <p class="small text-secondary mb-3" id="textoAyudaInstalacion">
                    Agrega Casa a tu pantalla de inicio para abrirla como aplicación y acceder más rápido.
                </p>

                <div class="d-flex justify-content-end gap-2">
                    <button
                        type="button"
                        class="btn btn-light btn-sm px-3"
                        id="btnCancelarInstalacion"
                    >
                        Ahora no
                    </button>
                    <button
                        type="button"
                        class="btn btn-primary btn-sm px-4 fw-semibold"
                        id="btnConfirmarInstalacion"
                    >
                        Instalar
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);
        this._bannerInstalacion = overlay;

        overlay.querySelector("#btnCerrarAvisoInstalacion")?.addEventListener("click", () => {
            this._ocultarAvisoInstalacion();
        });

        overlay.querySelector("#btnCancelarInstalacion")?.addEventListener("click", () => {
            this._ocultarAvisoInstalacion();
        });

        overlay.querySelector("#btnConfirmarInstalacion")?.addEventListener("click", async () => {
            await this._ejecutarInstalacion();
        });
    }

    async _ejecutarInstalacion() {
        if (this._estaInstalada()) {
            this._ocultarAvisoInstalacion();
            return;
        }

        if (this._deferredPrompt) {
            try {
                const promptEvent = this._deferredPrompt;
                this._deferredPrompt = null;

                promptEvent.prompt();
                const { outcome } = await promptEvent.userChoice;
                console.log("[Motor] Resultado instalación:", outcome);

                if (outcome === "accepted") {
                    this._ocultarAvisoInstalacion();
                }
                return;
            } catch (error) {
                console.warn("[Motor] Error al lanzar prompt de instalación:", error);
            }
        }

        // Respaldo para navegadores en Android donde el prompt automático aún no está disponible
        const ayudaEl = this._bannerInstalacion?.querySelector("#textoAyudaInstalacion");
        if (ayudaEl) {
            ayudaEl.innerHTML =
                "Para instalar en Android: toca el menú del navegador (<strong>⋮</strong>) y elige <strong>Instalar aplicación</strong> o <strong>Agregar a la pantalla principal</strong>.";
        }
    }

    _verificarInstalacionAlIniciar() {
        if (this._estaInstalada()) {
            console.log("[Motor] PWA ya instalada en el dispositivo");
            this._ocultarAvisoInstalacion();
            return;
        }

        console.log("[Motor] PWA no instalada; mostrando aviso de instalación");
        this._mostrarAvisoInstalacionNativo();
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
            this._verificarInstalacionAlIniciar();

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

            this._verificarInstalacionAlIniciar();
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
