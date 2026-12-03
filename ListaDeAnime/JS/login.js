const SESSION_KEY = "kitsu_sesion";

// Usuarios predefinidos para la aplicación
const USUARIOS_VALIDOS = [
    { usuario: "usuario", password: "1234", rol: "user" },
    { usuario: "admin", password: "admin123", rol: "admin" }
];

const formLogin = document.getElementById("formLogin");
const alertaLogin = document.getElementById("alertaLogin");

// Si ya existe una sesión activa, redirigir directamente
const sesionActiva = JSON.parse(localStorage.getItem(SESSION_KEY));
if (sesionActiva) {
    window.location.href = sesionActiva.rol === "admin" ? "./admin.html" : "./index.html";
}

function mostrarError(mensaje) {
    alertaLogin.textContent = mensaje;
    alertaLogin.classList.remove("d-none");
}

formLogin.addEventListener("submit", (e) => {
    e.preventDefault();

    const usuarioIngresado = document.getElementById("usuario").value.trim().toLowerCase();
    const passwordIngresado = document.getElementById("password").value.trim();

    const cuentaEncontrada = USUARIOS_VALIDOS.find(
        (u) => u.usuario === usuarioIngresado && u.password === passwordIngresado
    );

    if (!cuentaEncontrada) {
        mostrarError("Usuario o contraseña incorrectos.");
        return;
    }

    // Guardar sesión en localStorage
    localStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
            usuario: cuentaEncontrada.usuario,
            rol: cuentaEncontrada.rol
        })
    );

    // Redirigir según el rol
    if (cuentaEncontrada.rol === "admin") {
        window.location.href = "./admin.html";
    } else {
        window.location.href = "./index.html";
    }
});