const STORAGE_KEYS = {
    session: "kitsu_sesion",
    myList: "mi_lista_anime",
    recommended: "animes_recomendados"
};

const dom = {
    contenedor: document.getElementById("contenedorMiLista"),
    totalBadge: document.getElementById("totalAnimesLista"),
    usuarioLabel: document.getElementById("usuarioLista"),
    linkAdmin: document.getElementById("linkAdmin"),
    alerta: document.getElementById("alertaLista"),
    btnVaciar: document.getElementById("btnVaciarLista"),
    btnCerrarSesion: document.getElementById("btnCerrarSesion")
};

let miLista = [];

function getList(key) {
    return JSON.parse(localStorage.getItem(key)) || [];
}

function setList(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

function mostrarAlerta(mensaje, tipo = "info") {
    dom.alerta.textContent = mensaje;
    dom.alerta.className = `alert alert-${tipo} border-0 shadow-sm`;
    clearTimeout(mostrarAlerta._timer);
    mostrarAlerta._timer = setTimeout(() => {
        dom.alerta.classList.add("d-none");
    }, 3000);
}

function initSessionUI() {
    const sesion = JSON.parse(localStorage.getItem(STORAGE_KEYS.session));
    if (!sesion) {
        window.location.href = "./login.html";
        return false;
    }

    if (dom.usuarioLabel) {
        dom.usuarioLabel.textContent = `${sesion.usuario} · ${sesion.rol === "admin" ? "Admin" : "Usuario"}`;
    }
    if (dom.linkAdmin && sesion.rol === "admin") {
        dom.linkAdmin.classList.remove("d-none");
    }
    return true;
}

function actualizarContador() {
    const cantidad = miLista.length;
    dom.totalBadge.textContent = `${cantidad} anime${cantidad === 1 ? "" : "s"}`;
    dom.btnVaciar.disabled = cantidad === 0;
}

function crearCardMiLista(anime) {
    const id = String(anime.id);
    const titulo = anime.title || "Sin título";
    const imagen = anime.image || "https://via.placeholder.com/220x310?text=Sin+Imagen";
    const capitulos = anime.episodes ?? "En emisión";
    const calificacion = anime.rating || "N/A";
    const esRecomendado = getList(STORAGE_KEYS.recommended).includes(id);

    return `
        <div class="col-sm-6 col-md-4 col-lg-3">
            <div class="card h-100 bg-body text-dark border-0 shadow rounded-3 overflow-hidden position-relative">
                ${
                    esRecomendado
                        ? `<span class="badge bg-warning text-dark fw-semibold position-absolute top-0 end-0 m-2 shadow-sm">★ Recomendado</span>`
                        : ""
                }
                <img src="${imagen}"
                     alt="${titulo}"
                     class="card-img-top"
                     style="height: 270px; object-fit: cover;">
                <div class="card-body d-flex flex-column p-3">
                    <h6 class="card-title fw-bold text-truncate mb-2" title="${titulo}">${titulo}</h6>
                    <div class="d-flex justify-content-between align-items-center small text-muted mb-3">
                        <span>Capítulos: <strong class="text-dark">${capitulos}</strong></span>
                        <span class="badge bg-primary-subtle text-primary border border-primary-subtle">
                            ★ ${calificacion}
                        </span>
                    </div>
                    <button type="button"
                            class="btn btn-danger btn-sm mt-auto w-100 fw-semibold btn-eliminar-lista"
                            data-id="${id}">
                        Eliminar de Mi Lista
                    </button>
                </div>
            </div>
        </div>
    `;
}

function renderizarMiLista() {
    miLista = getList(STORAGE_KEYS.myList);
    actualizarContador();

    if (!miLista.length) {
        dom.contenedor.innerHTML = `
            <div class="col-12">
                <div class="p-5 rounded-4 bg-black border border-secondary text-center">
                    <h5 class="fw-bold mb-2">Tu lista está vacía</h5>
                    <p class="text-secondary small mb-3">Aún no has agregado animes desde el catálogo.</p>
                    <a href="./index.html" class="btn btn-primary btn-sm fw-semibold">Ir al catálogo</a>
                </div>
            </div>
        `;
        return;
    }

    dom.contenedor.innerHTML = miLista.map(crearCardMiLista).join("");
}

function eliminarAnime(id) {
    miLista = miLista.filter(item => String(item.id) !== String(id));
    setList(STORAGE_KEYS.myList, miLista);
    renderizarMiLista();
    mostrarAlerta("Anime eliminado de tu lista.", "warning");
}

dom.contenedor.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn-eliminar-lista");
    if (!btn) return;
    eliminarAnime(btn.dataset.id);
});

dom.btnVaciar.addEventListener("click", () => {
    if (!miLista.length) return;
    if (!confirm("¿Seguro que deseas vaciar toda tu lista?")) return;

    miLista = [];
    setList(STORAGE_KEYS.myList, miLista);
    renderizarMiLista();
    mostrarAlerta("Se vació tu lista de animes.", "secondary");
});

if (dom.btnCerrarSesion) {
    dom.btnCerrarSesion.addEventListener("click", () => {
        localStorage.removeItem(STORAGE_KEYS.session);
        window.location.href = "./login.html";
    });
}

if (initSessionUI()) {
    renderizarMiLista();
}