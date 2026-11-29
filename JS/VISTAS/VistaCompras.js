import {
    Vista,
    Contenedor,
    Componente,
    Boton,
    Tabla,
    Modal,
    InputArchivo,
    InputFecha
} from "../REGISTRO.js";

export class VistaCompras extends Vista {
    constructor() {
        super();
        this.inputArchivo = null;
        this.inputFecha = null;
        this.btnAnalizar = null;
        this.tablaResultados = null;
        this.modal = null;
        this.datosTicket = [];
        this.metadatosFactura = {};
        this.imagenBase64 = "";
    }

    inicializar() {
        this.aplicarConfiguracion({
            className: "container py-4"
        });

        // ===== TARJETA PRINCIPAL =====
        const card = new Contenedor("div", {
            className: "card shadow-sm p-4 bg-white rounded"
        });

        const titulo = new Componente("h2");
        titulo.elemento.className = "mb-4 text-primary fw-bold";
        titulo.elemento.textContent = "🛒 Registrar Nueva Compra";

        // ===== FECHA =====
        const colFecha = new Contenedor("div", {
            className: "mb-3"
        });

        const labelFecha = new Componente("label");
        labelFecha.elemento.className = "form-label fw-bold";
        labelFecha.elemento.textContent = "Fecha";

        const fechaInstancia = new InputFecha({
            className: "form-control",
            obligatorio: true
        });
        fechaInstancia.establecerValor(new Date().toISOString().split("T")[0]);
        this.inputFecha = fechaInstancia;

        colFecha.agregar(labelFecha).agregar(fechaInstancia);

        // ===== GALERÍA / CÁMARA =====
        const colArchivo = new Contenedor("div", {
            className: "mb-4"
        });

        const labelArchivo = new Componente("label");
        labelArchivo.elemento.className = "form-label fw-bold";
        labelArchivo.elemento.textContent = "Comprobante / Ticket";

        const archivoInstancia = new InputArchivo({
            obligatorio: true,
            autoIniciar: true,
            facingMode: "environment"
        });
        this.inputArchivo = archivoInstancia;

        colArchivo.agregar(labelArchivo).agregar(archivoInstancia);

        // ===== BOTÓN =====
        this.btnAnalizar = new Boton({
            texto: "🤖 Analizar Ticket",
            className: "btn btn-dark w-100 py-2 fw-bold"
        });

        this.btnAnalizar.elemento.addEventListener("click", () => {
            this.analizarTicket();
        });

        card
            .agregar(titulo)
            .agregar(colFecha)
            .agregar(colArchivo)
            .agregar(this.btnAnalizar);

        this.agregar(card);

        this.crearModalConTabla();
    }

    obtenerFechaCompra() {
        if (this.inputFecha && typeof this.inputFecha.obtenerValor === "function") {
            const val = this.inputFecha.obtenerValor();
            if (val) return val;
        }
        const inputDateEl = this.elemento?.querySelector?.('input[type="date"]');
        return inputDateEl?.value || new Date().toISOString().split("T")[0];
    }

    async obtenerImagenBase64() {
        if (this.inputArchivo && typeof this.inputArchivo.obtenerBase64 === "function") {
            const b64 = this.inputArchivo.obtenerBase64();
            if (b64) return b64;
        }

        const inputFileEl =
            this.inputArchivo?.inputFallback ||
            this.elemento?.querySelector?.('input[type="file"]') ||
            null;

        const archivo =
            (this.inputArchivo && typeof this.inputArchivo.obtenerArchivo === "function"
                ? this.inputArchivo.obtenerArchivo()
                : null) ||
            inputFileEl?.files?.[0] ||
            null;

        if (!archivo) return "";

        return await new Promise((resolve, reject) => {
            const lector = new FileReader();
            lector.onload = () => resolve(String(lector.result || ""));
            lector.onerror = () =>
                reject(new Error("No se pudo convertir el archivo a Base64."));
            lector.readAsDataURL(archivo);
        });
    }

    obtenerNombreArchivo() {
        if (this.inputArchivo && typeof this.inputArchivo.obtenerNombre === "function") {
            const nombre = this.inputArchivo.obtenerNombre();
            if (nombre) return nombre;
        }
        const inputFileEl =
            this.inputArchivo?.inputFallback ||
            this.elemento?.querySelector?.('input[type="file"]') ||
            null;

        return inputFileEl?.files?.[0]?.name || "ticket.jpg";
    }

