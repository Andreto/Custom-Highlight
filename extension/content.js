(() => {
  // The popup can re-run this file in a tab that predates installation.
  if (document.contentType === "application/pdf") return {pdf: true};
  if (globalThis.refreshCustomHighlight) return globalThis.refreshCustomHighlight();

  // An update replaces the script context but leaves its styles in open tabs.
  // An empty rule survives CSSOM parsing and identifies this extension's sheet.
  const marker = `#custom-highlight-${chrome.runtime.id}`;
  const sheets = document.adoptedStyleSheets;
  const remaining = sheets.filter(item => item.cssRules[0]?.selectorText !== marker);
  if (remaining.length !== sheets.length) document.adoptedStyleSheets = remaining;

  for (const legacyStyle of document.querySelectorAll("style#highlightColorStyleElem")) {
    if (legacyStyle.dataset.customHighlight === chrome.runtime.id ||
        legacyStyle.textContent.includes("--cws-custom-highlight-bg")) { // 1.5.3
      legacyStyle.remove();
    }
  }

  const defaults = {
    highlightColor: "#FFA500",
    highlightTextColor: "#005AFF",
    highlightOnOff: true,
    highlightDynamicDarkColor: true,
    highlightAggressiveOverwrite: false
  };
  const sheet = new CSSStyleSheet();
  const style = document.createElement("style");
  style.id = "highlightColorStyleElem";
  style.dataset.customHighlight = chrome.runtime.id;
  let settings;
  let revision = 0;

  function color(value, fallback) {
    return typeof value === "string" && /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(value.trim())
      ? value.trim() : fallback;
  }

  function darkReaderActive() {
    return document.documentElement?.hasAttribute("data-darkreader-mode") ||
      Boolean(document.querySelector("style.darkreader"));
  }

  function apply() {
    // A previous version's observer can still fire after its context is invalidated.
    if (!settings || !chrome.runtime?.id) return;
    // Adopted sheets follow the page's own styles, even when a SPA replaces
    // its head. Use a regular style for Dark Reader's dynamic color processing.
    const darkReader = darkReaderActive();
    const dynamic = settings.highlightDynamicDarkColor && darkReader && document.head;
    const adopt = settings.highlightOnOff && !dynamic;
    const sheets = document.adoptedStyleSheets;
    if (!adopt && sheets.includes(sheet)) {
      document.adoptedStyleSheets = sheets.filter(item => item !== sheet);
    }
    if (!settings.highlightOnOff || !dynamic) style.remove();
    if (!settings.highlightOnOff) return;

    const bg = color(settings.highlightColor, defaults.highlightColor);
    const text = color(settings.highlightTextColor, defaults.highlightTextColor);
    const overwrite = settings.highlightAggressiveOverwrite || darkReader;
    const selector = overwrite ? ":root::selection, :root ::selection" : "::selection";
    const important = overwrite ? " !important" : "";
    const selection = `${selector} {
      background-color: ${bg}${important};
      color: ${text}${important};
    }`;
    // Dark Reader's default selection is important in its own cascade layer.
    // Match that layer so our more specific rule can win without changing it.
    const css = `${darkReader ? `@layer darkreader { ${selection} }` : selection}
    .kix-selection-overlay {
      background-color: ${bg};
      color: ${text};
      border-top-color: ${bg};
      border-bottom-color: ${bg};
    }`;
    if (dynamic) {
      if (style.textContent !== css) style.textContent = css;
      if (style.parentNode !== document.head) document.head.appendChild(style);
    } else {
      sheet.replaceSync(`${marker} {}\n${css}`);
      if (!sheets.includes(sheet)) document.adoptedStyleSheets = [...sheets, sheet];
    }
  }

  async function refresh() {
    const request = ++revision;
    try {
      const result = await chrome.storage.sync.get(defaults);
      if (request === revision) {
        settings = result;
        apply();
      }
      return {darkreader: darkReaderActive()};
    } catch (error) {
      console.warn("Custom Highlight could not apply settings", error);
      return {failed: true};
    }
  }

  globalThis.refreshCustomHighlight = refresh;
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "sync" && Object.keys(defaults).some(key => key in changes)) refresh();
  });
  chrome.runtime.onMessage.addListener((message, sender, respond) => {
    if (message?.type !== "refresh-custom-highlight") return;
    refresh().then(respond);
    return true;
  });

  // Watch the root only, not the page subtree. The head can be replaced on
  // navigation, and Dark Reader can be switched on or off at any time.
  function watchDarkReader() {
    if (!document.documentElement) return;
    new MutationObserver(apply).observe(document.documentElement, {
      childList: true, attributes: true, attributeFilter: ["data-darkreader-mode"]
    });
    apply();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", watchDarkReader, {once: true});
  } else {
    watchDarkReader();
  }
  window.addEventListener("pageshow", event => {
    if (event.persisted) refresh();
  });
  return refresh();
})();
