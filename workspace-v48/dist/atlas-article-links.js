import { missionFocus, missionZones } from "./atlas-data.js";
import {
  appendGuidePanel, appendMissionLinks, appendSideMissionLinks,
  sectorLinks, zoneLinks
} from "./atlas-guide-links.mjs";
import {wildZoneFieldbookMarkup,wildZone18RouteMarkup} from "./wild-zone-fieldbook.mjs";

// Sites serves the same article from its canonical extensionless route.
const page = location.pathname.split("/").filter(Boolean).at(-1)?.replace(/\.html$/i, "") + ".html";
const byId = id => document.getElementById(id);
const zonePages = ["maps.html", "alphas.html", "items.html"];

if (zonePages.includes(page)) {
  for (let number = 1; number <= 20; number++) {
    const card = byId("zone-" + number);
    if (page === "maps.html") card?.insertAdjacentHTML("beforeend", wildZoneFieldbookMarkup(number));
    if (page === "alphas.html" && number === 18) card?.insertAdjacentHTML("beforeend", wildZone18RouteMarkup(true));
    appendGuidePanel(card, "Maps, photographs and written notes", zoneLinks(number, page));
  }
}

if (page === "sector-maps.html") {
  for (const card of document.querySelectorAll(".extra-sector")) {
    const [district, number] = card.id.split("-");
    appendGuidePanel(card, "Related sector guides", sectorLinks(district, Number(number), page),
      "The photograph supports orientation. Use the reviewed outline to find the area on the interactive map.");
  }
}

if (page === "walkthrough.html" || page === "journey.html") {
  for (const card of document.querySelectorAll("[id^='mission-']")) {
    const number = Number(card.id.slice(8));
    if (number >= 1 && number <= 42) appendMissionLinks(card, number, missionFocus[number], missionZones[number]);
  }
}

if (page === "side-missions.html") {
  for (const card of document.querySelectorAll("article[id^='quest-']")) {
    const start = [...card.querySelectorAll("p")].find(p => p.querySelector("strong")?.textContent.trim() === "Start:");
    appendSideMissionLinks(card, card.id.slice(6), start?.textContent ?? "");
  }
}

if (page === "items.html") {
  appendGuidePanel(document.querySelector(".mast"), "Colorful Screw locations", [
    { href: "sector-maps.html", label: "Sector photographs and written clues" },
    { href: "atlas-explorer.html", label: "Find items and Colorful Screws in the Atlas" }
  ]);
}

if (page === "shiny-hunting.html") {
  appendGuidePanel(document.querySelector("main"), "Wild Zone and Mega Dimension hunting locations", [
    { href: "maps.html", label: "Every Wild Zone map" },
    { href: "hyperspace-maps.html", label: "Hyperspace maps and written directions" }
  ]);
}

if (page === "hyperspace-maps.html" || page === "mega-dimension.html") {
  const companion = page === "mega-dimension.html" ?
    { href: "hyperspace-maps.html", label: "Hyperspace maps and written directions" } :
    { href: "mega-dimension.html", label: "Mega Dimension mission guide" };
  appendGuidePanel(document.querySelector(".mast"), "Mega Dimension field guides", [
    companion
  ], "Distortion locations move. Follow the portal shown in your current game.");
}
