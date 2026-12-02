import { BusEvents } from "./BusEvents.js";

export class Vista {
  constructor(tag = "section") {
    this.elemento = document.createElement(tag);
    this.bus = new BusEvents();
    this.mapaEventos = {};
    this.componentes = [];
  }

  registrarComponente(componente) {
    if (componente) {
      this.componentes.push(componente);
      if (componente.obtenerElemento) {
        this.elemento.appendChild(componente.obtenerElemento());
      }
    }
    return componente;
  }

  registrarEventos(mapa = {}) {
    this.limpiarEventos();
    this.mapaEventos = {};

    for (const [evento, handler] of Object.entries(mapa)) {
      if (typeof handler === "function") {
        const boundHandler = handler.bind(this);
        this.mapaEventos[evento] = boundHandler;
        this.bus.on(evento, boundHandler);
      }
    }
  }

  limpiarEventos() {
    for (const [evento, handler] of Object.entries(this.mapaEventos)) {
      this.bus.off(evento, handler);
    }
    this.mapaEventos = {};
  }

  obtenerElemento() {
    return this.elemento;
  }

  render() {
    return this.elemento;
  }

  destruir() {
    for (const comp of this.componentes) {
      if (comp && typeof comp.destruir === "function") {
        comp.destruir();
      }
    }
    this.componentes = [];

    this.limpiarEventos();
    this.elemento.innerHTML = "";
    this.elemento.remove();
  }
}
