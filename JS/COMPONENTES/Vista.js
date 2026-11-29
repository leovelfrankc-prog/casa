import { Contenedor } from "./Contenedor.js";

export class Vista extends Contenedor {

    constructor(config = {}) {

        super("div", config);

    }

    inicializar() {
        // Sobrescribir en las vistas hijas
    }

}
