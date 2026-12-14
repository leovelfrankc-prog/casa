import { Componente } from "./Componente.js";

export class InputArchivo extends Componente {

    constructor(config = {}) {
        super("div");

        this.obligatorio = Boolean(config.obligatorio);
        this.autoIniciar = config.autoIniciar === true; // por defecto ya NO inicia sola
        this.facingMode = config.facingMode || "environment";
        this.accept = config.accept || "image/*";
        this.maxSize = config.maxSize || 5 * 1024 * 1024;

        this.archivo = null;
        this.base64 = null;
        this.stream = null;
        this.camaraActiva = false;

        this.aplicarConfiguracion({
            className: "d-flex flex-column align-items-center gap-2 w-100",
            ...config
        });

        this._construirUI();

        if (this.autoIniciar) {
            requestAnimationFrame(() => this.iniciarCamara());
        }
    }

    _construirUI() {
        // Contenedor de la vista (video + preview)
        const wrapper = document.createElement("div");
        wrapper.className = "position-relative w-100 rounded overflow-hidden bg-dark";
        wrapper.style.minHeight = "180px";
        wrapper.style.maxHeight = "420px";

        // Video en vivo
        this.video = document.createElement("video");
        this.video.className = "w-100 h-100 object-fit-cover d-none";
        this.video.setAttribute("playsinline", "true");
        this.video.setAttribute("autoplay", "true");
        this.video.muted = true;

        // Imagen de vista previa (después de capturar)
        this.previewImg = document.createElement("img");
        this.previewImg.className = "w-100 h-100 object-fit-contain d-none";
        this.previewImg.style.maxHeight = "420px";
        this.previewImg.alt = "Vista previa del comprobante";

        // Canvas oculto para capturar
        this.canvas = document.createElement("canvas");
        this.canvas.className = "d-none";

        // Input de galería (oculto)
        this.inputFallback = document.createElement("input");
        this.inputFallback.type = "file";
        this.inputFallback.accept = this.accept;
        this.inputFallback.className = "d-none";
        this.inputFallback.addEventListener("change", async () => {
            const file = this.inputFallback.files?.[0] || null;
            if (!file) return;

            await this._procesarBlobOArchivo(file);
            if (this.base64) {
                this._mostrarVistaPrevia(this.base64);
            }
        });

        // Mensaje cuando la cámara no está abierta
        this.placeholder = document.createElement("div");
        this.placeholder.className = "d-flex flex-column align-items-center justify-content-center text-white-50 h-100 py-5";
        this.placeholder.innerHTML = `
            <div style="font-size: 2.5rem;">📷</div>
            <div class="mt-2 small">Abre la cámara para enfocar el ticket</div>
        `;

        wrapper.append(this.video, this.previewImg, this.canvas, this.inputFallback, this.placeholder);

        // ===== BOTONES =====
        const controles = document.createElement("div");
        controles.className = "d-flex gap-2 w-100 justify-content-center flex-wrap";

        // Botón Abrir cámara
        this.btnAbrirCamara = document.createElement("button");
        this.btnAbrirCamara.type = "button";
        this.btnAbrirCamara.className = "btn btn-outline-primary fw-bold px-3";
        this.btnAbrirCamara.textContent = "📷 Abrir cámara";
        this.btnAbrirCamara.addEventListener("click", () => this.iniciarCamara());

        // Botón Capturar (solo visible con cámara abierta)
        this.btnCapturar = document.createElement("button");
        this.btnCapturar.type = "button";
        this.btnCapturar.className = "btn btn-primary fw-bold px-4 d-none";
        this.btnCapturar.textContent = "📸 Capturar foto";
        this.btnCapturar.addEventListener("click", async () => {
            await this.capturarFoto();
        });

        // Botón Tomar otra
        this.btnRepetir = document.createElement("button");
        this.btnRepetir.type = "button";
        this.btnRepetir.className = "btn btn-outline-secondary d-none";
        this.btnRepetir.textContent = "🔄 Tomar otra";
        this.btnRepetir.addEventListener("click", async () => {
            await this.repetirFoto();
        });

        // Botón Galería
        this.btnArchivo = document.createElement("button");
        this.btnArchivo.type = "button";
        this.btnArchivo.className = "btn btn-outline-dark btn-sm";
        this.btnArchivo.textContent = "📁 Galería / Archivo";
        this.btnArchivo.addEventListener("click", () => {
            this.inputFallback.value = "";
            this.inputFallback.click();
        });

        // Botón Cerrar cámara (opcional)
        this.btnCerrarCamara = document.createElement("button");
        this.btnCerrarCamara.type = "button";
        this.btnCerrarCamara.className = "btn btn-outline-danger btn-sm d-none";
        this.btnCerrarCamara.textContent = "✕ Cerrar cámara";
        this.btnCerrarCamara.addEventListener("click", () => this.detenerCamara(true));

        controles.append(
            this.btnAbrirCamara,
            this.btnCapturar,
            this.btnRepetir,
            this.btnCerrarCamara,
            this.btnArchivo
        );

        this.elemento.append(wrapper, controles);
    }

