// ============================================
// MOTOR
// Administra las vistas y la comunicación
// con Google Apps Script
// ============================================

import {
    VistaInicio,
    VistaCompras,
    VistaPrueba
} from "../REGISTRO.js";

const URL_API_APPS_SCRIPT =
    "https://script.google.com/macros/s/AKfycby7iaBBROOoevvatzpYaOY9ObDXVRr8E_2_-Y2amx7w3Le0w0AdzZDzEJzojZ-MLSBdyg/exec";

class Motor {

    constructor(urlApi = URL_API_APPS_SCRIPT) {

        this.urlApi = urlApi;
        this.idUsuario = "USR-0001";

        this.vistaActual = null;

        console.log("[Motor] Creando vistas...");

        this.vistas = new Map([
            ["Inicio", new VistaInicio(this)],
            ["Compras", new VistaCompras(this)],
            ["Prueba", new VistaPrueba(this)]
        ]);

        console.log(
            "[Motor] Vistas registradas:",
            [...this.vistas.keys()]
        );

        console.log("[Motor] Motor creado");
    }

    // ============================================
    // APPS SCRIPT
    // ============================================

    async enviarAccion(accion, datos = {}, token = null) {

        if (!accion || !String(accion).trim()) {
            throw new Error(
                "enviarAccion: debes indicar una accion."
            );
        }

        const cuerpo = {
            accion: String(accion).trim(),
            datos,
            ...(token ? { token } : {})
        };

        console.log(
            `[Motor] Enviando accion: ${accion}`
        );

        const respuesta = await fetch(this.urlApi, {
            method: "POST",
            redirect: "follow",
            headers: {
                "Content-Type": "text/plain;charset=utf-8"
            },
            body: JSON.stringify(cuerpo)
        });

        if (!respuesta.ok) {

            throw new Error(
                `Error HTTP ${respuesta.status}`
            );

        }

        const json = await respuesta.json();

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

    cambiarVista(nombre) {

        console.group(
            `[Motor] cambiarVista("${nombre}")`
        );

        const vista =
            this.vistas.get(nombre);

        if (!vista) {

            console.error(
                `Vista inexistente: ${nombre}`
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

        this.vistaActual =
            nombre;

        console.log(
            `Vista activa: "${nombre}"`
        );

        console.groupEnd();
    }

    listarVistas() {

        console.log(
            "Vistas registradas:",
            [...this.vistas.keys()]
        );

    }

}
// ============================================
// ARRANQUE
// ============================================

const motor = new Motor();

const menuContainer =
    document.getElementById(
        "menu-container"
    );

if (menuContainer) {

    [...motor.vistas.keys()]
        .forEach(nombre => {

            const boton =
                document.createElement("button");

            boton.className =
                "btn btn-outline-light btn-sm";

            boton.textContent =
                nombre;

            boton.type = "button";

            boton.addEventListener(
                "click",
                () => motor.cambiarVista(nombre)
            );

            menuContainer.appendChild(
                boton
            );

        });

} else {

    console.error(
        "No se encontró #menu-container"
    );

}

motor.cambiarVista("Inicio");

window.motor = motor;