    /**
     * Limpia completamente el InputArchivo y la memoria asociada
     */
    limpiarInputArchivo() {
        try {
            // 1. Método oficial del componente (si existe)
            if (this.inputArchivo && typeof this.inputArchivo.limpiar === "function") {
                this.inputArchivo.limpiar();
            }

            // 2. Reset del input nativo (más agresivo)
            const inputFileEl =
                this.inputArchivo?.inputFallback ||
                this.inputArchivo?.elemento?.querySelector?.('input[type="file"]') ||
                this.elemento?.querySelector?.('input[type="file"]') ||
                null;

            if (inputFileEl) {
                inputFileEl.value = "";
            }

            // 3. Limpiar posibles propiedades internas de memoria
            if (this.inputArchivo) {
                if ("base64" in this.inputArchivo) this.inputArchivo.base64 = null;
                if ("archivo" in this.inputArchivo) this.inputArchivo.archivo = null;
                if ("_base64" in this.inputArchivo) this.inputArchivo._base64 = null;
                if ("_archivo" in this.inputArchivo) this.inputArchivo._archivo = null;
            }
        } catch (e) {
            console.warn("No se pudo limpiar completamente InputArchivo:", e);
        }

        // Siempre limpiamos nuestra copia
        this.imagenBase64 = "";
    }

    crearModalConTabla() {
        try {
            this.tablaResultados = new Tabla({
                bordered: true,
                small: true,
                hover: true
            });

            this.tablaResultados.establecerEncabezados([
                "Producto",
                "Cantidad",
                "Precio",
                "Importe",
                "Acciones"
            ]);

            this.modal = new Modal({
                titulo: "✨ Validación de Gastos Extraídos"
            });

            this.modal.establecerTamaño("lg");
            this.modal.establecerCuerpo(this.tablaResultados);

            // Importante: no dejamos que el modal se cierre solo.
            // Controlamos el cierre nosotros después de la respuesta del backend.
            this.modal.agregarBotonesAceptarCancelar({
                textoAceptar: "💾 Guardar",
                textoCancelar: "Cancelar",
                onAceptar: () => {
                    // No devolvemos nada ni cerramos aquí
                    this.guardarGastos();
                },
                // Si tu Modal tiene opción para evitar el cierre automático:
                cerrarAlAceptar: false
            });

            console.log("Modal y Tabla creados correctamente");
        } catch (error) {
            console.error("Error al crear Modal/Tabla:", error);
        }
    }

    normalizarItemsFactura(respuesta) {
        let data = respuesta;

        if (typeof data === "string") {
            const limpio = data.replace(/```json|```/gi, "").trim();
            data = JSON.parse(limpio);
        }

        const rawItems = Array.isArray(data)
            ? data
            : Array.isArray(data?.items)
            ? data.items
            : Array.isArray(data?.productos)
            ? data.productos
            : Array.isArray(data?.detalle)
            ? data.detalle
            : [];

        if (data && typeof data === "object" && !Array.isArray(data)) {
            const { items, productos, detalle, ...resto } = data;
            this.metadatosFactura = resto;
        } else {
            this.metadatosFactura = {};
        }

        return rawItems.map(item => {
            const cantidad = Number(item.cantidad ?? 1) || 1;
            const precio = Number(item.precio ?? item.precioUnitario ?? 0) || 0;
            const importeCalculado =
                item.importe !== undefined && item.importe !== null
                    ? Number(item.importe)
                    : cantidad * precio;

            return {
                producto: String(
                    item.producto ?? item.nombre ?? item.descripcion ?? ""
                ).trim(),
                cantidad,
                precio,
                importe: Math.round(importeCalculado * 100) / 100
            };
        });
    }

    async analizarTicket() {
        const fechaCompra = this.obtenerFechaCompra();
        const nombreArchivo = this.obtenerNombreArchivo();

        let imagenBase64 = "";
        try {
            imagenBase64 = await this.obtenerImagenBase64();
        } catch (err) {
            alert(err.message);
            return;
        }

        if (!imagenBase64) {
            alert("Captura una foto o selecciona una imagen antes de analizar.");
            return;
        }

        this.imagenBase64 = imagenBase64;

        if (!window.motor || typeof window.motor.enviarAccion !== "function") {
            alert("No se encontró window.motor.enviarAccion para consultar al backend.");
            return;
        }

        if (!this.tablaResultados) {
            this.crearModalConTabla();
        }

        const textoOriginalBtn = this.btnAnalizar?.elemento?.textContent || "🤖 Analizar Ticket";

        if (this.btnAnalizar?.elemento) {
            this.btnAnalizar.elemento.disabled = true;
            this.btnAnalizar.elemento.textContent = "⏳ Consultando IA...";
        }

        try {
            const respuestaIA = await window.motor.enviarAccion("analizarTicket", {
                fecha: fechaCompra,
                nombreArchivo,
                imagenBase64
            });

            this.datosTicket = this.normalizarItemsFactura(respuestaIA);

            if (!this.datosTicket.length) {
                alert("La IA no devolvió productos en el ticket.");
                return;
            }

            this.poblarTabla();
            this.modal?.abrir();
        } catch (error) {
            console.error("Error al consultar IA para analizar ticket:", error);
            alert(`Error al analizar el ticket: ${error.message || error}`);
        } finally {
            if (this.btnAnalizar?.elemento) {
                this.btnAnalizar.elemento.disabled = false;
                this.btnAnalizar.elemento.textContent = textoOriginalBtn;
            }
        }
    }

