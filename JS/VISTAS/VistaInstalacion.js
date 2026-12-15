import { Vista, Componente, Contenedor, Boton } from "../REGISTRO.js";

export class VistaInstalacion extends Vista {
    constructor(motor = null) {
        super("section");
        this.motor = motor;
        this._limpiarPromptBus = null;

        this.aplicarConfiguracion({
            id: "vista-instalacion",
            className: "container py-5 d-flex justify-content-center align-items-center min-vh-75"
        });

        this._construirUI();
        this._registrarListeners();
    }

    _construirUI() {
        this.tarjeta = this.registrarComponente(
            new Contenedor("div", {
                className: "card shadow-sm border-0 w-100",
                atributos: { style: "max-width: 440px; border-radius: 18px;" }
            })
        );

        this.cuerpo = this.registrarComponente(
            new Contenedor("div", {
                className: "card-body p-4 text-center"
            })
        );

        // Ícono de la app
        this.iconoWrap = this.registrarComponente(
            new Contenedor("div", {
                className: "mb-3 d-flex justify-content-center"
            })
        );

        this.iconoImg = this.registrarComponente(
            new Componente("img", this.bus)
        );
        this.iconoImg.aplicarConfiguracion({
            className: "rounded-4 border shadow-sm",
            atributos: {
                src: "./iconos/icon-192.png",
                alt: "Casa",
                width: "76",
                height: "76"
            }
        });
        this.iconoWrap.agregar(this.iconoImg);

        // Título
        this.titulo = this.registrarComponente(new Componente("h4", this.bus));
        this.titulo.aplicarConfiguracion({
            className: "fw-bold text-dark mb-2"
        });
        this.titulo.elemento.textContent = "Instala Casa en tu dispositivo";

        // Descripción / ayuda dinámica
        this.descripcion = this.registrarComponente(new Componente("p", this.bus));
        this.descripcion.aplicarConfiguracion({
            className: "text-muted small mb-4"
        });
        this.descripcion.elemento.textContent =
            "Para continuar, instala la aplicación en tu pantalla de inicio y úsala como una app nativa.";

        // Aviso contextual (instrucciones manuales o estado)
        this.aviso = this.registrarComponente(new Componente("div", this.bus));
        this.aviso.aplicarConfiguracion({
            className: "alert alert-info small text-start mb-4",
            oculto: true
        });

        // Botón principal: Instalar aplicación
        this.btnInstalar = this.registrarComponente(
            new Boton({
                texto: "Instalar aplicación",
                className: "btn btn-primary w-100 py-2 fw-semibold mb-2",
                eventos: {
                    click: () => this._onClickInstalar()
                }
            })
        );

        // Botón secundario opcional (útil en desarrollo o si el usuario quiere saltar)
        this.btnContinuarSinInstalar = this.registrarComponente(
            new Boton({
                texto: "Continuar en navegador",
                className: "btn btn-link btn-sm text-secondary text-decoration-none w-100",
                oculto: true,
                eventos: {
                    click: () => this._notificarInstalada("omitida")
                }
            })
        );

        this.cuerpo
            .agregar(this.iconoWrap)
            .agregar(this.titulo)
            .agregar(this.descripcion)
            .agregar(this.aviso)
            .agregar(this.btnInstalar)
            .agregar(this.btnContinuarSinInstalar);

        this.tarjeta.agregar(this.cuerpo);
        this.agregar(this.tarjeta);
    }

    _registrarListeners() {
        this.registrarEventos({
            "instalacion:prompt-disponible": () => {
                this._actualizarEstadoPrompt();
            },
            "instalacion:completada": (datos) => {
                this.btnInstalar.deshabilitar();
                this.btnInstalar.establecerTexto("Instalada");
                this._mostrarAviso(
                    "Aplicación instalada correctamente. Preparando tu sesión...",
                    "success"
                );
                if (this.motor?.bus && this.motor.bus !== this.bus) {
                    this.motor.bus.emit("instalacion:completada", datos);
                }
            }
        });

        // Escuchar al bus global de Motor si llega beforeinstallprompt después de montar la vista
        if (this.motor && typeof this.motor.on === "function") {
            this._limpiarPromptBus = this.motor.on("pwa:prompt-listo", () => {
                this._actualizarEstadoPrompt();
                this._mostrarAviso(
                    "Instalador listo. Toca \"Instalar aplicación\" para continuar.",
                    "info"
                );
            });
        }
    }

