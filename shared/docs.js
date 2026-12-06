(function () {
  const scriptUrl = document.currentScript.src;
  const storageKey = "uet-s2-theme";
  const toggles = () => document.querySelectorAll("[data-doc-theme-toggle]");

  function applyTheme(theme, save) {
    const value = theme === "light" ? "light" : "dark";
    document.body.dataset.theme = value;
    toggles().forEach((toggle) => {
      toggle.checked = value === "light";
      toggle.setAttribute("aria-checked", String(toggle.checked));
    });
    if (save) {
      try { localStorage.setItem(storageKey, value); } catch (e) {}
    }
  }

  function initTheme() {
    let theme = "dark";
    try { theme = localStorage.getItem(storageKey) || "dark"; } catch (e) {}
    applyTheme(theme, false);
    toggles().forEach((toggle) => {
      toggle.addEventListener("change", () => applyTheme(toggle.checked ? "light" : "dark", true));
    });
  }

  function updateValue(data, field) {
    const value = data[field];
    if (typeof value === "string") return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
    return "";
  }

  function updateElements(scope, attribute) {
    return Array.from(scope.querySelectorAll("[" + attribute + "]"))
      .filter((element) => element.closest("[data-update-slug]") === scope);
  }

  function updateField(element, attribute, suffix) {
    const key = element.getAttribute(attribute).trim();
    return key ? key + "_" + suffix : suffix;
  }

  function applyUpdate(scope, data) {
    updateElements(scope, "data-update-version").forEach((element) => {
      const version = updateValue(data, updateField(element, "data-update-version", "version"));
      if (version) {
        element.textContent = /^v/i.test(version) ? version : "v" + version;
      }
    });
    updateElements(scope, "data-update-size").forEach((element) => {
      const size = updateValue(data, updateField(element, "data-update-size", "file_size"));
      if (size) {
        element.textContent = size;
        element.hidden = false;
      }
    });
    updateElements(scope, "data-update-download").forEach((element) => {
      const url = updateValue(data, updateField(element, "data-update-download", "download_url"));
      if (url) {
        element.href = url;
        element.hidden = false;
      }
      const source = updateValue(data, updateField(element, "data-update-download", "download_source"));
      if (source) {
        element.querySelectorAll("[data-update-source]").forEach((label) => {
          label.textContent = " (" + source + ")";
          label.hidden = false;
        });
      }
    });
  }

  function initUpdates() {
    // Browsers cannot fetch local JSON over file://. preview.py syncs its HTML fallbacks.
    if (new URL(scriptUrl).protocol === "file:") return;
    const requests = new Map();
    document.querySelectorAll("[data-update-slug]").forEach((scope) => {
      const slug = scope.getAttribute("data-update-slug").trim();
      if (!/^[a-z0-9][a-z0-9_-]*$/i.test(slug)) return;
      if (!requests.has(slug)) {
        const url = new URL("../updates/" + encodeURIComponent(slug) + ".json", scriptUrl);
        requests.set(slug, fetch(url, { cache: "no-cache" })
          .then((response) => {
            if (!response.ok) throw new Error("Update metadata unavailable");
            return response.json();
          })
          .then((data) => {
            if (!data || typeof data !== "object" || Array.isArray(data)) {
              throw new Error("Invalid update metadata");
            }
            return data;
          }));
      }
      requests.get(slug).then((data) => applyUpdate(scope, data)).catch(() => {});
    });
  }

  function init() {
    initTheme();
    initUpdates();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }

  window.addEventListener("storage", (event) => {
    if (event.key === storageKey) applyTheme(event.newValue || "dark", false);
  });
})();
