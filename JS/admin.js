const KITSU_BASE_URL = "https://kitsu.io/api/edge";
const STORAGE_KEYS = {
    session: "kitsu_sesion",
    hidden: "animes_ocultos",
    recommended: "animes_recomendados"
};

const dom = {
    categoriaSelect: document.getElementById("categoriaAdminSelect"),
    btnFiltrar: document.getElementById("btnFiltrarAdmin"),
    contenedor: document.getElementById("listaAdminAnimes"),
    usuarioLabel: document.getElementById("usuarioAdmin"),
    alerta: document.getElementById("alertaAdmin"),
    btnCerrarSesion: document.getElementById("btnCerrarSesion")
};

let animesAdmin = [];

function getList(key) {
    return JSON.parse(localStorage.getItem(key)) || [];
}

function setList(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

function mostrarAlerta(mensaje, tipo = "success") {
    dom.alerta.textContent = mensaje;
    dom.alerta.className = `alert alert-${tipo} border-0 shadow-sm`;
    clearTimeout(mostrarAlerta._timer);
    mostrarAlerta._timer = setTimeout(() => {
        dom.alerta.classList.add("d-none");
    }, 3000);
}

function verificarAdmin() {
    const sesion = JSON.parse(localStorage.getItem(STORAGE_KEYS.session));
    if (!sesion) {
        window.location.href = "./login.html";
        return false;
    }
    if (sesion.rol !== "admin") {
        window.location.href = "./index.html";
        return false;
    }

    if (dom.usuarioLabel) {
        dom.usuarioLabel.textContent = `${sesion.usuario} · Administrador`;
    }
    return true;
}

async function cargarCategorias() {
    try {
        const res = await fetch(`${KITSU_BASE_URL}/categories?page[limit]=25&sort=-totalMediaCount`);
        const json = await res.json();

        dom.categoriaSelect.innerHTML =
            `<option value="">Todas las categorías</option>` +
            (json.data || [])
                .map(cat => `<option value="${cat.attributes.slug}">${cat.attributes.title}</option>`)
                .join("");
    } catch (err) {
        console.error("Error al cargar categorías:", err);
        dom.categoriaSelect.innerHTML = `<option value="">Todas las categorías</option>`;
    }
}

async function cargarAnimesAdmin(categorySlug = "") {
    dom.contenedor.innerHTML = `
        <div class="col-12 text-center py-5">
            <div class="spinner-border text-warning mb-2" role="status"></div>
            <p class="text-secondary mb-0">Cargando animes para moderación...</p>
        </div>
    `;

    const query = categorySlug
        ? `${KITSU_BASE_URL}/anime?filter[categories]=${encodeURIComponent(categorySlug)}&page[limit]=20`
        : `${KITSU_BASE_URL}/anime?page[limit]=20`;

    try {
        const res = await fetch(query);
        const json = await res.json();
        animesAdmin = json.data || [];
        renderizarAdmin(animesAdmin);
    } catch (err) {
        console.error("Error al cargar animes en admin:", err);
        dom.contenedor.innerHTML = `
            <div class="col-12">
                <div class="alert alert-danger border-0">Error al consultar la API de Kitsu.</div>
            </div>
        `;
    }
}

function crearCardAdmin(item) {
    const attr = item.attributes;
    const id = String(item.id);
    const titulo = attr.canonicalTitle || "Sin título";
    const imagen =
        attr.posterImage?.medium ||
        attr.posterImage?.small ||
        "https://via.placeholder.com/220x310?text=Sin+Imagen";
    const capitulos = attr.episodeCount ?? "En emisión";
    const calificacion = attr.averageRating ? `${attr.averageRating}%` : "N/A";

    const estaOculto = getList(STORAGE_KEYS.hidden).includes(id);
    const esRecomendado = getList(STORAGE_KEYS.recommended).includes(id);

    return `
        <div class="col-sm-6 col-md-4 col-lg-3">
            <div class="card h-100 bg-body text-dark border-0 shadow rounded-3 overflow-hidden ${estaOculto ? "opacity-75" : ""}">
                <div class="position-relative">
                    <img src="${imagen}"
                         alt="${titulo}"
                         class="card-img-top"
                         style="height: 250px; object-fit: cover;">
                    <div class="position-absolute top-0 start-0 m-2 d-flex flex-column gap-1">
                        ${
                            estaOculto
                                ? `<span class="badge bg-danger shadow-sm">Oculto</span>`
                                : `<span class="badge bg-success shadow-sm">Visible</span>`
                        }
                        ${
                            esRecomendado
                                ? `<span class="badge bg-warning text-dark fw-semibold shadow-sm">★ Recomendado</span>`
                                : ""
                        }
                    </div>
                </div>

                <div class="card-body d-flex flex-column p-3">
                    <h6 class="card-title fw-bold text-truncate mb-2" title="${titulo}">${titulo}</h6>
                    <div class="d-flex justify-content-between small text-muted mb-3">
                        <span>Capítulos: <strong class="text-dark">${capitulos}</strong></span>
                        <span>★ <strong class="text-dark">${calificacion}</strong></span>
                    </div>

                    <div class="d-grid gap-2 mt-auto">
                        <button type="button"
                                class="btn btn-sm fw-semibold btn-toggle-recomendado ${esRecomendado ? "btn-outline-warning text-dark" : "btn-warning text-dark"}"
                                data-id="${id}">
                            ${esRecomendado ? "Quitar Recomendado" : "Marcar Recomendado"}
                        </button>

                        <button type="button"
                                class="btn btn-sm fw-semibold btn-toggle-oculto ${estaOculto ? "btn-success" : "btn-outline-danger"}"
                                data-id="${id}">
                            ${estaOculto ? "Mostrar en catálogo" : "Ocultar del catálogo"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function renderizarAdmin(lista) {
    if (!lista.length) {
        dom.contenedor.innerHTML = `
            <div class="col-12">
                <div class="alert alert-info border-0 text-center">No se encontraron animes para este filtro.</div>
            </div>
        `;
        return;
    }

    dom.contenedor.innerHTML = lista.map(crearCardAdmin).join("");
}

function alternarRecomendado(id) {
    const idStr = String(id);
    let recomendados = getList(STORAGE_KEYS.recommended);

    if (recomendados.includes(idStr)) {
        recomendados = recomendados.filter(item => item !== idStr);
        mostrarAlerta("Etiqueta 'Recomendado' removida.", "info");
    } else {
        recomendados.push(idStr);
        mostrarAlerta("Anime marcado como 'Recomendado'.", "warning");
    }

    setList(STORAGE_KEYS.recommended, recomendados);
    renderizarAdmin(animesAdmin);
}

function alternarOculto(id) {
    const idStr = String(id);
    let ocultos = getList(STORAGE_KEYS.hidden);

    if (ocultos.includes(idStr)) {
        ocultos = ocultos.filter(item => item !== idStr);
        mostrarAlerta("El anime ahora es visible en el catálogo.", "success");
    } else {
        ocultos.push(idStr);
        mostrarAlerta("El anime fue ocultado del catálogo.", "secondary");
    }

    setList(STORAGE_KEYS.hidden, ocultos);
    renderizarAdmin(animesAdmin);
}

dom.contenedor.addEventListener("click", (e) => {
    const btnRec = e.target.closest(".btn-toggle-recomendado");
    if (btnRec) {
        alternarRecomendado(btnRec.dataset.id);
        return;
    }

    const btnOculto = e.target.closest(".btn-toggle-oculto");
    if (btnOculto) {
        alternarOculto(btnOculto.dataset.id);
    }
});

dom.btnFiltrar.addEventListener("click", () => {
    cargarAnimesAdmin(dom.categoriaSelect.value);
});

if (dom.btnCerrarSesion) {
    dom.btnCerrarSesion.addEventListener("click", () => {
        localStorage.removeItem(STORAGE_KEYS.session);
        window.location.href = "./login.html";
    });
}

if (verificarAdmin()) {
    cargarCategorias();
    cargarAnimesAdmin();
}