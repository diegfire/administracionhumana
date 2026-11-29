/**
 * Motor Data-First del Explorador de Carreras & Mallas PAES (Matías González)
 * Lee dinámicamente data/matias_carreras_mallas.json para centralizar su investigación vocacional.
 */
(function () {
    const DATA_URL = "data/matias_carreras_mallas.json?v=1.0";
    const NOTES_STORAGE_KEY = "ah_matias_carreras_notes_v1";

    const state = {
        initialized: false,
        loading: false,
        data: null,
        selectedCareerId: "kine_uss",
        selectedYear: "all",
        selectedArea: "all",
        searchQuery: "",
        notes: {}
    };

    function escapeHtml(str) {
        if (str === null || str === undefined) return "";
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function loadNotes() {
        try {
            const raw = localStorage.getItem(NOTES_STORAGE_KEY);
            state.notes = raw ? JSON.parse(raw) : {};
        } catch (e) {
            state.notes = {};
        }
    }

    function saveNotes() {
        try {
            localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(state.notes));
        } catch (e) {
            console.warn("[MatiasCarrerasHub] No se pudo guardar bitácora en localStorage:", e);
        }
    }

    function getCareerNote(careerId) {
        if (!state.notes[careerId]) {
            state.notes[careerId] = { interest: "", text: "", updatedAt: "" };
        }
        return state.notes[careerId];
    }

    function getSelectedCareer() {
        if (!state.data || !Array.isArray(state.data.carreras) || state.data.carreras.length === 0) {
            return null;
        }
        return state.data.carreras.find(c => c.id === state.selectedCareerId) || state.data.carreras[0];
    }

    function getTotalRamosCount(career) {
        if (!career || !Array.isArray(career.semestres)) return 0;
        return career.semestres.reduce((acc, sem) => acc + (Array.isArray(sem.ramos) ? sem.ramos.length : 0), 0);
    }

    async function initMatiasCarrerasHub(forceReload = false) {
        const root = document.getElementById("matias-carreras-root");
        if (!root) return;

        if (state.initialized && !forceReload && state.data) {
            render();
            return;
        }
        if (state.loading) return;

        loadNotes();
        state.loading = true;
        root.innerHTML = `
            <div class="card-custom" style="background:#0a0a0a; border:1px solid #262626; border-radius:16px; padding:2rem; text-align:center; color:#94a3b8;">
                <i class="fa-solid fa-circle-notch fa-spin" style="font-size:1.5rem; color:#38bdf8; margin-bottom:0.6rem;"></i>
                <div>Cargando explorador de carreras y mallas universitarias...</div>
            </div>
        `;

        try {
            const res = await fetch(DATA_URL, { cache: "no-store" });
            if (!res.ok) throw new Error("HTTP " + res.status);
            state.data = await res.json();
            if (state.data && Array.isArray(state.data.carreras) && state.data.carreras.length > 0) {
                if (!state.data.carreras.some(c => c.id === state.selectedCareerId)) {
                    state.selectedCareerId = state.data.carreras[0].id;
                }
            }
            state.initialized = true;
            state.loading = false;
            render();
        } catch (err) {
            state.loading = false;
            console.error("[MatiasCarrerasHub] Error cargando mallas:", err);
            root.innerHTML = `
                <div class="card-custom" style="background:#0a0a0a; border:1px solid rgba(239,68,68,0.4); border-radius:16px; padding:1.5rem; color:#fca5a5;">
                    <h4 style="margin:0 0 0.5rem 0;">No se pudo cargar el archivo de carreras</h4>
                    <p style="margin:0 0 1rem 0; font-size:0.85rem; color:#cbd5e1;">Verifica tu conexión o recarga la página para volver a intentarlo.</p>
                    <button type="button" class="btn-year-filter active" onclick="window.MatiasCarrerasHub.init(true)">Reintentar carga</button>
                </div>
            `;
        }
    }

    function render() {
        const root = document.getElementById("matias-carreras-root");
        if (!root || !state.data) return;

        const meta = state.data.meta_paes || {};
        const carreras = state.data.carreras || [];
        const career = getSelectedCareer();
        if (!career) return;

        const totalRamos = getTotalRamosCount(career);
        const hitosCount = (career.semestres || []).filter(s => !!s.hito_post).length;

        root.innerHTML = `
            <div class="carreras-hero-box">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:10px; margin-bottom:0.8rem;">
                    <span class="carreras-badge">
                        <i class="fa-solid fa-compass"></i> Centro de Investigación PAES • ${escapeHtml(meta.horizonte || "Meta 1 Año")}
                    </span>
                    <span style="font-size:0.78rem; color:#7dd3fc; background:rgba(56,189,248,0.12); border:1px solid rgba(56,189,248,0.3); padding:4px 12px; border-radius:20px; font-weight:700;">
                        📚 ${carreras.length} Carreras Centralizadas (Espacio en crecimiento)
                    </span>
                </div>
                <h2 style="font-family:var(--font-display); font-size:1.65rem; font-weight:800; color:#fff; margin:0 0 0.55rem 0;">
                    🧭 Mis Carreras Posibles y Mallas Explicadas
                </h2>
                <p style="font-size:0.9rem; color:#cbd5e1; line-height:1.6; margin:0 0 1rem 0;">
                    ${escapeHtml(meta.objetivo || "")}
                </p>
                <div class="carreras-guide-grid">
                    <div class="carreras-guide-pill">
                        <strong>1. Ciclos y Semestres</strong>
                        <span>Cada año tiene 2 semestres de ~4,5 meses (5 a 6 ramos por semestre). Al pasar un ramo, no lo vuelves a ver.</span>
                    </div>
                    <div class="carreras-guide-pill">
                        <strong>2. Tipos de Ramos</strong>
                        <span><strong>Disciplinares:</strong> base científica. <strong>Profesionales:</strong> práctica real. <strong>Identidad/Gestión:</strong> criterio humano y laboral.</span>
                    </div>
                    <div class="carreras-guide-pill">
                        <strong>3. Hitos & Prácticas</strong>
                        <span>Los <strong>Hitos Integrativos</strong> validan que estás listo para el siguiente ciclo; en 5° año vas directo a terreno real.</span>
                    </div>
                </div>
            </div>

            <div class="card-custom" style="background:#0a0a0a; border:1px solid #262626; border-radius:16px; padding:1.4rem; margin-bottom:1.5rem;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:0.9rem;">
                    <div style="font-size:0.78rem; font-weight:800; color:#94a3b8; text-transform:uppercase; letter-spacing:0.05em;">
                        <i class="fa-solid fa-layer-group" style="color:#38bdf8;"></i> Elige una carrera para explorar su malla completa:
                    </div>
                    <span style="font-size:0.75rem; color:#64748b;">Iremos sumando aquí todas las nuevas carreras que investiguemos</span>
                </div>

                <div class="malla-career-tabs" id="sgp-malla-career-tabs">
                    ${carreras.map(c => {
                        const isActive = c.id === career.id;
                        const note = getCareerNote(c.id);
                        const interestTag = note.interest === "high" ? "🔥 " : (note.interest === "mid" ? "🤔 " : (note.interest === "low" ? "⏸️ " : ""));
                        return `
                            <button type="button" class="btn-malla-tab ${isActive ? "active" : ""}" onclick="window.MatiasCarrerasHub.selectCareer('${escapeHtml(c.id)}')">
                                <i class="${escapeHtml(c.icono || "fa-solid fa-graduation-cap")}"></i>
                                <span>${interestTag}${escapeHtml(c.nombreCorto || c.titulo)}</span>
                                ${c.badge ? `<span class="malla-tab-badge">${escapeHtml(c.badge)}</span>` : ""}
                            </button>
                        `;
                    }).join("")}
                </div>

                <!-- CABECERA DE CARRERA -->
                <div class="carreras-header-panel">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:10px; margin-bottom:0.8rem;">
                        <div>
                            <h3 style="font-family:var(--font-display); font-size:1.35rem; color:#fff; margin:0 0 0.25rem 0;">
                                ${escapeHtml(career.titulo)}
                            </h3>
                            <div style="font-size:0.82rem; color:#7dd3fc; font-weight:600;">
                                ${escapeHtml(career.subtitulo)}
                            </div>
                        </div>
                        <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                            <span class="carreras-pill-green">
                                <i class="fa-solid fa-book-open"></i> ${totalRamos} Ramos${hitosCount ? ` + ${hitosCount} Hitos` : ""}
                            </span>
                            <span class="carreras-pill-green">
                                <i class="fa-solid fa-user-graduate"></i> ${escapeHtml(career.grado)}
                            </span>
                        </div>
                    </div>

                    <p style="font-size:0.88rem; color:#cbd5e1; line-height:1.6; margin:0 0 1rem 0;">
                        ${escapeHtml(career.resumenCarrera)}
                    </p>

                    <div style="font-size:0.74rem; font-weight:800; color:#94a3b8; text-transform:uppercase; letter-spacing:0.05em; margin-bottom:0.45rem;">
                        <i class="fa-solid fa-scale-balanced" style="color:#38bdf8;"></i> Ponderaciones PAES & Requisitos de Admisión
                    </div>
                    <div class="paes-weights-grid">
                        ${(career.ponderaciones || []).map(p => `
                            <div class="paes-box" style="${p.active ? "border-color:rgba(56,189,248,0.45); background:rgba(2,132,199,0.14);" : "opacity:0.45;"}">
                                <div class="paes-box-val">${escapeHtml(p.val)}</div>
                                <div class="paes-box-lbl">${escapeHtml(p.label)}</div>
                            </div>
                        `).join("")}
                    </div>
                    ${career.notaAdmision ? `
                        <div style="font-size:0.78rem; color:#93c5fd; background:rgba(59,130,246,0.08); border-left:3px solid #38bdf8; padding:0.55rem 0.85rem; border-radius:0 8px 8px 0; margin-top:0.6rem;">
                            <strong>📌 Dato PAES:</strong> ${escapeHtml(career.notaAdmision)}
                        </div>
                    ` : ""}

                    ${career.imagenOficial ? `
                        <div style="margin-top:1.1rem; background:rgba(0,0,0,0.5); border:1px solid rgba(255,255,255,0.1); border-radius:12px; padding:1rem;">
                            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:0.6rem;">
                                <span style="font-size:0.82rem; font-weight:800; color:#fff;">
                                    <i class="fa-solid fa-image" style="color:#38bdf8;"></i> Malla Oficial (${escapeHtml(career.nombreCorto || career.titulo)}) — Clic para ampliar
                                </span>
                                <button type="button" onclick="openLightbox('${escapeHtml(career.imagenOficial)}')" style="background:#0284c7; color:#fff; border:none; padding:6px 12px; border-radius:8px; font-size:0.76rem; font-weight:700; cursor:pointer;">
                                    <i class="fa-solid fa-magnifying-glass-plus"></i> Ver Malla en Grande
                                </button>
                            </div>
                            <img src="${escapeHtml(career.imagenOficial)}" alt="Malla Oficial ${escapeHtml(career.titulo)}" onclick="openLightbox('${escapeHtml(career.imagenOficial)}')" style="width:100%; max-height:360px; object-fit:contain; border-radius:8px; cursor:zoom-in; background:#fff;">
                        </div>
                    ` : ""}
                </div>

                <!-- FILTROS POR AÑO, ÁREA Y BUSCADOR -->
                ${renderFiltersHtml(career)}

                <!-- GRILLA DE SEMESTRES Y RAMOS -->
                <div class="semesters-grid" id="sgp-malla-semesters-grid"></div>
            </div>

            <!-- BITÁCORA PERSONAL DE INVESTIGACIÓN DE MATÍAS -->
            ${renderNotesBoxHtml(career)}
        `;

        renderSemesters();
    }

    function renderFiltersHtml(career) {
        const years = [...new Set((career.semestres || []).map(s => s.anio))];
        const areasMap = new Map();
        (career.semestres || []).forEach(s => {
            (s.ramos || []).forEach(r => {
                if (r.area && !areasMap.has(r.area)) {
                    areasMap.set(r.area, r.color || "#38bdf8");
                }
            });
        });

        return `
            <div class="carreras-filters-wrap">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:0.75rem;">
                    <div class="year-filter-bar" style="margin-bottom:0;">
                        <button type="button" class="btn-year-filter ${state.selectedYear === "all" ? "active" : ""}" onclick="window.MatiasCarrerasHub.filterYear('all')">
                            Todos (${(career.semestres || []).length})
                        </button>
                        ${years.map(y => `
                            <button type="button" class="btn-year-filter ${String(state.selectedYear) === String(y) ? "active" : ""}" onclick="window.MatiasCarrerasHub.filterYear(${y})">
                                ${y}° Año
                            </button>
                        `).join("")}
                    </div>
                    <div style="flex:1; min-width:220px; max-width:340px;">
                        <input
                            type="text"
                            id="sgp-malla-search"
                            value="${escapeHtml(state.searchQuery)}"
                            oninput="window.MatiasCarrerasHub.search(this.value)"
                            placeholder="🔍 Buscar ramo (ej: anatomía, ejercicio, ética)..."
                            style="width:100%; background:#14141c; border:1px solid rgba(255,255,255,0.18); color:#fff; padding:8px 12px; border-radius:8px; font-size:0.82rem; outline:none; box-sizing:border-box;"
                        >
                    </div>
                </div>
                <div class="area-filter-bar">
                    <span style="font-size:0.72rem; color:#94a3b8; font-weight:700; text-transform:uppercase; margin-right:4px;">Área:</span>
                    <button type="button" class="btn-area-filter ${state.selectedArea === "all" ? "active" : ""}" onclick="window.MatiasCarrerasHub.filterArea('all')">
                        Todas
                    </button>
                    ${Array.from(areasMap.entries()).map(([area, color]) => `
                        <button
                            type="button"
                            class="btn-area-filter ${state.selectedArea === area ? "active" : ""}"
                            style="--area-color:${escapeHtml(color)};"
                            onclick="window.MatiasCarrerasHub.filterArea('${escapeHtml(area)}')"
                        >
                            <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:${escapeHtml(color)}; margin-right:5px;"></span>
                            ${escapeHtml(area)}
                        </button>
                    `).join("")}
                </div>
            </div>
        `;
    }

    function renderSemesters() {
        const grid = document.getElementById("sgp-malla-semesters-grid");
        const career = getSelectedCareer();
        if (!grid || !career) return;

        const q = (state.searchQuery || "").trim().toLowerCase();

        const filteredSemesters = (career.semestres || []).filter(sem => {
            if (state.selectedYear !== "all" && String(sem.anio) !== String(state.selectedYear)) {
                return false;
            }
            const matchingRamos = (sem.ramos || []).filter(r => {
                const areaOk = state.selectedArea === "all" || r.area === state.selectedArea;
                const searchOk = !q ||
                    r.nombre.toLowerCase().includes(q) ||
                    r.ensena.toLowerCase().includes(q) ||
                    r.sirve.toLowerCase().includes(q) ||
                    r.area.toLowerCase().includes(q);
                return areaOk && searchOk;
            });
            return matchingRamos.length > 0;
        });

        if (filteredSemesters.length === 0) {
            grid.innerHTML = `
                <div style="grid-column:1 / -1; text-align:center; padding:2rem; color:#94a3b8; background:rgba(255,255,255,0.03); border-radius:12px; border:1px dashed rgba(255,255,255,0.12);">
                    No se encontraron ramos con esos filtros. Prueba limpiar el buscador o seleccionar "Todos".
                </div>
            `;
            return;
        }

        grid.innerHTML = filteredSemesters.map(sem => {
            const ramosToShow = (sem.ramos || []).filter(r => {
                const areaOk = state.selectedArea === "all" || r.area === state.selectedArea;
                const searchOk = !q ||
                    r.nombre.toLowerCase().includes(q) ||
                    r.ensena.toLowerCase().includes(q) ||
                    r.sirve.toLowerCase().includes(q) ||
                    r.area.toLowerCase().includes(q);
                return areaOk && searchOk;
            });

            return `
                <div class="semester-card">
                    <div class="semester-header">
                        <div>
                            <span style="font-size:0.72rem; font-weight:800; color:#38bdf8; text-transform:uppercase; letter-spacing:0.05em; display:block;">
                                ${escapeHtml(sem.num)} • ${escapeHtml(sem.anio)}° AÑO ${sem.ciclo ? `• ${escapeHtml(sem.ciclo)}` : ""}
                            </span>
                            <span class="semester-title">${escapeHtml(sem.titulo)}</span>
                        </div>
                        <span class="semester-badge">${ramosToShow.length} Ramos</span>
                    </div>
                    <div style="padding:0.75rem 1.1rem; background:rgba(2,132,199,0.07); border-bottom:1px solid rgba(255,255,255,0.06); font-size:0.8rem; color:#cbd5e1;">
                        <strong>🎯 Objetivo de este semestre:</strong> ${escapeHtml(sem.meta)}
                    </div>
                    <div class="ramo-list">
                        ${ramosToShow.map(r => `
                            <div class="ramo-item" style="border-left-color:${escapeHtml(r.color || "#38bdf8")};">
                                <div class="ramo-name">
                                    <span>📘 ${escapeHtml(r.nombre)}</span>
                                    <span class="ramo-area-tag" style="background:${escapeHtml(r.color || "#38bdf8")}22; color:${escapeHtml(r.color || "#38bdf8")}; border:1px solid ${escapeHtml(r.color || "#38bdf8")}55;">
                                        ${escapeHtml(r.area)}
                                    </span>
                                </div>
                                <div class="ramo-detail">
                                    <strong style="color:#e2e8f0;">📖 ¿De qué trata?:</strong> ${escapeHtml(r.ensena)}
                                </div>
                                <div class="ramo-utility">
                                    <strong style="color:#7dd3fc;">🚀 ¿Para qué te sirve?:</strong> ${escapeHtml(r.sirve)}
                                </div>
                            </div>
                        `).join("")}
                    </div>
                    ${sem.hito_post ? `
                        <div class="hito-banner">
                            <i class="fa-solid fa-flag-checkered"></i>
                            <div>${escapeHtml(sem.hito_post)}</div>
                        </div>
                    ` : ""}
                </div>
            `;
        }).join("");
    }

    function renderNotesBoxHtml(career) {
        const note = getCareerNote(career.id);
        return `
            <div class="card-custom" style="background:rgba(15,23,42,0.55); border:1px solid rgba(56,189,248,0.28); border-radius:16px; padding:1.4rem;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:0.8rem;">
                    <div>
                        <h3 style="font-family:var(--font-display); font-size:1.15rem; color:#fff; margin:0 0 0.2rem 0;">
                            📝 Mi Bitácora de Investigación: ${escapeHtml(career.nombreCorto || career.titulo)}
                        </h3>
                        <p style="font-size:0.8rem; color:#94a3b8; margin:0;">
                            Anota qué ramos te llamaron la atención, qué dudas quieres investigar o qué opinas de esta carrera. Se guarda automático en tu dispositivo.
                        </p>
                    </div>
                    <span id="sgp-career-note-status" style="font-size:0.74rem; color:#10b981; font-weight:700;">
                        ${note.updatedAt ? `Guardado (${escapeHtml(note.updatedAt)})` : "Listo para anotar"}
                    </span>
                </div>

                <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:0.9rem;">
                    <button type="button" class="btn-interest ${note.interest === "high" ? "active high" : ""}" onclick="window.MatiasCarrerasHub.setInterest('${escapeHtml(career.id)}', 'high')">
                        🔥 Me tinca mucho
                    </button>
                    <button type="button" class="btn-interest ${note.interest === "mid" ? "active mid" : ""}" onclick="window.MatiasCarrerasHub.setInterest('${escapeHtml(career.id)}', 'mid')">
                        🤔 En evaluación
                    </button>
                    <button type="button" class="btn-interest ${note.interest === "low" ? "active low" : ""}" onclick="window.MatiasCarrerasHub.setInterest('${escapeHtml(career.id)}', 'low')">
                        ⏸️ Por ahora no
                    </button>
                </div>

                <textarea
                    id="sgp-career-note-text"
                    rows="3"
                    oninput="window.MatiasCarrerasHub.updateNoteText('${escapeHtml(career.id)}', this.value)"
                    placeholder="Ej: Me gustaron los ramos de Fisiología del Ejercicio y Kinesiología Deportiva. Quiero preguntar qué tal son los laboratorios en la USS..."
                    style="width:100%; background:#0a0a0f; border:1px solid rgba(255,255,255,0.16); border-radius:10px; padding:0.85rem; color:#fff; font-family:inherit; font-size:0.85rem; line-height:1.5; resize:vertical; box-sizing:border-box;"
                >${escapeHtml(note.text || "")}</textarea>

                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-top:0.85rem;">
                    <span style="font-size:0.75rem; color:#64748b;">
                        <i class="fa-solid fa-cloud-arrow-up"></i> Guardado local en tu navegador
                    </span>
                    <button type="button" onclick="window.MatiasCarrerasHub.shareWhatsApp('${escapeHtml(career.id)}')" style="background:#25D366; color:#000; border:none; padding:8px 15px; border-radius:8px; font-size:0.8rem; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; gap:6px;">
                        <i class="fa-brands fa-whatsapp"></i> Enviar mis notas a Diego
                    </button>
                </div>
            </div>
        `;
    }

    function selectCareer(careerId) {
        state.selectedCareerId = careerId;
        state.selectedYear = "all";
        state.selectedArea = "all";
        state.searchQuery = "";
        render();
    }

    function filterYear(year) {
        state.selectedYear = year;
        render();
    }

    function filterArea(area) {
        state.selectedArea = area;
        render();
    }

    function search(query) {
        state.searchQuery = query || "";
        renderSemesters();
    }

    function setInterest(careerId, level) {
        const note = getCareerNote(careerId);
        note.interest = note.interest === level ? "" : level;
        note.updatedAt = new Date().toLocaleDateString("es-CL");
        saveNotes();
        render();
    }

    function updateNoteText(careerId, value) {
        const note = getCareerNote(careerId);
        note.text = value;
        note.updatedAt = new Date().toLocaleDateString("es-CL");
        saveNotes();
        const statusEl = document.getElementById("sgp-career-note-status");
        if (statusEl) {
            statusEl.innerText = `Guardado (${note.updatedAt})`;
        }
    }

    function shareWhatsApp(careerId) {
        const career = (state.data && state.data.carreras || []).find(c => c.id === careerId);
        const note = getCareerNote(careerId);
        const labels = {
            high: "🔥 Me tinca mucho",
            mid: "🤔 En evaluación",
            low: "⏸️ Por ahora no"
        };
        const interestStr = labels[note.interest] || "Sin definir aún";
        const notesStr = (note.text || "").trim() || "Revisando los ramos de la malla.";
        const msg = `Hola papá! Estuve revisando en mi SGP la carrera: *${career ? career.titulo : careerId}*\n• Interés: ${interestStr}\n• Mis notas/dudas: ${notesStr}`;
        window.open(`https://wa.me/56975590132?text=${encodeURIComponent(msg)}`, "_blank");
    }

    window.MatiasCarrerasHub = {
        init: initMatiasCarrerasHub,
        selectCareer,
        filterYear,
        filterArea,
        search,
        setInterest,
        updateNoteText,
        shareWhatsApp
    };
})();
