import "@material/web/button/filled-button.js";
import "@material/web/button/filled-tonal-button.js";
import "@material/web/button/outlined-button.js";
import "@material/web/button/text-button.js";
import "@material/web/icon/icon.js";
import "@material/web/iconbutton/icon-button.js";
import "@material/web/textfield/filled-text-field.js";
import "@material/web/textfield/outlined-text-field.js";
import "@material/web/select/outlined-select.js";
import "@material/web/select/select-option.js";
import "@material/web/checkbox/checkbox.js";
import "@material/web/switch/switch.js";
import "@material/web/dialog/dialog.js";
import "@material/web/list/list.js";
import "@material/web/list/list-item.js";
import "@material/web/progress/circular-progress.js";
import "@material/web/progress/linear-progress.js";
import "@material/web/tabs/tabs.js";
import "@material/web/tabs/primary-tab.js";
import "@material/web/tabs/secondary-tab.js";
import "@material/web/menu/menu.js";
import "@material/web/menu/menu-item.js";
import "@material/web/divider/divider.js";
import "@material/web/fab/fab.js";
import "@material/web/slider/slider.js";

import "@fontsource/maple-mono/400.css";
import "@fontsource/maple-mono/500.css";
import "@fontsource/maple-mono/700.css";

import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles/theme.css";

const bridge = (window as any).AndroidInsets;
if (bridge) {
  const top = bridge.top();
  const bottom = bridge.bottom();
  if (top > 0) {
    document.documentElement.style.setProperty("--status-bar-height", top + "px");
  }
  if (bottom > 0) {
    document.documentElement.style.setProperty("--nav-bar-height", bottom + "px");
  }
}

// Patch MD3 buttons to allow text wrapping inside Shadow DOM
const BUTTON_TAGS = ["md-filled-button", "md-outlined-button", "md-text-button"];

const buttonWrapSheet = new CSSStyleSheet();
buttonWrapSheet.replaceSync(`
  .label {
    overflow: visible !important;
  }
  :host {
    white-space: normal !important;
    text-wrap: wrap !important;
    overflow-wrap: anywhere !important;
    word-break: break-word !important;
  }
`);

function patchButtons(): void {
  for (const tag of BUTTON_TAGS) {
    for (const el of document.querySelectorAll(tag)) {
      const root = (el as HTMLElement).shadowRoot;
      if (root && !root.adoptedStyleSheets.includes(buttonWrapSheet)) {
        root.adoptedStyleSheets = [...root.adoptedStyleSheets, buttonWrapSheet];
      }
    }
  }
}

// Patch existing & watch for new buttons
customElements.whenDefined("md-filled-button").then(patchButtons);
customElements.whenDefined("md-outlined-button").then(patchButtons);
customElements.whenDefined("md-text-button").then(patchButtons);
const observer = new MutationObserver(() => patchButtons());
observer.observe(document.body, { childList: true, subtree: true });

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
