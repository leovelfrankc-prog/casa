import { BusEvents } from "./BusEvents.js";
class Vista {
  constructor(contenedor) {
    this.bus = new BusEventos();
    this.mapaEventos = {};
    this.contenedor=contenedor;
  }

  /**
   * Registra un mapa de { nombreEvento: handler } en el bus de esta vista.
   */
  registrarEventos(mapa = {}) {
    this.limpiarEventos();
    this.mapaEventos = mapa;

    for (const [evento, handler] of Object.entries(this.mapaEventos)) {
      this.bus.on(evento, handler);
    }
  }

  /**
   * Quita las escuchas registradas mediante mapaEventos.
   */
  limpiarEventos() {
    for (const [evento, handler] of Object.entries(this.mapaEventos)) {
      this.bus.off(evento, handler);
    }
    this.mapaEventos = {};
  }

  /**
   * Devuelve o genera el contenido HTML / nodo de la vista.
   * El router de Motor lo inserta en el contenedor que corresponda.
   */
  render() {
    return "";
  }

  /**
   * Limpia las escuchas al desmontar o cambiar de vista.
   */
  destruir() {
    this.limpiarEventos();
  }
}