    poblarTabla() {
        if (!this.tablaResultados) return;

        this.tablaResultados.limpiarCuerpo();

        this.datosTicket.forEach((item, index) => {
            const btnEditar = new Boton({
                texto: "✏️",
                className: "btn btn-outline-primary btn-sm me-1"
            });

            const btnEliminar = new Boton({
                texto: "🗑️",
                className: "btn btn-outline-danger btn-sm"
            });

            btnEditar.elemento.addEventListener("click", () => {
                this.editarFila(index);
            });

            btnEliminar.elemento.addEventListener("click", () => {
                this.datosTicket.splice(index, 1);
                this.poblarTabla();
            });

            const acciones = new Contenedor("div", {
                className: "d-flex gap-1"
            });
            acciones.agregar(btnEditar).agregar(btnEliminar);

            this.tablaResultados.agregarFila([
                item.producto,
                item.cantidad,
                item.precio.toFixed(2),
                item.importe.toFixed(2),
                acciones
            ]);
        });
    }

    editarFila(index) {
        const item = this.datosTicket[index];
        if (!item) return;

        const nuevoProducto = prompt("Producto:", item.producto);
        if (nuevoProducto === null) return;

        const nuevaCantidad = prompt("Cantidad:", item.cantidad);
        if (nuevaCantidad === null) return;

        const nuevoPrecio = prompt("Precio:", item.precio);
        if (nuevoPrecio === null) return;

        const cantidadNum = Number(nuevaCantidad);
        const precioNum = Number(nuevoPrecio);

        item.producto = nuevoProducto.trim();
        item.cantidad = Number.isFinite(cantidadNum) ? cantidadNum : item.cantidad;
        item.precio = Number.isFinite(precioNum) ? precioNum : item.precio;
        item.importe = Math.round(item.cantidad * item.precio * 100) / 100;

        this.poblarTabla();
    }

    async guardarGastos() {
        if (!this.datosTicket.length) {
            alert("No hay gastos para guardar.");
            return;
        }

        const fechaCompra = this.obtenerFechaCompra();
        const totalCalculado =
            Math.round(
                this.datosTicket.reduce((acc, item) => acc + (Number(item.importe) || 0), 0) * 100
            ) / 100;

        const cargaGuardado = {
            fecha: fechaCompra,
            importeTotal: totalCalculado,
            responsable: window.motor?.idUsuario || "USR-0001",
            metadatos: this.metadatosFactura || {},
            items: this.datosTicket,
            nombreArchivo: this.obtenerNombreArchivo(),
            imagenBase64: this.imagenBase64
        };

        // Buscamos el botón Aceptar del modal
        const btnAceptar = this.modal?.elemento?.querySelector?.(".btn-primary") ||
                           this.modal?.elemento?.querySelector?.("button.btn-primary");

        // Desactivamos el botón y mostramos estado de carga
        if (btnAceptar) {
            btnAceptar.disabled = true;
            btnAceptar.textContent = "⏳ Guardando...";
        }

        // También desactivamos el botón Cancelar para evitar cerrar a medias
        const btnCancelar = this.modal?.elemento?.querySelector?.(".btn-secondary") ||
                            this.modal?.elemento?.querySelector?.("button.btn-outline-secondary");
        if (btnCancelar) {
            btnCancelar.disabled = true;
        }

        try {
            if (!window.motor || typeof window.motor.enviarAccion !== "function") {
                throw new Error("No se encontró window.motor.enviarAccion");
            }

            // Esperamos la respuesta del backend
            const resultado = await window.motor.enviarAccion(
                "guardarCompraValidada",
                cargaGuardado
            );

            console.log("Factura guardada:", resultado);
            alert(`Factura guardada correctamente\nID: ${resultado?.idFactura || "—"}`);

            // ===== ÉXITO: limpiamos todo y cerramos =====
            this.datosTicket = [];
            this.metadatosFactura = {};
            this.InputArchivo.limpiar();          // ← limpieza completa

            // Ahora sí cerramos el modal
            this.modal?.cerrar();

            // Cambiamos de vista
            window.motor.cambiarVista("Inicio");

        } catch (error) {
            console.error("Error al guardar gastos:", error);
            alert(`No se pudieron guardar los gastos:\n${error.message || error}`);

            // En caso de error dejamos el modal abierto y reactivamos botones
        } finally {
            // Reactivamos botones siempre (tanto en éxito como en error)
            if (btnAceptar) {
                btnAceptar.disabled = false;
                btnAceptar.textContent = "💾 Guardar";
            }
            if (btnCancelar) {
                btnCancelar.disabled = false;
            }
        }
    }

    destruir() {
        this.limpiarInputArchivo();
        if (this.inputArchivo && typeof this.inputArchivo.destruir === "function") {
            this.inputArchivo.destruir();
        }
        return super.destruir();
    }
}
