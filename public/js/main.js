"use strict";

const form = document.getElementById("uv-form");
const address = document.getElementById("uv-address");
const searchEngine = document.getElementById("uv-search-engine");
const error = document.getElementById("uv-error");
const errorCode = document.getElementById("uv-error-code");
const status = document.getElementById("uv-status");
const frame = document.getElementById("uv-frame");
const frameWrap = document.getElementById("frame-wrap");
const connection = new BareMux.BareMuxConnection("/baremux/worker.js");

function wispUrl() {
  const scheme = location.protocol === "https:" ? "wss" : "ws";
  return `${scheme}://${location.host}/wisp/`;
}

async function useEpoxyTransport() {
  if ((await connection.getTransport()) === "/epoxy/index.mjs") return;
  await connection.setTransport("/epoxy/index.mjs", [{ wisp: wispUrl() }]);
}

function showError(message, err) {
  status.textContent = "";
  error.textContent = message;
  errorCode.textContent = err ? String(err) : "";
}

async function navigate(raw) {
  error.textContent = "";
  errorCode.textContent = "";
  status.textContent = "起動中…";

  try {
    await registerSW();
  } catch (err) {
    showError("Service Worker の登録に失敗しました。", err);
    return;
  }

  try {
    await useEpoxyTransport();
  } catch (err) {
    showError("プロキシ転送の初期化に失敗しました。", err);
    return;
  }

  const target = search(raw, searchEngine.value);
  document.body.classList.add("framed");
  frameWrap.hidden = false;
  frame.src = __uv$config.prefix + __uv$config.encodeUrl(target);
  status.textContent = "読み込み中…";

  frame.addEventListener(
    "load",
    () => {
      status.textContent = "";
    },
    { once: true }
  );
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const raw = address.value.trim();
  if (!raw) return;
  navigate(raw);
});

for (const chip of document.querySelectorAll(".chip")) {
  chip.addEventListener("click", () => {
    const url = chip.dataset.url;
    if (!url) return;
    address.value = url;
    navigate(url);
  });
}

document.getElementById("close-frame").addEventListener("click", () => {
  frame.src = "about:blank";
  frameWrap.hidden = true;
  document.body.classList.remove("framed");
});

// Supports shareable links like https://<host>/?q=https://example.com
const initial = new URLSearchParams(location.search).get("q");
if (initial) {
  address.value = initial;
  navigate(initial);
}
