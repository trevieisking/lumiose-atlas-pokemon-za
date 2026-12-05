import { missionFocus, missionZones } from "./atlas-data.js";
import {
  appendGuidePanel,
  sectorLinks, zoneLinks
} from "./atlas-guide-links.mjs";
import {appendStoryRouteMap, appendSideRouteMap, appendHyperspaceRouteMap, sideRouteStart} from "./atlas-route-maps.mjs";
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
    if (number >= 1 && number <= 42) appendStoryRouteMap(card, number, missionFocus[number], missionZones[number]);
  }
}

if (page === "side-missions.html") {
  for (const card of document.querySelectorAll("article[id^='quest-']")) {
    appendSideRouteMap(card, card.id.slice(6), sideRouteStart(card));
  }
}


if (page === "journey.html") {
  for (const answer of document.querySelectorAll(".route-answer")) {
    const row = answer.closest("li");
    const link = row?.querySelector(':scope > a[href^="side-missions.html#quest-"]');
    const start = row?.querySelector(":scope > small")?.textContent.split(" · ")[0] || "";
    if (link) appendSideRouteMap(answer, link.getAttribute("href").split("#quest-")[1], start, {compact:true});
  }
}

if (page === "journey.html" || page === "mega-dimension.html") {
  for (const card of document.querySelectorAll('[id^="hyper-"]')) {
    if (/^hyper-\d+$/.test(card.id)) appendHyperspaceRouteMap(card, Number(card.id.slice(6)));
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