    _mostrarVistaPrevia(src) {
        this.detenerCamara();
        this.previewImg.src = src;
        this.previewImg.classList.remove("d-none");
        this.video.classList.add("d-none");
        this.placeholder.classList.add("d-none");

        this.btnCapturar.classList.add("d-none");
        this.btnAbrirCamara.classList.add("d-none");
        this.btnCerrarCamara.classList.add("d-none");
        this.btnRepetir.classList.remove("d-none");
    }

    _canvasToBlobPromesa(tipo = "image/jpeg", calidad = 0.85) {
        return new Promise((resolve) => {
            this.canvas.toBlob((blob) => resolve(blob || null), tipo, calidad);
        });
    }

    async iniciarCamara() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            alert("Este dispositivo no soporta acceso a la cámara.");
            return;
        }

        try {
            this.detenerCamara();

            this.stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: { ideal: this.facingMode },
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                },
                audio: false
            });

            this.video.srcObject = this.stream;
            await this.video.play();

            this.camaraActiva = true;

            // Mostrar video y ocultar placeholder / preview
            this.video.classList.remove("d-none");
            this.previewImg.classList.add("d-none");
            this.placeholder.classList.add("d-none");

            // Botones
            this.btnAbrirCamara.classList.add("d-none");
            this.btnCapturar.classList.remove("d-none");
            this.btnCerrarCamara.classList.remove("d-none");
            this.btnRepetir.classList.add("d-none");

        } catch (error) {
            console.warn("No se pudo abrir la cámara:", error);
            alert("No se pudo acceder a la cámara. Revisa los permisos o usa la galería.");
            this.detenerCamara(true);
        }
    }

    async capturarFoto() {
        if (!this.video || this.video.readyState < 2 || !this.video.videoWidth) {
            console.warn("La cámara aún no tiene un fotograma listo.");
            return null;
        }

        this.canvas.width = this.video.videoWidth;
        this.canvas.height = this.video.videoHeight;

        const ctx = this.canvas.getContext("2d");
        ctx.drawImage(this.video, 0, 0, this.canvas.width, this.canvas.height);

        const blob = await this._canvasToBlobPromesa("image/jpeg", 0.85);
        if (!blob) {
            console.error("No se pudo generar el Blob desde el canvas.");
            return null;
        }

        const archivoCapturado = new File(
            [blob],
            `comprobante_${Date.now()}.jpg`,
            { type: "image/jpeg" }
        );

        await this._procesarBlobOArchivo(archivoCapturado);

        if (this.base64) {
            this._mostrarVistaPrevia(this.base64);
        }

        return this.base64;
    }

    async repetirFoto() {
        this.inputFallback.value = "";
        this.archivo = null;
        this.base64 = null;
        this.previewImg.src = "";
        this.previewImg.classList.add("d-none");
        this.btnRepetir.classList.add("d-none");

        // Volvemos a abrir la cámara para poder enfocar de nuevo
        await this.iniciarCamara();
    }

    detenerCamara(mostrarPlaceholder = false) {
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
            this.stream = null;
        }
        if (this.video) {
            this.video.srcObject = null;
            this.video.classList.add("d-none");
        }

        this.camaraActiva = false;
        this.btnCapturar.classList.add("d-none");
        this.btnCerrarCamara.classList.add("d-none");

        if (mostrarPlaceholder) {
            this.placeholder.classList.remove("d-none");
            this.btnAbrirCamara.classList.remove("d-none");
            this.previewImg.classList.add("d-none");
        }
    }

    async _procesarBlobOArchivo(archivo) {
        if (!archivo) {
            this.archivo = null;
            this.base64 = null;
            return;
        }

        if (archivo.size > this.maxSize) {
            alert("El archivo es demasiado grande. Selecciona uno menor a 5MB.");
            this.limpiar();
            return;
        }

        this.archivo = archivo;
        this.base64 = await this.convertirABase64(archivo);

        if (typeof this.guardarMemoria === "function") {
            this.guardarMemoria({
                nombre: this.archivo.name,
                tipo: this.archivo.type,
                tamano: this.archivo.size,
                base64: this.base64
            });
        }

        this.elemento.dispatchEvent(new Event("change", { bubbles: true }));
    }

    convertirABase64(archivo) {
        return new Promise((resolve, reject) => {
            const lector = new FileReader();
            lector.onload = () => resolve(String(lector.result || ""));
            lector.onerror = () => reject(new Error("Error al leer el archivo como Base64."));
            lector.readAsDataURL(archivo);
        });
    }

    obtenerArchivo() {
        return this.archivo;
    }

    obtenerBase64() {
        return this.base64;
    }

    obtenerNombre() {
        return this.archivo ? this.archivo.name : null;
    }

    obtenerTipo() {
        return this.archivo ? this.archivo.type : null;
    }

    obtenerTamano() {
        return this.archivo ? this.archivo.size : null;
    }

    obtenerValor() {
        return this.base64;
    }

    limpiar() {
        this.inputFallback.value = "";
        this.archivo = null;
        this.base64 = null;
        this.previewImg.src = "";
        this.previewImg.classList.add("d-none");
        this.btnRepetir.classList.add("d-none");

        this.detenerCamara(true);
        return this;
    }

    esValido() {
        if (!this.obligatorio) return true;
        return this.archivo !== null;
    }

    destruir() {
        this.detenerCamara();
        return super.destruir();
    }
}
