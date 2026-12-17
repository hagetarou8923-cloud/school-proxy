"use strict";

const favicon = document.getElementById("favicon");
const brand = document.getElementById("brand");
const heroTitle = document.getElementById("hero-title");
const cloakButton = document.getElementById("cloak-toggle");

const normal = {
  title: document.title,
  brand: brand?.textContent ?? "",
  hero: heroTitle?.textContent ?? "",
  favicon: favicon.href,
};

// Docs-like favicon so the tab reads as an ordinary school document.
const CLOAK_FAVICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect x='6' y='3' width='20' height='26' rx='2' fill='%234285f4'/%3E%3Cpath d='M11 12h10M11 17h10M11 22h6' stroke='white' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E";

const cloaked = {
  title: "マイドライブ - Google ドライブ",
  brand: "Google ドライブ",
  hero: "マイドライブ",
};

function applyCloak(on) {
  document.title = on ? cloaked.title : normal.title;
  if (brand) brand.textContent = on ? cloaked.brand : normal.brand;
  if (heroTitle) heroTitle.textContent = on ? cloaked.hero : normal.hero;
  favicon.href = on ? CLOAK_FAVICON : normal.favicon;
  if (cloakButton) cloakButton.textContent = on ? "表示を戻す" : "シークレット表示";
  localStorage.setItem("cloak", on ? "1" : "0");
}

applyCloak(localStorage.getItem("cloak") === "1");

cloakButton?.addEventListener("click", () => {
  applyCloak(localStorage.getItem("cloak") !== "1");
});

// Open the current proxied page in a popup whose history starts at about:blank.
document.getElementById("open-tab")?.addEventListener("click", () => {
  const src = document.getElementById("uv-frame")?.src;
  if (!src || src === "about:blank") return;
  const win = window.open("about:blank", "_blank");
  if (!win) return;
  win.location.replace(src);
});
