import {
    Vista,
    Componente,
    Contenedor,
    Boton,
    InputTexto,
    Modal
} from "../REGISTRO.js";

export class VistaInstalacion extends Vista {
    constructor(motor = null) {
        super("section");
        this.motor = motor;
        this._limpiarPromptBus = null;
        this._resolucionListo = null;

        this.aplicarConfiguracion({
            id: "vista-instalacion",
            className: "container py-5 d-flex justify-content-center align-items-center min-vh-75"
        });

        this._construirUIInstalacion();
        this._construirModalRegistro();
        this._registrarListeners();
    }

    // ============================================
    // 1. UI DE INSTALACIÓN
    // ============================================

    _construirUIInstalacion() {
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

        this.iconoWrap = this.registrarComponente(
            new Contenedor("div", {
                className: "mb-3 d-flex justify-content-center"
            })
        );

        this.iconoImg = this.registrarComponente(new Componente("img", this.bus));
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

        this.titulo = this.registrarComponente(new Componente("h4", this.bus));
        this.titulo.aplicarConfiguracion({ className: "fw-bold text-dark mb-2" });
        this.titulo.elemento.textContent = "Instala Casa en tu dispositivo";

        this.descripcion = this.registrarComponente(new Componente("p", this.bus));
        this.descripcion.aplicarConfiguracion({ className: "text-muted small mb-4" });
        this.descripcion.elemento.textContent =
            "Instala la aplicación en tu pantalla de inicio para continuar y registrar tu usuario.";

        this.aviso = this.registrarComponente(new Componente("div", this.bus));
        this.aviso.aplicarConfiguracion({
            className: "alert alert-info small text-start mb-4",
            oculto: true
        });

        this.btnInstalar = this.registrarComponente(
            new Boton({
                texto: "Instalar aplicación",
                className: "btn btn-primary w-100 py-2 fw-semibold mb-2",
                eventos: {
                    click: () => this._onClickInstalar()
                }
            })
        );

        this.btnContinuarSinInstalar = this.registrarComponente(
            new Boton({
                texto: "Continuar en navegador",
                className: "btn btn-link btn-sm text-secondary text-decoration-none w-100",
                oculto: true,
                eventos: {
                    click: () => this._avanzarTrasInstalacion("omitida")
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

    // ============================================
    // 2. MODAL DE REGISTRO DE USUARIO
    // ============================================

    _construirModalRegistro() {
        this.modalRegistro = this.registrarComponente(
            new Modal({
                id: "modal-registro-usuario",
                titulo: "Registro de usuario",
                cerrarAlClickFuera: false,
                cerrarConEscape: false
            })
        );

        // Ocultar botón X para obligar a completar el registro si aún no tiene idUsuario
        this.modalRegistro.botonCerrar.ocultar();

        const contenidoModal = new Contenedor("div");

        const instruccion = new Componente("p", this.bus);
        instruccion.aplicarConfiguracion({
            className: "text-muted small mb-3"
        });
        instruccion.elemento.textContent =
            "Ingresa tu nombre para crear o vincular tu usuario en Casa.";

        const etiqueta = new Componente("label", this.bus);
        etiqueta.aplicarConfiguracion({
            className: "form-label fw-semibold small",
            atributos: { for: "inputNombreUsuario" }
        });
        etiqueta.elemento.textContent = "Nombre";

        this.inputNombre = new InputTexto({
            id: "inputNombreUsuario",
            nombre: "nombre",
            className: "form-control mb-2",
            obligatorio: true,
            atributos: {
                placeholder: "Ej. Leo",
                autocomplete: "name"
            },
            eventos: {
                keydown: (e) => {
                    if (e.key === "Enter") {
                        e.preventDefault();
                        this._enviarRegistroUsuario();
                    }
                }
            }
        });

        this.errorRegistro = new Componente("div", this.bus);
        this.errorRegistro.aplicarConfiguracion({
            className: "text-danger small mt-1",
            oculto: true
        });

        contenidoModal
            .agregar(instruccion)
            .agregar(etiqueta)
            .agregar(this.inputNombre)
            .agregar(this.errorRegistro);

        this.modalRegistro.establecerCuerpo(contenidoModal);

        // Pie con un solo botón de enviar/registrar
        this.btnRegistrar = new Boton({
            texto: "Registrar usuario",
            className: "btn btn-primary w-100 fw-semibold",
            eventos: {
                click: () => this._enviarRegistroUsuario()
            }
        });

        this.modalRegistro.establecerPie(this.btnRegistrar);
    }

    async _enviarRegistroUsuario() {
        this.errorRegistro.ocultar();

        if (!this.inputNombre.esValido()) {
            this.errorRegistro.elemento.textContent = "Por favor escribe tu nombre.";
            this.errorRegistro.mostrar();
            this.inputNombre.elemento.focus();
            return;
        }

        const nombre = this.inputNombre.obtenerValor().trim();

        if (!this.motor || typeof this.motor.enviarAccion !== "function") {
            this.errorRegistro.elemento.textContent = "No hay conexión con Motor.";
            this.errorRegistro.mostrar();
            return;
        }

        try {
            this.btnRegistrar.deshabilitar();
            this.btnRegistrar.establecerTexto("Registrando...");
            this.inputNombre.deshabilitar();

            const respuesta = await this.motor.enviarAccion("registrarUsuario", {
                nombre
            });

            // Soporta tanto { idUsuario: "USR-0001" } como string directo por seguridad
            const idUsuario =
                typeof respuesta === "string"
                    ? respuesta.trim()
                    : String(respuesta?.idUsuario || "").trim();

            if (!idUsuario) {
                throw new Error("El servidor no devolvió un idUsuario válido.");
            }

            localStorage.setItem("idUsuario", idUsuario);
            this.motor.idUsuario = idUsuario;

            this.modalRegistro.cerrar();
            this._completarFlujo(idUsuario);
        } catch (error) {
            console.error("[VistaInstalacion] Error al registrar usuario:", error);
            this.errorRegistro.elemento.textContent =
                error.message || "No se pudo registrar el usuario.";
            this.errorRegistro.mostrar();
        } finally {
            this.btnRegistrar.habilitar();
            this.btnRegistrar.establecerTexto("Registrar usuario");
            this.inputNombre.habilitar();
        }
    }

    // ============================================
    // 3. FLUJO DE INSTALACIÓN Y ACCESO
    // ============================================

    _registrarListeners() {
        if (this.motor && typeof this.motor.on === "function") {
            this._limpiarPromptBus = this.motor.on("pwa:prompt-listo", () => {
                this._actualizarEstadoPrompt();
            });
        }
    }

    _actualizarEstadoPrompt() {
        if (this.motor?._deferredPrompt) {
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

    async _onClickInstalar() {
        if (this.motor?._estaInstalada?.()) {
            this._avanzarTrasInstalacion("ya-instalada");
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
                    this._avanzarTrasInstalacion("aceptado");
                } else {
                    this.btnInstalar.habilitar();
                    this.btnInstalar.establecerTexto("Instalar aplicación");
                    this._mostrarAviso(
                        "Debes instalar la aplicación para continuar.",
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

        if (this._esIos()) {
            this._mostrarAviso(
                "En iPhone/iPad: toca <strong>Compartir</strong> y luego <strong>Agregar a inicio</strong>. Ábrela desde el ícono para continuar.",
                "info"
            );
        } else {
            this._mostrarAviso(
                "El instalador automático aún no está listo. Abre el menú (<strong>⋮</strong>) y elige <strong>Instalar aplicación</strong>.",
                "warning"
            );
        }
    }

    _avanzarTrasInstalacion(origen = "nativo") {
        this.tarjeta.ocultar();
        this.bus.emit("instalacion:completada", { origen });
        this._evaluarUsuario();
    }

    _evaluarUsuario() {
        const idGuardado =
            this.motor?.idUsuario || localStorage.getItem("idUsuario") || null;

        if (idGuardado) {
            if (this.motor) {
                this.motor.idUsuario = idGuardado;
            }
            this._completarFlujo(idGuardado);
            return;
        }

        this.errorRegistro.ocultar();
        this.inputNombre.limpiar();
        this.modalRegistro.abrir();
        setTimeout(() => this.inputNombre.elemento.focus(), 100);
    }

    _completarFlujo(idUsuario) {
        const datos = { idUsuario };
        this.bus.emit("acceso:listo", datos);
        if (this.motor?.bus && this.motor.bus !== this.bus) {
            this.motor.bus.emit("acceso:listo", datos);
        }
        if (typeof this._resolucionListo === "function") {
            const resolver = this._resolucionListo;
            this._resolucionListo = null;
            resolver(idUsuario);
        }
    }

    /**
     * Permite que Motor espere hasta que la app esté instalada y exista idUsuario.
     */
    esperarAcceso() {
        const idGuardado =
            this.motor?.idUsuario || localStorage.getItem("idUsuario") || null;

        if (this.motor?._estaInstalada?.() && idGuardado) {
            this.motor.idUsuario = idGuardado;
            return Promise.resolve(idGuardado);
        }

        return new Promise((resolve) => {
            this._resolucionListo = resolve;
            this.activar();
        });
    }

    async activar() {
        if (this._esEntornoDesarrollo()) {
            this.btnContinuarSinInstalar.mostrar();
        } else {
            this.btnContinuarSinInstalar.ocultar();
        }

        const estaInstalada = Boolean(this.motor?._estaInstalada?.());

        if (!estaInstalada) {
            this.tarjeta.mostrar();
            this._actualizarEstadoPrompt();
            return;
        }

        this.tarjeta.ocultar();
        this._evaluarUsuario();
    }

    destruir() {
        if (typeof this._limpiarPromptBus === "function") {
            this._limpiarPromptBus();
            this._limpiarPromptBus = null;
        }
        if (this.modalRegistro?.estaVisible?.()) {
            this.modalRegistro.cerrar();
        }
        super.destruir();
    }
}