    _actualizarEstadoPrompt() {
        const tienePrompt = Boolean(this.motor?._deferredPrompt);
        if (tienePrompt) {
            this.btnInstalar.habilitar();
            this.btnInstalar.establecerTexto("Instalar aplicación");
        }
    }

    _mostrarAviso(mensaje, tipo = "info") {
        this.aviso.elemento.className = `alert alert-${tipo} small text-start mb-4`;
        this.aviso.elemento.innerHTML = mensaje;
        this.aviso.mostrar();
    }

    _esIos() {
        const ua = window.navigator.userAgent || "";
        return /iphone|ipad|ipod/i.test(ua) || Boolean(window.navigator.standalone);
    }

    _esEntornoDesarrollo() {
        const host = window.location.hostname;
        const params = new URLSearchParams(window.location.search);
        return (
            host === "localhost" ||
            host === "127.0.0.1" ||
            params.get("dev") === "1"
        );
    }

    _notificarInstalada(origen = "nativo") {
        this.bus.emit("instalacion:completada", { origen });
    }

    async _onClickInstalar() {
        if (this.motor && typeof this.motor._estaInstalada === "function" && this.motor._estaInstalada()) {
            this._notificarInstalada("ya-instalada");
            return;
        }

        const promptEvent = this.motor?._deferredPrompt;

        if (promptEvent) {
            try {
                this.btnInstalar.deshabilitar();
                this.btnInstalar.establecerTexto("Abriendo instalador...");

                this.motor._deferredPrompt = null;
                promptEvent.prompt();

                const { outcome } = await promptEvent.userChoice;
                console.log("[VistaInstalacion] Resultado userChoice:", outcome);

                if (outcome === "accepted") {
                    this._notificarInstalada("aceptado");
                } else {
                    this.btnInstalar.habilitar();
                    this.btnInstalar.establecerTexto("Instalar aplicación");
                    this._mostrarAviso(
                        "La instalación fue cancelada. Debes instalar la app para continuar.",
                        "warning"
                    );
                }
                return;
            } catch (error) {
                console.error("[VistaInstalacion] Error al ejecutar prompt():", error);
                this.btnInstalar.habilitar();
                this.btnInstalar.establecerTexto("Instalar aplicación");
            }
        }

        // Respaldo si beforeinstallprompt aún no se disparó o el navegador no lo soporta
        if (this._esIos()) {
            this._mostrarAviso(
                "En iPhone/iPad: toca <strong>Compartir</strong> y luego <strong>Agregar a inicio</strong>. Una vez abierta desde el ícono, continúa aquí.",
                "info"
            );
        } else {
            this._mostrarAviso(
                "El cuadro automático aún no está disponible. Abre el menú del navegador (<strong>⋮</strong>) y elige <strong>Instalar aplicación</strong> o <strong>Agregar a la pantalla principal</strong>.",
                "warning"
            );
        }
    }

    async activar() {
        this._actualizarEstadoPrompt();

        if (this._esEntornoDesarrollo()) {
            this.btnContinuarSinInstalar.mostrar();
        } else {
            this.btnContinuarSinInstalar.ocultar();
        }

        // Si ya está instalada al activar esta vista, avanzar de inmediato
        if (this.motor && typeof this.motor._estaInstalada === "function" && this.motor._estaInstalada()) {
            this._notificarInstalada("ya-instalada");
        }
    }

    destruir() {
        if (typeof this._limpiarPromptBus === "function") {
            this._limpiarPromptBus();
            this._limpiarPromptBus = null;
        }
        super.destruir();
    }
}
