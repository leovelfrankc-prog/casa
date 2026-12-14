import {
    Vista,
    Contenedor,
    Componente,
    Boton,
    InputArchivo,
    InputFecha,
    ModalValidacionCompra
} from "../REGISTRO.js";

export class VistaCompras extends Vista {

    constructor(motor) {
        super();

        this.motor = motor;
        this.bus = motor?.bus || this.bus || null;

        this.inputArchivo = null;
        this.inputFecha = null;
        this.btnAnalizar = null;

        this.datosTicket = [];
        this.metadatosFactura = {};
        this.imagenBase64 = "";

        this.modalValidacion = this.registrarComponente(
            new ModalValidacionCompra({}, this.bus)
        );

        this.registrarEventos({
            "compra:guardar": (payload) => this.guardarGastos(payload),
            "compra:editarItem": (payload) => this.editarFila(payload.index),
            "compra:eliminarItem": (payload) => this.eliminarFila(payload.index)
        });

        this.inicializar();
    }

    inicializar() {
        this.aplicarConfiguracion({
            className: "container py-4"
        });

        const card = new Contenedor("div", {
            className: "card shadow-sm p-4 bg-white rounded"
        });

        const titulo = new Componente("h2");
        titulo.elemento.className = "mb-4 text-primary fw-bold";
        titulo.elemento.textContent = "🛒 Registrar Nueva Compra";

        // Fecha
        const colFecha = new Contenedor("div", { className: "mb-3" });
        const labelFecha = new Componente("label");
        labelFecha.elemento.className = "form-label fw-bold";
        labelFecha.elemento.textContent = "Fecha";

        this.inputFecha = new InputFecha({
            className: "form-control",
            obligatorio: true
        });
        this.inputFecha.establecerValor(new Date().toISOString().split("T")[0]);
        colFecha.agregar(labelFecha).agregar(this.inputFecha);

        // Archivo
        const colArchivo = new Contenedor("div", { className: "mb-4" });
        const labelArchivo = new Componente("label");
        labelArchivo.elemento.className = "form-label fw-bold";
        labelArchivo.elemento.textContent = "Comprobante / Ticket";

        this.inputArchivo = new InputArchivo({
            obligatorio: true,
            autoIniciar: false,
            facingMode: "environment"
        });
        colArchivo.agregar(labelArchivo).agregar(this.inputArchivo);

        // Botón analizar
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
    }

    obtenerFechaCompra() {
        if (this.inputFecha && typeof this.inputFecha.obtenerValor === "function") {
            const val = this.inputFecha.obtenerValor();
            if (val) return val;
        }
        return new Date().toISOString().split("T")[0];
    }

    async obtenerImagenBase64() {
        if (this.inputArchivo && typeof this.inputArchivo.obtenerBase64 === "function") {
            const b64 = this.inputArchivo.obtenerBase64();
            if (b64) return b64;
        }

        const archivo =
            typeof this.inputArchivo?.obtenerArchivo === "function"
                ? this.inputArchivo.obtenerArchivo()
                : null;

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
        return "ticket.jpg";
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

        if (!this.motor || typeof this.motor.enviarAccion !== "function") {
            alert("No se encontró motor.enviarAccion.");
            return;
        }

        const textoOriginal =
            this.btnAnalizar?.elemento?.textContent || "🤖 Analizar Ticket";

        if (this.btnAnalizar?.elemento) {
            this.btnAnalizar.elemento.disabled = true;
            this.btnAnalizar.elemento.textContent = "⏳ Consultando IA...";
        }

        try {
            const respuestaIA = await this.motor.enviarAccion("analizarTicket", {
                fecha: fechaCompra,
                nombreArchivo,
                imagenBase64
            });

            this.datosTicket = this.normalizarItemsFactura(respuestaIA);

            if (!this.datosTicket.length) {
                alert("La IA no devolvió productos en el ticket.");
                return;
            }

            this.modalValidacion
                .cargarItems(this.datosTicket)
                .mostrarModal();
        } catch (error) {
            console.error("[VistaCompras] Error al analizar ticket:", error);
            alert(`Error al analizar el ticket: ${error.message || error}`);
        } finally {
            if (this.btnAnalizar?.elemento) {
                this.btnAnalizar.elemento.disabled = false;
                this.btnAnalizar.elemento.textContent = textoOriginal;
            }
        }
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

        this.modalValidacion.cargarItems(this.datosTicket);
    }

    eliminarFila(index) {
        this.datosTicket.splice(index, 1);
        this.modalValidacion.cargarItems(this.datosTicket);
    }

    async guardarGastos(payload) {
        const items = payload?.items || this.datosTicket || [];

        if (!items.length) {
            alert("No hay gastos para guardar.");
            return;
        }

        const fechaCompra = this.obtenerFechaCompra();
        const totalCalculado =
            Math.round(
                items.reduce((acc, item) => acc + (Number(item.importe) || 0), 0) * 100
            ) / 100;

        const cargaGuardado = {
            fecha: fechaCompra,
            importeTotal: totalCalculado,
            responsable: this.motor?.idUsuario || "USR-0001",
            metadatos: this.metadatosFactura || {},
            items,
            nombreArchivo: this.obtenerNombreArchivo(),
            imagenBase64: this.imagenBase64
        };

        const btnAceptar = this.modalValidacion?.botonAceptar?.elemento || null;
        const btnCancelar = this.modalValidacion?.botonCancelar?.elemento || null;
        const textoOriginal = btnAceptar?.textContent || "💾 Guardar";

        if (btnAceptar) {
            btnAceptar.disabled = true;
            btnAceptar.textContent = "⏳ Guardando...";
        }
        if (btnCancelar) {
            btnCancelar.disabled = true;
        }

        try {
            if (!this.motor || typeof this.motor.enviarAccion !== "function") {
                throw new Error("No se encontró motor.enviarAccion");
            }

            const resultado = await this.motor.enviarAccion(
                "guardarCompraValidada",
                cargaGuardado
            );

            console.log("[VistaCompras] Factura guardada:", resultado);
            alert(
                `Factura guardada correctamente\nID: ${resultado?.idFactura || "—"}`
            );

            this.datosTicket = [];
            this.metadatosFactura = {};
            this.imagenBase64 = "";

            if (this.inputArchivo && typeof this.inputArchivo.limpiar === "function") {
                this.inputArchivo.limpiar();
            }

            this.modalValidacion.cerrar();

            if (this.bus && typeof this.bus.emit === "function") {
                this.bus.emit("compra:guardada", {
                    resultado,
                    cargaGuardado
                });
            } else if (this.motor && typeof this.motor.emit === "function") {
                this.motor.emit("compra:guardada", {
                    resultado,
                    cargaGuardado
                });
            }
        } catch (error) {
            console.error("[VistaCompras] Error al guardar gastos:", error);
            alert(`No se pudieron guardar los gastos:\n${error.message || error}`);
        } finally {
            if (btnAceptar) {
                btnAceptar.disabled = false;
                btnAceptar.textContent = textoOriginal;
            }
            if (btnCancelar) {
                btnCancelar.disabled = false;
            }
        }
    }

    destruir() {
        if (this.inputArchivo && typeof this.inputArchivo.destruir === "function") {
            this.inputArchivo.destruir();
        }
        return super.destruir();
    }
}
