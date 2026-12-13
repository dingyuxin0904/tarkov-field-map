// Keep only one physical shortcut. No key history or system-wide registration.
const preference = "tarkov-field-map.review-key.v1";
const allowed = /^(?:Shift\+)?(?:F[24789]|Insert|Pause|ScrollLock|Key[A-Z]|Digit[0-9]|Numpad[0-9])$/;

export function loadShortcut() {
  try {
    const code = localStorage.getItem(preference);
    return allowed.test(code) ? code : "";
  } catch {
    return "";
  }
}

export function saveShortcut(code) {
  try {
    if (!code) localStorage.removeItem(preference);
    else if (allowed.test(code)) localStorage.setItem(preference, code);
  } catch { return false; }
  return true;
}

export function shortcutCode(event) {
  if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return "";
  const value = (event.shiftKey ? "Shift+" : "") + event.code;
  return allowed.test(value) ? value : "";
}

export function shortcutLabel(code) {
  return code.replace(/Key|Digit/, "").replace("+", " + ");
}

export function isReviewRequest(event, shortcut) {
  if (!shortcut || !event.isTrusted || event.repeat || event.defaultPrevented) return false;
  const doc = event.target?.ownerDocument;
  if (!doc?.hasFocus() || doc.hidden || doc.querySelector("dialog[open]")) return false;
  if (event.target.isContentEditable || event.target.closest("input, textarea, select, [role=textbox]")) return false;
  return shortcut === shortcutCode(event);
}
