class BusEventos {
  constructor() {
    this.eventos = new Map();
  }

  on(evento, callback) {
    if (typeof callback !== "function") {
      throw new TypeError("El callback debe ser una función.");
    }
    if (!this.eventos.has(evento)) {
      this.eventos.set(evento, new Set());
    }
    this.eventos.get(evento).add(callback);
  }

  once(evento, callback) {
    const wrapper = (datos) => {
      this.off(evento, wrapper);
      callback(datos);
    };
    this.on(evento, wrapper);
  }

  off(evento, callback) {
    const listeners = this.eventos.get(evento);
    if (!listeners) return;
    listeners.delete(callback);
    if (listeners.size === 0) {
      this.eventos.delete(evento);
    }
  }

  emit(evento, datos = null) {
    const listeners = this.eventos.get(evento);
    if (!listeners) return;
    for (const callback of [...listeners]) {
      try {
        callback(datos);
      } catch (error) {
        console.error(`[BusEventos] Error en listener de "${evento}":`, error);
      }
    }
  }

  clear(evento = null) {
    if (evento) {
      this.eventos.delete(evento);
    } else {
      this.eventos.clear();
    }
  }
}

class Vista {
  constructor() {
    this.bus = new BusEventos();
    this.mapaEventos = {};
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
