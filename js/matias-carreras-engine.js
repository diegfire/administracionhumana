/**
 * Motor Data-First v2.0 del Explorador de Carreras & Mallas PAES (Matías González)
 * Navegación multinivel 100% por pestañas: Carrera -> Sub-pestaña -> Año / Semestre (1 a la vez).
 */
(function () {
    const DATA_URL = "data/matias_carreras_mallas.json?v=1.0";
    const NOTES_STORAGE_KEY = "ah_matias_carreras_notes_v1";

    const state = {
        initialized: false,
        loading: false,
        data: null,
        selectedCareerId: "kine_uss",
        selectedSubTab: "ramos", // 'ramos' | 'resumen' | 'malla' | 'bitacora'
        selectedSemesterIdx: 0,
        selectedArea: "all",
        searchQuery: "",
        showGuide: false,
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

    function getCareerAreas(career) {
        const areasMap = new Map();
        (career.semestres || []).forEach(s => {
            (s.ramos || []).forEach(r => {
                if (r.area && !areasMap.has(r.area)) {
                    areasMap.set(r.area, r.color || "#38bdf8");
                }
            });
        });
        return Array.from(areasMap.entries());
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
            <div class="carreras-compact-bar">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                    <div>
                        <span class="carreras-badge">
                            <i class="fa-solid fa-compass"></i> PAES • ${escapeHtml(meta.horizonte || "Meta 1 Año")} • ${carreras.length} Carreras
                        </span>
                        <h2 style="font-family:var(--font-display); font-size:1.35rem; font-weight:800; color:#fff; margin:0.45rem 0 0.2rem 0;">
                            🧭 Mis Carreras Posibles (Navegación por Pestañas)
                        </h2>
                        <p style="font-size:0.82rem; color:#94a3b8; margin:0;">
                            Elige una carrera y recorre sus ramos semestre por semestre sin tener que hacer scroll largo.
                        </p>
                    </div>
                    <button type="button" class="btn-guide-toggle ${state.showGuide ? "active" : ""}" onclick="window.MatiasCarrerasHub.toggleGuide()">
                        <i class="fa-solid fa-circle-info"></i> ${state.showGuide ? "Ocultar guía" : "¿Cómo leer una malla?"}
                    </button>
                </div>

                ${state.showGuide ? `
                    <div class="carreras-guide-grid" style="margin-top:0.9rem;">
                        <div class="carreras-guide-pill">
                            <strong>1. Ciclos y Semestres</strong>
                            <span>Cada año tiene 2 semestres de ~4,5 meses (5 a 6 ramos por semestre). Al aprobar un ramo, no lo vuelves a ver.</span>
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
                ` : ""}
            </div>

            <div class="card-custom" style="background:#0a0a0a; border:1px solid #262626; border-radius:16px; padding:1.15rem; margin-bottom:1.5rem;">
                <!-- NIVEL 1: PESTAÑAS POR CARRERA -->
                <div style="font-size:0.72rem; font-weight:800; color:#94a3b8; text-transform:uppercase; letter-spacing:0.05em; margin-bottom:0.55rem;">
                    <i class="fa-solid fa-graduation-cap" style="color:#38bdf8;"></i> 1. Carrera seleccionada:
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

                <!-- CABECERA COMPACTA DE LA CARRERA ACTIVA -->
                <div class="carreras-active-strip">
                    <div>
                        <h3 style="font-family:var(--font-display); font-size:1.15rem; color:#fff; margin:0 0 0.15rem 0;">
                            ${escapeHtml(career.titulo)}
                        </h3>
                        <div style="font-size:0.78rem; color:#7dd3fc; font-weight:600;">
                            ${escapeHtml(career.subtitulo)}
                        </div>
                    </div>
                    <span class="carreras-pill-green">
                        <i class="fa-solid fa-book-open"></i> ${totalRamos} Ramos${hitosCount ? ` + ${hitosCount} Hitos` : ""}
                    </span>
                </div>

                <!-- NIVEL 2: SUB-PESTAÑAS INTERNAS DE LA CARRERA -->
                <div class="career-subtabs" role="tablist">
                    <button type="button" class="btn-career-subtab ${state.selectedSubTab === "ramos" ? "active" : ""}" onclick="window.MatiasCarrerasHub.selectSubTab('ramos')">
                        <i class="fa-solid fa-list-check"></i> 📚 Ramos (${totalRamos})
                    </button>
                    <button type="button" class="btn-career-subtab ${state.selectedSubTab === "resumen" ? "active" : ""}" onclick="window.MatiasCarrerasHub.selectSubTab('resumen')">
                        <i class="fa-solid fa-scale-balanced"></i> 📋 Resumen & PAES
                    </button>
                    <button type="button" class="btn-career-subtab ${state.selectedSubTab === "malla" ? "active" : ""}" onclick="window.MatiasCarrerasHub.selectSubTab('malla')">
                        <i class="fa-solid fa-image"></i> 🗺️ Malla Oficial
                    </button>
                    <button type="button" class="btn-career-subtab ${state.selectedSubTab === "bitacora" ? "active" : ""}" onclick="window.MatiasCarrerasHub.selectSubTab('bitacora')">
                        <i class="fa-solid fa-pen-to-square"></i> 📝 Mi Bitácora
                    </button>
                </div>

                <!-- CONTENIDO DE LA SUB-PESTAÑA ACTIVA -->
                <div id="sgp-career-subtab-body">
                    ${renderActiveSubTab(career)}
                </div>
            </div>
        `;
    }

    function renderActiveSubTab(career) {
        if (state.selectedSubTab === "resumen") return renderResumenSubTab(career);
        if (state.selectedSubTab === "malla") return renderMallaSubTab(career);
        if (state.selectedSubTab === "bitacora") return renderBitacoraSubTab(career);
        return renderRamosSubTab(career);
    }

    function renderRamosSubTab(career) {
        const semestres = career.semestres || [];
        if (semestres.length === 0) {
            return `<div style="color:#94a3b8; padding:1.2rem;">Esta carrera aún no tiene semestres cargados.</div>`;
        }

        const safeIdx = Math.max(0, Math.min(state.selectedSemesterIdx, semestres.length - 1));
        state.selectedSemesterIdx = safeIdx;
        const activeSem = semestres[safeIdx];
        const years = [...new Set(semestres.map(s => s.anio))];
        const areas = getCareerAreas(career);

        const isFiltering = state.selectedArea !== "all" || (state.searchQuery || "").trim().length > 0;

        return `
            <!-- BUSCADOR Y FILTRO POR ÁREA -->
            <div class="carreras-filters-wrap">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:0.65rem;">
                    <div style="flex:1; min-width:210px;">
                        <input
                            type="text"
                            id="sgp-malla-search"
                            value="${escapeHtml(state.searchQuery)}"
                            oninput="window.MatiasCarrerasHub.search(this.value)"
                            placeholder="🔍 Buscar ramo en toda la carrera (ej: anatomía, ejercicio, ética)..."
                            style="width:100%; background:#14141c; border:1px solid rgba(255,255,255,0.18); color:#fff; padding:8px 12px; border-radius:8px; font-size:0.82rem; outline:none; box-sizing:border-box;"
                        >
                    </div>
                    ${isFiltering ? `
                        <button type="button" class="btn-year-filter" onclick="window.MatiasCarrerasHub.clearFilters()">
                            <i class="fa-solid fa-xmark"></i> Limpiar filtros
                        </button>
                    ` : ""}
                </div>
                <div class="area-filter-bar">
                    <span style="font-size:0.7rem; color:#94a3b8; font-weight:700; text-transform:uppercase; margin-right:2px;">Área:</span>
                    <button type="button" class="btn-area-filter ${state.selectedArea === "all" ? "active" : ""}" onclick="window.MatiasCarrerasHub.filterArea('all')">
                        Todas
                    </button>
                    ${areas.map(([area, color]) => `
                        <button
                            type="button"
                            class="btn-area-filter ${state.selectedArea === area ? "active" : ""}"
                            style="--area-color:${escapeHtml(color)};"
                            onclick="window.MatiasCarrerasHub.filterArea('${escapeHtml(area)}')"
                        >
                            <span style="display:inline-block; width:7px; height:7px; border-radius:50%; background:${escapeHtml(color)}; margin-right:4px;"></span>
                            ${escapeHtml(area)}
                        </button>
                    `).join("")}
                </div>
            </div>

            ${!isFiltering ? `
                <!-- PESTAÑAS POR AÑO -->
                <div class="year-filter-bar" style="margin-bottom:0.55rem;">
                    <span style="font-size:0.7rem; color:#94a3b8; font-weight:800; text-transform:uppercase; margin-right:4px;">Año:</span>
                    ${years.map(y => `
                        <button
                            type="button"
                            class="btn-year-filter ${activeSem.anio === y ? "active" : ""}"
                            onclick="window.MatiasCarrerasHub.selectYearTab(${y})"
                        >
                            ${y}° Año
                        </button>
                    `).join("")}
                </div>

                <!-- PESTAÑAS POR SEMESTRE (1 A LA VEZ) -->
                <div class="semester-tabs-bar">
                    ${semestres.map((s, idx) => `
                        <button
                            type="button"
                            class="btn-sem-tab ${idx === safeIdx ? "active" : ""}"
                            onclick="window.MatiasCarrerasHub.selectSemester(${idx})"
                        >
                            <span>${escapeHtml(s.num)}</span>
                            <small>${(s.ramos || []).length} ramos</small>
                        </button>
                    `).join("")}
                </div>

                <!-- TARJETA ÚNICA DEL SEMESTRE ACTIVO -->
                <div id="sgp-single-semester-slot" class="carreras-single-sem-wrap">
                    ${renderSemesterCardHtml(activeSem)}
                </div>

                <!-- PAGINADOR RÁPIDO ANTERIOR / SIGUIENTE SEMESTRE -->
                <div class="sem-pager-bar">
                    <button
                        type="button"
                        class="btn-sem-pager"
                        ${safeIdx === 0 ? "disabled" : ""}
                        onclick="window.MatiasCarrerasHub.stepSemester(-1)"
                    >
                        <i class="fa-solid fa-arrow-left"></i> ${safeIdx > 0 ? escapeHtml(semestres[safeIdx - 1].num) : "Inicio"}
                    </button>
                    <span style="font-size:0.78rem; color:#94a3b8; font-weight:700;">
                        ${escapeHtml(activeSem.num)} de ${semestres.length}
                    </span>
                    <button
                        type="button"
                        class="btn-sem-pager"
                        ${safeIdx >= semestres.length - 1 ? "disabled" : ""}
                        onclick="window.MatiasCarrerasHub.stepSemester(1)"
                    >
                        ${safeIdx < semestres.length - 1 ? escapeHtml(semestres[safeIdx + 1].num) : "Fin"} <i class="fa-solid fa-arrow-right"></i>
                    </button>
                </div>
            ` : `
                <div id="sgp-filtered-ramos-slot">
                    ${renderFilteredRamosHtml(career)}
                </div>
            `}
        `;
    }

    function renderFilteredRamosHtml(career) {
        const q = (state.searchQuery || "").trim().toLowerCase();
        const filteredSemesters = (career.semestres || []).map(sem => {
            const matchingRamos = (sem.ramos || []).filter(r => {
                const areaOk = state.selectedArea === "all" || r.area === state.selectedArea;
                const searchOk = !q ||
                    r.nombre.toLowerCase().includes(q) ||
                    r.ensena.toLowerCase().includes(q) ||
                    r.sirve.toLowerCase().includes(q) ||
                    r.area.toLowerCase().includes(q);
                return areaOk && searchOk;
            });
            return { sem, matchingRamos };
        }).filter(item => item.matchingRamos.length > 0);

        if (filteredSemesters.length === 0) {
            return `
                <div style="text-align:center; padding:1.8rem; color:#94a3b8; background:rgba(255,255,255,0.03); border-radius:12px; border:1px dashed rgba(255,255,255,0.12);">
                    No se encontraron ramos con esos filtros. Pulsa <strong>"Limpiar filtros"</strong> para volver a los semestres.
                </div>
            `;
        }

        return `
            <div class="semesters-grid">
                ${filteredSemesters.map(({ sem, matchingRamos }) => renderSemesterCardHtml(sem, matchingRamos)).join("")}
            </div>
        `;
    }

    function renderSemesterCardHtml(sem, customRamos = null) {
        const ramosToShow = customRamos || sem.ramos || [];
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
    }

    function renderResumenSubTab(career) {
        return `
            <div class="carreras-header-panel" style="margin-bottom:0;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:0.8rem;">
                    <span class="carreras-pill-green">
                        <i class="fa-solid fa-user-graduate"></i> ${escapeHtml(career.grado)}
                    </span>
                    <button type="button" class="btn-year-filter active" onclick="window.MatiasCarrerasHub.selectSubTab('ramos')">
                        Ver los ${getTotalRamosCount(career)} Ramos <i class="fa-solid fa-arrow-right"></i>
                    </button>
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
                    <div style="font-size:0.8rem; color:#93c5fd; background:rgba(59,130,246,0.08); border-left:3px solid #38bdf8; padding:0.65rem 0.9rem; border-radius:0 8px 8px 0; margin-top:0.8rem;">
                        <strong>📌 Dato PAES:</strong> ${escapeHtml(career.notaAdmision)}
                    </div>
                ` : ""}
            </div>
        `;
    }

    function renderMallaSubTab(career) {
        const areas = getCareerAreas(career);
        return `
            <div class="carreras-header-panel" style="margin-bottom:0;">
                ${career.imagenOficial ? `
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:0.75rem;">
                        <span style="font-size:0.84rem; font-weight:800; color:#fff;">
                            <i class="fa-solid fa-image" style="color:#38bdf8;"></i> Malla Oficial (${escapeHtml(career.nombreCorto || career.titulo)})
                        </span>
                        <button type="button" onclick="openLightbox('${escapeHtml(career.imagenOficial)}')" style="background:#0284c7; color:#fff; border:none; padding:6px 12px; border-radius:8px; font-size:0.78rem; font-weight:700; cursor:pointer;">
                            <i class="fa-solid fa-magnifying-glass-plus"></i> Ampliar a Pantalla Completa
                        </button>
                    </div>
                    <img src="${escapeHtml(career.imagenOficial)}" alt="Malla Oficial ${escapeHtml(career.titulo)}" onclick="openLightbox('${escapeHtml(career.imagenOficial)}')" style="width:100%; max-height:460px; object-fit:contain; border-radius:10px; cursor:zoom-in; background:#fff;">
                    <p style="font-size:0.75rem; color:#94a3b8; text-align:center; margin:0.55rem 0 0 0;">🔍 Toca la imagen para hacer zoom y ver cada flecha y requisito.</p>
                ` : `
                    <div style="text-align:center; padding:1.8rem; color:#94a3b8; background:rgba(0,0,0,0.35); border-radius:12px; border:1px dashed rgba(255,255,255,0.14);">
                        <i class="fa-regular fa-image" style="font-size:1.8rem; color:#38bdf8; margin-bottom:0.5rem; display:block;"></i>
                        Aún no subimos la imagen oficial de esta malla. Apenas la tengamos la agregamos aquí, y mientras tanto puedes revisar todos sus ramos en la pestaña <strong>📚 Ramos</strong>.
                    </div>
                `}
                ${areas.length > 0 ? `
                    <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:1rem; padding-top:0.85rem; border-top:1px solid rgba(255,255,255,0.08);">
                        ${areas.map(([area, color]) => `
                            <span style="font-size:0.74rem; color:#e2e8f0; background:rgba(255,255,255,0.04); border:1px solid ${escapeHtml(color)}55; padding:4px 10px; border-radius:20px; display:inline-flex; align-items:center; gap:6px;">
                                <span style="width:8px; height:8px; border-radius:50%; background:${escapeHtml(color)};"></span>
                                ${escapeHtml(area)}
                            </span>
                        `).join("")}
                    </div>
                ` : ""}
            </div>
        `;
    }

    function renderBitacoraSubTab(career) {
        const note = getCareerNote(career.id);
        return `
            <div style="background:rgba(15,23,42,0.55); border:1px solid rgba(56,189,248,0.28); border-radius:14px; padding:1.25rem;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:0.8rem;">
                    <div>
                        <h3 style="font-family:var(--font-display); font-size:1.1rem; color:#fff; margin:0 0 0.2rem 0;">
                            📝 Mi Bitácora: ${escapeHtml(career.nombreCorto || career.titulo)}
                        </h3>
                        <p style="font-size:0.8rem; color:#94a3b8; margin:0;">
                            Anota qué ramos te llamaron la atención o qué dudas quieres conversar con Diego. Se guarda automático en tu dispositivo.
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
                    rows="4"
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

    function toggleGuide() {
        state.showGuide = !state.showGuide;
        render();
    }

    function selectCareer(careerId) {
        state.selectedCareerId = careerId;
        state.selectedSemesterIdx = 0;
        state.selectedArea = "all";
        state.searchQuery = "";
        render();
    }

    function selectSubTab(subTab) {
        state.selectedSubTab = subTab;
        render();
    }

    function selectYearTab(year) {
        const career = getSelectedCareer();
        if (!career || !Array.isArray(career.semestres)) return;
        const firstIdx = career.semestres.findIndex(s => String(s.anio) === String(year));
        if (firstIdx >= 0) {
            state.selectedSemesterIdx = firstIdx;
            render();
        }
    }

    function selectSemester(idx) {
        state.selectedSemesterIdx = idx;
        render();
    }

    function stepSemester(delta) {
        const career = getSelectedCareer();
        if (!career || !Array.isArray(career.semestres)) return;
        const nextIdx = Math.max(0, Math.min(state.selectedSemesterIdx + delta, career.semestres.length - 1));
        state.selectedSemesterIdx = nextIdx;
        render();
        const slot = document.getElementById("sgp-single-semester-slot");
        if (slot) slot.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    function filterArea(area) {
        state.selectedArea = area;
        render();
    }

    function clearFilters() {
        state.selectedArea = "all";
        state.searchQuery = "";
        render();
    }

    function search(query) {
        state.searchQuery = query || "";
        const body = document.getElementById("sgp-career-subtab-body");
        const career = getSelectedCareer();
        if (!body || !career) return;

        const isFiltering = state.selectedArea !== "all" || state.searchQuery.trim().length > 0;
        const filteredSlot = document.getElementById("sgp-filtered-ramos-slot");
        if (isFiltering && filteredSlot) {
            filteredSlot.innerHTML = renderFilteredRamosHtml(career);
            return;
        }
        render();
        const input = document.getElementById("sgp-malla-search");
        if (input) {
            input.focus();
            const len = input.value.length;
            input.setSelectionRange(len, len);
        }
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
        toggleGuide,
        selectCareer,
        selectSubTab,
        selectYearTab,
        selectSemester,
        stepSemester,
        filterArea,
        clearFilters,
        search,
        setInterest,
        updateNoteText,
        shareWhatsApp
    };
})();
