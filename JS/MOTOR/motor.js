// ============================================
// MOTOR
// Administra las vistas y la comunicación
// con Google Apps Script
// ============================================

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

        console.log("[Motor] Iniciando...");

        // ====================================
        // Instancias únicas de vistas
        // ====================================

        this.vistas = new Map([
            ["Inicio", new VistaInicio(this)],
            ["Compras", new VistaCompras(this)],
            ["Resumen", new  VistaResumenMensual(this)]
        ]);

        console.log(
            "[Motor] Vistas registradas:",
            [...this.vistas.keys()]
        );

        // ====================================
        // Construir navegación
        // ====================================

        this.crearMenu();

        // ====================================
        // Vista inicial
        // ====================================

        this.cambiarVista("Inicio");

        console.log("[Motor] Motor listo");
    }

    // ============================================
    // APPS SCRIPT
    // ============================================

    async enviarAccion(
        accion,
        datos = {},
        token = null
    ) {

        if (
            !accion ||
            !String(accion).trim()
        ) {

            throw new Error(
                "Debes indicar una acción."
            );

        }

        const cuerpo = {
            accion: String(accion).trim(),
            datos,
            ...(token ? { token } : {})
        };

        console.log(
            `[Motor] Acción → ${accion}`
        );

        const respuesta = await fetch(
            this.urlApi,
            {
                method: "POST",

                redirect: "follow",

                headers: {
                    "Content-Type":
                        "text/plain;charset=utf-8"
                },

                body: JSON.stringify(cuerpo)
            }
        );

        if (!respuesta.ok) {

            throw new Error(
                `Error HTTP ${respuesta.status}`
            );

        }

        const json =
            await respuesta.json();

        if (!json.ok) {

            throw new Error(
                json.error ||
                "Error devuelto por Apps Script."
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

        console.group(
            `[Motor] cambiarVista("${nombre}")`
        );

        const vista =
            this.vistas.get(nombre);

        if (!vista) {

            console.error(
                `La vista "${nombre}" no existe`
            );

            console.groupEnd();

            return;
        }

        const app =
            document.getElementById("app");

        if (!app) {

            console.error(
                "No existe #app"
            );

            console.groupEnd();

            return;
        }

        app.replaceChildren(
            vista.obtenerElemento()
        );

        this.vistaActual = nombre;

        console.log(
            `[Motor] Vista activa: ${nombre}`
        );

        // ============================
        // Activación opcional
        // ============================

        if (
            typeof vista.activar ===
            "function"
        ) {

            console.log(
                `[Motor] Activando ${nombre}`
            );

            await vista.activar();

        }

        console.groupEnd();
    }

    listarVistas() {

        console.log(
            [...this.vistas.keys()]
        );

    }

    // ============================================
    // MENÚ
    // ============================================

    crearMenu() {

        const menuContainer =
            document.getElementById(
                "menu-container"
            );

        if (!menuContainer) {

            console.error(
                "No se encontró #menu-container"
            );

            return;
        }

        menuContainer.replaceChildren();

        this.vistas.forEach(
            (
                vista,
                nombre
            ) => {

                const boton =
                    document.createElement(
                        "button"
                    );

                boton.type =
                    "button";

                boton.textContent =
                    nombre;

                boton.className =
                    "btn btn-outline-light btn-sm";

                boton.addEventListener(
                    "click",
                    () =>
                        this.cambiarVista(
                            nombre
                        )
                );

                menuContainer.appendChild(
                    boton
                );
            }
        );
    }
}
    window.session = new Motor();


