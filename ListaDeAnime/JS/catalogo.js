const KITSU_BASE_URL = "https://kitsu.io/api/edge";
const STORAGE_KEYS = {
    session: "kitsu_sesion",
    myList: "mi_lista_anime",
    hidden: "animes_ocultos",
    recommended: "animes_recomendados"
};

const dom = {
    categorySelect: document.getElementById("categoriaSelect"),
    btnFiltrar: document.getElementById("btnFiltrar"),
    contenedor: document.getElementById("catalogoAnimes"),
    usuarioLabel: document.getElementById("usuarioActual"),
    contadorMiLista: document.getElementById("contadorMiLista"),
    linkAdmin: document.getElementById("linkAdmin"),
    btnCerrarSesion: document.getElementById("btnCerrarSesion")
};

let animesActuales = [];

function getList(key) {
    return JSON.parse(localStorage.getItem(key)) || [];
}

function setList(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

function actualizarContadorLista() {
    if (!dom.contadorMiLista) return;
    dom.contadorMiLista.textContent = getList(STORAGE_KEYS.myList).length;
}

function initSessionUI() {
    const sesion = JSON.parse(localStorage.getItem(STORAGE_KEYS.session));
    if (!sesion) {
        window.location.href = "./login.html";
        return;
    }

    if (dom.usuarioLabel) {
        dom.usuarioLabel.textContent = `${sesion.usuario} · ${sesion.rol === "admin" ? "Admin" : "Usuario"}`;
    }
    if (dom.linkAdmin && sesion.rol === "admin") {
        dom.linkAdmin.classList.remove("d-none");
    }
    actualizarContadorLista();
}

async function cargarCategorias() {
    try {
        const res = await fetch(`${KITSU_BASE_URL}/categories?page[limit]=25&sort=-totalMediaCount`);
        const json = await res.json();

        dom.categorySelect.innerHTML =
            `<option value="">Todas las categorías</option>` +
            (json.data || [])
                .map(cat => `<option value="${cat.attributes.slug}">${cat.attributes.title}</option>`)
                .join("");
    } catch (err) {
        console.error("Error al cargar categorías:", err);
        dom.categorySelect.innerHTML = `<option value="">Todas las categorías</option>`;
    }
}

async function cargarAnimes(categorySlug = "") {
    dom.contenedor.innerHTML = `
        <div class="col-12 text-center py-5">
            <div class="spinner-border text-primary mb-2" role="status"></div>
            <p class="text-secondary mb-0">Cargando animes desde Kitsu...</p>
        </div>
    `;

    const query = categorySlug
        ? `${KITSU_BASE_URL}/anime?filter[categories]=${encodeURIComponent(categorySlug)}&page[limit]=20`
        : `${KITSU_BASE_URL}/anime?page[limit]=20`;

    try {
        const res = await fetch(query);
        const json = await res.json();
        const ocultos = getList(STORAGE_KEYS.hidden);

        animesActuales = (json.data || []).filter(item => !ocultos.includes(String(item.id)));
        renderCatalogo(animesActuales);
    } catch (err) {
        console.error("Error al cargar animes:", err);
        dom.contenedor.innerHTML = `
            <div class="col-12">
                <div class="alert alert-danger border-0 shadow-sm">
                    No se pudieron cargar los animes desde la API de Kitsu.
                </div>
            </div>
        `;
    }
}

function crearCardAnime(item) {
    const attr = item.attributes;
    const id = String(item.id);
    const titulo = attr.canonicalTitle || "Sin título";
    const imagen =
        attr.posterImage?.medium ||
        attr.posterImage?.small ||
        "https://via.placeholder.com/220x310?text=Sin+Imagen";
    const capitulos = attr.episodeCount ?? "En emisión";
    const calificacion = attr.averageRating ? `${attr.averageRating}%` : "N/A";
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
                            class="btn btn-primary btn-sm mt-auto w-100 fw-semibold btn-agregar"
                            data-id="${id}">
                        Agregar a Mi Lista
                    </button>
                </div>
            </div>
        </div>
    `;
}

function renderCatalogo(lista) {
    if (!lista.length) {
        dom.contenedor.innerHTML = `
            <div class="col-12">
                <div class="alert alert-info border-0 text-center">
                    No hay animes visibles para esta categoría.
                </div>
            </div>
        `;
        return;
    }

    dom.contenedor.innerHTML = lista.map(crearCardAnime).join("");
}

function agregarAMiLista(id) {
    const anime = animesActuales.find(item => String(item.id) === String(id));
    if (!anime) return;

    const attr = anime.attributes;
    const miLista = getList(STORAGE_KEYS.myList);
    const yaExiste = miLista.some(entry => String(entry.id) === String(id));

    if (yaExiste) {
        alert("Este anime ya está en tu lista.");
        return;
    }

    miLista.push({
        id: String(anime.id),
        title: attr.canonicalTitle || "Sin título",
        image: attr.posterImage?.medium || attr.posterImage?.small || "",
        episodes: attr.episodeCount ?? "En emisión",
        rating: attr.averageRating ? `${attr.averageRating}%` : "N/A"
    });

    setList(STORAGE_KEYS.myList, miLista);
    actualizarContadorLista();
}

dom.contenedor.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn-agregar");
    if (!btn) return;

    agregarAMiLista(btn.dataset.id);

    const textoOriginal = btn.textContent;
    btn.textContent = "Agregado ✓";
    btn.classList.replace("btn-primary", "btn-success");

    setTimeout(() => {
        btn.textContent = textoOriginal;
        btn.classList.replace("btn-success", "btn-primary");
    }, 850);
});

dom.btnFiltrar.addEventListener("click", () => {
    cargarAnimes(dom.categorySelect.value);
});

if (dom.btnCerrarSesion) {
    dom.btnCerrarSesion.addEventListener("click", () => {
        localStorage.removeItem(STORAGE_KEYS.session);
        window.location.href = "./login.html";
    });
}

initSessionUI();
cargarCategorias();
cargarAnimes();