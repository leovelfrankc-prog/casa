import { Tabla, Boton } from "../../REGISTRO.js";

export class TablaListaTareas extends Tabla {

    constructor(config = {}, bus = null) {
        super({
            striped: true,
            hover: true,
            ...config
        });

        this.bus = bus;
        this.botones = [];

        this.elemento.classList.add("caption-top");
        const caption = document.createElement("caption");
        caption.textContent = config.titulo || "Lista de tareas";
        caption.className = "fw-bold fs-5 text-dark";
        this.elemento.insertBefore(caption, this.elemento.firstChild);

        this.establecerEncabezados([
            "ID tarea",
            "Tarea",
            "Acciones"
        ]);
    }

    cargarTareas(tareas = []) {
        this._limpiarBotones();

        this.cargarDatos(
            tareas,
            ["idTarea", "tarea"],
            (tarea) => {
                const btn = new Boton({
                    texto: "Ejecutada",
                    className: "btn btn-sm btn-success",
                    eventos: {
                        click: () => {
                            if (this.bus) {
                                this.bus.emit("tarea:ejecutada", tarea);
                            }
                        }
                    }
                });
                this.botones.push(btn);
                return btn;
            }
        );

        return this;
    }

    _limpiarBotones() {
        for (const btn of this.botones) {
            if (btn && typeof btn.destruir === "function") btn.destruir();
        }
        this.botones = [];
    }

    destruir() {
        this._limpiarBotones();
        return super.destruir();
    }
}
