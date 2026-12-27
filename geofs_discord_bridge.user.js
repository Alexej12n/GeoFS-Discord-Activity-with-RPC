// ==UserScript==
// @name         GeoFS Discord Rich Presence Bridge
// @namespace    http://tampermonkey.net
// @version      1.3.6
// @description  GeoFS Discord Rich Presence + Settings menu in options bar
// @match        https://www.geo-fs.com/geofs.php*
// @match        https://geo-fs.com/geofs.php*
// @match        https://*.geo-fs.com/geofs.php*
// @grant        GM_xmlhttpRequest
// @grant        unsafeWindow
// @connect      127.0.0.1
// @connect      localhost
// ==/UserScript==

(function() {
    'use strict';

    const pageWin = (typeof unsafeWindow !== "undefined") ? unsafeWindow : window;

    const STORAGE_KEY = "geofs_discord_rpc_settings_v2";
    const defaultSettings = {
        enabled: true,
        route: "state",
        flightInfo: "details",
        plane: "state"
    };

    function loadSettings() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
            return { ...defaultSettings, ...saved };
        } catch (e) {
            return { ...defaultSettings };
        }
    }

    function saveSettings(settings) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
        } catch (e) {}
    }

    let rpcSettings = loadSettings();

    function injectDiscordOptionsSection() {
        if (document.getElementById("geofs-discord-options-header")) return;

        const optionsList =
            document.querySelector(".geofs-preference-list") ||
            document.querySelector(".geofs-ui-left .geofs-list") ||
            Array.from(document.querySelectorAll("ul, div")).find(el =>
                el.textContent &&
                el.textContent.includes("General") &&
                el.textContent.includes("Controls") &&
                el.textContent.includes("Global Traffic") &&
                el.children.length >= 6
            );

        if (!optionsList) return;

        const isUl = optionsList.tagName === "UL";
        const headerItem = document.createElement(isUl ? "li" : "div");
        headerItem.id = "geofs-discord-options-header";
        headerItem.className = "geofs-list-collapsible-item";
        headerItem.textContent = "Discord";

        const contentBox = document.createElement(isUl ? "li" : "div");
        contentBox.id = "geofs-discord-options-content";
        contentBox.style.display = "none";
        contentBox.style.padding = "6px 14px 12px 26px";
        contentBox.style.fontSize = "13px";
        contentBox.style.color = "#333";

        const makeRow = (labelText, settingKey, optionsListItems, isBoolean = false) => {
            const row = document.createElement("div");
            row.style.display = "flex";
            row.style.justifyContent = "space-between";
            row.style.alignItems = "center";
            row.style.marginBottom = "8px";
            row.style.gap = "8px";

            const label = document.createElement("span");
            label.textContent = labelText;
            label.style.flex = "1";

            const select = document.createElement("select");
            select.style.padding = "3px 6px";
            select.style.borderRadius = "3px";
            select.style.border = "1px solid #bbb";
            select.style.background = "#fff";
            select.style.color = "#222";
            select.style.fontSize = "12px";
            select.style.cursor = "pointer";

            optionsListItems.forEach(opt => {
                const o = document.createElement("option");
                o.value = opt.value;
                o.textContent = opt.text;
                const currentVal = isBoolean ? String(rpcSettings[settingKey]) : rpcSettings[settingKey];
                if (currentVal === opt.value) o.selected = true;
                select.appendChild(o);
            });

            select.addEventListener("change", () => {
                rpcSettings[settingKey] = isBoolean ? (select.value === "true") : select.value;
                saveSettings(rpcSettings);
            });

            row.appendChild(label);
            row.appendChild(select);
            return row;
        };

        const positionOptions = [
            { value: "details", text: "Details" },
            { value: "state", text: "State" },
            { value: "off", text: "Off" }
        ];

        contentBox.appendChild(makeRow("Show activity on Discord", "enabled", [
            { value: "true", text: "On" },
            { value: "false", text: "Off" }
        ], true));
        contentBox.appendChild(makeRow("Dep → Arv (if flightplan)", "route", positionOptions));
        contentBox.appendChild(makeRow("Flight infos", "flightInfo", positionOptions));
        contentBox.appendChild(makeRow("Current plane", "plane", positionOptions));

        let expanded = false;
        headerItem.addEventListener("click", (e) => {
            e.stopPropagation();
            expanded = !expanded;
            contentBox.style.display = expanded ? "block" : "none";
            headerItem.classList.toggle("geofs-expanded", expanded);
        });

        contentBox.addEventListener("click", (e) => e.stopPropagation());

        optionsList.appendChild(headerItem);
        optionsList.appendChild(contentBox);
    }

    setInterval(injectDiscordOptionsSection, 1500);

    let wasOnGround = true;
    let lastAirVerticalSpeed = 0;
    let landingStatsUntil = 0;
    let lastLandingFpm = 0;
    let lastLandingScore = 0;
    let cachedRoute = { departure: "", destination: "" };
    let cachedAtcAlt = 0;

    function distanceToRunwayMeters(lat, lon, rw) {
        const t1 = rw.threshold1 || rw.threshold;
        const t2 = rw.threshold2;
        if (!t1) return Infinity;

        const latScale = 111320;
        const lonScale = 111320 * Math.cos((lat * Math.PI) / 180);

        const px = (lon - t1[1]) * lonScale;
        const py = (lat - t1[0]) * latScale;

        if (!t2) return Math.hypot(px, py);

        const bx = (t2[1] - t1[1]) * lonScale;
        const by = (t2[0] - t1[0]) * latScale;
        const lenSq = bx * bx + by * by;
        if (lenSq === 0) return Math.hypot(px, py);

        const t = Math.max(0, Math.min(1, (px * bx + py * by) / lenSq));
        return Math.hypot(px - t * bx, py - t * by);
    }

    function getRunwayStatus(g, lat, lon) {
        if (!g || !g.runways || !g.runways.nearRunways) {
            return { icao: "", onRunway: false, runwayName: "" };
        }
        let nearestIcao = "";
        let minAirportDist = Infinity;
        let onRunway = false;
        let runwayName = "";

        for (const key in g.runways.nearRunways) {
            const rw = g.runways.nearRunways[key];
            const t1 = rw && (rw.threshold1 || rw.threshold);
            if (!t1) continue;

            const dAirport = Math.hypot(lat - t1[0], lon - t1[1]);
            if (dAirport < minAirportDist) {
                minAirportDist = dAirport;
                nearestIcao = rw.icao || "";
            }

            const distToCenterline = distanceToRunwayMeters(lat, lon, rw);
            const halfWidth = ((rw.width || 45) / 2) + 18;
            if (distToCenterline <= halfWidth) {
                onRunway = true;
                runwayName = rw.name || rw.ident || "";
            }
        }
        return { icao: nearestIcao, onRunway, runwayName };
    }

    function getTargetAltitude(g) {
        try {
            if (g && g.atc) {
                if (typeof g.atc.targetAltitude === "number" && g.atc.targetAltitude > 0) {
                    cachedAtcAlt = g.atc.targetAltitude;
                } else if (g.atc.clearance && typeof g.atc.clearance.altitude === "number" && g.atc.clearance.altitude > 0) {
                    cachedAtcAlt = g.atc.clearance.altitude;
                }
            }

            const allTexts = document.querySelectorAll(".geofs-atc-message, .geofs-radio-message, .geofs-atc, [class*='atc']");
            for (let i = allTexts.length - 1; i >= 0; i--) {
                const txt = allTexts[i].textContent || "";
                const flMatch = txt.match(/\bFL\s*(\d{2,3})\b/i);
                if (flMatch) {
                    cachedAtcAlt = parseInt(flMatch[1], 10) * 100;
                    break;
                }
                const ftMatch = txt.match(/\b(\d{4,5})\s*(?:ft|feet)\b/i);
                if (ftMatch) {
                    cachedAtcAlt = parseInt(ftMatch[1], 10);
                    break;
                }
            }

            if (cachedAtcAlt > 0) return cachedAtcAlt;

            if (g && g.autopilot && g.autopilot.values && g.autopilot.values.altitude) {
                return Number(g.autopilot.values.altitude) || 0;
            }
        } catch (e) {}
        return 0;
    }

    function getFlightPlanRoute(g) {
        try {
            const fp = g && (g.flightPlan || (g.nav && g.nav.flightPlan));
            let wpts = null;

            if (fp) {
                if (typeof fp.export === "function") {
                    const exp = fp.export();
                    if (Array.isArray(exp)) wpts = exp;
                    else if (exp && Array.isArray(exp.waypoints)) wpts = exp.waypoints;
                }
                if (!wpts) {
                    for (const key of Object.keys(fp)) {
                        const val = fp[key];
                        if (Array.isArray(val) && val.length >= 2 && val[0] && typeof val[0] === "object") {
                            if ("ident" in val[0] || "icao" in val[0] || "lat" in val[0] || "name" in val[0]) {
                                wpts = val;
                                break;
                            }
                        }
                    }
                }
            }

            if (Array.isArray(wpts) && wpts.length >= 2) {
                const getIdent = (w) => {
                    if (!w) return "";
                    if (typeof w === "string") return w.trim().toUpperCase();
                    return String(w.ident || w.icao || w.code || w.name || "").trim().toUpperCase();
                };
                const dep = getIdent(wpts[0]);
                const dst = getIdent(wpts[wpts.length - 1]);
                if (dep && dst && dep !== dst) {
                    cachedRoute = { departure: dep, destination: dst };
                    return cachedRoute;
                }
            }

            const wptHeader = Array.from(document.querySelectorAll("div, span, th")).find(
                el => el.children.length === 0 && (el.textContent || "").trim() === "WPT"
            );
            if (wptHeader) {
                const container = wptHeader.parentElement && wptHeader.parentElement.parentElement;
                if (container) {
                    const found = [];
                    container.querySelectorAll("div, span, td, li").forEach(node => {
                        if (node.children.length === 0) {
                            const txt = (node.textContent || "").trim();
                            const rect = node.getBoundingClientRect();
                            const hdrRect = wptHeader.getBoundingClientRect();
                            if (Math.abs(rect.left - hdrRect.left) < 40 && rect.top > hdrRect.bottom) {
                                if (/^[A-Z0-9]{2,6}$/.test(txt) && txt !== "WPT") {
                                    if (found[found.length - 1] !== txt) found.push(txt);
                                }
                            }
                        }
                    });
                    if (found.length >= 2 && found[0] !== found[found.length - 1]) {
                        cachedRoute = { departure: found[0], destination: found[found.length - 1] };
                        return cachedRoute;
                    }
                }
            }
        } catch (e) {}
        return cachedRoute;
    }

    function calculateLandingScore(fpmAbs) {
        if (fpmAbs <= 60) return 10;
        if (fpmAbs <= 110) return 9;
        if (fpmAbs <= 160) return 8;
        if (fpmAbs <= 220) return 7;
        if (fpmAbs <= 300) return 6;
        if (fpmAbs <= 400) return 5;
        if (fpmAbs <= 520) return 4;
        if (fpmAbs <= 650) return 3;
        if (fpmAbs <= 800) return 2;
        return 1;
    }

    const baseUrl = "http://" + "127.0.0.1:8765";

    setInterval(() => {
        const g = pageWin.geofs;
        if (!g || !g.aircraft || !g.aircraft.instance) return;

        const inst = g.aircraft.instance;
        const vals = (g.animation && g.animation.values) ? g.animation.values : {};
        const pos = inst.llaLocation || [0, 0, 0];

        const alt = Math.round(vals.altitude ?? (pos[2] * 3.28084) ?? 0);
        const groundElev = Math.round(vals.groundElevationFeet ?? 0);
        const agl = Math.max(0, alt - groundElev);
        const speed = Math.round(vals.kcas ?? vals.groundSpeedKnt ?? 0);
        const vspeed = Math.round(vals.verticalSpeed ?? 0);
        const onGround = Boolean(vals.groundContact ?? inst.groundContact);

        if (!onGround) {
            lastAirVerticalSpeed = vspeed;
        } else if (!wasOnGround && onGround) {
            lastLandingFpm = Math.round(Math.abs(lastAirVerticalSpeed || vspeed));
            lastLandingScore = calculateLandingScore(lastLandingFpm);
            landingStatsUntil = Date.now() + 25000;
        }
        wasOnGround = onGround;

        const rwInfo = getRunwayStatus(g, pos[0], pos[1]);
        const targetAlt = getTargetAltitude(g);
        const route = getFlightPlanRoute(g);
        const aircraftName = (inst.aircraftRecord && inst.aircraftRecord.name) ? inst.aircraftRecord.name : "Aircraft";

        GM_xmlhttpRequest({
            method: "POST",
            url: baseUrl + "/update",
            headers: { "Content-Type": "application/json" },
            data: JSON.stringify({
                altitude: alt,
                agl: agl,
                speed: speed,
                vspeed: vspeed,
                onGround: onGround,
                onRunway: rwInfo.onRunway,
                runwayName: rwInfo.runwayName,
                nearestIcao: rwInfo.icao,
                targetAltitude: targetAlt,
                showLandingStats: Date.now() < landingStatsUntil,
                landingFpm: lastLandingFpm,
                landingScore: lastLandingScore,
                aircraft: aircraftName,
                departure: route.departure,
                destination: route.destination,
                settings: rpcSettings
            })
        });
    }, 2000);
    
    window.addEventListener("beforeunload", () => {
        try {
            GM_xmlhttpRequest({
                method: "POST",
                url: baseUrl + "/shutdown",
                headers: { "Content-Type": "application/json" },
                data: "{}"
            });
        } catch (e) {}
    });
})();
