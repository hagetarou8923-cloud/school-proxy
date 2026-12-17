"use strict";

const stockSW = "/uv/sw.js";
const swAllowedHostnames = ["localhost", "127.0.0.1"];

// register() can resolve before the worker is active; wait for activation so the
// very first proxied navigation is intercepted.
async function registerSW() {
  if (!navigator.serviceWorker) {
    if (
      location.protocol !== "https:" &&
      !swAllowedHostnames.includes(location.hostname)
    ) {
      throw new Error("Service Worker requires HTTPS or localhost.");
    }
    throw new Error("This browser does not support service workers.");
  }

  const registration = await navigator.serviceWorker.register(stockSW);
  if (registration.active) return;

  const worker = registration.installing || registration.waiting;
  if (!worker) return;

  await new Promise((resolve) => {
    worker.addEventListener("statechange", () => {
      if (worker.state === "activated" || worker.state === "redundant") {
        resolve();
      }
    });
  });
}
