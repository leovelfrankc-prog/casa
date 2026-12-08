import {
    VistaInicio,
    VistaCompras,
    VistaResumenMensual
} from "../REGISTRO.js";

const URL_API_APPS_SCRIPT =
    "https://script.google.com/macros/s/AKfycby7iaBBROOoevvatzpYaOY9ObDXVRr8E_2_-Y2amx7w3Le0w0AdzZDzEJzojZ-MLSBdyg/exec";

export class Motor {

    constructor(urlApi = URL_API_APPS_SCRIPT) {
        this.urlApi = urlApi;
        this.idUsuario = "USR-0001";

        this.vistaActual = null;

        // Caché global de arranque
        this.datosInicio = {
            facturasPendientes: [],
            detallesFacturas: [],
            tareas: [],
            pagosPendientes: []
        };

        this.listo = false;

        console.log("[Motor] Iniciando...");

        this.vistas = new Map([
            ["Inicio", new VistaInicio(this)],
            ["Compras", new VistaCompras(this)],
            ["Resumen", new VistaResumenMensual(this)]
        ]);

        this.crearMenu();

        // No abrir Inicio aquí: esperar a inicio()
        this.inicio();
    }

    // ============================================
    // ARRANQUE
    // ============================================

    mostrarCargando(texto = "Cargando...") {
        const app = document.getElementById("app");
        if (!app) return;

        app.replaceChildren();

        const wrap = document.createElement("div");
        wrap.className =
            "container py-5 text-center text-muted";
        wrap.innerHTML = `
            <div class="spinner-border mb-3" role="status"></div>
            <p class="mb-0">${texto}</p>
        `;
        app.appendChild(wrap);
    }

    async inicio() {
        try {
            this.mostrarCargando("Cargando información...");

            console.log("[Motor] Solicitud inicio al back...");

            const resultado = await this.enviarAccion("iniciar", {
                idUsuario: this.idUsuario
            });

            // Guardar en el motor
            this.datosInicio = {
                facturasPendientes: resultado?.facturasPendientes || [],
                detallesFacturas: resultado?.detallesFacturas || [],
                tareas: resultado?.tareas || [],
                pagosPendientes: resultado?.pagosPendientes || []
            };

            this.listo = true;

            // Inyectar en la vista Inicio (si expone el método)
            const vistaInicio = this.vistas.get("Inicio");
            if (
                vistaInicio &&
                typeof vistaInicio.aplicarDatosInicio === "function"
            ) {
                vistaInicio.aplicarDatosInicio(this.datosInicio);
            }

            console.log("[Motor] Datos de inicio listos", this.datosInicio);

            await this.cambiarVista("Inicio");

        } catch (error) {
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
            throw new Error(
                json.error || "Error devuelto por Apps Script."
            );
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
