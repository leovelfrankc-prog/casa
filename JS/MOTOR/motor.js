// ============================================
// ARRANQUE
// ============================================

const motor = new Motor();

// Guardar las vistas al iniciar la sesión
["Compras", "Inicio", "Prueba"].forEach(nombre => {
    motor.guardarVista(nombre);
});

// Crear el menú de navegación
const menuContainer = document.getElementById("menu-container");

if (menuContainer) {
    const vistas = ["Compras", "Inicio", "Prueba"];

    vistas.forEach(nombre => {
        const boton = document.createElement("button");
        boton.className = "nav-link btn btn-link";   // ajusta las clases según tu Bootstrap
        boton.textContent = nombre;
        boton.type = "button";

        boton.addEventListener("click", () => {
            motor.cambiarVista(nombre);
        });

        menuContainer.appendChild(boton);
    });
} else {
    console.error("No se encontró #menu-container");
}

// Vista inicial
motor.cambiarVista("Compras");

window.motor = motor;
