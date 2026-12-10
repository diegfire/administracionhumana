/**
 * ============================================================================
 * AICC SGP EXPERIENCE CORE (js/sgp-experience.js)
 * ----------------------------------------------------------------------------
 * Estandariza los Planes de Vuelo (SGP) en 3 pilares transversales:
 *  1. Personalización de Color del SGP (Selector libre + presets + localStorage)
 *  2. Centralización de Microaplicaciones en UNA Caja / Pestaña (#tab-microapps)
 *     con Mapa de Módulos AICC y Aportes de Sesión sin redundancias
 *  3. Tutorial Interactivo ("Tour Guiado") en todos los Planes de Vuelo
 * ============================================================================
 */
(function () {
    "use strict";

    if (window.__SGP_EXPERIENCE_LOADED__) return;
    window.__SGP_EXPERIENCE_LOADED__ = true;

    const COLOR_PRESETS = [
        { name: "Esmeralda", hex: "#10b981" },
        { name: "Turquesa", hex: "#14b8a6" },
        { name: "Cielo", hex: "#38bdf8" },
        { name: "Azul Real", hex: "#3b82f6" },
        { name: "Violeta", hex: "#8b5cf6" },
        { name: "Fucsia", hex: "#ec4899" },
        { name: "Coral", hex: "#f43f5e" },
        { name: "Ámbar", hex: "#f59e0b" },
        { name: "Naranja", hex: "#f97316" },
        { name: "Editorial", hex: "#e2e8f0" }
    ];

    // Metadatos canónicos AICC para etiquetar dónde vive cada módulo
    const MODULE_CATALOG_META = {
        diagnostico_estructura: { code: "P1-01", label: "Rueda de la Vida & 168H", box: "Diagnóstico / Microapps" },
        mapeador_24h: { code: "P1-02", label: "Mapeador 24H", box: "Pestaña Mapeador 24H" },
        time_blocking_flexible: { code: "P1-03", label: "Time Blocking", box: "Caja Time Blocking / 24H" },
        gtd_vaciado_mental: { code: "P1-04", label: "GTD Vaciado Mental", box: "Caja GTD" },
        kanban_gtd_wip2: { code: "P1-05", label: "Kanban WIP=2", box: "Caja Kanban WIP=2" },
        matriz_eisenhower: { code: "P1-06", label: "Matriz Eisenhower", box: "Caja Eisenhower" },
        finanzas_503020: { code: "P1-08", label: "GPS Financiero 50/30/20", box: "Caja Finanzas 50/30/20" },
        fondo_reserva_paz: { code: "P1-09", label: "Fondo de Paz", box: "Caja Fondo de Paz" },
        protocolo_paso_cero: { code: "P1-10", label: "Paso Cero (5 Min)", box: "Caja Paso Cero 5m" },
        tecnica_pomodoro_foco: { code: "P1-11", label: "Pomodoro Foco", box: "Caja Paso Cero / Foco" },
        inventario_cero_culpa: { code: "P1-12", label: "Inventario Cero Culpa", box: "Caja Inventario Cero Culpa" },
        foda_came: { code: "P2-01", label: "FODA & Matriz CAME", box: "Caja FODA & CAME" },
        analisis_pestel_macroentorno: { code: "P2-03", label: "Radar PESTEL", box: "Caja Radar PESTEL" },
        oceano_azul_diferencial: { code: "P2-05", label: "Océano Azul", box: "Caja Océano Azul" },
        batching_procesamiento_lotes: { code: "P2-07", label: "Batching por Lotes", box: "Caja Batching por Lotes" },
        principio_pareto_80_20: { code: "P2-18", label: "Pareto 80/20", box: "Caja Pareto / Eisenhower" },
        paquetizacion_servicios_mes: { code: "P2-15", label: "Paquetización Mensual", box: "Caja Finanzas / Oferta" },
        arquetipos_energia: { code: "P1-07", label: "Arquetipos de Energía", box: "Caja Diagnóstico / Energía" },
        triangulacion_roles: { code: "P2-10", label: "Triangulación de Roles", box: "Diagnóstico & Frentes" },
        ventana_johari_puntos_ciegos: { code: "P3-02", label: "Ventana de Johari / Voz", box: "Caja Sacar la Voz / Kit" },
        feedback_sbi_conversaciones: { code: "P3-01", label: "Feedback SBI", box: "Kit / Acuerdos" },
        kaizen_mejora_continua: { code: "P2-17", label: "Kaizen 15 min", box: "Caja Paso Cero / Hábitos" },
        metodologia_5s: { code: "P2-08", label: "Metodología 5S", box: "Caja Kanban / Orden" }
    };

    // Especificación de centralización para los SGP custom que tenían pestañas dispersas
    const CLIENT_CENTRALIZE_SPEC = {
        rocio: {
            panes: [
                { id: "tab-kanban", label: "Kanban WIP=2", icon: "fa-solid fa-table-columns", code: "P1-05" },
                { id: "tab-batching", label: "Batching por Lotes", icon: "fa-solid fa-layer-group", code: "P2-07" },
                { id: "tab-finanzas", label: "Finanzas 50/30/20", icon: "fa-solid fa-wallet", code: "P1-08" },
                { id: "tab-foda", label: "FODA & CAME", icon: "fa-solid fa-chart-pie", code: "P2-01" },
                { id: "tab-pestel", label: "Radar PESTEL", icon: "fa-solid fa-earth-americas", code: "P2-03" },
                { id: "tab-oceano-azul", label: "Océano Azul", icon: "fa-solid fa-water", code: "P2-05" },
                { id: "tab-guiones-wsp", label: "Guiones WhatsApp", icon: "fa-brands fa-whatsapp", code: "P3-01" },
                { id: "tab-ia-chatgpt", label: "IA & ChatGPT", icon: "fa-solid fa-wand-magic-sparkles", code: "IA" },
                { id: "tab-antigravity-tips", label: "Tips Antigravity", icon: "fa-solid fa-lightbulb", code: "TIPS" }
            ]
        },
        antonia: {
            panes: [
                { id: "tab-kanban", label: "Kanban WIP=2", icon: "fa-solid fa-table-columns", code: "P1-05" },
                { id: "tab-batching", label: "Batching por Lotes", icon: "fa-solid fa-layer-group", code: "P2-07" },
                { id: "tab-zumba-coreo", label: "Zumba & Coreos", icon: "fa-solid fa-music", code: "COREOS" },
                { id: "tab-ia-chatgpt", label: "Activador IA", icon: "fa-solid fa-wand-magic-sparkles", code: "IA" },
                { id: "tab-antigravity-tips", label: "Tips Antigravity", icon: "fa-solid fa-lightbulb", code: "TIPS" }
            ]
        },
        alejandra: {
            panes: [
                { id: "tab-kanban", label: "Kanban WIP=2", icon: "fa-solid fa-table-columns", code: "P1-05" },
                { id: "tab-batching", label: "Batching por Lotes", icon: "fa-solid fa-layer-group", code: "P2-07" },
                { id: "tab-eisenhower", label: "Matriz Eisenhower", icon: "fa-solid fa-table-cells-large", code: "P1-06" },
                { id: "tab-inventario", label: "Inventario Diario", icon: "fa-solid fa-award", code: "P1-12" },
                { id: "tab-finanzas", label: "Finanzas 50/30/20", icon: "fa-solid fa-wallet", code: "P1-08" }
            ]
        },
        francisca: {
            panes: [
                { id: "tab-eisenhower", label: "Matriz Anti-Colapso", icon: "fa-solid fa-table-cells-large", code: "P1-06" },
                { id: "tab-gtd", label: "GTD Pro (WIP=2)", icon: "fa-solid fa-inbox", code: "P1-04/05" },
                { id: "tab-pomodoro", label: "Pomodoro & Paso Cero", icon: "fa-solid fa-stopwatch-20", code: "P1-10" },
                { id: "tab-finanzas", label: "GPS Finanzas 50/30/20", icon: "fa-solid fa-wallet", code: "P1-08" }
            ]
        },
        matias: {
            mergeIntoExisting: true,
            panes: [
                { id: "tab-kanban", label: "Kanban WIP=2", icon: "fa-solid fa-table-columns", code: "P1-05" },
                { id: "tab-paso-cero", label: "Paso Cero & Pomodoro", icon: "fa-solid fa-bolt", code: "P1-10" },
                { id: "tab-reflexion", label: "Reflexión TDAH", icon: "fa-solid fa-brain", code: "TDAH" },
                { id: "tab-foda", label: "FODA & CAME", icon: "fa-solid fa-chart-pie", code: "P2-01" },
                { id: "tab-costo-oportunidad", label: "Costo Oportunidad", icon: "fa-solid fa-scale-balanced", code: "ENERGÍA" },
                { id: "tab-voice", label: "Guiones Sacar la Voz", icon: "fa-solid fa-bullhorn", code: "P3-02" },
                { id: "tab-vocacional", label: "Test Vocacional", icon: "fa-solid fa-compass-drafting", code: "VOC" },
                { id: "tab-carreras", label: "Carreras & Mallas PAES", icon: "fa-solid fa-graduation-cap", code: "PAES" },
                { id: "tab-voley", label: "Vóley Táctico", icon: "fa-solid fa-volleyball", code: "VÓLEY" }
            ]
        },
        demo: {
            panes: [
                { id: "tab-kanban", label: "Kanban WIP=2", icon: "fa-solid fa-table-columns", code: "P1-05" },
                { id: "tab-accion", label: "Negocio & Metas", icon: "fa-solid fa-calculator", code: "P1-08" },
                { id: "tab-identidades", label: "Foco & Reloj", icon: "fa-solid fa-stopwatch", code: "P1-10" },
                { id: "tab-resultados", label: "Bitácora & Logros", icon: "fa-solid fa-trophy", code: "P1-12" }
            ]
        }
    };

    const sgpState = {
        clientId: "cliente",
        clientName: "Cliente",
        movedPaneMap: {},
        tourSteps: [],
        tourIndex: 0,
        tourOpen: false
    };

    function detectClientId() {
        try {
            const params = new URLSearchParams(window.location.search);
            const q = params.get("cliente") || params.get("id");
            if (q) return q.toLowerCase().trim();
        } catch (e) {}
        if (window.CLIENT_CONFIG && window.CLIENT_CONFIG.clientId) {
            return String(window.CLIENT_CONFIG.clientId).toLowerCase().trim();
        }
        const path = window.location.pathname || "";
        const mFolder = path.match(/\/planes\/([^/]+)\//i);
        if (mFolder && mFolder[1]) return mFolder[1].toLowerCase().trim();
        const mFile = path.match(/planes-([a-z0-9_-]+)\.html/i);
        if (mFile && mFile[1]) return mFile[1].toLowerCase().trim();
        return "demo";
    }

    function detectClientName() {
        if (window.activeClientData && window.activeClientData.cliente && window.activeClientData.cliente.nombre) {
            return window.activeClientData.cliente.nombre;
        }
        if (window.CLIENT_CONFIG && window.CLIENT_CONFIG.clientName) {
            return window.CLIENT_CONFIG.clientName;
        }
        const h1 = document.querySelector("#header-client-name, .sgp-h1, header .brand-title h1, #case-header-name");
        if (h1 && h1.textContent) {
            const clean = h1.textContent.replace(/Plan de Vuelo 2\.0\s*[•|-]?\s*/i, "").trim();
            if (clean) return clean;
        }
        return sgpState.clientId.charAt(0).toUpperCase() + sgpState.clientId.slice(1);
    }

    function escapeHtml(s) {
        return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    // =========================================================================
    // 1. MOTOR DE COLOR PERSONALIZADO (THEME PICKER)
    // =========================================================================
    function hexToRgb(hex) {
        const clean = String(hex || "").replace("#", "").trim();
        if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { r: 16, g: 185, b: 129 };
        return {
            r: parseInt(clean.slice(0, 2), 16),
            g: parseInt(clean.slice(2, 4), 16),
            b: parseInt(clean.slice(4, 6), 16)
        };
    }

    function getContrastColor(r, g, b) {
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        return lum > 0.52 ? "#05070a" : "#ffffff";
    }

    function applySgpThemeColor(hex, save) {
        const colorKey = `ah_sgp_theme_color_${sgpState.clientId}`;
        if (!hex) {
            try { localStorage.removeItem(colorKey); } catch (e) {}
            const oldStyle = document.getElementById("sgp-theme-override-style");
            if (oldStyle) oldStyle.remove();
            document.documentElement.style.removeProperty("--sgp-accent");
            document.documentElement.style.removeProperty("--sgp-accent-rgb");
            document.documentElement.style.removeProperty("--sgp-accent-contrast");
            document.documentElement.style.removeProperty("--sgp-accent-soft");
            document.documentElement.style.removeProperty("--sgp-accent-border");
            updateSwatchUI("#10b981");
            return;
        }

        const { r, g, b } = hexToRgb(hex);
        const contrast = getContrastColor(r, g, b);
        const soft = `rgba(${r}, ${g}, ${b}, 0.14)`;
        const border = `rgba(${r}, ${g}, ${b}, 0.42)`;

        const root = document.documentElement.style;
        root.setProperty("--sgp-accent", hex);
        root.setProperty("--sgp-accent-rgb", `${r}, ${g}, ${b}`);
        root.setProperty("--sgp-accent-contrast", contrast);
        root.setProperty("--sgp-accent-soft", soft);
        root.setProperty("--sgp-accent-border", border);
        root.setProperty("--primary", hex);
        root.setProperty("--forest", hex);
        root.setProperty("--turq", hex);
        root.setProperty("--turq-bright", hex);
        root.setProperty("--accent", hex);

        let styleEl = document.getElementById("sgp-theme-override-style");
        if (!styleEl) {
            styleEl = document.createElement("style");
            styleEl.id = "sgp-theme-override-style";
            document.head.appendChild(styleEl);
        }
        styleEl.textContent = `
            body {
                background-image:
                    radial-gradient(circle at 12% 12%, rgba(${r}, ${g}, ${b}, 0.12) 0%, transparent 44%),
                    radial-gradient(circle at 88% 85%, rgba(${r}, ${g}, ${b}, 0.07) 0%, transparent 46%) !important;
            }
            .tab-btn.active,
            #main-tabs-nav .tab-btn.active,
            .sgp-sidebar-rail .tab-btn.active {
                background: ${hex} !important;
                border-color: ${hex} !important;
                color: ${contrast} !important;
                box-shadow: 0 4px 16px rgba(${r}, ${g}, ${b}, 0.38) !important;
            }
            .tab-btn.active i,
            .tab-btn.active span,
            #main-tabs-nav .tab-btn.active i,
            #main-tabs-nav .tab-btn.active span,
            .sgp-sidebar-rail .tab-btn.active i,
            .sgp-sidebar-rail .tab-btn.active span {
                color: ${contrast} !important;
            }
            .sgp-sidebar-rail .tab-btn.active .sgp-nav-badge {
                background: rgba(0, 0, 0, 0.22) !important;
                border-color: rgba(0, 0, 0, 0.15) !important;
                color: ${contrast} !important;
            }
            .subnav-btn.active,
            .sgp-subnav-btn.active {
                background: ${hex} !important;
                border-color: ${hex} !important;
                color: ${contrast} !important;
            }
            .subnav-btn.active i,
            .sgp-subnav-btn.active i {
                color: ${contrast} !important;
            }
            .hero-banner,
            .diagnostic-box,
            .panel-card-turq,
            .sgp-central-box {
                border-color: rgba(${r}, ${g}, ${b}, 0.36) !important;
            }
            .hero-tea-badge,
            .sgp-kicker {
                color: ${hex} !important;
                border-color: rgba(${r}, ${g}, ${b}, 0.4) !important;
            }
            .btn-header-tour,
            .sgp-header-pill-tour {
                border-color: rgba(${r}, ${g}, ${b}, 0.5) !important;
                background: rgba(${r}, ${g}, ${b}, 0.14) !important;
            }
            .sgp-tour-progress-fill,
            .tour-dot.current,
            .sgp-tour-dot.current {
                background: ${hex} !important;
            }
            .meta-badge .dot {
                background-color: ${hex} !important;
                box-shadow: 0 0 8px ${hex} !important;
            }
        `;

        if (save) {
            try { localStorage.setItem(colorKey, hex); } catch (e) {}
        }
        updateSwatchUI(hex);
    }

    function updateSwatchUI(hex) {
        const dot = document.getElementById("sgp-color-swatch");
        if (dot) dot.style.background = hex;
        const nativeInput = document.getElementById("sgp-color-native");
        if (nativeInput && /^#[0-9a-fA-F]{6}$/.test(hex)) nativeInput.value = hex;
        const hexLbl = document.getElementById("sgp-color-hex-lbl");
        if (hexLbl) hexLbl.textContent = hex.toUpperCase();
        document.querySelectorAll(".sgp-swatch-btn").forEach(btn => {
            btn.classList.toggle("active", (btn.getAttribute("data-hex") || "").toLowerCase() === String(hex).toLowerCase());
        });
    }

    function getHeaderActionsContainer() {
        return (
            document.querySelector(".sgp-header-actions") ||
            document.querySelector(".case-actions-group") ||
            document.querySelector("header > div:last-child") ||
            document.querySelector(".consultor-nav-bar > div:last-child")
        );
    }

    function injectColorPickerUI() {
        const container = getHeaderActionsContainer();
        if (!container || document.getElementById("sgp-color-picker-btn")) return;

        const savedHex = localStorage.getItem(`ah_sgp_theme_color_${sgpState.clientId}`);
        const initialHex = savedHex || "#10b981";

        const btn = document.createElement("button");
        btn.type = "button";
        btn.id = "sgp-color-picker-btn";
        btn.className = "sgp-header-pill";
        btn.title = "Personaliza el color principal de tu Plan de Vuelo";
        btn.innerHTML = `<span class="sgp-color-dot" id="sgp-color-swatch" style="background:${initialHex};"></span><span>Color</span>`;
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            const pop = document.getElementById("sgp-color-popover");
            if (pop) pop.classList.toggle("open");
        });

        // Insertar al inicio de acciones del header para que sea visible de inmediato
        container.insertBefore(btn, container.firstChild);

        const pop = document.createElement("div");
        pop.id = "sgp-color-popover";
        pop.className = "sgp-color-popover";
        pop.setAttribute("role", "dialog");
        pop.setAttribute("aria-label", "Personalizar color del Plan de Vuelo");
        pop.innerHTML = `
            <div class="sgp-color-pop-head">
                <div class="sgp-color-pop-title">🎨 Color de tu SGP</div>
                <button type="button" class="sgp-color-close" id="sgp-color-close-btn" title="Cerrar">&times;</button>
            </div>
            <p style="margin:0; font-size:0.76rem; color:#94a3b8; line-height:1.4;">
                Elige el color que más te acomode para tus pestañas, botones y destacados. Se guarda automáticamente.
            </p>
            <div class="sgp-swatches-grid">
                ${COLOR_PRESETS.map(p => `<button type="button" class="sgp-swatch-btn" data-hex="${p.hex}" title="${p.name}" style="background:${p.hex};"></button>`).join("")}
            </div>
            <div class="sgp-custom-color-row">
                <span style="font-size:0.77rem; font-weight:700; color:#e2e8f0;">Color libre:</span>
                <div style="display:flex; align-items:center; gap:8px;">
                    <span id="sgp-color-hex-lbl" style="font-family:monospace; font-size:0.75rem; color:#94a3b8;">${initialHex.toUpperCase()}</span>
                    <input type="color" id="sgp-color-native" value="${initialHex}" aria-label="Elegir color personalizado">
                </div>
            </div>
            <div class="sgp-color-actions">
                <button type="button" class="sgp-btn-mini" id="sgp-color-reset-btn">Restablecer</button>
                <button type="button" class="sgp-btn-accent" id="sgp-color-done-btn">Listo</button>
            </div>
        `;
        document.body.appendChild(pop);

        pop.addEventListener("click", (e) => e.stopPropagation());
        pop.querySelectorAll(".sgp-swatch-btn").forEach(sw => {
            sw.addEventListener("click", () => applySgpThemeColor(sw.getAttribute("data-hex"), true));
        });
        const native = document.getElementById("sgp-color-native");
        if (native) {
            native.addEventListener("input", (e) => applySgpThemeColor(e.target.value, true));
        }
        document.getElementById("sgp-color-reset-btn")?.addEventListener("click", () => applySgpThemeColor(null, false));
        document.getElementById("sgp-color-close-btn")?.addEventListener("click", () => pop.classList.remove("open"));
        document.getElementById("sgp-color-done-btn")?.addEventListener("click", () => pop.classList.remove("open"));
        document.addEventListener("click", () => pop.classList.remove("open"));
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") pop.classList.remove("open");
        });

        if (savedHex) {
            applySgpThemeColor(savedHex, false);
        }
    }

    // =========================================================================
    // 2. CENTRALIZACIÓN DE MICROAPLICACIONES EN UNA CAJA (#tab-microapps)
    // =========================================================================
    function activateMicroappPane(paneId) {
        const container = document.getElementById("tab-microapps");
        if (!container) return;

        // Soporte para panes nativos .microapp-pane (Fernanda/Agustín/Matías) y .sgp-microapp-pane
        container.querySelectorAll(".sgp-microapp-pane, .microapp-pane").forEach(p => p.classList.remove("active"));
        const target = document.getElementById(paneId);
        if (target) target.classList.add("active");

        container.querySelectorAll(".sgp-subnav-btn, .subnav-btn").forEach(b => {
            const match =
                b.getAttribute("data-sgp-pane") === paneId ||
                b.getAttribute("data-app") === paneId ||
                b.getAttribute("data-fapp") === paneId ||
                b.getAttribute("data-mapp") === paneId;
            b.classList.toggle("active", match);
        });

        container.querySelectorAll(".sgp-module-chip").forEach(ch => {
            ch.classList.toggle("active", ch.getAttribute("data-sgp-pane") === paneId);
        });

        setTimeout(() => {
            try { window.dispatchEvent(new Event("resize")); } catch (e) {}
            if (window.Chart && Chart.instances) {
                Object.values(Chart.instances).forEach(ch => {
                    if (ch && typeof ch.resize === "function") {
                        try { ch.resize(); } catch (e) {}
                    }
                });
            }
        }, 60);
    }
    window.sgpSwitchMicroapp = activateMicroappPane;

    function hideTabButton(btn) {
        if (!btn) return;
        btn.classList.add("sgp-tab-hidden");
        btn.style.setProperty("display", "none", "important");
        btn.setAttribute("aria-hidden", "true");
    }

    function getTabTargetId(btn) {
        if (!btn) return "";
        const dt = btn.getAttribute("data-tab");
        if (dt) return dt.trim();
        const oc = btn.getAttribute("onclick") || "";
        const m = oc.match(/switch(?:Dynamic)?Tab\(\s*['"]([^'"]+)['"]/i);
        return m ? m[1].trim() : "";
    }

    function getVisibleTabButtons(navTabs) {
        const root = navTabs || document.querySelector("nav.tabs, #main-nav-tabs, #tabs-navigation, #main-tabs-nav");
        if (!root) return [];
        return Array.from(root.querySelectorAll(".tab-btn")).filter(btn => {
            if (btn.classList.contains("sgp-tab-hidden")) return false;
            if (btn.getAttribute("aria-hidden") === "true") return false;
            if (btn.style.display === "none") return false;
            try {
                if (window.getComputedStyle(btn).display === "none") return false;
            } catch (e) {}
            return true;
        });
    }

    function normalizeTabButtonVisuals(navTabs) {
        const root = navTabs || document.querySelector("nav.tabs, #main-nav-tabs, #tabs-navigation, #main-tabs-nav");
        if (!root) return;
        root.querySelectorAll(".tab-btn").forEach(btn => {
            if (btn.dataset.sgpNormalized === "1") return;
            const hasFaIcon = !!btn.querySelector("i");

            // Extraer texto limpio respetando el ícono <i>
            let rawText = "";
            btn.childNodes.forEach(node => {
                if (node.nodeType === 3) {
                    rawText += node.textContent;
                } else if (node.nodeType === 1 && node.tagName !== "I" && !node.classList.contains("sgp-nav-badge")) {
                    rawText += node.textContent;
                }
            });
            rawText = rawText.replace(/\s+/g, " ").trim();

            if (hasFaIcon) {
                // Evitar doble ícono (FA + emoji al inicio del texto)
                rawText = rawText.replace(/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\s]+/u, "").trim();
            }

            // Extraer contador final "(N)" como badge estructurado
            let badgeCount = null;
            const countMatch = rawText.match(/^(.*?)\s*\((\d+)\)$/);
            if (countMatch && countMatch[1]) {
                rawText = countMatch[1].trim();
                badgeCount = countMatch[2];
            }

            if (rawText) {
                const iconEl = btn.querySelector("i");
                btn.innerHTML = "";
                if (iconEl) btn.appendChild(iconEl);
                const lblSpan = document.createElement("span");
                lblSpan.className = "sgp-tab-label";
                lblSpan.textContent = rawText;
                btn.appendChild(lblSpan);
                if (badgeCount !== null) {
                    const badge = document.createElement("span");
                    badge.className = "sgp-nav-badge";
                    badge.textContent = badgeCount;
                    btn.appendChild(badge);
                }
            }
            btn.dataset.sgpNormalized = "1";
        });
    }

    function navigateRelativeTab(delta) {
        const visible = getVisibleTabButtons();
        if (!visible.length) return;
        let idx = visible.findIndex(b => b.classList.contains("active"));
        if (idx < 0) idx = 0;
        const nextIdx = Math.max(0, Math.min(visible.length - 1, idx + delta));
        if (nextIdx === idx) return;
        const targetBtn = visible[nextIdx];
        const targetId = getTabTargetId(targetBtn);
        if (targetId) {
            callTabSwitch(targetId);
        } else {
            targetBtn.click();
        }
    }

    function syncNavigationUI() {
        const navTabs = document.querySelector("nav.tabs, #main-nav-tabs, #tabs-navigation, #main-tabs-nav");
        if (!navTabs) return;
        normalizeTabButtonVisuals(navTabs);

        const visible = getVisibleTabButtons(navTabs);
        const total = visible.length;
        let activeIdx = visible.findIndex(b => b.classList.contains("active"));
        if (activeIdx < 0 && total > 0) activeIdx = 0;

        const kicker = document.getElementById("sgp-nav-kicker-text");
        if (kicker) kicker.textContent = `Módulos (${total})`;

        const activeBtn = visible[activeIdx];
        const activeLabelEl = activeBtn ? activeBtn.querySelector(".sgp-tab-label") : null;
        const activeLabel = activeLabelEl ? activeLabelEl.textContent.trim() : (activeBtn ? activeBtn.textContent.trim() : "Módulo");
        const activeIcon = activeBtn ? activeBtn.querySelector("i") : null;

        const stageTitle = document.getElementById("sgp-stage-active-title");
        if (stageTitle) {
            stageTitle.innerHTML = `${activeIcon ? `<i class="${escapeHtml(activeIcon.className)}" style="color:var(--sgp-accent); margin-right:6px;"></i>` : ""}${escapeHtml(activeLabel)}`;
        }

        const counterText = total > 0 ? `${activeIdx + 1} / ${total}` : "0 / 0";
        const sideCounter = document.getElementById("sgp-sidebar-counter");
        if (sideCounter) sideCounter.textContent = counterText;
        const topCounter = document.getElementById("sgp-stage-counter");
        if (topCounter) topCounter.textContent = counterText;

        const prevDisabled = activeIdx <= 0;
        const nextDisabled = activeIdx >= total - 1;
        ["sgp-side-prev", "sgp-top-prev", "sgp-bottom-prev"].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.disabled = prevDisabled;
        });
        ["sgp-side-next", "sgp-top-next", "sgp-bottom-next"].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.disabled = nextDisabled;
        });

        const prevBtn = visible[activeIdx - 1];
        const nextBtn = visible[activeIdx + 1];
        const prevLbl = document.getElementById("sgp-bottom-prev-lbl");
        const nextLbl = document.getElementById("sgp-bottom-next-lbl");
        if (prevLbl) {
            const txt = prevBtn ? (prevBtn.querySelector(".sgp-tab-label")?.textContent || prevBtn.textContent).trim() : "Inicio";
            prevLbl.textContent = prevBtn ? `Anterior: ${txt}` : "Inicio";
        }
        if (nextLbl) {
            const txt = nextBtn ? (nextBtn.querySelector(".sgp-tab-label")?.textContent || nextBtn.textContent).trim() : "Fin del plan";
            nextLbl.textContent = nextBtn ? `Siguiente: ${txt}` : "Fin del plan";
        }
    }

    function updateLayoutToggleUI() {
        const isTop = document.body.classList.contains("sgp-nav-mode-top");
        const btn = document.getElementById("sgp-layout-toggle-btn");
        if (!btn) return;
        btn.innerHTML = isTop
            ? `<i class="fa-solid fa-table-columns"></i> <span>Lateral</span>`
            : `<i class="fa-solid fa-grip-horizontal"></i> <span>Arriba</span>`;
        btn.title = isTop ? "Cambiar a menú lateral fijo" : "Cambiar a barra superior compacta";
    }

    function buildWorkspaceShell() {
        const navTabs = document.querySelector("nav.tabs, #main-nav-tabs, #tabs-navigation, #main-tabs-nav");
        if (!navTabs || document.querySelector(".sgp-workspace-shell")) return;

        const host = navTabs.parentElement;
        if (!host) return;
        host.classList.add("sgp-shell-host");

        try {
            if (localStorage.getItem("ah_sgp_nav_mode") === "top") {
                document.body.classList.add("sgp-nav-mode-top");
            }
        } catch (e) {}

        const shell = document.createElement("div");
        shell.className = "sgp-workspace-shell";

        const rail = document.createElement("aside");
        rail.className = "sgp-sidebar-rail";
        rail.setAttribute("aria-label", "Navegación de módulos");
        rail.innerHTML = `
            <div class="sgp-nav-header">
                <span class="sgp-nav-kicker">
                    <i class="fa-solid fa-compass"></i>
                    <span id="sgp-nav-kicker-text">Módulos</span>
                </span>
                <button type="button" id="sgp-layout-toggle-btn" class="sgp-layout-toggle-btn"></button>
            </div>
        `;

        const sideFooter = document.createElement("div");
        sideFooter.className = "sgp-sidebar-footer";
        sideFooter.innerHTML = `
            <span class="sgp-step-counter" id="sgp-sidebar-counter">1 / 1</span>
            <div class="sgp-pager-btn-group">
                <button type="button" id="sgp-side-prev" class="sgp-pager-icon-btn" title="Módulo anterior (Alt + ←)">
                    <i class="fa-solid fa-chevron-left"></i>
                </button>
                <button type="button" id="sgp-side-next" class="sgp-pager-icon-btn" title="Módulo siguiente (Alt + →)">
                    <i class="fa-solid fa-chevron-right"></i>
                </button>
            </div>
        `;

        const stage = document.createElement("div");
        stage.className = "sgp-main-stage";
        stage.innerHTML = `
            <div class="sgp-stage-bar">
                <div class="sgp-stage-active-info">
                    <span class="sgp-stage-active-dot"></span>
                    <span class="sgp-stage-active-title" id="sgp-stage-active-title">Módulo activo</span>
                </div>
                <div class="sgp-stage-controls">
                    <span class="sgp-step-counter" id="sgp-stage-counter">1 / 1</span>
                    <button type="button" id="sgp-top-prev" class="sgp-pager-icon-btn" title="Módulo anterior">
                        <i class="fa-solid fa-arrow-left"></i>
                    </button>
                    <button type="button" id="sgp-top-next" class="sgp-pager-icon-btn" title="Módulo siguiente">
                        <i class="fa-solid fa-arrow-right"></i>
                    </button>
                </div>
            </div>
        `;

        const bottomPager = document.createElement("div");
        bottomPager.className = "sgp-stage-pager";
        bottomPager.innerHTML = `
            <button type="button" id="sgp-bottom-prev" class="sgp-stage-pager-btn prev">
                <i class="fa-solid fa-arrow-left"></i>
                <span id="sgp-bottom-prev-lbl">Anterior</span>
            </button>
            <button type="button" id="sgp-bottom-next" class="sgp-stage-pager-btn next">
                <span id="sgp-bottom-next-lbl">Siguiente</span>
                <i class="fa-solid fa-arrow-right"></i>
            </button>
        `;

        // Insertar shell donde estaba navTabs
        host.insertBefore(shell, navTabs);
        rail.appendChild(navTabs);
        rail.appendChild(sideFooter);
        shell.appendChild(rail);

        // Recolectar los paneles .tab-content y tour banner de demo dentro de stage
        const stageNodes = [];
        Array.from(host.children).forEach(ch => {
            if (ch === shell) return;
            if (ch.classList.contains("tab-content") || ch.id === "sgp-tour-banner") {
                stageNodes.push(ch);
            }
        });
        stageNodes.forEach(node => stage.appendChild(node));
        stage.appendChild(bottomPager);
        shell.appendChild(stage);

        updateLayoutToggleUI();
        document.getElementById("sgp-layout-toggle-btn")?.addEventListener("click", () => {
            const isTop = document.body.classList.toggle("sgp-nav-mode-top");
            try { localStorage.setItem("ah_sgp_nav_mode", isTop ? "top" : "sidebar"); } catch (e) {}
            updateLayoutToggleUI();
            setTimeout(() => {
                try { window.dispatchEvent(new Event("resize")); } catch (e) {}
            }, 60);
        });

        ["sgp-side-prev", "sgp-top-prev", "sgp-bottom-prev"].forEach(id => {
            document.getElementById(id)?.addEventListener("click", () => navigateRelativeTab(-1));
        });
        ["sgp-side-next", "sgp-top-next", "sgp-bottom-next"].forEach(id => {
            document.getElementById(id)?.addEventListener("click", () => navigateRelativeTab(1));
        });

        window.addEventListener("keydown", (e) => {
            if (!e.altKey || sgpState.tourOpen) return;
            const tag = (document.activeElement && document.activeElement.tagName) || "";
            if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
            if (e.key === "ArrowLeft") {
                e.preventDefault();
                navigateRelativeTab(-1);
            } else if (e.key === "ArrowRight") {
                e.preventDefault();
                navigateRelativeTab(1);
            }
        });

        syncNavigationUI();
    }

    function wrapSwitchFunctions() {
        const wrapFn = (fnName) => {
            const orig = window[fnName];
            if (typeof orig !== "function" || orig.__sgpWrapped) return;
            const wrapped = function (tabId, skipScroll) {
                const origScrollTo = window.scrollTo;
                let result;
                // Suprimir scrollTo({ top: 0 }) heredado para evitar saltos por encima del Hero/Stats
                window.scrollTo = function () {};
                try {
                    if (sgpState.movedPaneMap[tabId]) {
                        result = orig.call(this, "tab-microapps", true);
                        activateMicroappPane(sgpState.movedPaneMap[tabId]);
                        if (typeof window.updateTourBanner === "function") {
                            try { window.updateTourBanner(tabId); } catch (e) {}
                        }
                    } else {
                        result = orig.apply(this, arguments);
                        if (tabId === "tab-microapps") {
                            const firstPane = document.querySelector("#tab-microapps .sgp-microapp-pane.active, #tab-microapps .microapp-pane.active")
                                || document.querySelector("#tab-microapps .sgp-microapp-pane, #tab-microapps .microapp-pane");
                            if (firstPane && firstPane.id) activateMicroappPane(firstPane.id);
                        }
                    }
                } finally {
                    window.scrollTo = origScrollTo;
                }

                // Persistir última pestaña visitada y actualizar hash sin saltar
                const resolvedTab = sgpState.movedPaneMap[tabId] ? "tab-microapps" : tabId;
                if (resolvedTab) {
                    try { sessionStorage.setItem(`ah_sgp_last_tab_${sgpState.clientId}`, tabId); } catch (e) {}
                    try {
                        if (window.location.hash !== `#${tabId}`) {
                            history.replaceState(null, "", `#${tabId}`);
                        }
                    } catch (e) {}
                }

                syncNavigationUI();

                // Scroll inteligente: solo ajustar si el inicio del escenario queda fuera de pantalla
                if (!skipScroll) {
                    const stage = document.querySelector(".sgp-main-stage");
                    if (stage) {
                        const rect = stage.getBoundingClientRect();
                        if (rect.top < 0 || rect.top > window.innerHeight * 0.65) {
                            const targetY = Math.max(0, rect.top + window.scrollY - 14);
                            origScrollTo.call(window, { top: targetY, behavior: "smooth" });
                        }
                    }
                }

                setTimeout(() => {
                    try { window.dispatchEvent(new Event("resize")); } catch (e) {}
                }, 80);

                return result;
            };
            wrapped.__sgpWrapped = true;
            window[fnName] = wrapped;
        };
        wrapFn("switchTab");
        wrapFn("switchDynamicTab");
    }

    function buildModuleMapHtml(entries) {
        if (!entries || !entries.length) return "";
        return `
            <div class="sgp-module-map">
                <span class="sgp-module-map-label"><i class="fa-solid fa-diagram-project"></i> Módulos en esta caja:</span>
                ${entries.map((e, idx) => `
                    <button type="button" class="sgp-module-chip ${idx === 0 ? "active" : ""}" data-sgp-pane="${escapeHtml(e.paneId)}" onclick="sgpSwitchMicroapp('${escapeHtml(e.paneId)}')">
                        ${e.code ? `<span class="sgp-module-code">${escapeHtml(e.code)}</span>` : ""}
                        <span>${escapeHtml(e.label)}</span>
                    </button>
                `).join("")}
            </div>
        `;
    }

    async function hydrateSessionAddons() {
        const slot = document.getElementById("sgp-session-addons-slot");
        if (!slot) return;
        let prescribed = [];

        if (window.activeClientData) {
            prescribed = window.activeClientData.herramientas_prescritas
                || (window.activeClientData.contrato && window.activeClientData.contrato.herramientas_prescritas)
                || window.activeClientData.modulos_activos
                || [];
        }

        if ((!prescribed || !prescribed.length) && window.location.protocol.startsWith("http")) {
            try {
                const resp = await fetch(`planes/${sgpState.clientId}/expediente_contrato.json?t=${Date.now()}`);
                if (resp.ok) {
                    const json = await resp.json();
                    prescribed = json.herramientas_prescritas || [];
                }
            } catch (e) {}
        }

        if (!prescribed || !prescribed.length) {
            slot.style.display = "none";
            return;
        }

        const pills = prescribed.map(modId => {
            const meta = MODULE_CATALOG_META[modId];
            if (!meta) return null;
            return `<span class="sgp-addon-pill"><span class="sgp-module-code">${escapeHtml(meta.code)}</span> <strong>${escapeHtml(meta.label)}</strong> → <span style="color:#94a3b8;">${escapeHtml(meta.box)}</span></span>`;
        }).filter(Boolean);

        if (!pills.length) {
            slot.style.display = "none";
            return;
        }

        slot.style.display = "block";
        slot.innerHTML = `
            <div class="sgp-session-addons-title">
                <i class="fa-solid fa-cubes-stacked" style="color:var(--sgp-accent);"></i>
                Módulos de Sesión Integrados (Sin pestañas duplicadas)
            </div>
            <div class="sgp-session-addons-list">${pills.join("")}</div>
        `;
    }

    function centralizeExistingCustomSgp() {
        const cid = sgpState.clientId;
        const spec = CLIENT_CENTRALIZE_SPEC[cid];
        const navTabs = document.querySelector("nav.tabs, #main-nav-tabs, #tabs-navigation, #main-tabs-nav");
        if (!navTabs) return;

        // 1. Si el cliente ya tiene #tab-microapps nativo (Fernanda, Agustín, Matías o plan.html)
        const existingMicroTab = document.getElementById("tab-microapps");
        if (existingMicroTab) {
            // Si es Matías, fusionar sus pestañas redundantes dentro de su #tab-microapps existente
            if (spec && spec.mergeIntoExisting) {
                const pillsContainer = existingMicroTab.querySelector(".subnav-pills");
                const mapEntries = [];
                // Registrar las 5 sub-apps existentes de Matías
                existingMicroTab.querySelectorAll(".subnav-btn").forEach(b => {
                    const pid = b.getAttribute("data-mapp");
                    if (pid) mapEntries.push({ paneId: pid, label: b.textContent.trim(), code: "APP" });
                });

                spec.panes.forEach(pSpec => {
                    const el = document.getElementById(pSpec.id);
                    if (!el) return;
                    el.classList.remove("tab-content", "active");
                    el.classList.add("microapp-pane");
                    existingMicroTab.appendChild(el);
                    sgpState.movedPaneMap[pSpec.id] = pSpec.id;
                    mapEntries.push({ paneId: pSpec.id, label: pSpec.label, code: pSpec.code });

                    if (pillsContainer) {
                        const sb = document.createElement("button");
                        sb.type = "button";
                        sb.className = "subnav-btn";
                        sb.setAttribute("data-mapp", pSpec.id);
                        sb.innerHTML = `<i class="${pSpec.icon}"></i> ${escapeHtml(pSpec.label)}`;
                        sb.onclick = () => {
                            if (typeof window.switchMatiasMicroapp === "function") {
                                window.switchMatiasMicroapp(pSpec.id);
                            } else {
                                activateMicroappPane(pSpec.id);
                            }
                        };
                        pillsContainer.appendChild(sb);
                    }

                    // Ocultar botón superior redundante
                    navTabs.querySelectorAll(".tab-btn").forEach(btn => {
                        const oc = btn.getAttribute("onclick") || "";
                        if (oc.includes(`'${pSpec.id}'`) || oc.includes(`"${pSpec.id}"`)) {
                            hideTabButton(btn);
                        }
                    });
                });

                // Actualizar contador en botón Microapps
                navTabs.querySelectorAll(".tab-btn").forEach(btn => {
                    const oc = btn.getAttribute("onclick") || "";
                    if (oc.includes("tab-microapps")) {
                        btn.innerHTML = `<i class="fa-solid fa-layer-group" style="color:var(--sgp-accent);"></i> 🧩 Caja de Microapps (${mapEntries.length})`;
                    }
                });

                // Inyectar mapa de módulos + aportes de sesión
                const firstCard = existingMicroTab.querySelector(".panel-card, .card") || existingMicroTab;
                if (!document.getElementById("sgp-session-addons-slot")) {
                    const addonsEl = document.createElement("div");
                    addonsEl.id = "sgp-session-addons-slot";
                    addonsEl.className = "sgp-session-addons-box";
                    addonsEl.style.display = "none";
                    firstCard.appendChild(addonsEl);
                }
                if (typeof window.switchMatiasMicroapp === "function") {
                    const origMatiasApp = window.switchMatiasMicroapp;
                    window.switchMatiasMicroapp = function (appId) {
                        origMatiasApp(appId);
                        activateMicroappPane(appId);
                    };
                }
            } else {
                // Fernanda, Agustín o plan.html: asegurar mapa de módulos y slot de módulos de sesión
                const headerBox = existingMicroTab.querySelector(".sgp-central-box, .panel-card");
                if (headerBox) {
                    if (!headerBox.querySelector(".sgp-module-map")) {
                        const existingEntries = [];
                        existingMicroTab.querySelectorAll(".subnav-btn, .sgp-subnav-btn").forEach(b => {
                            const pid = b.getAttribute("data-sgp-pane") || b.getAttribute("data-fapp") || b.getAttribute("data-app") || b.getAttribute("data-mapp");
                            if (!pid) return;
                            const lbl = b.textContent.trim();
                            let code = "APP";
                            if (/gtd/i.test(lbl)) code = "P1-04";
                            else if (/kanban/i.test(lbl)) code = "P1-05";
                            else if (/eisen/i.test(lbl)) code = "P1-06";
                            else if (/time\s*block/i.test(lbl)) code = "P1-03";
                            else if (/paso\s*cero/i.test(lbl)) code = "P1-10";
                            else if (/culpa|inventario/i.test(lbl)) code = "P1-12";
                            else if (/paz/i.test(lbl)) code = "P1-09";
                            else if (/finanz/i.test(lbl)) code = "P1-08";
                            else if (/pareto/i.test(lbl)) code = "P2-18";
                            existingEntries.push({ paneId: pid, label: lbl, code });
                        });
                        if (existingEntries.length) {
                            const mapWrap = document.createElement("div");
                            mapWrap.innerHTML = buildModuleMapHtml(existingEntries);
                            const pills = headerBox.querySelector(".subnav-pills, .sgp-subnav-pills");
                            if (pills) headerBox.insertBefore(mapWrap.firstElementChild, pills);
                            else headerBox.appendChild(mapWrap.firstElementChild);
                        }
                    }
                    if (!document.getElementById("sgp-session-addons-slot")) {
                        const addonsEl = document.createElement("div");
                        addonsEl.id = "sgp-session-addons-slot";
                        addonsEl.className = "sgp-session-addons-box";
                        addonsEl.style.display = "none";
                        headerBox.appendChild(addonsEl);
                    }
                }
            }
            wrapSwitchFunctions();
            hydrateSessionAddons();
            return;
        }

        // 2. Clientes con pestañas dispersas (Rocío, Antonia, Alejandra, Francisca, Demo)
        if (spec && Array.isArray(spec.panes)) {
            const activePanes = spec.panes.filter(p => document.getElementById(p.id));
            if (activePanes.length > 0) {
                const microTab = document.createElement("div");
                microTab.id = "tab-microapps";
                microTab.className = "tab-content";

                const mapEntries = activePanes.map(p => ({ paneId: p.id, label: p.label, code: p.code }));
                microTab.innerHTML = `
                    <div class="sgp-central-box">
                        <div class="sgp-central-head">
                            <div>
                                <h2 class="sgp-central-title">
                                    <i class="fa-solid fa-layer-group" style="color:var(--sgp-accent);"></i>
                                    Caja Centralizada de Microapps (${activePanes.length})
                                </h2>
                                <p class="sgp-central-sub">
                                    Todas tus herramientas interactivas viven reunidas en esta única caja para evitar pestañas repetidas. Aquí ves en qué módulo está centralizada cada herramienta.
                                </p>
                            </div>
                        </div>
                        ${buildModuleMapHtml(mapEntries)}
                        <div class="sgp-subnav-pills">
                            ${activePanes.map((p, idx) => `
                                <button type="button" class="sgp-subnav-btn ${idx === 0 ? "active" : ""}" data-sgp-pane="${escapeHtml(p.id)}" onclick="sgpSwitchMicroapp('${escapeHtml(p.id)}')">
                                    <i class="${p.icon}"></i>
                                    <span>${escapeHtml(p.label)}</span>
                                </button>
                            `).join("")}
                        </div>
                        <div id="sgp-session-addons-slot" class="sgp-session-addons-box" style="display:none;"></div>
                    </div>
                `;

                // Insertar antes del primer tab-content o después del nav
                const firstTabContent = document.querySelector(".tab-content");
                if (firstTabContent && firstTabContent.parentNode) {
                    firstTabContent.parentNode.insertBefore(microTab, firstTabContent);
                } else {
                    navTabs.parentNode.insertBefore(microTab, navTabs.nextSibling);
                }

                // Mover los paneles existentes dentro de #tab-microapps
                let wasAnyActive = false;
                activePanes.forEach((p, idx) => {
                    const el = document.getElementById(p.id);
                    if (!el) return;
                    if (el.classList.contains("active")) wasAnyActive = true;
                    el.classList.remove("tab-content", "active");
                    el.classList.add("sgp-microapp-pane");
                    if (idx === 0) el.classList.add("active");
                    microTab.appendChild(el);
                    sgpState.movedPaneMap[p.id] = p.id;
                });

                // Si la pestaña inicial del archivo (ej. Demo tab-horario) sigue activa, dejar tab-microapps oculta; si una movida era la activa, activar tab-microapps
                if (wasAnyActive) {
                    microTab.classList.add("active");
                }

                // Ocultar botones redundantes y agregar 1 botón maestro de Caja de Microapps
                let insertedBtn = false;
                const microBtn = document.createElement("button");
                microBtn.type = "button";
                microBtn.id = "sgp-tab-btn-microapps";
                microBtn.className = "tab-btn" + (wasAnyActive ? " active" : "");
                microBtn.setAttribute("onclick", "switchTab('tab-microapps')");
                microBtn.innerHTML = `<i class="fa-solid fa-layer-group" style="color:var(--sgp-accent);"></i> <span>Caja de Microapps (${activePanes.length})</span>`;

                navTabs.querySelectorAll(".tab-btn").forEach(btn => {
                    const oc = btn.getAttribute("onclick") || "";
                    const isMoved = activePanes.some(p => oc.includes(`'${p.id}'`) || oc.includes(`"${p.id}"`));
                    if (isMoved) {
                        if (!insertedBtn) {
                            btn.parentNode.insertBefore(microBtn, btn);
                            insertedBtn = true;
                        }
                        hideTabButton(btn);
                    }
                });
                if (!insertedBtn) navTabs.appendChild(microBtn);

                wrapSwitchFunctions();
                hydrateSessionAddons();
                return;
            }
        }

        // 3. Clientes livianos sin microapps interactivas (Álvaro, Carlos, Karina, Emi)
        injectUniversalMicroappsSuite(navTabs);
        wrapSwitchFunctions();
        hydrateSessionAddons();
    }

    // =========================================================================
    // 3. SUITE UNIVERSAL DE MICROAPPS (PARA ÁLVARO, CARLOS, KARINA, EMI)
    // =========================================================================
    function injectUniversalMicroappsSuite(navTabs) {
        if (document.getElementById("tab-microapps")) return;
        const cid = sgpState.clientId;
        const clientName = sgpState.clientName;

        const microTab = document.createElement("div");
        microTab.id = "tab-microapps";
        microTab.className = "tab-content";

        const panesMeta = [
            { id: "um-kanban", label: "Kanban WIP=2", icon: "fa-solid fa-table-columns", code: "P1-05" },
            { id: "um-gtd", label: "GTD Vaciado Mental", icon: "fa-solid fa-inbox", code: "P1-04" },
            { id: "um-eisenhower", label: "Matriz Eisenhower", icon: "fa-solid fa-table-cells-large", code: "P1-06" },
            { id: "um-pasocero", label: "Paso Cero (5 Min)", icon: "fa-solid fa-rocket", code: "P1-10" },
            { id: "um-ceroculpa", label: "Inventario Cero Culpa", icon: "fa-solid fa-moon", code: "P1-12" },
            { id: "um-finanzas", label: "GPS Finanzas 50/30/20", icon: "fa-solid fa-wallet", code: "P1-08" }
        ];

        microTab.innerHTML = `
            <div class="sgp-central-box">
                <div class="sgp-central-head">
                    <div>
                        <h2 class="sgp-central-title">
                            <i class="fa-solid fa-layer-group" style="color:var(--sgp-accent);"></i>
                            Caja Centralizada de Microapps (6)
                        </h2>
                        <p class="sgp-central-sub">
                            Tus 6 herramientas diarias reunidas en una sola pestaña para ${escapeHtml(clientName)}. Todo se guarda automáticamente en este dispositivo.
                        </p>
                    </div>
                </div>
                ${buildModuleMapHtml(panesMeta.map(p => ({ paneId: p.id, label: p.label, code: p.code })))}
                <div class="sgp-subnav-pills">
                    ${panesMeta.map((p, idx) => `
                        <button type="button" class="sgp-subnav-btn ${idx === 0 ? "active" : ""}" data-sgp-pane="${p.id}" onclick="sgpSwitchMicroapp('${p.id}')">
                            <i class="${p.icon}"></i><span>${p.label}</span>
                        </button>
                    `).join("")}
                </div>
                <div id="sgp-session-addons-slot" class="sgp-session-addons-box" style="display:none;"></div>
            </div>

            <!-- PANE 1: KANBAN WIP=2 -->
            <div id="um-kanban" class="sgp-microapp-pane active">
                <div class="sgp-um-card">
                    <h3 style="margin:0 0 4px; color:#fff;">📋 Kanban Minimalista • Límite WIP = 2</h3>
                    <div class="sgp-um-guide">
                        <strong>En cristiano:</strong> Solo puedes tener <strong>2 tareas en "En Foco"</strong> al mismo tiempo. Termina una antes de abrir otra para cortar la parálisis.
                    </div>
                    <form id="um-kb-form" class="sgp-um-form">
                        <input type="text" id="um-kb-input" class="sgp-um-input" placeholder="Nueva tarea concreta..." required>
                        <button type="submit" class="sgp-btn-accent">+ Añadir a Por Hacer</button>
                    </form>
                    <div class="sgp-um-grid-3" id="um-kb-board"></div>
                </div>
            </div>

            <!-- PANE 2: GTD VACIADO MENTAL -->
            <div id="um-gtd" class="sgp-microapp-pane">
                <div class="sgp-um-card">
                    <h3 style="margin:0 0 4px; color:#fff;">🧠 GTD • Vaciado Mental & Inbox Cero</h3>
                    <div class="sgp-um-guide">
                        <strong>En cristiano:</strong> Saca todo de tu cabeza al Inbox. Si toma menos de 2 minutos hazlo ya; si no, clasifícalo en Próxima, Proyecto o Espera.
                    </div>
                    <form id="um-gtd-form" class="sgp-um-form">
                        <input type="text" id="um-gtd-input" class="sgp-um-input" placeholder="Vacía cualquier pendiente o idea de tu mente..." required>
                        <select id="um-gtd-ctx" class="sgp-um-select">
                            <option value="@trabajo">💼 @trabajo</option>
                            <option value="@hogar">🏡 @hogar</option>
                            <option value="@llamadas">📱 @llamadas</option>
                            <option value="@personal">🌿 @personal</option>
                        </select>
                        <button type="submit" class="sgp-btn-accent">+ Capturar</button>
                    </form>
                    <div id="um-gtd-list"></div>
                </div>
            </div>

            <!-- PANE 3: EISENHOWER -->
            <div id="um-eisenhower" class="sgp-microapp-pane">
                <div class="sgp-um-card">
                    <h3 style="margin:0 0 4px; color:#fff;">🎯 Matriz de Eisenhower • Urgente vs Importante</h3>
                    <div class="sgp-um-guide">
                        <strong>En cristiano:</strong> Protege el <strong>Cuadrante 2 (Importante No Urgente)</strong> para construir tu futuro sin vivir apagando incendios.
                    </div>
                    <form id="um-ei-form" class="sgp-um-form">
                        <input type="text" id="um-ei-input" class="sgp-um-input" placeholder="Pendiente a clasificar..." required>
                        <select id="um-ei-q" class="sgp-um-select">
                            <option value="q1">🔥 Q1: Hacer Ya</option>
                            <option value="q2" selected>🌟 Q2: Agendar (Oro)</option>
                            <option value="q3">⏳ Q3: Condensar</option>
                            <option value="q4">🗑️ Q4: Eliminar</option>
                        </select>
                        <button type="submit" class="sgp-btn-accent">+ Clasificar</button>
                    </form>
                    <div class="sgp-um-grid-2" id="um-ei-grid"></div>
                </div>
            </div>

            <!-- PANE 4: PASO CERO 5 MIN -->
            <div id="um-pasocero" class="sgp-microapp-pane">
                <div class="sgp-um-card">
                    <h3 style="margin:0 0 4px; color:#fff;">🚀 Protocolo Paso Cero • Arranque de 5 Minutos</h3>
                    <div class="sgp-um-guide">
                        <strong>En cristiano:</strong> Cuando una tarea te paraliza, pacta trabajar <strong>solo 5 minutos</strong>. Romper la inercia es el 80% del éxito.
                    </div>
                    <div class="sgp-um-grid-2">
                        <div class="sgp-um-col" style="text-align:center;">
                            <input type="text" id="um-p0-task" class="sgp-um-input" style="width:100%; margin-bottom:10px; text-align:center;" placeholder="Micro-acción de 5 minutos...">
                            <div id="um-p0-display" style="font-family:monospace; font-size:2.6rem; font-weight:800; color:#fff; margin:8px 0 12px;">05:00</div>
                            <div style="display:flex; justify-content:center; gap:8px; flex-wrap:wrap;">
                                <button type="button" id="um-p0-start" class="sgp-btn-accent">▶ Iniciar 5:00</button>
                                <button type="button" id="um-p0-reset" class="sgp-btn-mini">Reiniciar</button>
                                <button type="button" id="um-p0-done" class="sgp-btn-mini" style="border-color:var(--sgp-accent);">✅ Logrado</button>
                            </div>
                        </div>
                        <div class="sgp-um-col">
                            <div style="font-size:0.78rem; font-weight:800; color:#cbd5e1; margin-bottom:8px;">🏆 Inercias Rotas</div>
                            <div id="um-p0-log"></div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- PANE 5: INVENTARIO CERO CULPA -->
            <div id="um-ceroculpa" class="sgp-microapp-pane">
                <div class="sgp-um-card">
                    <h3 style="margin:0 0 4px; color:#fff;">🌙 Inventario Cero Culpa • 3 Victorias del Día</h3>
                    <div class="sgp-um-guide">
                        <strong>En cristiano:</strong> Antes de dormir registra al menos 1 a 3 cosas que sí lograste hoy para apagar la culpa nocturna con evidencia real.
                    </div>
                    <form id="um-cc-form" class="sgp-um-form">
                        <input type="text" id="um-cc-input" class="sgp-um-input" placeholder="¿Qué SÍ lograste o sostuviste hoy?" required>
                        <button type="submit" class="sgp-btn-accent">+ Guardar Victoria</button>
                    </form>
                    <div id="um-cc-list"></div>
                </div>
            </div>

            <!-- PANE 6: GPS FINANCIERO 50/30/20 -->
            <div id="um-finanzas" class="sgp-microapp-pane">
                <div class="sgp-um-card">
                    <h3 style="margin:0 0 4px; color:#fff;">💰 GPS Financiero • Regla 50 / 30 / 20</h3>
                    <div class="sgp-um-guide">
                        <strong>En cristiano:</strong> Divide tu ingreso líquido en 50% Necesidades, 30% Calidad de Vida y 20% Ahorro / Reinversión.
                    </div>
                    <div style="margin-bottom:12px;">
                        <label style="font-size:0.76rem; color:#94a3b8; font-weight:700;">Ingreso Líquido Mensual (CLP):</label><br>
                        <input type="number" id="um-fin-income" class="sgp-um-input" value="950000" step="10000" style="max-width:220px; margin-top:4px;">
                    </div>
                    <div class="sgp-um-grid-3" id="um-fin-cards"></div>
                </div>
            </div>
        `;

        const lastTab = document.querySelector(".tab-content:last-of-type");
        if (lastTab && lastTab.parentNode) {
            lastTab.parentNode.insertBefore(microTab, lastTab.nextSibling);
        } else {
            navTabs.parentNode.appendChild(microTab);
        }

        const microBtn = document.createElement("button");
        microBtn.type = "button";
        microBtn.id = "sgp-tab-btn-microapps";
        microBtn.className = "tab-btn";
        microBtn.setAttribute("onclick", "switchTab('tab-microapps')");
        microBtn.innerHTML = `<i class="fa-solid fa-layer-group" style="color:var(--sgp-accent);"></i> <span>Caja de Microapps (6)</span>`;
        navTabs.appendChild(microBtn);

        wireUniversalMicroappsLogic(cid);
    }

    function wireUniversalMicroappsLogic(cid) {
        const load = (k, def) => {
            try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : def; } catch (e) { return def; }
        };
        const save = (k, v) => {
            try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
        };

        // 1. Kanban WIP=2
        const kbKey = `ah_um_kb_${cid}`;
        let kb = load(kbKey, [
            { id: "k1", col: "todo", text: "Definir prioridad principal de la semana" },
            { id: "k2", col: "doing", text: "Aplicar 1 bloque de Paso Cero (5 min)" }
        ]);
        const renderKb = () => {
            const board = document.getElementById("um-kb-board");
            if (!board) return;
            const cols = [
                { id: "todo", title: "📥 Por Hacer" },
                { id: "doing", title: "🔥 En Foco (Máx 2)" },
                { id: "done", title: "✅ Logrado" }
            ];
            board.innerHTML = cols.map(c => {
                const items = kb.filter(i => i.col === c.id);
                return `
                    <div class="sgp-um-col">
                        <div style="font-size:0.78rem; font-weight:800; margin-bottom:8px; display:flex; justify-content:space-between;">
                            <span>${c.title}</span>
                            <span>${c.id === "doing" ? `${items.length}/2` : items.length}</span>
                        </div>
                        ${items.map(i => `
                            <div class="sgp-um-item">
                                <div style="margin-bottom:5px;">${escapeHtml(i.text)}</div>
                                <div style="display:flex; gap:5px; flex-wrap:wrap;">
                                    ${c.id !== "todo" ? `<button type="button" class="sgp-btn-mini" data-kb-move="${i.id}:todo">←</button>` : ""}
                                    ${c.id !== "doing" ? `<button type="button" class="sgp-btn-mini" data-kb-move="${i.id}:doing">🔥 Foco</button>` : ""}
                                    ${c.id !== "done" ? `<button type="button" class="sgp-btn-mini" data-kb-move="${i.id}:done">✅</button>` : ""}
                                    <button type="button" class="sgp-btn-mini" data-kb-del="${i.id}" style="color:#f87171;">✕</button>
                                </div>
                            </div>
                        `).join("") || `<div style="font-size:0.75rem; color:#64748b;">Sin tarjetas</div>`}
                    </div>
                `;
            }).join("");
            board.querySelectorAll("[data-kb-move]").forEach(btn => {
                btn.onclick = () => {
                    const [id, dest] = btn.getAttribute("data-kb-move").split(":");
                    if (dest === "doing" && kb.filter(x => x.col === "doing").length >= 2) {
                        alert("⚠️ Límite WIP=2 alcanzado. Cierra o devuelve una tarjeta antes de activar otra.");
                        return;
                    }
                    const item = kb.find(x => x.id === id);
                    if (item) { item.col = dest; save(kbKey, kb); renderKb(); }
                };
            });
            board.querySelectorAll("[data-kb-del]").forEach(btn => {
                btn.onclick = () => { kb = kb.filter(x => x.id !== btn.getAttribute("data-kb-del")); save(kbKey, kb); renderKb(); };
            });
        };
        document.getElementById("um-kb-form")?.addEventListener("submit", (e) => {
            e.preventDefault();
            const inp = document.getElementById("um-kb-input");
            if (!inp || !inp.value.trim()) return;
            kb.unshift({ id: "k_" + Date.now(), col: "todo", text: inp.value.trim() });
            inp.value = ""; save(kbKey, kb); renderKb();
        });
        renderKb();

        // 2. GTD
        const gtdKey = `ah_um_gtd_${cid}`;
        let gtd = load(gtdKey, [{ id: "g1", ctx: "@trabajo", status: "Inbox", text: "Vaciar pendientes ruidosos aquí" }]);
        const renderGtd = () => {
            const box = document.getElementById("um-gtd-list");
            if (!box) return;
            box.innerHTML = gtd.map(g => `
                <div class="sgp-um-item" style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                    <div><span style="color:var(--sgp-accent); font-weight:800;">${escapeHtml(g.ctx)}</span> · <span style="color:#94a3b8;">[${escapeHtml(g.status)}]</span> ${escapeHtml(g.text)}</div>
                    <div style="display:flex; gap:4px;">
                        <button type="button" class="sgp-btn-mini" data-gtd-st="${g.id}:Próxima">🎯 Próxima</button>
                        <button type="button" class="sgp-btn-mini" data-gtd-st="${g.id}:Hecho">✅ Hecho</button>
                        <button type="button" class="sgp-btn-mini" data-gtd-del="${g.id}" style="color:#f87171;">✕</button>
                    </div>
                </div>
            `).join("") || `<div style="font-size:0.78rem; color:#64748b;">Inbox limpio ✨</div>`;
            box.querySelectorAll("[data-gtd-st]").forEach(b => {
                b.onclick = () => {
                    const [id, st] = b.getAttribute("data-gtd-st").split(":");
                    const it = gtd.find(x => x.id === id);
                    if (it) { it.status = st; save(gtdKey, gtd); renderGtd(); }
                };
            });
            box.querySelectorAll("[data-gtd-del]").forEach(b => {
                b.onclick = () => { gtd = gtd.filter(x => x.id !== b.getAttribute("data-gtd-del")); save(gtdKey, gtd); renderGtd(); };
            });
        };
        document.getElementById("um-gtd-form")?.addEventListener("submit", (e) => {
            e.preventDefault();
            const inp = document.getElementById("um-gtd-input");
            const ctx = document.getElementById("um-gtd-ctx")?.value || "@trabajo";
            if (!inp || !inp.value.trim()) return;
            gtd.unshift({ id: "g_" + Date.now(), ctx, status: "Inbox", text: inp.value.trim() });
            inp.value = ""; save(gtdKey, gtd); renderGtd();
        });
        renderGtd();

        // 3. Eisenhower
        const eiKey = `ah_um_ei_${cid}`;
        let ei = load(eiKey, { q1: [], q2: ["Proteger bloque estratégico semanal"], q3: [], q4: [] });
        const renderEi = () => {
            const grid = document.getElementById("um-ei-grid");
            if (!grid) return;
            const qs = [
                { id: "q1", label: "🔥 Q1: Hacer Ya", color: "#ef4444" },
                { id: "q2", label: "🌟 Q2: Agendar (Futuro)", color: "#10b981" },
                { id: "q3", label: "⏳ Q3: Condensar", color: "#f59e0b" },
                { id: "q4", label: "🗑️ Q4: Eliminar", color: "#94a3b8" }
            ];
            grid.innerHTML = qs.map(q => `
                <div class="sgp-um-col" style="border-top:3px solid ${q.color};">
                    <div style="font-size:0.78rem; font-weight:800; color:${q.color}; margin-bottom:6px;">${q.label}</div>
                    ${(ei[q.id] || []).map((txt, idx) => `
                        <div class="sgp-um-item" style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                            <span>• ${escapeHtml(txt)}</span>
                            <button type="button" class="sgp-btn-mini" data-ei-del="${q.id}:${idx}" style="color:#f87171;">✕</button>
                        </div>
                    `).join("") || `<div style="font-size:0.74rem; color:#64748b;">Vacío</div>`}
                </div>
            `).join("");
            grid.querySelectorAll("[data-ei-del]").forEach(b => {
                b.onclick = () => {
                    const [qId, i] = b.getAttribute("data-ei-del").split(":");
                    ei[qId].splice(Number(i), 1); save(eiKey, ei); renderEi();
                };
            });
        };
        document.getElementById("um-ei-form")?.addEventListener("submit", (e) => {
            e.preventDefault();
            const inp = document.getElementById("um-ei-input");
            const q = document.getElementById("um-ei-q")?.value || "q2";
            if (!inp || !inp.value.trim()) return;
            ei[q] = ei[q] || [];
            ei[q].unshift(inp.value.trim());
            inp.value = ""; save(eiKey, ei); renderEi();
        });
        renderEi();

        // 4. Paso Cero 5 Min
        const p0Key = `ah_um_p0_${cid}`;
        let p0Sec = 300, p0Timer = null;
        let p0Log = load(p0Key, []);
        const updP0 = () => {
            const d = document.getElementById("um-p0-display");
            if (d) d.textContent = `${String(Math.floor(p0Sec / 60)).padStart(2, "0")}:${String(p0Sec % 60).padStart(2, "0")}`;
        };
        const renderP0 = () => {
            const l = document.getElementById("um-p0-log");
            if (!l) return;
            l.innerHTML = p0Log.map(x => `<div class="sgp-um-item">✅ ${escapeHtml(x.text)} <span style="color:#64748b;">(${escapeHtml(x.date)})</span></div>`).join("") || `<div style="font-size:0.75rem; color:#64748b;">Aún sin registros.</div>`;
        };
        document.getElementById("um-p0-start")?.addEventListener("click", (e) => {
            if (p0Timer) { clearInterval(p0Timer); p0Timer = null; e.target.textContent = "▶ Continuar"; return; }
            e.target.textContent = "⏸ Pausar";
            p0Timer = setInterval(() => {
                if (p0Sec > 0) { p0Sec--; updP0(); }
                else { clearInterval(p0Timer); p0Timer = null; e.target.textContent = "▶ Iniciar 5:00"; }
            }, 1000);
        });
        document.getElementById("um-p0-reset")?.addEventListener("click", () => {
            if (p0Timer) { clearInterval(p0Timer); p0Timer = null; }
            p0Sec = 300; updP0();
            const sb = document.getElementById("um-p0-start");
            if (sb) sb.textContent = "▶ Iniciar 5:00";
        });
        document.getElementById("um-p0-done")?.addEventListener("click", () => {
            const inp = document.getElementById("um-p0-task");
            const txt = (inp && inp.value.trim()) || "Micro-arranque de 5 min completado";
            p0Log.unshift({ text: txt, date: new Date().toLocaleDateString("es-CL") });
            p0Log = p0Log.slice(0, 15);
            if (inp) inp.value = "";
            save(p0Key, p0Log); renderP0();
            document.getElementById("um-p0-reset")?.click();
        });
        renderP0();

        // 5. Inventario Cero Culpa
        const ccKey = `ah_um_cc_${cid}`;
        let cc = load(ccKey, []);
        const renderCc = () => {
            const box = document.getElementById("um-cc-list");
            if (!box) return;
            box.innerHTML = cc.map((c, i) => `
                <div class="sgp-um-item" style="display:flex; justify-content:space-between; align-items:center;">
                    <span>🌙 ${escapeHtml(c.text)} <span style="color:#64748b;">(${escapeHtml(c.date)})</span></span>
                    <button type="button" class="sgp-btn-mini" data-cc-del="${i}" style="color:#f87171;">✕</button>
                </div>
            `).join("") || `<div style="font-size:0.78rem; color:#64748b;">Registra tu primera victoria de hoy arriba.</div>`;
            box.querySelectorAll("[data-cc-del]").forEach(b => {
                b.onclick = () => { cc.splice(Number(b.getAttribute("data-cc-del")), 1); save(ccKey, cc); renderCc(); };
            });
        };
        document.getElementById("um-cc-form")?.addEventListener("submit", (e) => {
            e.preventDefault();
            const inp = document.getElementById("um-cc-input");
            if (!inp || !inp.value.trim()) return;
            cc.unshift({ text: inp.value.trim(), date: new Date().toLocaleDateString("es-CL") });
            inp.value = ""; save(ccKey, cc); renderCc();
        });
        renderCc();

        // 6. Finanzas 50/30/20
        const finKey = `ah_um_fin_${cid}`;
        const finInp = document.getElementById("um-fin-income");
        const renderFin = () => {
            const inc = Math.max(0, Number(finInp?.value || 950000));
            save(finKey, inc);
            const cards = document.getElementById("um-fin-cards");
            if (!cards) return;
            cards.innerHTML = `
                <div class="sgp-um-col" style="border-top:3px solid #60a5fa;"><div style="font-size:0.74rem; color:#60a5fa; font-weight:800;">50% NECESIDADES</div><div style="font-size:1.4rem; font-weight:800; color:#fff; margin:4px 0;">$ ${Math.round(inc * 0.5).toLocaleString("es-CL")}</div><div style="font-size:0.74rem; color:#94a3b8;">Vivienda, cuentas y base</div></div>
                <div class="sgp-um-col" style="border-top:3px solid #fbbf24;"><div style="font-size:0.74rem; color:#fbbf24; font-weight:800;">30% CALIDAD DE VIDA</div><div style="font-size:1.4rem; font-weight:800; color:#fff; margin:4px 0;">$ ${Math.round(inc * 0.3).toLocaleString("es-CL")}</div><div style="font-size:0.74rem; color:#94a3b8;">Ocio y bienestar sin culpa</div></div>
                <div class="sgp-um-col" style="border-top:3px solid #10b981;"><div style="font-size:0.74rem; color:#10b981; font-weight:800;">20% PAZ & REINVERSIÓN</div><div style="font-size:1.4rem; font-weight:800; color:#fff; margin:4px 0;">$ ${Math.round(inc * 0.2).toLocaleString("es-CL")}</div><div style="font-size:0.74rem; color:#94a3b8;">Reserva y proyectos</div></div>
            `;
        };
        if (finInp) {
            const savedInc = load(finKey, 950000);
            finInp.value = savedInc;
            finInp.addEventListener("input", renderFin);
            renderFin();
        }
    }

    // =========================================================================
    // 4. TOUR GUIADO UNIVERSAL (TUTORIAL INTERACTIVO EN TODOS LOS SGP)
    // =========================================================================
    function hasBespokeTour() {
        return (
            typeof window.startFernandaTour === "function" ||
            typeof window.startAgustinTour === "function" ||
            typeof window.startMatiasTour === "function"
        );
    }

    function buildTourSteps() {
        if (typeof window.getClientCustomTourSteps === "function") {
            const customSteps = window.getClientCustomTourSteps();
            if (Array.isArray(customSteps) && customSteps.length) {
                return customSteps;
            }
        }
        const name = detectClientName();
        const steps = [
            {
                tab: null,
                selector: null,
                icon: "🧭",
                title: `¡Bienvenido/a a tu Plan de Vuelo 2.0, ${name}!`,
                body: "Este es tu <strong>Sistema de Gestión Personal (SGP)</strong>. Reúne tu diagnóstico, tu horario semanal y tus microaplicaciones en un solo lugar, sin hojas sueltas.",
                tip: "✨ <strong>Cómo recorrerlo:</strong> Usa <em>Siguiente</em> para ver cada sección clave. Puedes minimizar esta tarjeta con <strong>Ver detrás</strong> cuando quieras probar algo."
            },
            {
                tab: null,
                selector: "#sgp-color-picker-btn",
                icon: "🎨",
                title: "Personaliza el Color de tu SGP",
                body: "Arriba a la derecha tienes el botón <strong>Color</strong>: puedes escoger cualquiera de los presets o elegir un color libremente. Todo tu panel se adapta y recuerda tu elección.",
                tip: "💡 <strong>Tip:</strong> En esta misma barra superior tienes <strong>Tour Guiado</strong> para repetir este recorrido cuando lo necesites."
            },
            {
                tab: null,
                selector: "nav.tabs, #main-nav-tabs, #tabs-navigation, #main-tabs-nav",
                icon: "🗂️",
                title: "Navegación Limpia y Estandarizada",
                body: "Desde estas pestañas te mueves por tu diagnóstico, tu horario, tu <strong>Caja Centralizada de Microapps</strong>, tu kit de herramientas y tus acuerdos.",
                tip: "✨ <strong>Sin redundancias:</strong> Ya no tienes decenas de pestañas sueltas; cada cosa tiene su casa clara."
            }
        ];

        const hasHorario = document.getElementById("tab-horario") || document.getElementById("tab-calendario");
        if (hasHorario) {
            const hId = document.getElementById("tab-horario") ? "tab-horario" : "tab-calendario";
            steps.push({
                tab: hId,
                selector: `#${hId} .schedule-grid-table, #${hId} .cal-app-container, #${hId}`,
                icon: "📅",
                title: "Mapeador 24H / Calendario Semanal",
                body: "Aquí ves tus <strong>168 horas de la semana</strong> en bloques visuales. Puedes pintar tus bloques, crear o editar categorías de color y exportar tu semana.",
                tip: "🛡️ <strong>Regla práctica:</strong> Blinda primero tu descanso y tus Ventanas de Oro antes de llenar de trabajo."
            });
        }

        if (document.getElementById("tab-microapps")) {
            steps.push({
                tab: "tab-microapps",
                selector: "#tab-microapps .sgp-central-box, #tab-microapps .subnav-pills, #tab-microapps",
                icon: "🧩",
                title: "Caja Centralizada de Microaplicaciones",
                body: "Aquí viven <strong>todas tus microapps interactivas en una sola pestaña</strong> (Kanban WIP=2, GTD, Eisenhower, Paso Cero, Cero Culpa, Finanzas, etc.), junto al mapa que indica en qué módulo está centralizada cada una.",
                tip: "🚀 <strong>Aportes de sesión:</strong> Cuando sumamos herramientas nuevas en una sesión, se integran dentro de estas cajas para mantener el orden."
            });
        }

        const hasTools = document.getElementById("tab-herramientas");
        if (hasTools) {
            steps.push({
                tab: "tab-herramientas",
                selector: "#tab-herramientas",
                icon: "🛠️",
                title: "Kit de Herramientas, Checklists e Imprimibles",
                body: "Aquí encuentras el respaldo metodológico de tus módulos prescritos, tus checklists interactivos con guardado automático y tus guías.",
                tip: "🎯 <strong>¡Todo listo!</strong> Cierra el tutorial y empieza explorando la pestaña que más necesites hoy."
            });
        }

        return steps;
    }

    function callTabSwitch(tabId, skipScroll) {
        if (!tabId) return;
        if (typeof window.switchDynamicTab === "function") {
            window.switchDynamicTab(tabId, skipScroll);
        } else if (typeof window.switchTab === "function") {
            window.switchTab(tabId, skipScroll);
        }
    }

    function positionTourSpotlight(targetEl) {
        const spot = document.getElementById("sgp-tour-spotlight");
        const card = document.getElementById("sgp-tour-card");
        if (!spot) return;
        if (!targetEl) {
            spot.classList.remove("active");
            return;
        }
        const rect = targetEl.getBoundingClientRect();
        if (rect.width < 4 || rect.height < 4) {
            spot.classList.remove("active");
            return;
        }
        const cardTop = card && card.classList.contains("active") ? card.getBoundingClientRect().top : window.innerHeight;
        const top = Math.max(4, rect.top - 6);
        const bottom = Math.min(cardTop - 10, rect.bottom + 6);
        if (bottom <= top + 12) {
            spot.classList.remove("active");
            return;
        }
        spot.style.top = top + "px";
        spot.style.left = Math.max(4, rect.left - 6) + "px";
        spot.style.width = Math.min(window.innerWidth - 8, rect.width + 12) + "px";
        spot.style.height = Math.max(24, bottom - top) + "px";
        spot.classList.add("active");
    }

    function renderTourStep() {
        const step = sgpState.tourSteps[sgpState.tourIndex];
        if (!step) return;
        if (step.tab) callTabSwitch(step.tab, true);

        const total = sgpState.tourSteps.length;
        document.getElementById("sgp-tour-pill").textContent = `TUTORIAL • ${sgpState.tourIndex + 1} DE ${total}`;
        document.getElementById("sgp-tour-min-summary").innerHTML = `<span>${step.icon}</span><span>${step.title}</span>`;
        document.getElementById("sgp-tour-title").innerHTML = `<span>${step.icon}</span><span>${step.title}</span>`;
        document.getElementById("sgp-tour-body").innerHTML = step.body;
        document.getElementById("sgp-tour-tip").innerHTML = step.tip;
        document.getElementById("sgp-tour-dots").innerHTML = sgpState.tourSteps.map((_, idx) => {
            const cls = idx < sgpState.tourIndex ? "done" : (idx === sgpState.tourIndex ? "current" : "");
            return `<span class="sgp-tour-dot ${cls}"></span>`;
        }).join("");

        const prev = document.getElementById("sgp-tour-prev");
        const next = document.getElementById("sgp-tour-next");
        if (prev) prev.style.visibility = sgpState.tourIndex === 0 ? "hidden" : "visible";
        if (next) next.innerHTML = sgpState.tourIndex === total - 1 ? `<i class="fa-solid fa-check"></i> ¡Listo!` : `Siguiente <i class="fa-solid fa-arrow-right"></i>`;

        setTimeout(() => {
            const target = step.selector ? document.querySelector(step.selector) : null;
            if (target) {
                const absTop = target.getBoundingClientRect().top + window.scrollY;
                window.scrollTo({ top: Math.max(0, absTop - 70), behavior: "smooth" });
                setTimeout(() => positionTourSpotlight(target), 260);
            } else {
                positionTourSpotlight(null);
            }
        }, 80);
    }

    window.startSgpUniversalTour = function (idx) {
        sgpState.tourSteps = buildTourSteps();
        sgpState.tourIndex = typeof idx === "number" ? idx : 0;
        sgpState.tourOpen = true;
        document.body.classList.add("sgp-tour-active");
        const card = document.getElementById("sgp-tour-card");
        if (card) {
            card.classList.add("active");
            card.classList.remove("minimized");
        }
        renderTourStep();
    };

    window.closeSgpUniversalTour = function (respectChk) {
        sgpState.tourOpen = false;
        document.body.classList.remove("sgp-tour-active");
        document.getElementById("sgp-tour-spotlight")?.classList.remove("active");
        document.getElementById("sgp-tour-card")?.classList.remove("active");
        const chk = document.getElementById("sgp-tour-dont-show");
        if (respectChk && chk && chk.checked) {
            try { localStorage.setItem(`ah_sgp_tour_seen_${sgpState.clientId}`, "true"); } catch (e) {}
        }
    };

    function injectUniversalTourUI() {
        if (hasBespokeTour()) return;

        const container = getHeaderActionsContainer();
        if (container && !document.getElementById("sgp-tour-launch-btn")) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.id = "sgp-tour-launch-btn";
            btn.className = "sgp-header-pill sgp-header-pill-tour";
            btn.innerHTML = `<i class="fa-solid fa-graduation-cap"></i> <span>Tour Guiado</span>`;
            btn.addEventListener("click", () => window.startSgpUniversalTour(0));
            const colorBtn = document.getElementById("sgp-color-picker-btn");
            if (colorBtn && colorBtn.nextSibling) {
                container.insertBefore(btn, colorBtn.nextSibling);
            } else {
                container.appendChild(btn);
            }
        }

        if (!document.getElementById("sgp-tour-card")) {
            const spot = document.createElement("div");
            spot.id = "sgp-tour-spotlight";
            spot.className = "sgp-tour-spotlight";
            document.body.appendChild(spot);

            const card = document.createElement("div");
            card.id = "sgp-tour-card";
            card.className = "sgp-tour-card";
            card.setAttribute("role", "dialog");
            card.setAttribute("aria-label", "Tutorial interactivo del Plan de Vuelo");
            card.innerHTML = `
                <div class="sgp-tour-head">
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <span id="sgp-tour-pill" class="sgp-tour-pill">TUTORIAL • 1 DE 5</span>
                        <span id="sgp-tour-min-summary" class="sgp-tour-min-summary"></span>
                    </div>
                    <div style="display:flex; align-items:center; gap:6px;">
                        <button type="button" id="sgp-tour-min-btn" class="sgp-btn-mini"><i class="fa-solid fa-eye"></i> Ver detrás</button>
                        <button type="button" id="sgp-tour-close-x" class="sgp-color-close" title="Cerrar">&times;</button>
                    </div>
                </div>
                <div class="sgp-tour-collapsible">
                    <h3 id="sgp-tour-title" class="sgp-tour-title"></h3>
                    <p id="sgp-tour-body" class="sgp-tour-body"></p>
                    <div id="sgp-tour-tip" class="sgp-tour-tip"></div>
                    <div id="sgp-tour-dots" class="sgp-tour-dots"></div>
                    <div class="sgp-tour-footer">
                        <label class="sgp-tour-remember">
                            <input type="checkbox" id="sgp-tour-dont-show" checked>
                            <span>No mostrar automáticamente al entrar</span>
                        </label>
                        <div style="display:flex; gap:7px; align-items:center;">
                            <button type="button" id="sgp-tour-prev" class="sgp-btn-mini"><i class="fa-solid fa-arrow-left"></i> Anterior</button>
                            <button type="button" id="sgp-tour-skip" class="sgp-btn-mini">Cerrar</button>
                            <button type="button" id="sgp-tour-next" class="sgp-btn-accent">Siguiente <i class="fa-solid fa-arrow-right"></i></button>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(card);

            document.getElementById("sgp-tour-min-btn")?.addEventListener("click", () => {
                const isMin = card.classList.toggle("minimized");
                const minBtn = document.getElementById("sgp-tour-min-btn");
                if (minBtn) {
                    minBtn.innerHTML = isMin
                        ? `<i class="fa-solid fa-chevron-up"></i> Expandir`
                        : `<i class="fa-solid fa-eye"></i> Ver detrás`;
                }
            });
            document.getElementById("sgp-tour-close-x")?.addEventListener("click", () => window.closeSgpUniversalTour(true));
            document.getElementById("sgp-tour-skip")?.addEventListener("click", () => window.closeSgpUniversalTour(true));
            document.getElementById("sgp-tour-prev")?.addEventListener("click", () => {
                if (sgpState.tourIndex > 0) { sgpState.tourIndex--; renderTourStep(); }
            });
            document.getElementById("sgp-tour-next")?.addEventListener("click", () => {
                if (sgpState.tourIndex < sgpState.tourSteps.length - 1) {
                    sgpState.tourIndex++;
                    renderTourStep();
                } else {
                    window.closeSgpUniversalTour(true);
                }
            });

            window.addEventListener("keydown", (e) => {
                if (!sgpState.tourOpen) return;
                const tag = (document.activeElement && document.activeElement.tagName) || "";
                if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
                if (e.key === "Escape") window.closeSgpUniversalTour(true);
                else if (e.key === "ArrowRight") document.getElementById("sgp-tour-next")?.click();
                else if (e.key === "ArrowLeft") document.getElementById("sgp-tour-prev")?.click();
            });
            window.addEventListener("resize", () => {
                if (!sgpState.tourOpen) return;
                const st = sgpState.tourSteps[sgpState.tourIndex];
                positionTourSpotlight(st && st.selector ? document.querySelector(st.selector) : null);
            });
        }

        // Auto-abrir en la primera visita una vez desbloqueado el PIN
        const seenKey = `ah_sgp_tour_seen_${sgpState.clientId}`;
        try {
            if (localStorage.getItem(seenKey) === "true") return;
        } catch (e) {}

        const isPinLocked = () => {
            const ov = document.getElementById("client-auth-overlay");
            if (!ov) return false;
            const st = window.getComputedStyle(ov);
            return !ov.classList.contains("unlocked") && st.display !== "none" && st.visibility !== "hidden";
        };

        if (!isPinLocked()) {
            setTimeout(() => {
                try {
                    if (localStorage.getItem(seenKey) !== "true") window.startSgpUniversalTour(0);
                } catch (e) {}
            }, 550);
        } else {
            const ov = document.getElementById("client-auth-overlay");
            if (ov && typeof MutationObserver !== "undefined") {
                const obs = new MutationObserver(() => {
                    if (!isPinLocked()) {
                        obs.disconnect();
                        setTimeout(() => {
                            try {
                                if (localStorage.getItem(seenKey) !== "true") window.startSgpUniversalTour(0);
                            } catch (e) {}
                        }, 420);
                    }
                });
                obs.observe(ov, { attributes: true, attributeFilter: ["class", "style"] });
            }
        }
    }

    // =========================================================================
    // 5. BOOTSTRAP
    // =========================================================================
    function initSgpExperience() {
        const hasTabs = document.querySelector("nav.tabs, #main-nav-tabs, #tabs-navigation, #main-tabs-nav");
        if (!hasTabs) return;

        sgpState.clientId = detectClientId();
        sgpState.clientName = detectClientName();

        centralizeExistingCustomSgp();
        buildWorkspaceShell();
        injectColorPickerUI();
        injectUniversalTourUI();

        // Observar cambios dinámicos en nav.tabs (p. ej. plan.html o demo al mostrar módulos)
        if (typeof MutationObserver !== "undefined") {
            let navSyncTimer = null;
            const navObs = new MutationObserver(() => {
                if (navSyncTimer) clearTimeout(navSyncTimer);
                navSyncTimer = setTimeout(syncNavigationUI, 50);
            });
            navObs.observe(hasTabs, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "class"] });
        }

        // Respetar hash inicial o última pestaña visitada en esta sesión
        try {
            const hash = window.location.hash.replace("#", "").toLowerCase();
            if (hash) {
                const targetId = hash.startsWith("tab-") ? hash : "tab-" + hash;
                if (sgpState.movedPaneMap[targetId] || document.getElementById(targetId)) {
                    callTabSwitch(targetId, true);
                }
            } else {
                const lastTab = sessionStorage.getItem(`ah_sgp_last_tab_${sgpState.clientId}`);
                if (lastTab && (sgpState.movedPaneMap[lastTab] || document.getElementById(lastTab))) {
                    callTabSwitch(lastTab, true);
                }
            }
        } catch (e) {}
    }

    window.SgpExperience = {
        init: initSgpExperience,
        applyColor: applySgpThemeColor,
        switchMicroapp: activateMicroappPane,
        syncNav: syncNavigationUI,
        refreshAddons: () => {
            sgpState.clientName = detectClientName();
            syncNavigationUI();
            return hydrateSessionAddons();
        }
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => setTimeout(initSgpExperience, 40));
    } else {
        setTimeout(initSgpExperience, 40);
    }
})();
