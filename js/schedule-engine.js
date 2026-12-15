/**
 * AICC 24-HOUR SCHEDULE MAPPER ENGINE & MULTI-CALENDAR MANAGER
 * Metodología: Administración Humana | Diego González Yáñez
 */

(function() {
    let scheduleCategories = [];
    let defaultScheduleCategories = [];
    let activeScheduleBrushId = "";
    let scheduleData = {};
    let isScheduleMouseDown = false;
    let scheduleStoragePrefix = "ah_client_schedule";

    // Multi-calendar state
    let savedCalendars = [];
    let activeCalendarId = "";

    // Mobile-First Day Selector & Touch State
    let activeScheduleDayFilter = "all"; // 'all' or 0..6 (Lun=0 ... Dom=6)
    let isTouchPainting = false;
    const DAY_NAMES = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
    const MONTH_NAMES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

    // Weekly / Monthly View State
    let scheduleViewMode = "weekly"; // 'weekly' | 'monthly'
    let monthlyClickMode = "paint"; // 'paint' (1-clic pintar) | 'edit' (abrir editor)
    let monthlyCursorYear = new Date().getFullYear();
    let monthlyCursorMonth = new Date().getMonth();
    let monthlyData = {}; // { "YYYY-MM-DD": { catId, note } }
    let monthlyDefaultData = {};

    function normalizeCategory(cat) {
        if (!cat) return null;
        const rawName = cat.name || cat.nombre || cat.label || cat.title || "";
        const name = (rawName && rawName.trim() && rawName.trim() !== "Categoría") 
            ? rawName.trim() 
            : (cat.id ? (cat.id.charAt(0).toUpperCase() + cat.id.slice(1)) : "Categoría");
        const tag = (cat.tag || (cat.id ? cat.id.substring(0, 5) : "CAT")).toUpperCase();
        const color = cat.color || "#3b82f6";
        return {
            id: cat.id || ("cat_" + Math.random().toString(36).substr(2, 6)),
            name: name,
            label: name,
            nombre: name,
            tag: tag,
            color: color,
            isSystem: cat.isSystem || false
        };
    }

    function initScheduleEngine(config) {
        if (!config) config = {};
        scheduleStoragePrefix = config.storageKey || "ah_client_schedule";

        // 1. Normalizar categorías predeterminadas
        const rawDefaults = config.defaultCategories || window.CLIENT_SCHEDULE_CATEGORIES || [
            { id: "trabajo", name: "💼 Trabajo & Proyectos", color: "#38BDF8", tag: "TRAB" },
            { id: "descanso", name: "🌱 Descanso & Ocio", color: "#10B981", tag: "OCIO" },
            { id: "sueno", name: "😴 Sueño", color: "#6366F1", tag: "SUEÑO" },
            { id: "libre", name: "⚪ Tiempo Libre", color: "#334155", tag: "LIBRE" }
        ];
        defaultScheduleCategories = rawDefaults.map(normalizeCategory);

        // 2. Cargar o Inicializar Multi-Calendarios
        initSavedCalendars(config);
        initMonthlyData(config);

        // 3. Configurar pincel activo
        if (!scheduleCategories.find(c => c.id === activeScheduleBrushId)) {
            activeScheduleBrushId = scheduleCategories[0]?.id || "libre";
        }

        // 4. Renderizar UI completa
        renderCalendarDropdown();
        renderViewModeSwitcher();
        renderScheduleBrushChips();
        renderDayTabs();
        renderScheduleGrid();
        renderMonthlyGrid();
        applyScheduleViewVisibility();
        renderScheduleStatistics();
        renderScheduleDashboardKPIs();
        populateScheduleRangeModal();

        window.addEventListener("mouseup", () => { isScheduleMouseDown = false; });

        // Eventos táctiles para dispositivos móviles (deslizar el dedo para pintar)
        document.addEventListener("touchmove", (e) => {
            if (!isTouchPainting || !e.touches || !e.touches[0]) return;
            const touch = e.touches[0];
            const el = document.elementFromPoint(touch.clientX, touch.clientY);
            if (el) {
                const cell = el.closest(".schedule-cell");
                if (cell && cell.id && cell.id.startsWith("cell-")) {
                    const parts = cell.id.replace("cell-", "").split("-");
                    if (parts.length === 2) {
                        const d = parseInt(parts[0], 10);
                        const h = parseInt(parts[1], 10);
                        paintScheduleCell(d, h);
                    }
                }
            }
        }, { passive: true });

        document.addEventListener("touchend", () => {
            isTouchPainting = false;
        });
    }

    function initSavedCalendars(config) {
        const rawPresets = config.presets || window.CLIENT_SCHEDULE_PRESETS || [];
        let defaultCalendars = [];

        if (rawPresets && rawPresets.length > 0) {
            defaultCalendars = rawPresets.map((preset, idx) => ({
                id: preset.id || ("preset_" + idx),
                name: preset.name || preset.title || `Calendario ${idx + 1}`,
                data: typeof preset.generator === 'function' ? preset.generator() : (preset.data || {}),
                categories: preset.categories ? preset.categories.map(normalizeCategory) : JSON.parse(JSON.stringify(defaultScheduleCategories)),
                updatedAt: new Date().toISOString()
            }));
        } else {
            defaultCalendars = [
                {
                    id: "semana_1",
                    name: "Mi Calendario Semanal",
                    data: generateInitialSchedule(config.defaultScheduleGenerator),
                    categories: JSON.parse(JSON.stringify(defaultScheduleCategories)),
                    updatedAt: new Date().toISOString()
                }
            ];
        }

        // Intentar leer de localStorage v3
        const saved = localStorage.getItem(`${scheduleStoragePrefix}_saved_calendars_v3`);
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    savedCalendars = parsed
                        .filter(c => c.id !== "foco_alto" && c.id !== "descanso_suave")
                        .map(c => {
                            let cats = (c.categories && c.categories.length > 0) 
                                ? c.categories.map(normalizeCategory)
                                : JSON.parse(JSON.stringify(defaultScheduleCategories));
                        
                        cats = cats.map(cat => {
                            if (cat.id === "cat-yoga" || (cat.name && (cat.name.includes("Yoga Suave") || cat.name.includes("Piloto Online") || cat.name.includes("Yoga Online")))) {
                                return {
                                    id: "cat-habitarte-clases",
                                    name: "🌿 Habitarte • Ejercer (Clases en Vivo)",
                                    label: "🌿 Habitarte • Ejercer (Clases en Vivo)",
                                    nombre: "🌿 Habitarte • Ejercer (Clases en Vivo)",
                                    tag: "HAB-EJERCER",
                                    color: "#10b981",
                                    isSystem: cat.isSystem || false
                                };
                            }
                            if (cat.id === "cat-habitarte-clases") {
                                return {
                                    ...cat,
                                    name: "🌿 Habitarte • Ejercer (Clases en Vivo)",
                                    label: "🌿 Habitarte • Ejercer (Clases en Vivo)",
                                    nombre: "🌿 Habitarte • Ejercer (Clases en Vivo)",
                                    tag: "HAB-EJERCER",
                                    color: "#10b981"
                                };
                            }
                            if (cat.id === "cat-habitarte-desarrollo") {
                                return {
                                    ...cat,
                                    name: "📐 Habitarte • Desarrollar (Estructura, Copys & Plan)",
                                    label: "📐 Habitarte • Desarrollar (Estructura, Copys & Plan)",
                                    nombre: "📐 Habitarte • Desarrollar (Estructura, Copys & Plan)",
                                    tag: "HAB-DESARROLLO",
                                    color: "#059669"
                                };
                            }
                            if (cat.name === "Categoría") {
                                const defMatch = defaultScheduleCategories.find(dc => dc.id === cat.id);
                                if (defMatch) return { ...cat, name: defMatch.name, label: defMatch.name, nombre: defMatch.name };
                            }
                            return cat;
                        });

                        // Asegurar que si existe cat-habitarte-clases, también esté cat-habitarte-desarrollo
                        if (cats.some(c => c.id === "cat-habitarte-clases") && !cats.some(c => c.id === "cat-habitarte-desarrollo")) {
                            const defDesarrollo = defaultScheduleCategories.find(dc => dc.id === "cat-habitarte-desarrollo");
                            if (defDesarrollo) {
                                cats.splice(cats.findIndex(c => c.id === "cat-habitarte-clases") + 1, 0, { ...defDesarrollo });
                            }
                        }

                        // Migrar celdas que apunten a cat-yoga en la grilla
                        if (c.data) {
                            for (const k in c.data) {
                                if (c.data[k] === "cat-yoga") {
                                    c.data[k] = "cat-habitarte-clases";
                                }
                            }
                        }

                        return {
                            ...c,
                            categories: cats
                        };
                    });
                    defaultCalendars.forEach(dc => {
                        const existingIdx = savedCalendars.findIndex(c => c.id === dc.id);
                        if (existingIdx === -1) {
                            savedCalendars.push(dc);
                        } else if (dc.data && Object.keys(dc.data).length > 0 && (!savedCalendars[existingIdx].data || Object.keys(savedCalendars[existingIdx].data).length === 0)) {
                            savedCalendars[existingIdx].data = dc.data;
                            savedCalendars[existingIdx].name = dc.name;
                        }
                    });

                    // Persistir la versión limpia inmediatamente
                    try {
                        localStorage.setItem(`${scheduleStoragePrefix}_saved_calendars_v3`, JSON.stringify(savedCalendars));
                    } catch(e) {}
                } else {
                    savedCalendars = defaultCalendars;
                }
            } catch(e) {
                console.error("Error al parsear calendarios guardados:", e);
                savedCalendars = defaultCalendars;
            }
        } else {
            // Migración limpia desde v2 si existía
            const oldDataStr = localStorage.getItem(`${scheduleStoragePrefix}_data_v2`);
            const oldCatsStr = localStorage.getItem(`${scheduleStoragePrefix}_categories_v2`);
            let oldData = null;
            let oldCats = null;
            if (oldDataStr) {
                try { oldData = JSON.parse(oldDataStr); } catch(e) {}
            }
            if (oldCatsStr) {
                try { oldCats = JSON.parse(oldCatsStr); } catch(e) {}
            }

            if (oldData && Object.keys(oldData).length > 0) {
                let healedCats = (oldCats && oldCats.length > 0)
                    ? oldCats.map(normalizeCategory)
                    : JSON.parse(JSON.stringify(defaultScheduleCategories));
                
                healedCats = healedCats.map(cat => {
                    if (cat.name === "Categoría") {
                        const defMatch = defaultScheduleCategories.find(dc => dc.id === cat.id);
                        if (defMatch) return { ...cat, name: defMatch.name, label: defMatch.name, nombre: defMatch.name };
                    }
                    return cat;
                });

                defaultCalendars[0].data = oldData;
                defaultCalendars[0].categories = healedCats;
            }

            savedCalendars = defaultCalendars;
        }

        // Activar calendario guardado o primer preset
        const savedActiveId = localStorage.getItem(`${scheduleStoragePrefix}_active_calendar_id_v3`);
        if (savedActiveId && savedCalendars.find(c => c.id === savedActiveId)) {
            activeCalendarId = savedActiveId;
        } else {
            activeCalendarId = savedCalendars[0]?.id || "semana_1";
        }

        // Si el calendario activo actual no tiene horas asignadas y existe otro con datos (ej. Semana Base v1), activarlo
        const currentActive = savedCalendars.find(c => c.id === activeCalendarId);
        const currentHasData = currentActive && currentActive.data && Object.values(currentActive.data).some(v => v && v !== "libre" && v !== "blanco" && v !== "vacio");
        if (!currentHasData) {
            const populatedPreset = savedCalendars.find(c => c.data && Object.values(c.data).some(v => v && v !== "libre" && v !== "blanco" && v !== "vacio"));
            if (populatedPreset) {
                activeCalendarId = populatedPreset.id;
            }
        }

        const activeCal = savedCalendars.find(c => c.id === activeCalendarId) || savedCalendars[0];
        if (activeCal) {
            scheduleData = activeCal.data || {};
            scheduleCategories = activeCal.categories && activeCal.categories.length > 0 
                ? activeCal.categories 
                : JSON.parse(JSON.stringify(defaultScheduleCategories));
        }

        saveAllCalendarsToStorage(false);
    }

    function saveAllCalendarsToStorage(triggerRerender = true) {
        const activeCal = savedCalendars.find(c => c.id === activeCalendarId);
        if (activeCal) {
            activeCal.data = JSON.parse(JSON.stringify(scheduleData));
            activeCal.categories = JSON.parse(JSON.stringify(scheduleCategories));
            activeCal.updatedAt = new Date().toISOString();
        }

        localStorage.setItem(`${scheduleStoragePrefix}_saved_calendars_v3`, JSON.stringify(savedCalendars));
        localStorage.setItem(`${scheduleStoragePrefix}_active_calendar_id_v3`, activeCalendarId);
        // Sincronizar copias retroactivas
        localStorage.setItem(`${scheduleStoragePrefix}_data_v2`, JSON.stringify(scheduleData));
        localStorage.setItem(`${scheduleStoragePrefix}_categories_v2`, JSON.stringify(scheduleCategories));

        if (triggerRerender) {
            renderCalendarDropdown();
            renderScheduleStatistics();
        }
    }

    function switchScheduleCalendar(calId) {
        if (!calId) return;
        
        // Guardar el estado actual antes de cambiar
        const currentCal = savedCalendars.find(c => c.id === activeCalendarId);
        if (currentCal) {
            currentCal.data = JSON.parse(JSON.stringify(scheduleData));
            currentCal.categories = JSON.parse(JSON.stringify(scheduleCategories));
            currentCal.updatedAt = new Date().toISOString();
        }

        const nextCal = savedCalendars.find(c => c.id === calId);
        if (!nextCal) return;

        activeCalendarId = calId;
        scheduleData = nextCal.data || {};
        if (nextCal.categories && nextCal.categories.length > 0) {
            scheduleCategories = nextCal.categories.map(normalizeCategory);
        } else {
            scheduleCategories = JSON.parse(JSON.stringify(defaultScheduleCategories));
        }

        if (!scheduleCategories.find(c => c.id === activeScheduleBrushId)) {
            activeScheduleBrushId = scheduleCategories[0]?.id || "libre";
        }

        saveAllCalendarsToStorage(false);
        renderCalendarDropdown();
        renderScheduleBrushChips();
        renderScheduleGrid();
        renderScheduleStatistics();
        populateScheduleRangeModal();

        showScheduleToast(`📅 Calendario activo: ${nextCal.name}`);
    }

    function handleCalendarSelectChange(calId) {
        switchScheduleCalendar(calId);
    }

    function openSaveAsNewCalendarModal() {
        const currentCal = savedCalendars.find(c => c.id === activeCalendarId);
        const defaultName = currentCal ? `${currentCal.name} (Versión ${savedCalendars.length + 1})` : `Mi Calendario ${savedCalendars.length + 1}`;
        const name = prompt("Nombre para este nuevo calendario / versión semanal:", defaultName);
        if (name && name.trim()) {
            const newId = "cal_" + Date.now();
            const newCal = {
                id: newId,
                name: name.trim(),
                data: JSON.parse(JSON.stringify(scheduleData)),
                categories: JSON.parse(JSON.stringify(scheduleCategories)),
                updatedAt: new Date().toISOString()
            };
            savedCalendars.push(newCal);
            activeCalendarId = newId;
            saveAllCalendarsToStorage(true);
            renderCalendarDropdown();
            showScheduleToast(`✨ Versión "${name.trim()}" guardada exitosamente.`);
        }
    }

    function openRenameCalendarModal() {
        const activeCal = savedCalendars.find(c => c.id === activeCalendarId);
        if (!activeCal) return;
        const newName = prompt("Nuevo nombre para este calendario:", activeCal.name);
        if (newName && newName.trim() && newName.trim() !== activeCal.name) {
            activeCal.name = newName.trim();
            saveAllCalendarsToStorage(true);
            renderCalendarDropdown();
            showScheduleToast(`✏️ Renombrado a: "${activeCal.name}".`);
        }
    }

    function deleteActiveCalendar() {
        if (savedCalendars.length <= 1) {
            alert("Debes mantener al menos un calendario guardado.");
            return;
        }
        const activeCal = savedCalendars.find(c => c.id === activeCalendarId);
        if (!activeCal) return;

        if (confirm(`¿Estás seguro de eliminar el calendario "${activeCal.name}"?`)) {
            savedCalendars = savedCalendars.filter(c => c.id !== activeCalendarId);
            activeCalendarId = savedCalendars[0].id;
            const newActive = savedCalendars[0];
            scheduleData = newActive.data || {};
            scheduleCategories = newActive.categories || JSON.parse(JSON.stringify(defaultScheduleCategories));
            
            saveAllCalendarsToStorage(false);
            renderCalendarDropdown();
            renderScheduleBrushChips();
            renderScheduleGrid();
            renderScheduleStatistics();
            populateScheduleRangeModal();
            showScheduleToast(`🗑️ Calendario eliminado. Se cargó "${newActive.name}".`);
        }
    }

    function renderCalendarDropdown() {
        let select = document.getElementById("schedule-calendar-select");
        
        if (!select) {
            let targetContainer = document.getElementById("schedule-calendar-bar-container");
            if (!targetContainer) {
                const controls = document.querySelector(".schedule-controls");
                if (controls && controls.parentElement) {
                    targetContainer = document.createElement("div");
                    targetContainer.id = "schedule-calendar-bar-container";
                    targetContainer.className = "schedule-calendar-bar-container";
                    controls.parentElement.insertBefore(targetContainer, controls);
                }
            }
            if (targetContainer) {
                targetContainer.innerHTML = `
                    <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap; flex:1;">
                        <span style="font-size:0.82rem; font-weight:800; color:#fff; display:flex; align-items:center; gap:6px;">
                            <i class="fa-solid fa-calendar-days" style="color:var(--primary, #10b981);"></i> Mis Calendarios:
                        </span>
                        <select id="schedule-calendar-select" class="schedule-calendar-select" onchange="handleCalendarSelectChange(this.value)">
                        </select>
                    </div>
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <button type="button" class="btn-schedule-action" onclick="openSaveAsNewCalendarModal()" style="background:rgba(16,185,129,0.12); color:#10b981; border:1px solid rgba(16,185,129,0.35); font-weight:700;">
                            <i class="fa-solid fa-folder-plus"></i> + Guardar Semana Actual
                        </button>
                        <button type="button" class="btn-schedule-action" id="btn-merge-calendar" onclick="openMergeCalendarsModal()" style="background:rgba(168,85,247,0.12); color:#c084fc; border:1px solid rgba(168,85,247,0.35); font-weight:700;">
                            <i class="fa-solid fa-layer-group"></i> Solapar / Fusionar
                        </button>
                        <button type="button" class="btn-schedule-action" onclick="openRenameCalendarModal()" style="color:#ccc;">
                            <i class="fa-solid fa-pen"></i> Renombrar
                        </button>
                        <button type="button" class="btn-schedule-action" id="btn-delete-active-calendar" onclick="deleteActiveCalendar()" style="color:#f87171; background:rgba(239,68,68,0.1); border:1px solid rgba(239,68,68,0.3);">
                            <i class="fa-solid fa-trash-can"></i> Eliminar
                        </button>
                    </div>
                `;
                select = document.getElementById("schedule-calendar-select");
            }
        }

        if (!select) return;

        select.innerHTML = savedCalendars.map(cal => `
            <option value="${cal.id}" ${cal.id === activeCalendarId ? 'selected' : ''}>
                ${cal.name}
            </option>
        `).join("");

        const delBtn = document.getElementById("btn-delete-active-calendar");
        if (delBtn) {
            delBtn.style.display = savedCalendars.length > 1 ? "inline-flex" : "none";
        }

        const mergeBtn = document.getElementById("btn-merge-calendar");
        if (mergeBtn) {
            mergeBtn.style.display = savedCalendars.length > 1 ? "inline-flex" : "none";
        }
    }

    function openMergeCalendarsModal() {
        if (savedCalendars.length <= 1) {
            alert("Para solapar o fusionar semanas, primero guarda al menos 2 calendarios (por ejemplo: 'Semana Trabajo' y 'Semana Casa').\n\nPuedes crear una nueva semana haciendo clic en '+ Guardar Semana Actual'.");
            return;
        }

        let modal = document.getElementById("modal-schedule-merge");
        if (!modal) {
            modal = document.createElement("div");
            modal.id = "modal-schedule-merge";
            modal.className = "modal-overlay";
            modal.innerHTML = `
                <div class="modal-box" style="max-width: 520px; background:#0d0d0d; border:1px solid var(--border); border-radius:12px; padding:1.8rem;">
                    <div class="modal-title" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.8rem;">
                        <span style="font-weight:800; font-size:1.1rem; color:#fff; display:flex; align-items:center; gap:8px;">
                            <i class="fa-solid fa-layer-group" style="color:#c084fc;"></i> Solapar / Fusionar Calendarios
                        </span>
                        <button type="button" class="modal-close-btn" onclick="closeMergeCalendarsModal()" style="background:none; border:none; color:#888; font-size:1.4rem; cursor:pointer;">&times;</button>
                    </div>
                    <p style="font-size:0.82rem; color:#aaa; margin-bottom:1.2rem; line-height:1.4;">
                        Combina dos calendarios en uno solo. Ideal si mapeaste áreas por separado (ej. primero el trabajo dejando espacios en blanco, y luego la casa) y ahora quieres solaparlas.
                    </p>
                    <div style="margin-bottom:1rem;">
                        <label style="display:block; font-size:0.75rem; font-weight:700; color:#ddd; margin-bottom:6px;">
                            Selecciona el calendario a solapar sobre la semana activa actual:
                        </label>
                        <select id="merge-source-calendar-select" class="schedule-calendar-select" style="width:100%; min-width:unset; box-sizing:border-box;">
                        </select>
                    </div>
                    <div style="margin-bottom:1.4rem; background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.08); padding:10px 12px; border-radius:8px;">
                        <label style="display:flex; align-items:flex-start; gap:8px; font-size:0.8rem; color:#eee; cursor:pointer;">
                            <input type="checkbox" id="merge-only-non-empty" checked style="margin-top:3px; accent-color:#c084fc;">
                            <span><strong>Solapamiento Inteligente:</strong> Solo importar horas con bloques asignados (deja intactos los bloques que ya tienes pintados en la semana activa).</span>
                        </label>
                    </div>
                    <div style="display:flex; justify-content:flex-end; gap:8px;">
                        <button type="button" class="btn-schedule-action" onclick="closeMergeCalendarsModal()">Cancelar</button>
                        <button type="button" class="btn-schedule-action" onclick="executeMergeCalendars()" style="background:#a855f7; color:#fff; border-color:#a855f7; font-weight:800;">
                            <i class="fa-solid fa-code-merge"></i> Solapar y Guardar
                        </button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        }

        const select = document.getElementById("merge-source-calendar-select");
        if (select) {
            const others = savedCalendars.filter(c => c.id !== activeCalendarId);
            select.innerHTML = others.map(c => `
                <option value="${c.id}">${c.name}</option>
            `).join("");
        }

        modal.classList.add("active");
    }

    function closeMergeCalendarsModal() {
        const modal = document.getElementById("modal-schedule-merge");
        if (modal) modal.classList.remove("active");
    }

    function executeMergeCalendars() {
        const select = document.getElementById("merge-source-calendar-select");
        if (!select) return;
        const sourceId = select.value;
        const sourceCal = savedCalendars.find(c => c.id === sourceId);
        if (!sourceCal) return;

        const onlyNonEmpty = document.getElementById("merge-only-non-empty")?.checked ?? true;
        const sourceData = sourceCal.data || {};

        if (sourceCal.categories && Array.isArray(sourceCal.categories)) {
            sourceCal.categories.forEach(srcCat => {
                if (!scheduleCategories.some(c => c.id === srcCat.id)) {
                    scheduleCategories.push(normalizeCategory(srcCat));
                }
            });
        }

        let mergedCount = 0;
        for (let d = 0; d < 7; d++) {
            for (let h = 0; h < 24; h++) {
                const key = `${d}-${h}`;
                const srcVal = sourceData[key];
                const isSrcBlank = (!srcVal || srcVal === "libre" || srcVal === "blanco" || srcVal === "vacio");

                if (!isSrcBlank) {
                    const currentVal = scheduleData[key];
                    const isCurrentBlank = (!currentVal || currentVal === "libre" || currentVal === "blanco" || currentVal === "vacio");
                    if (isCurrentBlank || !onlyNonEmpty) {
                        scheduleData[key] = srcVal;
                        mergedCount++;
                    }
                }
            }
        }

        closeMergeCalendarsModal();
        saveAllCalendarsToStorage(true);
        renderScheduleBrushChips();
        renderScheduleGrid();
        renderScheduleStatistics();
        showScheduleToast(`🔀 Solapadas ${mergedCount} horas desde "${sourceCal.name}".`);
    }

    function generateInitialSchedule(customGenerator) {
        if (typeof customGenerator === 'function') {
            return customGenerator();
        }
        const data = {};
        for (let d = 0; d < 7; d++) {
            for (let h = 0; h < 24; h++) {
                data[`${d}-${h}`] = "libre"; // Todo en blanco / libre inicialmente
            }
        }
        return data;
    }

    function saveScheduleData() {
        saveAllCalendarsToStorage(true);
    }

    function manualSaveSchedule() {
        saveAllCalendarsToStorage(true);
        const btn = document.getElementById("btn-manual-save-schedule");
        if (btn) {
            const originalHTML = btn.innerHTML;
            btn.innerHTML = '<i class="fa-solid fa-check"></i> ¡Horario Guardado!';
            btn.style.background = '#10B981';
            btn.style.color = '#FFFFFF';
            btn.style.borderColor = '#10B981';
            setTimeout(() => {
                btn.innerHTML = originalHTML;
                btn.style.background = '';
                btn.style.color = '';
                btn.style.borderColor = '';
            }, 2000);
        }
        showScheduleToast("💾 Horario semanal guardado en tu equipo.");
    }

    function saveScheduleCategories() {
        saveAllCalendarsToStorage(false);
        renderScheduleBrushChips();
        renderScheduleGrid();
        renderMonthlyGrid();
        renderScheduleStatistics();
        populateScheduleRangeModal();
    }

    // =========================================================================
    // VISTA SEMANAL / MENSUAL EDITABLE
    // =========================================================================
    function initMonthlyData(config) {
        monthlyDefaultData = (config && config.monthlyDefault && typeof config.monthlyDefault === "object")
            ? JSON.parse(JSON.stringify(config.monthlyDefault))
            : {};

        const now = new Date();
        monthlyCursorYear = now.getFullYear();
        monthlyCursorMonth = now.getMonth();

        const storageKey = `${scheduleStoragePrefix}_monthly_v1`;
        let saved = null;
        try {
            const raw = localStorage.getItem(storageKey);
            if (raw) saved = JSON.parse(raw);
        } catch (e) {}

        monthlyData = (saved && typeof saved === "object") ? saved : {};
        // Sembrar fechas predeterminadas si aún no existen en el registro del cliente
        let seeded = false;
        Object.keys(monthlyDefaultData).forEach(dateKey => {
            if (!monthlyData[dateKey]) {
                monthlyData[dateKey] = JSON.parse(JSON.stringify(monthlyDefaultData[dateKey]));
                seeded = true;
            }
        });
        if (seeded || !saved) {
            try { localStorage.setItem(storageKey, JSON.stringify(monthlyData)); } catch (e) {}
        }
    }

    function saveMonthlyData() {
        try {
            localStorage.setItem(`${scheduleStoragePrefix}_monthly_v1`, JSON.stringify(monthlyData));
        } catch (e) {}
        renderMonthlyGrid();
        renderScheduleStatistics();
        renderScheduleDashboardKPIs();
    }

    function setMonthlyClickMode(mode) {
        monthlyClickMode = mode === "edit" ? "edit" : "paint";
        renderViewModeSwitcher();
        renderMonthlyGrid();
    }

    function handleMonthlyDayClick(dateKey) {
        if (monthlyClickMode === "edit") {
            openMonthlyDayModal(dateKey);
            return;
        }
        // Modo pintar en el lugar con el pincel activo (conserva nota si existe)
        const brushId = activeScheduleBrushId || "libre";
        const existing = monthlyData[dateKey] || {};
        if (brushId === "libre") {
            if (existing.note) {
                monthlyData[dateKey] = { catId: "libre", note: existing.note };
            } else {
                delete monthlyData[dateKey];
            }
        } else {
            monthlyData[dateKey] = { catId: brushId, note: existing.note || "" };
        }
        saveMonthlyData();
    }

    function renderViewModeSwitcher() {
        let bar = document.getElementById("schedule-view-mode-bar");
        if (!bar) {
            const calBar = document.getElementById("schedule-calendar-bar-container");
            const controls = document.querySelector(".schedule-controls");
            const anchor = calBar || controls;
            if (anchor && anchor.parentElement) {
                bar = document.createElement("div");
                bar.id = "schedule-view-mode-bar";
                bar.className = "no-print";
                bar.style.cssText = "display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:0.85rem; padding:8px 12px; background:rgba(255,255,255,0.03); border:1px solid #262626; border-radius:10px;";
                anchor.parentElement.insertBefore(bar, anchor);
            }
        }
        if (!bar) return;

        const monthlyControls = scheduleViewMode === "monthly" ? `
            <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                <span style="font-size:0.72rem; color:#94a3b8; font-weight:700;">Al hacer clic en un día:</span>
                <button type="button" onclick="setMonthlyClickMode('paint')" style="padding:4px 9px; border-radius:6px; font-size:0.72rem; font-weight:800; cursor:pointer; border:1px solid ${monthlyClickMode === 'paint' ? '#f59e0b' : '#333'}; background:${monthlyClickMode === 'paint' ? 'rgba(245,158,11,0.18)' : '#141414'}; color:${monthlyClickMode === 'paint' ? '#fbbf24' : '#cbd5e1'};">
                    🖌️ Pintar Color (1 clic)
                </button>
                <button type="button" onclick="setMonthlyClickMode('edit')" style="padding:4px 9px; border-radius:6px; font-size:0.72rem; font-weight:800; cursor:pointer; border:1px solid ${monthlyClickMode === 'edit' ? '#ec4899' : '#333'}; background:${monthlyClickMode === 'edit' ? 'rgba(236,72,153,0.18)' : '#141414'}; color:${monthlyClickMode === 'edit' ? '#f472b6' : '#cbd5e1'};">
                    ✏️ Abrir Editor / Nota
                </button>
            </div>
        ` : `
            <span style="font-size:0.74rem; color:#64748b;">
                Elige un pincel abajo y haz clic o arrastra sobre cualquier hora de la semana
            </span>
        `;

        bar.innerHTML = `
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                <span style="font-size:0.75rem; font-weight:800; color:#94a3b8; text-transform:uppercase; margin-right:4px;">Modo de Vista:</span>
                <button type="button" onclick="setScheduleViewMode('weekly')" style="padding:6px 12px; border-radius:7px; font-size:0.78rem; font-weight:800; cursor:pointer; border:1px solid ${scheduleViewMode === 'weekly' ? '#38bdf8' : '#333'}; background:${scheduleViewMode === 'weekly' ? 'rgba(56,189,248,0.18)' : '#141414'}; color:${scheduleViewMode === 'weekly' ? '#38bdf8' : '#cbd5e1'}; display:inline-flex; align-items:center; gap:6px;">
                    <i class="fa-solid fa-calendar-week"></i> Vista Semanal (24H)
                </button>
                <button type="button" onclick="setScheduleViewMode('monthly')" style="padding:6px 12px; border-radius:7px; font-size:0.78rem; font-weight:800; cursor:pointer; border:1px solid ${scheduleViewMode === 'monthly' ? '#10b981' : '#333'}; background:${scheduleViewMode === 'monthly' ? 'rgba(16,185,129,0.18)' : '#141414'}; color:${scheduleViewMode === 'monthly' ? '#10b981' : '#cbd5e1'}; display:inline-flex; align-items:center; gap:6px;">
                    <i class="fa-solid fa-calendar-days"></i> Vista Mensual (Calendario)
                </button>
            </div>
            ${monthlyControls}
        `;
    }

    function setScheduleViewMode(mode) {
        scheduleViewMode = mode === "monthly" ? "monthly" : "weekly";
        renderViewModeSwitcher();
        applyScheduleViewVisibility();
        if (scheduleViewMode === "monthly") {
            renderMonthlyGrid();
        } else {
            renderScheduleGrid();
        }
        renderScheduleStatistics();
        renderScheduleDashboardKPIs();
    }

    function applyScheduleViewVisibility() {
        const weeklyIds = ["schedule-calendar-bar-container", "schedule-day-tabs-container", "schedule-export-container"];
        weeklyIds.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.display = scheduleViewMode === "weekly" ? "" : "none";
        });
        // Mantener la barra de pinceles visible en AMBAS vistas para pintar en el lugar
        const controls = document.querySelector(".schedule-controls");
        if (controls) {
            controls.style.display = "";
            const hint = controls.querySelector(".schedule-brush-label-hint");
            if (hint) {
                hint.textContent = scheduleViewMode === "monthly"
                    ? "Pincel Activo (clic en cualquier día para pintar en el lugar, o ✏️ para editar nota):"
                    : "Pincel Activo (clic o arrastra sobre las horas):";
            }
        }

        const monthlyBox = document.getElementById("schedule-monthly-container");
        if (monthlyBox) monthlyBox.style.display = scheduleViewMode === "monthly" ? "block" : "none";
    }

    function changeScheduleMonth(delta) {
        monthlyCursorMonth += delta;
        if (monthlyCursorMonth < 0) {
            monthlyCursorMonth = 11;
            monthlyCursorYear--;
        } else if (monthlyCursorMonth > 11) {
            monthlyCursorMonth = 0;
            monthlyCursorYear++;
        }
        renderMonthlyGrid();
        renderScheduleStatistics();
        renderScheduleDashboardKPIs();
    }

    function jumpToScheduleMonth(year, monthIdx) {
        monthlyCursorYear = year;
        monthlyCursorMonth = monthIdx;
        renderMonthlyGrid();
        renderScheduleStatistics();
        renderScheduleDashboardKPIs();
    }

    function getWeeklyDayProjection(weekdayIdx) {
        const counts = {};
        let totalHours = 0;
        for (let h = 0; h < 24; h++) {
            const cid = scheduleData[`${weekdayIdx}-${h}`];
            if (!cid || cid === "libre" || cid === "blanco" || cid === "vacio") continue;
            counts[cid] = (counts[cid] || 0) + 1;
            totalHours++;
        }

        const daytimeEntries = Object.entries(counts)
            .filter(([cid]) => cid !== "sueno")
            .sort((a, b) => b[1] - a[1]);

        const fallbackEntries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
        const chosenEntries = daytimeEntries.length > 0 ? daytimeEntries : fallbackEntries;

        const blocks = chosenEntries.slice(0, 3).map(([cid, hrs]) => {
            const catObj = scheduleCategories.find(c => c.id === cid);
            return catObj ? { cat: catObj, hours: hrs } : null;
        }).filter(Boolean);

        const dominantCat = blocks.length > 0 ? blocks[0].cat : null;
        return { dominantCat, blocks, totalHours, counts };
    }

    function resolveMonthlyDayState(dateKey, year, month, day) {
        const weekdayIdx = (new Date(year, month, day).getDay() + 6) % 7;
        const proj = getWeeklyDayProjection(weekdayIdx);
        const override = monthlyData[dateKey] || null;
        const overrideCat = override && override.catId ? scheduleCategories.find(c => c.id === override.catId) : null;
        const overrideNote = override && override.note ? String(override.note).trim() : "";
        const hasOverride = !!(overrideCat || overrideNote);

        const effectiveCat = overrideCat || proj.dominantCat || null;
        return {
            dateKey,
            weekdayIdx,
            proj,
            override,
            overrideCat,
            overrideNote,
            hasOverride,
            cat: effectiveCat
        };
    }

    function renderMonthlyGrid() {
        let container = document.getElementById("schedule-monthly-container");
        if (!container) {
            const weeklyWrap = document.getElementById("schedule-export-container");
            if (weeklyWrap && weeklyWrap.parentElement) {
                container = document.createElement("div");
                container.id = "schedule-monthly-container";
                container.style.display = scheduleViewMode === "monthly" ? "block" : "none";
                weeklyWrap.parentElement.insertBefore(container, weeklyWrap.nextSibling);
            }
        }
        if (!container) return;

        const year = monthlyCursorYear;
        const month = monthlyCursorMonth;
        const firstDay = new Date(year, month, 1);
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        // Lunes = 0 ... Domingo = 6
        const startOffset = (firstDay.getDay() + 6) % 7;

        const today = new Date();
        const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
        const activeCal = savedCalendars.find(c => c.id === activeCalendarId);
        const activeCalName = activeCal ? activeCal.name : "Semana Activa";

        let cellsHtml = "";
        for (let i = 0; i < startOffset; i++) {
            cellsHtml += `<div style="background:rgba(255,255,255,0.015); border:1px solid #1b1b1b; border-radius:8px; min-height:92px; opacity:0.35;"></div>`;
        }

        for (let day = 1; day <= daysInMonth; day++) {
            const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const state = resolveMonthlyDayState(dateKey, year, month, day);
            const cat = state.cat;
            const color = cat ? cat.color : "#334155";
            const isToday = dateKey === todayKey;

            const weeklyChipsHtml = state.proj.blocks.length > 0
                ? `<div style="display:flex; flex-wrap:wrap; gap:3px; margin-top:2px;">
                    ${state.proj.blocks.map(b => `
                        <span style="font-size:0.61rem; font-weight:700; padding:1px 4px; border-radius:4px; background:${b.cat.color}22; color:#e2e8f0; border:1px solid ${b.cat.color}55; white-space:nowrap;">
                            ${b.cat.tag || b.cat.id.slice(0,4).toUpperCase()} ${b.hours}h
                        </span>
                    `).join("")}
                   </div>`
                : "";

            let bodyHtml = "";
            if (state.hasOverride) {
                bodyHtml = `
                    <div style="font-size:0.71rem; line-height:1.28; color:#f8fafc; font-weight:600; word-break:break-word;">
                        ${state.overrideNote ? state.overrideNote.replace(/</g, '&lt;') : (cat ? cat.name : '')}
                    </div>
                    ${weeklyChipsHtml}
                `;
            } else if (state.proj.blocks.length > 0) {
                bodyHtml = `
                    <div style="font-size:0.62rem; color:#94a3b8; font-weight:600;">📅 Del semanal</div>
                    ${weeklyChipsHtml}
                `;
            } else {
                bodyHtml = `<div style="font-size:0.68rem; color:#475569;">+</div>`;
            }

            cellsHtml += `
                <div onclick="handleMonthlyDayClick('${dateKey}')" style="
                    background:${cat ? `${color}${state.hasOverride ? '22' : '12'}` : '#0f0f12'};
                    border:1px solid ${isToday ? '#38bdf8' : (cat ? `${color}66` : '#262626')};
                    border-top:3px solid ${cat ? color : '#262626'};
                    border-radius:8px;
                    min-height:98px;
                    padding:7px 8px;
                    cursor:pointer;
                    display:flex;
                    flex-direction:column;
                    justify-content:space-between;
                    gap:4px;
                    transition:transform 0.12s ease, border-color 0.15s ease;
                " onmouseover="this.style.borderColor='#fff'" onmouseout="this.style.borderColor='${isToday ? '#38bdf8' : (cat ? `${color}66` : '#262626')}'">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:4px;">
                        <span style="font-weight:800; font-size:0.82rem; color:${isToday ? '#38bdf8' : '#fff'};">${day}</span>
                        <div style="display:flex; align-items:center; gap:4px;">
                            ${cat ? `<span style="font-size:0.58rem; font-weight:800; padding:1px 5px; border-radius:4px; background:${color}33; color:#fff; border:1px solid ${color}88;">${cat.tag || 'OK'}</span>` : ''}
                            <button type="button" onclick="event.stopPropagation(); openMonthlyDayModal('${dateKey}')" title="Editar nota del día" style="background:rgba(255,255,255,0.08); border:none; color:#cbd5e1; border-radius:4px; width:20px; height:20px; font-size:0.65rem; cursor:pointer; display:inline-flex; align-items:center; justify-content:center;">✏️</button>
                        </div>
                    </div>
                    <div style="display:flex; flex-direction:column; gap:2px;">
                        ${bodyHtml}
                    </div>
                </div>
            `;
        }

        container.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:0.9rem;">
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                    <button type="button" class="btn-schedule-action" onclick="changeScheduleMonth(-1)" title="Mes anterior">
                        <i class="fa-solid fa-chevron-left"></i>
                    </button>
                    <h4 style="margin:0; font-family:var(--font-display); font-size:1.15rem; font-weight:800; color:#fff; min-width:155px; text-align:center;">
                        ${MONTH_NAMES[month]} ${year}
                    </h4>
                    <button type="button" class="btn-schedule-action" onclick="changeScheduleMonth(1)" title="Mes siguiente">
                        <i class="fa-solid fa-chevron-right"></i>
                    </button>
                    <span style="font-size:0.72rem; color:#94a3b8; background:rgba(56,189,248,0.08); border:1px solid rgba(56,189,248,0.25); padding:3px 9px; border-radius:999px;">
                        🔄 Reflejando semanal: <strong style="color:#7dd3fc;">${activeCalName.replace(/</g, '&lt;')}</strong>
                    </span>
                </div>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    <button type="button" class="btn-schedule-action" onclick="jumpToScheduleMonth(2026, 11)" style="font-size:0.74rem; ${year === 2026 && month === 11 ? 'border-color:#38bdf8; color:#38bdf8;' : ''}">Dic 2026</button>
                    <button type="button" class="btn-schedule-action" onclick="jumpToScheduleMonth(2027, 0)" style="font-size:0.74rem; ${year === 2027 && month === 0 ? 'border-color:#f59e0b; color:#f59e0b;' : ''}">Ene 2027 (Activo)</button>
                    <button type="button" class="btn-schedule-action" onclick="jumpToScheduleMonth(2027, 1)" style="font-size:0.74rem; ${year === 2027 && month === 1 ? 'border-color:#8b5cf6; color:#c4b5fd;' : ''}">Feb 2027 (Descanso)</button>
                </div>
            </div>

            <div style="overflow-x:auto;">
                <div style="min-width:680px;">
                    <div style="display:grid; grid-template-columns:repeat(7, 1fr); gap:6px; margin-bottom:6px; text-align:center;">
                        ${DAY_NAMES.map(d => `<div style="font-size:0.74rem; font-weight:800; color:#94a3b8; text-transform:uppercase; padding:4px 0;">${d.substring(0,3)}</div>`).join("")}
                    </div>
                    <div style="display:grid; grid-template-columns:repeat(7, 1fr); gap:6px;">
                        ${cellsHtml}
                    </div>
                </div>
            </div>
        `;
    }

    let editingMonthlyDateKey = null;

    function openMonthlyDayModal(dateKey) {
        editingMonthlyDateKey = dateKey;
        let modal = document.getElementById("modal-monthly-day-editor");
        if (!modal) {
            modal = document.createElement("div");
            modal.id = "modal-monthly-day-editor";
            modal.className = "modal-overlay";
            modal.innerHTML = `
                <div class="modal-box" style="max-width:460px; width:100%; background:#0d0d0d; border:1px solid var(--border, #262626); border-radius:14px; padding:1.5rem;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.8rem;">
                        <span style="font-weight:800; font-size:1.05rem; color:#fff; display:flex; align-items:center; gap:8px;">
                            <i class="fa-solid fa-calendar-day" style="color:#10b981;"></i>
                            <span id="monthly-modal-date-title">Editar Día</span>
                        </span>
                        <button type="button" onclick="closeMonthlyDayModal()" style="background:none; border:none; color:#888; font-size:1.4rem; cursor:pointer;">&times;</button>
                    </div>
                    <div style="margin-bottom:0.9rem;">
                        <label style="display:block; font-size:0.75rem; font-weight:700; color:#cbd5e1; margin-bottom:5px;">Categoría / Foco Principal:</label>
                        <select id="monthly-day-cat" class="schedule-calendar-select" style="width:100%; box-sizing:border-box;"></select>
                    </div>
                    <div style="margin-bottom:0.9rem;">
                        <label style="display:block; font-size:0.75rem; font-weight:700; color:#cbd5e1; margin-bottom:5px;">Actividad / Nota del Día:</label>
                        <input type="text" id="monthly-day-note" placeholder="Ej: 🏃‍♂️ Deporte + 🪵 Träfmen + 🍳 Cocina juntos" style="width:100%; box-sizing:border-box; background:#18181b; border:1px solid #333; color:#fff; padding:9px 11px; border-radius:8px; font-size:0.84rem; outline:none;">
                        <div style="display:flex; flex-wrap:wrap; gap:5px; margin-top:7px;">
                            <button type="button" class="btn-schedule-action" style="font-size:0.7rem; padding:3px 8px;" onclick="appendMonthlyQuickTag('🏃‍♂️ Deporte')">+ Deporte</button>
                            <button type="button" class="btn-schedule-action" style="font-size:0.7rem; padding:3px 8px;" onclick="appendMonthlyQuickTag('🍳 Cocinar juntos')">+ Cocina</button>
                            <button type="button" class="btn-schedule-action" style="font-size:0.7rem; padding:3px 8px;" onclick="appendMonthlyQuickTag('🪵 Träfmen')">+ Träfmen</button>
                            <button type="button" class="btn-schedule-action" style="font-size:0.7rem; padding:3px 8px;" onclick="appendMonthlyQuickTag('🎨 Taller Chillán')">+ Taller</button>
                            <button type="button" class="btn-schedule-action" style="font-size:0.7rem; padding:3px 8px;" onclick="appendMonthlyQuickTag('🎮 Switch / Cero Celular')">+ Switch</button>
                        </div>
                    </div>
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-top:1.2rem;">
                        <button type="button" class="btn-schedule-action" onclick="clearMonthlyDayEntry()" style="color:#f87171; border-color:rgba(239,68,68,0.3);">🗑️ Limpiar Día</button>
                        <div style="display:flex; gap:8px;">
                            <button type="button" class="btn-schedule-action" onclick="closeMonthlyDayModal()">Cancelar</button>
                            <button type="button" class="btn-schedule-action" onclick="saveMonthlyDayEntry()" style="background:#10b981; color:#000; border-color:#10b981; font-weight:800;">Guardar Día</button>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        }

        const titleEl = document.getElementById("monthly-modal-date-title");
        if (titleEl) titleEl.textContent = `Planificar: ${dateKey}`;

        const catSelect = document.getElementById("monthly-day-cat");
        if (catSelect) {
            catSelect.innerHTML = `<option value="">⚪ Sin categoría</option>` + scheduleCategories
                .filter(c => c.id !== "libre")
                .map(c => `<option value="${c.id}">${c.name}</option>`).join("");
            const existing = monthlyData[dateKey];
            catSelect.value = (existing && existing.catId) ? existing.catId : "";
        }

        const noteInp = document.getElementById("monthly-day-note");
        if (noteInp) {
            const existing = monthlyData[dateKey];
            noteInp.value = (existing && existing.note) ? existing.note : "";
        }

        modal.style.display = "flex";
    }

    function appendMonthlyQuickTag(tagText) {
        const inp = document.getElementById("monthly-day-note");
        if (!inp) return;
        inp.value = inp.value.trim() ? `${inp.value.trim()} + ${tagText}` : tagText;
    }

    function closeMonthlyDayModal() {
        const modal = document.getElementById("modal-monthly-day-editor");
        if (modal) modal.style.display = "none";
        editingMonthlyDateKey = null;
    }

    function saveMonthlyDayEntry() {
        if (!editingMonthlyDateKey) return;
        const catId = document.getElementById("monthly-day-cat")?.value || "";
        const note = document.getElementById("monthly-day-note")?.value.trim() || "";
        if (!catId && !note) {
            delete monthlyData[editingMonthlyDateKey];
        } else {
            monthlyData[editingMonthlyDateKey] = { catId: catId || "libre", note };
        }
        saveMonthlyData();
        closeMonthlyDayModal();
        showScheduleToast("📅 Día mensual actualizado.");
    }

    function clearMonthlyDayEntry() {
        if (!editingMonthlyDateKey) return;
        delete monthlyData[editingMonthlyDateKey];
        saveMonthlyData();
        closeMonthlyDayModal();
        showScheduleToast("🧹 Día limpiado.");
    }

    function renderScheduleBrushChips() {
        const container = document.getElementById("brush-selector-container");
        if (!container) return;

        const isBlankActive = (!activeScheduleBrushId || activeScheduleBrushId === "libre" || activeScheduleBrushId === "blanco" || activeScheduleBrushId === "vacio");

        let chipsHtml = `
            <div class="brush-chip brush-eraser ${isBlankActive ? 'active' : ''}" onclick="selectScheduleBrush('libre')" title="Pincel para dejar celdas en blanco o borrar">
                <span class="chip-dot" style="background-color: #3f3f46; border: 1px solid #71717a;"></span>
                <span>⚪ En Blanco (Borrar)</span>
            </div>
        `;

        chipsHtml += scheduleCategories.map(cat => `
            <div class="brush-chip ${cat.id === activeScheduleBrushId ? 'active' : ''}" onclick="selectScheduleBrush('${cat.id}')">
                <span class="chip-dot" style="background-color: ${cat.color};"></span>
                <span style="font-weight:700;">${cat.name}</span>
            </div>
        `).join("");

        chipsHtml += `
            <button type="button" class="brush-chip" onclick="openCategoryManagerModal()" style="border-style:dashed; border-color:rgba(255,255,255,0.3); background:rgba(255,255,255,0.06); color:#fff; font-weight:700;">
                <i class="fa-solid fa-plus" style="font-size:0.7rem;"></i> Categoría
            </button>
        `;
        container.innerHTML = chipsHtml;
    }

    function selectScheduleBrush(catId) {
        activeScheduleBrushId = catId;
        renderScheduleBrushChips();
    }

    function renderDayTabs() {
        let container = document.getElementById("schedule-day-tabs-container");
        if (!container) {
            const tableWrap = document.querySelector(".schedule-scroll-wrapper");
            if (tableWrap && tableWrap.parentNode) {
                container = document.createElement("div");
                container.id = "schedule-day-tabs-container";
                container.className = "schedule-day-tabs no-print";
                tableWrap.parentNode.insertBefore(container, tableWrap);
            }
        }
        if (!container) return;

        let html = `
            <button class="schedule-day-btn ${activeScheduleDayFilter === 'all' ? 'active' : ''}" onclick="window.setScheduleDayFilter('all')">
                <i class="fa-solid fa-calendar-week"></i> Toda la Semana
            </button>
        `;
        DAY_NAMES.forEach((day, idx) => {
            html += `
                <button class="schedule-day-btn ${activeScheduleDayFilter === idx ? 'active' : ''}" onclick="window.setScheduleDayFilter(${idx})">
                    ${day}
                </button>
            `;
        });
        container.innerHTML = html;
    }

    function setScheduleDayFilter(dayIdx) {
        activeScheduleDayFilter = dayIdx;
        renderDayTabs();
        renderScheduleGrid();
    }

    function renderScheduleGrid() {
        const tbody = document.getElementById("schedule-body");
        if (!tbody) return;

        const table = tbody.closest("table");
        if (table) {
            if (activeScheduleDayFilter !== "all") {
                table.classList.add("single-day-mode");
            } else {
                table.classList.remove("single-day-mode");
            }

            const thead = table.querySelector("thead");
            if (thead) {
                if (activeScheduleDayFilter === "all") {
                    thead.innerHTML = `
                        <tr>
                            <th style="width: 70px;">Hora</th>
                            <th>Lunes</th><th>Martes</th><th>Miércoles</th><th>Jueves</th><th>Viernes</th><th>Sábado</th><th>Domingo</th>
                        </tr>
                    `;
                } else {
                    const dayName = DAY_NAMES[activeScheduleDayFilter];
                    thead.innerHTML = `
                        <tr>
                            <th style="width: 75px;">Hora</th>
                            <th>${dayName} (Vista Móvil 24H)</th>
                        </tr>
                    `;
                }
            }
        }

        let html = "";
        for (let h = 0; h < 24; h++) {
            const hourLabel = `${String(h).padStart(2, '0')}:00`;
            html += `<tr>`;
            html += `<td class="hour-header-col">${hourLabel}</td>`;

            const daysToRender = activeScheduleDayFilter === "all" ? [0, 1, 2, 3, 4, 5, 6] : [activeScheduleDayFilter];

            for (const d of daysToRender) {
                const key = `${d}-${h}`;
                const catId = scheduleData[key] || "libre";
                const isBlank = (!catId || catId === "libre" || catId === "blanco" || catId === "vacio");
                const cat = scheduleCategories.find(c => c.id === catId);

                const displayText = cat ? (activeScheduleDayFilter !== "all" ? `${cat.name} (${cat.tag})` : (cat.tag || cat.name.substring(0, 5))) : "";

                if (isBlank || !cat) {
                    html += `
                        <td id="cell-${key}" 
                            class="schedule-cell cell-empty"
                            onmousedown="handleScheduleMouseDown(${d}, ${h})" 
                            onmouseenter="handleScheduleMouseEnter(${d}, ${h})"
                            ontouchstart="handleScheduleTouchStart(event, ${d}, ${h})">
                            <div class="cell-content-box cell-blank"></div>
                        </td>
                    `;
                } else {
                    html += `
                        <td id="cell-${key}" 
                            class="schedule-cell"
                            onmousedown="handleScheduleMouseDown(${d}, ${h})" 
                            onmouseenter="handleScheduleMouseEnter(${d}, ${h})"
                            ontouchstart="handleScheduleTouchStart(event, ${d}, ${h})"
                            style="background-color: ${cat.color}22;">
                            <div class="cell-content-box" style="background-color: ${cat.color};">
                                ${displayText}
                            </div>
                        </td>
                    `;
                }
            }
            html += `</tr>`;
        }
        tbody.innerHTML = html;
    }

    function handleScheduleMouseDown(d, h) {
        isScheduleMouseDown = true;
        paintScheduleCell(d, h);
    }

    function handleScheduleMouseEnter(d, h) {
        if (isScheduleMouseDown) {
            paintScheduleCell(d, h);
        }
    }

    function handleScheduleTouchStart(e, d, h) {
        isTouchPainting = true;
        paintScheduleCell(d, h);
    }

    function paintScheduleCell(d, h) {
        const key = `${d}-${h}`;
        scheduleData[key] = activeScheduleBrushId;
        const cell = document.getElementById(`cell-${key}`);
        const isBlank = (!activeScheduleBrushId || activeScheduleBrushId === "libre" || activeScheduleBrushId === "blanco" || activeScheduleBrushId === "vacio");
        const cat = scheduleCategories.find(c => c.id === activeScheduleBrushId);

        if (cell) {
            if (isBlank || !cat) {
                cell.className = "schedule-cell cell-empty";
                cell.style.backgroundColor = "transparent";
                cell.innerHTML = `<div class="cell-content-box cell-blank"></div>`;
            } else {
                cell.className = "schedule-cell";
                cell.style.backgroundColor = `${cat.color}22`;
                cell.innerHTML = `<div class="cell-content-box" style="background-color: ${cat.color};">${cat.tag || cat.name.substring(0, 5)}</div>`;
            }
        }
        saveScheduleData();
    }

    function renderScheduleStatistics() {
        const container = document.getElementById("schedule-stats-container");
        if (!container) return;

        if (scheduleViewMode === "monthly") {
            const daysInMonth = new Date(monthlyCursorYear, monthlyCursorMonth + 1, 0).getDate();
            const counts = {};
            scheduleCategories.forEach(c => counts[c.id] = 0);
            let plannedDays = 0;

            for (let day = 1; day <= daysInMonth; day++) {
                const dk = `${monthlyCursorYear}-${String(monthlyCursorMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const st = resolveMonthlyDayState(dk, monthlyCursorYear, monthlyCursorMonth, day);
                if (st.cat && st.cat.id !== "libre" && counts[st.cat.id] !== undefined) {
                    counts[st.cat.id]++;
                    plannedDays++;
                } else if (st.hasOverride) {
                    plannedDays++;
                }
            }

            const unscheduled = Math.max(0, daysInMonth - plannedDays);
            let cardsHtml = `
                <div class="stat-cat-card" style="border-top: 3px solid #52525b;">
                    <div class="cat-title">⚪ Días Sin Asignar (${MONTH_NAMES[monthlyCursorMonth]})</div>
                    <div class="cat-hours">${unscheduled}d <span style="font-size:0.7rem; color:#888; font-weight:normal;">de ${daysInMonth}d</span></div>
                </div>
            `;
            cardsHtml += scheduleCategories.filter(c => c.id !== "libre").map(cat => {
                const dCount = counts[cat.id] || 0;
                return `
                    <div class="stat-cat-card" style="border-top: 3px solid ${cat.color};">
                        <div class="cat-title">${cat.name}</div>
                        <div class="cat-hours">${dCount} ${dCount === 1 ? 'día' : 'días'}</div>
                    </div>
                `;
            }).join("");
            container.innerHTML = cardsHtml;
            return;
        }

        const counts = {};
        scheduleCategories.forEach(c => counts[c.id] = 0);
        let assignedHours = 0;

        for (let d = 0; d < 7; d++) {
            for (let h = 0; h < 24; h++) {
                const key = `${d}-${h}`;
                const catId = scheduleData[key];
                const isBlank = (!catId || catId === "libre" || catId === "blanco" || catId === "vacio");
                if (!isBlank && counts[catId] !== undefined) {
                    counts[catId]++;
                    assignedHours++;
                }
            }
        }

        const freeHours = 168 - assignedHours;
        const freePct = ((freeHours / 168) * 100).toFixed(1);

        let cardsHtml = `
            <div class="stat-cat-card" style="border-top: 3px solid #52525b;">
                <div class="cat-title">⚪ En Blanco / Libre</div>
                <div class="cat-hours">${freeHours}h <span style="font-size:0.7rem; color:#888; font-weight:normal;">(${freePct}%)</span></div>
            </div>
        `;

        cardsHtml += scheduleCategories.map(cat => {
            const hours = counts[cat.id] || 0;
            const pct = ((hours / 168) * 100).toFixed(1);
            return `
                <div class="stat-cat-card" style="border-top: 3px solid ${cat.color};">
                    <div class="cat-title">${cat.name}</div>
                    <div class="cat-hours">${hours}h <span style="font-size:0.7rem; color:#888; font-weight:normal;">(${pct}%)</span></div>
                </div>
            `;
        }).join("");

        container.innerHTML = cardsHtml;
        renderScheduleDashboardKPIs();
    }

    function renderScheduleDashboardKPIs() {
        let host = document.getElementById("schedule-dashboard-kpis");
        if (!host) {
            const viewBar = document.getElementById("schedule-view-mode-bar");
            if (viewBar && viewBar.parentElement) {
                host = document.createElement("div");
                host.id = "schedule-dashboard-kpis";
                host.className = "no-print";
                host.style.marginBottom = "1rem";
                viewBar.parentElement.insertBefore(host, viewBar);
            }
        }
        if (!host) return;

        const activeCal = savedCalendars.find(c => c.id === activeCalendarId);
        let pct = 0;
        let metricMain = "0 / 168h";
        let metricLabel = "Soberanía Semanal (24H)";
        let topCats = [];

        if (scheduleViewMode === "monthly") {
            const daysInMonth = new Date(monthlyCursorYear, monthlyCursorMonth + 1, 0).getDate();
            const counts = {};
            let planned = 0;
            for (let day = 1; day <= daysInMonth; day++) {
                const dk = `${monthlyCursorYear}-${String(monthlyCursorMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const st = resolveMonthlyDayState(dk, monthlyCursorYear, monthlyCursorMonth, day);
                if (st.cat && st.cat.id !== "libre") {
                    counts[st.cat.id] = (counts[st.cat.id] || 0) + 1;
                    planned++;
                } else if (st.hasOverride) {
                    planned++;
                }
            }
            pct = daysInMonth > 0 ? Math.round((planned / daysInMonth) * 100) : 0;
            metricMain = `${planned} / ${daysInMonth} días`;
            metricLabel = `Cobertura ${MONTH_NAMES[monthlyCursorMonth]} ${monthlyCursorYear}`;
            topCats = scheduleCategories
                .filter(c => c.id !== "libre" && (counts[c.id] || 0) > 0)
                .map(c => ({ name: c.name, val: `${counts[c.id]}d`, color: c.color }))
                .sort((a, b) => parseInt(b.val) - parseInt(a.val))
                .slice(0, 3);
        } else {
            const counts = {};
            let assigned = 0;
            for (let d = 0; d < 7; d++) {
                for (let h = 0; h < 24; h++) {
                    const cid = scheduleData[`${d}-${h}`];
                    if (cid && cid !== "libre" && cid !== "blanco" && cid !== "vacio") {
                        counts[cid] = (counts[cid] || 0) + 1;
                        assigned++;
                    }
                }
            }
            pct = Math.round((assigned / 168) * 100);
            metricMain = `${assigned}h / 168h`;
            metricLabel = activeCal ? activeCal.name : "Semana Activa";
            topCats = scheduleCategories
                .filter(c => c.id !== "libre" && (counts[c.id] || 0) > 0)
                .map(c => ({ name: c.name, val: `${counts[c.id]}h`, color: c.color }))
                .sort((a, b) => parseInt(b.val) - parseInt(a.val))
                .slice(0, 3);
        }

        host.innerHTML = `
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:0.75rem;">
                <div style="background:#111; border:1px solid #262626; border-left:3px solid #38bdf8; border-radius:10px; padding:0.85rem 1rem;">
                    <div style="font-size:0.7rem; font-weight:800; color:#38bdf8; text-transform:uppercase;">Dashboard Activo</div>
                    <div style="font-size:0.92rem; font-weight:800; color:#fff; margin:3px 0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${metricLabel}</div>
                    <div style="font-size:0.72rem; color:#94a3b8;">Edición directa en vivo • Auto-guardado</div>
                </div>
                <div style="background:#111; border:1px solid #262626; border-left:3px solid #10b981; border-radius:10px; padding:0.85rem 1rem;">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <span style="font-size:0.7rem; font-weight:800; color:#10b981; text-transform:uppercase;">Bloques Asignados</span>
                        <span style="font-size:0.75rem; font-weight:800; color:#fff;">${pct}%</span>
                    </div>
                    <div style="font-size:1.1rem; font-weight:800; color:#fff; margin:3px 0;">${metricMain}</div>
                    <div style="width:100%; height:5px; background:#222; border-radius:4px; overflow:hidden;">
                        <div style="width:${pct}%; height:100%; background:linear-gradient(90deg, #38bdf8, #10b981);"></div>
                    </div>
                </div>
                <div style="background:#111; border:1px solid #262626; border-left:3px solid #f59e0b; border-radius:10px; padding:0.85rem 1rem;">
                    <div style="font-size:0.7rem; font-weight:800; color:#fbbf24; text-transform:uppercase; margin-bottom:4px;">Top Focos en Tiempo Real</div>
                    ${topCats.length ? topCats.map(tc => `
                        <div style="display:flex; justify-content:space-between; font-size:0.74rem; color:#e2e8f0; margin-bottom:2px;">
                            <span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:155px;"><span style="color:${tc.color};">●</span> ${tc.name}</span>
                            <strong>${tc.val}</strong>
                        </div>
                    `).join("") : `<div style="font-size:0.74rem; color:#64748b;">Pinta tus primeros bloques abajo</div>`}
                </div>
                <div style="background:#111; border:1px solid #262626; border-left:3px solid #8b5cf6; border-radius:10px; padding:0.85rem 1rem; display:flex; flex-direction:column; justify-content:space-between; gap:6px;">
                    <div style="font-size:0.7rem; font-weight:800; color:#c4b5fd; text-transform:uppercase;">Acciones Rápidas 1 Clic</div>
                    <div style="display:flex; flex-wrap:wrap; gap:5px;">
                        <button type="button" onclick="applySchedulePreset('sueno_rutinario')" class="btn-schedule-action" style="font-size:0.7rem; padding:4px 8px;">😴 Sueño 23–07</button>
                        <button type="button" onclick="copyScheduleWhatsApp()" class="btn-schedule-action" style="font-size:0.7rem; padding:4px 8px; border-color:rgba(16,185,129,0.4); color:#6ee7b7;">📋 Copiar Wapp</button>
                    </div>
                </div>
            </div>
        `;
    }

    // Category Manager Modal
    function openCategoryManagerModal() {
        let modal = document.getElementById("modal-category-manager") || document.getElementById("categories-manager-modal");
        if (!modal) {
            modal = document.createElement("div");
            modal.id = "modal-category-manager";
            modal.className = "modal-overlay";
            modal.innerHTML = `
                <div class="modal-box" style="max-width: 520px; width:100%; background:#0d0d0d; border:1px solid var(--border, #262626); border-radius:14px; padding:1.5rem; max-height:90vh; overflow-y:auto;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
                        <span style="font-weight:800; font-size:1.1rem; color:#fff; display:flex; align-items:center; gap:8px;">
                            <i class="fa-solid fa-palette" style="color:#10b981;"></i> Gestionar Categorías & Colores
                        </span>
                        <button type="button" onclick="closeCategoryManagerModal()" style="background:none; border:none; color:#888; font-size:1.4rem; cursor:pointer;">&times;</button>
                    </div>
                    <p style="font-size:0.8rem; color:#aaa; margin-bottom:1.2rem;">
                        Personaliza tus áreas de vida, cambia colores, nombres o crea nuevas categorías de 168h.
                    </p>
                    
                    <div id="category-list-editor" style="display:flex; flex-direction:column; gap:6px; margin-bottom:1.5rem;"></div>

                    <div style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.08); padding:12px; border-radius:10px; margin-bottom:1.5rem;">
                        <span style="display:block; font-size:0.75rem; font-weight:800; color:#10b981; margin-bottom:8px; text-transform:uppercase;">
                            + Crear Nueva Categoría
                        </span>
                        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                            <input type="color" id="new-cat-color" value="#10b981" style="width:36px; height:36px; border:none; border-radius:6px; background:none; cursor:pointer;">
                            <input type="text" id="new-cat-name" placeholder="Ej: Lectura & Estudio" style="flex:1; min-width:140px; background:#18181b; border:1px solid #333; color:#fff; padding:8px 10px; border-radius:6px; font-size:0.82rem;">
                            <input type="text" id="new-cat-tag" placeholder="TAG" maxlength="8" style="width:70px; background:#18181b; border:1px solid #333; color:#fff; padding:8px 10px; border-radius:6px; font-size:0.82rem; text-transform:uppercase;">
                            <button type="button" class="btn-schedule-action" onclick="addNewCategoryFromModal()" style="background:#10b981; color:#000; border-color:#10b981; font-weight:800;">
                                + Agregar
                            </button>
                        </div>
                    </div>

                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                        <button type="button" class="btn-schedule-action" onclick="resetCategoriesDefault()" style="color:#ef4444; border-color:rgba(239,68,68,0.3); font-size:0.75rem;">
                            Restablecer Predeterminadas
                        </button>
                        <button type="button" class="btn-schedule-action" onclick="closeCategoryManagerModal()" style="background:#ffffff; color:#000; font-weight:800;">
                            Listo / Guardar
                        </button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        }

        const editor = document.getElementById("category-list-editor") || document.getElementById("category-manager-list");
        if (editor) {
            editor.innerHTML = scheduleCategories.map((cat, idx) => `
                <div class="category-item-row" id="cat-row-${idx}" style="display:flex; align-items:center; gap:8px; background:#141414; border:1px solid #282828; padding:6px 10px; border-radius:8px;">
                    <div class="color-picker-wrapper" style="background-color: ${cat.color}; width:28px; height:28px; border-radius:50%; overflow:hidden; display:flex; align-items:center; justify-content:center; border:1px solid rgba(255,255,255,0.2);">
                        <input type="color" class="color-picker-input" value="${cat.color}" onchange="updateCatColorValue(${idx}, this.value)" style="opacity:0; width:100%; height:100%; cursor:pointer;">
                    </div>
                    <input type="text" class="category-name-input" value="${cat.name}" id="cat-name-${idx}" oninput="saveSingleCategoryEdit(${idx})" style="flex:2; background:#1e1e1e; border:1px solid #333; color:#fff; padding:6px 8px; border-radius:4px; font-size:0.8rem;">
                    <input type="text" class="category-tag-input" value="${cat.tag || ''}" id="cat-tag-${idx}" maxlength="8" oninput="saveSingleCategoryEdit(${idx})" style="width:70px; background:#1e1e1e; border:1px solid #333; color:#fff; padding:6px 8px; border-radius:4px; font-size:0.8rem; text-transform:uppercase;">
                    ${scheduleCategories.length > 1 ? `<button type="button" class="btn-card-action" onclick="deleteCategoryItem(${idx})" style="color:#f87171; background:rgba(239,68,68,0.1); border:1px solid rgba(239,68,68,0.3); border-radius:6px; padding:4px 8px; cursor:pointer;" title="Eliminar categoría">🗑️</button>` : ''}
                </div>
            `).join("");
        }

        modal.style.display = "flex";
    }

    function closeCategoryManagerModal() {
        saveCategoriesFromModal();
        const modal = document.getElementById("modal-category-manager") || document.getElementById("categories-manager-modal");
        if (modal) modal.style.display = "none";
        renderScheduleBrushChips();
        renderScheduleGrid();
        renderScheduleStatistics();
    }

    function saveSingleCategoryEdit(idx) {
        if (idx < 0 || idx >= scheduleCategories.length) return;
        const nameEl = document.getElementById(`cat-name-${idx}`);
        const tagEl = document.getElementById(`cat-tag-${idx}`);
        if (nameEl && nameEl.value.trim()) scheduleCategories[idx].name = nameEl.value.trim();
        if (tagEl && tagEl.value.trim()) scheduleCategories[idx].tag = tagEl.value.trim().toUpperCase();
        saveScheduleCategories();
    }

    function updateCatColorValue(idx, color) {
        const row = document.getElementById(`cat-row-${idx}`);
        if (row) {
            const wrapper = row.querySelector(".color-picker-wrapper");
            if (wrapper) wrapper.style.backgroundColor = color;
        }
        if (idx >= 0 && idx < scheduleCategories.length) {
            scheduleCategories[idx].color = color;
            saveScheduleCategories();
        }
    }

    function addNewCategoryFromModal() {
        const nameInput = document.getElementById("new-cat-name") || document.getElementById("new-cat-label");
        const tagInput = document.getElementById("new-cat-tag");
        const colorInput = document.getElementById("new-cat-color");
        if (!nameInput || !colorInput) return;

        const name = nameInput.value.trim();
        const tag = tagInput ? tagInput.value.trim().toUpperCase() : "";
        const color = colorInput.value || "#10b981";

        if (!name) { alert("Por favor ingresa un nombre para la categoría."); return; }

        const newId = "cat_" + Date.now();
        scheduleCategories.push({ id: newId, name, tag: tag || name.substring(0, 5).toUpperCase(), color });
        nameInput.value = "";
        if (tagInput) tagInput.value = "";
        saveScheduleCategories();
        openCategoryManagerModal();
    }

    function deleteCategoryItem(idx) {
        if (scheduleCategories.length <= 1) { alert("Debes mantener al menos una categoría."); return; }
        const catToDelete = scheduleCategories[idx];
        if (confirm(`¿Eliminar la categoría "${catToDelete.name}"?`)) {
            scheduleCategories.splice(idx, 1);
            if (activeScheduleBrushId === catToDelete.id) {
                activeScheduleBrushId = scheduleCategories[0].id;
            }
            saveScheduleCategories();
            openCategoryManagerModal();
        }
    }

    function saveCategoriesFromModal() {
        scheduleCategories.forEach((cat, idx) => {
            const nameEl = document.getElementById(`cat-name-${idx}`);
            const tagEl = document.getElementById(`cat-tag-${idx}`);
            if (nameEl && nameEl.value.trim()) cat.name = nameEl.value.trim();
            if (tagEl && tagEl.value.trim()) cat.tag = tagEl.value.trim().toUpperCase();
            const row = document.getElementById(`cat-row-${idx}`);
            if (row) {
                const colorEl = row.querySelector(".color-picker-input");
                if (colorEl) cat.color = colorEl.value;
            }
        });
        saveScheduleCategories();
    }

    function resetCategoriesDefault() {
        if (confirm("¿Restablecer las categorías a los valores predeterminados? Se perderán las personalizadas.")) {
            scheduleCategories = JSON.parse(JSON.stringify(defaultScheduleCategories));
            activeScheduleBrushId = scheduleCategories[0].id;
            saveScheduleCategories();
            openCategoryManagerModal();
            showScheduleToast("Categorías restablecidas con éxito.");
        }
    }

    function resetScheduleToDefault() {
        if (confirm("¿Estás seguro de que deseas restablecer el horario a los valores iniciales?")) {
            initSavedCalendars({ storageKey: scheduleStoragePrefix, defaultCategories: defaultScheduleCategories });
            saveScheduleData();
            renderScheduleGrid();
            showScheduleToast("Horario restablecido a la plantilla base.");
        }
    }

    // Range Fill Modal
    function populateScheduleRangeModal() {
        const catSelect = document.getElementById("range-fill-category") || document.getElementById("range-category-select");
        const startSelect = document.getElementById("range-fill-start") || document.getElementById("range-start-hour");
        const endSelect = document.getElementById("range-fill-end") || document.getElementById("range-end-hour");
        if (!catSelect || !startSelect || !endSelect) return;

        catSelect.innerHTML = scheduleCategories.map(c => `<option value="${c.id}">${c.name}</option>`).join("");
        
        let hoursOptions = "";
        for (let h = 0; h < 24; h++) {
            hoursOptions += `<option value="${h}">${String(h).padStart(2, '0')}:00</option>`;
        }
        startSelect.innerHTML = hoursOptions;
        endSelect.innerHTML = hoursOptions;
        startSelect.value = "8";
        endSelect.value = "15";
    }

    function openRangeFillModal() {
        let modal = document.getElementById("modal-range-fill") || document.getElementById("range-fill-modal");
        if (!modal) {
            modal = document.createElement("div");
            modal.id = "modal-range-fill";
            modal.className = "modal-overlay";
            modal.innerHTML = `
                <div class="modal-box" style="max-width: 480px; width:100%; background:#0d0d0d; border:1px solid var(--border, #262626); border-radius:14px; padding:1.5rem;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
                        <span style="font-weight:800; font-size:1.1rem; color:#fff; display:flex; align-items:center; gap:8px;">
                            <i class="fa-solid fa-bolt" style="color:#38bdf8;"></i> Llenar Rango Horario
                        </span>
                        <button type="button" onclick="closeRangeFillModal()" style="background:none; border:none; color:#888; font-size:1.4rem; cursor:pointer;">&times;</button>
                    </div>
                    <p style="font-size:0.8rem; color:#aaa; margin-bottom:1.2rem;">
                        Pinta un bloque continuo de horas en los días seleccionados con un solo clic.
                    </p>

                    <div style="margin-bottom:1rem;">
                        <label style="display:block; font-size:0.75rem; font-weight:700; color:#ddd; margin-bottom:6px;">Categoría:</label>
                        <select id="range-fill-category" class="schedule-calendar-select" style="width:100%; min-width:unset;"></select>
                    </div>

                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:1.2rem;">
                        <div>
                            <label style="display:block; font-size:0.75rem; font-weight:700; color:#ddd; margin-bottom:6px;">Desde:</label>
                            <select id="range-fill-start" class="schedule-calendar-select" style="width:100%; min-width:unset;"></select>
                        </div>
                        <div>
                            <label style="display:block; font-size:0.75rem; font-weight:700; color:#ddd; margin-bottom:6px;">Hasta:</label>
                            <select id="range-fill-end" class="schedule-calendar-select" style="width:100%; min-width:unset;"></select>
                        </div>
                    </div>

                    <div style="margin-bottom:1.4rem;">
                        <label style="display:block; font-size:0.75rem; font-weight:700; color:#ddd; margin-bottom:8px;">Días a aplicar:</label>
                        <div style="display:flex; gap:6px; flex-wrap:wrap;">
                            ${["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d, i) => `
                                <label style="display:flex; align-items:center; gap:4px; font-size:0.75rem; background:rgba(255,255,255,0.04); border:1px solid #333; padding:5px 8px; border-radius:6px; cursor:pointer;">
                                    <input type="checkbox" name="range-day" value="${i}" ${i < 5 ? 'checked' : ''} style="accent-color:#10b981;">
                                    <span>${d}</span>
                                </label>
                            `).join("")}
                        </div>
                    </div>

                    <div style="display:flex; justify-content:flex-end; gap:8px;">
                        <button type="button" class="btn-schedule-action" onclick="closeRangeFillModal()">Cancelar</button>
                        <button type="button" class="btn-schedule-action" onclick="applyRangeFill()" style="background:#10b981; color:#000; border-color:#10b981; font-weight:800;">
                            Aplicar Relleno
                        </button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        }

        populateScheduleRangeModal();
        modal.style.display = "flex";
    }

    function closeRangeFillModal() {
        const modal = document.getElementById("modal-range-fill") || document.getElementById("range-fill-modal");
        if (modal) modal.style.display = "none";
    }

    function applyRangeFill() {
        const catSelect = document.getElementById("range-fill-category") || document.getElementById("range-category-select");
        const startSelect = document.getElementById("range-fill-start") || document.getElementById("range-start-hour");
        const endSelect = document.getElementById("range-fill-end") || document.getElementById("range-end-hour");
        if (!catSelect || !startSelect || !endSelect) return;

        const catId = catSelect.value;
        const startH = parseInt(startSelect.value);
        const endH = parseInt(endSelect.value);

        const selectedDays = [];
        document.querySelectorAll("input[name='range-day']:checked, input[id^='range-day-']:checked").forEach(cb => {
            let val = parseInt(cb.value);
            if (isNaN(val) && cb.id && cb.id.startsWith("range-day-")) {
                val = parseInt(cb.id.replace("range-day-", ""));
            }
            if (!isNaN(val) && !selectedDays.includes(val)) {
                selectedDays.push(val);
            }
        });

        if (selectedDays.length === 0) { alert("Selecciona al menos un día."); return; }

        const minH = Math.min(startH, endH);
        const maxH = Math.max(startH, endH);

        selectedDays.forEach(d => {
            for (let h = minH; h <= maxH; h++) {
                scheduleData[`${d}-${h}`] = catId;
            }
        });

        saveScheduleData();
        renderScheduleGrid();
        closeRangeFillModal();
        showScheduleToast("Relleno aplicado correctamente.");
    }

    function exportSchedulePNG(clientName) {
        const target = scheduleViewMode === "monthly"
            ? document.getElementById("schedule-monthly-container")
            : (document.getElementById("schedule-export-container") || document.getElementById("schedule-table"));
        if (!target) return;
        if (typeof html2canvas === 'undefined') {
            alert("html2canvas no está disponible.");
            return;
        }
        html2canvas(target, { backgroundColor: "#080808", scale: 2 }).then(canvas => {
            const link = document.createElement("a");
            const activeCal = savedCalendars.find(c => c.id === activeCalendarId);
            const calTitle = activeCal ? activeCal.name.replace(/[^a-zA-Z0-9_-]/g, '_') : 'Horario';
            const nameClean = (clientName || window.CLIENT_CONFIG?.clientName || "Cliente").replace(/\s+/g, '_');
            link.download = `Horario_${nameClean}_${calTitle}_Administracion_Humana.png`;
            link.href = canvas.toDataURL("image/png");
            link.click();
        });
    }

    function showScheduleToast(msg) {
        if (typeof showToast === 'function') {
            showToast(msg);
            return;
        }
        let toast = document.getElementById("schedule-toast");
        if (!toast) {
            toast = document.createElement("div");
            toast.id = "schedule-toast";
            toast.style.cssText = "position:fixed; bottom:24px; right:24px; background:#181818; border:1px solid #38bdf8; color:#fff; padding:10px 18px; border-radius:8px; font-size:0.85rem; font-weight:700; z-index:99999; box-shadow:0 8px 30px rgba(0,0,0,0.8); display:flex; align-items:center; gap:8px; transition:opacity 0.3s ease;";
            document.body.appendChild(toast);
        }
        toast.innerHTML = `<i class="fa-solid fa-circle-check" style="color:#38bdf8;"></i> ${msg}`;
        toast.style.display = "flex";
        toast.style.opacity = "1";
        setTimeout(() => {
            toast.style.opacity = "0";
            setTimeout(() => { toast.style.display = "none"; }, 300);
        }, 2800);
    }

    function applySchedulePreset(type) {
        const catSueno = scheduleCategories.find(c => c.id.includes("sueno") || c.name.toLowerCase().includes("sueño")) || scheduleCategories[2] || scheduleCategories[0];
        const catTrabajo = scheduleCategories.find(c => c.id.includes("trab") || c.name.toLowerCase().includes("trabajo") || c.name.toLowerCase().includes("foco")) || scheduleCategories[0];
        const catDescanso = scheduleCategories.find(c => c.id.includes("descanso") || c.name.toLowerCase().includes("ocio") || c.name.toLowerCase().includes("libre")) || scheduleCategories[1] || scheduleCategories[0];

        if (type === "sueno_rutinario") {
            for (let d = 0; d < 7; d++) {
                [23, 0, 1, 2, 3, 4, 5, 6, 7].forEach(h => {
                    scheduleData[`${d}-${h}`] = catSueno.id;
                });
            }
            saveScheduleData();
            showScheduleToast("😴 ¡Bloque de Sueño 23:00 - 07:00 aplicado a toda la semana!");
        } else if (type === "oficina_estandar") {
            for (let d = 0; d < 5; d++) {
                for (let h = 9; h <= 18; h++) {
                    if (h === 13 || h === 14) {
                        scheduleData[`${d}-${h}`] = catDescanso.id;
                    } else {
                        scheduleData[`${d}-${h}`] = catTrabajo.id;
                    }
                }
            }
            saveScheduleData();
            showScheduleToast("💼 ¡Jornada Laboral 09:00 - 18:00 (con almuerzo) aplicada!");
        } else if (type === "limpiar_todo") {
            if (confirm("¿Estás seguro de que deseas limpiar todo el horario de esta semana a blanco?")) {
                scheduleData = {};
                saveScheduleData();
                showScheduleToast("🧹 Horario restablecido a blanco.");
            }
        }
    }

    function copyScheduleWhatsApp() {
        const counts = {};
        scheduleCategories.forEach(c => counts[c.id] = 0);
        let assignedHours = 0;

        for (let d = 0; d < 7; d++) {
            for (let h = 0; h < 24; h++) {
                const key = `${d}-${h}`;
                const catId = scheduleData[key];
                const isBlank = (!catId || catId === "libre" || catId === "blanco" || catId === "vacio");
                if (!isBlank && counts[catId] !== undefined) {
                    counts[catId]++;
                    assignedHours++;
                }
            }
        }
        const freeHours = 168 - assignedHours;
        const activeCal = savedCalendars.find(c => c.id === activeCalendarId);
        const calName = activeCal ? activeCal.name : "Semana Base";

        let text = `⏰ *AUDITORÍA Y MAPEO HORARIO 168H* 🗓️\n`;
        text += `👤 *Semana:* ${calName}\n`;
        text += `✨ *Metodología:* AICC • Administración Humana\n\n`;
        text += `📊 *Desglose de Horas Semanales (Total 168h):*\n`;

        scheduleCategories.forEach(cat => {
            const h = counts[cat.id] || 0;
            if (h > 0) {
                const pct = ((h / 168) * 100).toFixed(1);
                text += `• ${cat.name}: *${h}h* (${pct}%)\n`;
            }
        });

        text += `• ⚪ Espacio Libre / No Asignado: *${freeHours}h* (${((freeHours / 168) * 100).toFixed(1)}%)\n\n`;
        text += `🎯 *Total Asignado:* ${assignedHours}h de 168h (${((assignedHours / 168) * 100).toFixed(1)}% de soberanía operativa)\n`;
        text += `🚀 *Administración Humana • Diego González Yáñez*`;

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(() => {
                showScheduleToast("📋 ¡Resumen 168H copiado para enviar por WhatsApp!");
            }).catch(() => {
                prompt("Copia tu resumen 168H:", text);
            });
        } else {
            prompt("Copia tu resumen 168H:", text);
        }
    }

    // EXPORTAR AL OBJETO GLOBAL WINDOW
    window.initScheduleEngine = initScheduleEngine;
    window.handleCalendarSelectChange = handleCalendarSelectChange;
    window.switchScheduleCalendar = switchScheduleCalendar;
    window.openSaveAsNewCalendarModal = openSaveAsNewCalendarModal;
    window.openRenameCalendarModal = openRenameCalendarModal;
    window.deleteActiveCalendar = deleteActiveCalendar;
    window.openMergeCalendarsModal = openMergeCalendarsModal;
    window.closeMergeCalendarsModal = closeMergeCalendarsModal;
    window.executeMergeCalendars = executeMergeCalendars;
    window.renderCalendarDropdown = renderCalendarDropdown;
    window.manualSaveSchedule = manualSaveSchedule;
    window.saveScheduleData = saveScheduleData;
    window.saveScheduleCategories = saveScheduleCategories;
    window.selectScheduleBrush = selectScheduleBrush;
    window.renderScheduleBrushChips = renderScheduleBrushChips;
    window.renderDayTabs = renderDayTabs;
    window.setScheduleDayFilter = setScheduleDayFilter;
    window.renderScheduleGrid = renderScheduleGrid;
    window.handleScheduleMouseDown = handleScheduleMouseDown;
    window.handleScheduleMouseEnter = handleScheduleMouseEnter;
    window.handleScheduleTouchStart = handleScheduleTouchStart;
    window.paintScheduleCell = paintScheduleCell;
    window.renderScheduleStatistics = renderScheduleStatistics;
    window.openCategoryManagerModal = openCategoryManagerModal;
    window.closeCategoryManagerModal = closeCategoryManagerModal;
    window.saveSingleCategoryEdit = saveSingleCategoryEdit;
    window.updateCatColorValue = updateCatColorValue;
    window.addNewCategoryFromModal = addNewCategoryFromModal;
    window.deleteCategoryItem = deleteCategoryItem;
    window.saveCategoriesFromModal = saveCategoriesFromModal;
    window.resetCategoriesDefault = resetCategoriesDefault;
    window.resetScheduleToDefault = resetScheduleToDefault;
    window.populateScheduleRangeModal = populateScheduleRangeModal;
    window.openRangeFillModal = openRangeFillModal;
    window.closeRangeFillModal = closeRangeFillModal;
    window.applyRangeFill = applyRangeFill;
    window.applySchedulePreset = applySchedulePreset;
    window.copyScheduleWhatsApp = copyScheduleWhatsApp;
    window.setScheduleViewMode = setScheduleViewMode;
    window.setMonthlyClickMode = setMonthlyClickMode;
    window.handleMonthlyDayClick = handleMonthlyDayClick;
    window.renderScheduleDashboardKPIs = renderScheduleDashboardKPIs;
    window.changeScheduleMonth = changeScheduleMonth;
    window.jumpToScheduleMonth = jumpToScheduleMonth;
    window.openMonthlyDayModal = openMonthlyDayModal;
    window.closeMonthlyDayModal = closeMonthlyDayModal;
    window.appendMonthlyQuickTag = appendMonthlyQuickTag;
    window.saveMonthlyDayEntry = saveMonthlyDayEntry;
    window.clearMonthlyDayEntry = clearMonthlyDayEntry;
    window.renderMonthlyGrid = renderMonthlyGrid;
    window.exportSchedulePNG = exportSchedulePNG;
    window.showScheduleToast = showScheduleToast;

    // Auto-inicialización inteligente por cliente
    document.addEventListener("DOMContentLoaded", () => {
        const config = window.CLIENT_CONFIG || {};
        const clientId = config.clientId || "client";

        let defaultCategories = [
            { id: "trabajo", name: "💼 Trabajo & Proyectos", color: "#38BDF8", tag: "TRAB" },
            { id: "descanso", name: "🌱 Descanso & Ocio", color: "#10B981", tag: "OCIO" },
            { id: "sueno", name: "😴 Sueño", color: "#6366F1", tag: "SUEÑO" },
            { id: "libre", name: "⚪ Tiempo Libre", color: "#334155", tag: "LIBRE" }
        ];

        if (window.ROCIO_SCHEDULE_CATEGORIES) {
            defaultCategories = Object.keys(window.ROCIO_SCHEDULE_CATEGORIES).map(k => ({
                id: k,
                name: window.ROCIO_SCHEDULE_CATEGORIES[k].label || window.ROCIO_SCHEDULE_CATEGORIES[k].name,
                color: window.ROCIO_SCHEDULE_CATEGORIES[k].color,
                tag: window.ROCIO_SCHEDULE_CATEGORIES[k].tag
            }));
        } else if (window.CLIENT_SCHEDULE_CATEGORIES) {
            defaultCategories = window.CLIENT_SCHEDULE_CATEGORIES;
        }

        initScheduleEngine({
            storageKey: `${clientId}_schedule`,
            defaultCategories: defaultCategories,
            presets: window.CLIENT_SCHEDULE_PRESETS || null
        });
    });
})();
