/* global chrome */

/*
  content.js - Smart Reply popup (ESLint-clean + fully functional dropdown)
*/

// === Smart Reply Popup ===
function createSmartReplyPopup() {
  const existing = document.getElementById("smartReplyPopup");
  if (existing) return existing._ref;
  const popup = document.createElement("div");
  popup.id = "smartReplyPopup";
  Object.assign(popup.style, {
    position: "fixed",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%) scale(0.95)",
    opacity: "0",
    background: "#1e1e2f",
    border: "1px solid rgba(255,255,255,0.1)",
    color: "#fff",
    borderRadius: "16px",
    boxShadow: "0 12px 32px rgba(0,0,0,0.45)",
    padding: "16px",
    zIndex: 2147483647,
    minWidth: "320px",
    maxWidth: "480px",
    fontSize: "16px",
    fontFamily: "Inter, Arial, sans-serif",
    transition: "all 0.25s ease",
    userSelect: "none"
  });

  // Header row
  const header = document.createElement("div");
  Object.assign(header.style, { display: "flex", gap: "10px", alignItems: "center", marginBottom: "8px" });

  const title = document.createElement("div");
  title.textContent = "AI Smart Replies";
  Object.assign(title.style, { fontWeight: "700", fontSize: "18px", flex: "0 0 auto" });

  const toneBox = document.createElement("div");
  Object.assign(toneBox.style, {
    marginLeft: "auto",
    background: "#000",
    padding: "6px 8px",
    borderRadius: "8px",
    minWidth: "120px"
  });

  const toneSelect = document.createElement("select");
  ["Friendly", "Formal", "Brief", "Humorous", "Professional"].forEach(t => {
    const opt = document.createElement("option");
    opt.value = t.toLowerCase();
    opt.textContent = t;
    toneSelect.appendChild(opt);
  });
  Object.assign(toneSelect.style, {
    width: "100%",
    background: "#000",
    color: "#fff",
    border: "none",
    outline: "none",
    fontSize: "14px",
    cursor: "pointer"
  });
  toneBox.appendChild(toneSelect);

  header.append(title, toneBox);
  popup.appendChild(header);

  // Subtitle
  const subtitle = document.createElement("div");
  subtitle.id = "smartReplySubtitle";
  subtitle.textContent = "";
  Object.assign(subtitle.style, {
    fontSize: "16px",
    opacity: "0.95",
    marginBottom: "8px",
    color: "rgba(255,255,255,0.95)"
  });
  popup.appendChild(subtitle);

  // Replies container
  const repliesContainer = document.createElement("div");
  repliesContainer.id = "smartReplyReplies";
  Object.assign(repliesContainer.style, {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    maxHeight: "360px",
    overflowY: "auto",
    paddingRight: "6px",
    fontFamily: "Inter, Arial, sans-serif",
    fontSize: "15px"
  });

  const style = document.createElement("style");
  style.textContent = `
    #smartReplyReplies::-webkit-scrollbar { width: 9px; }
    #smartReplyReplies::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.12); border-radius: 6px; }
    .sr-row { display:flex; gap:10px; align-items:center; padding:10px; background: rgba(255,255,255,0.08); border-radius:8px; user-select: none; }
    .sr-text { flex:1; font-size:17px;  font-weight: 500; line-height:1.45; color: #fff; user-select: text; }
    .sr-copy { flex:0 0 auto; background: #00c3ff; color: #00303f; border: none; padding:6px 10px; border-radius:6px; cursor:pointer; font-weight:700; }
    .sr-copy:active { transform: translateY(1px); }
    .sr-subtle { font-size:18px; color: rgba(255,255,255,0.92); margin-bottom:6px; }
  `;
  document.head.appendChild(style);
  popup.appendChild(repliesContainer);
  document.body.appendChild(popup);

  function showAtRect(rect, toneLabel = "") {
    if (!rect) return;
    const popupHeight = popup.offsetHeight || 180;
    const popupWidth = popup.offsetWidth || 360;
    const offset = 8;

    let top = rect.top - popupHeight - offset;
    if (top < 0) top = rect.bottom + offset;

    let left = rect.left + rect.width / 2;
    if (left - popupWidth / 2 < 8) left = popupWidth / 2 + 8;
    if (left + popupWidth / 2 > window.innerWidth - 8) left = window.innerWidth - popupWidth / 2 - 8;

    popup.style.top = `${top + window.scrollY}px`;
    popup.style.left = `${left + window.scrollX}px`;
    popup.style.transform = "translate(-50%, 0) scale(1)";
    popup.style.opacity = "1";

    subtitle.textContent = toneLabel ? `Suggestions (${toneLabel}):` : "";
    popup._visible = true;
    popup._lastRect = rect;
  }

  function hide() {
    popup.style.opacity = "0";
    popup.style.transform = "translate(-50%, -6px) scale(0.96)";
    popup._visible = false;
    popup._lastRect = null;
  }

  function setReplies(arr) {
    repliesContainer.innerHTML = "";
    if (!arr || arr.length === 0) {
      const none = document.createElement("div");
      none.className = "sr-subtle";
      none.textContent = "No suggestions.";
      repliesContainer.appendChild(none);
      return;
    }

    arr.forEach(replyRaw => {
      // Remove leading numbers like "1. " or "2)"
      const reply = replyRaw.replace(/^\s*\d+[.)]\s*/, "");

      const row = document.createElement("div");
      row.className = "sr-row";

      const text = document.createElement("div");
      text.className = "sr-text";
      text.textContent = reply;

      row.addEventListener("click", ev => {
        ev.stopPropagation();
        const active = document.activeElement;
        if (active && (active.tagName === "TEXTAREA" || active.tagName === "INPUT" || active.isContentEditable)) {
          if (active.isContentEditable) {
            const sel = window.getSelection();
            if (sel && sel.rangeCount) {
              const range = sel.getRangeAt(0);
              range.deleteContents();
              range.insertNode(document.createTextNode(reply));
              range.collapse(false);
              sel.removeAllRanges();
              sel.addRange(range);
            } else {
              active.textContent += reply;
            }
            active.dispatchEvent(new Event("input", { bubbles: true }));
          } else {
            const start = active.selectionStart ?? active.value.length;
            const end = active.selectionEnd ?? start;
            const val = active.value;
            active.value = val.slice(0, start) + reply + val.slice(end);
            const pos = start + reply.length;
            active.setSelectionRange(pos, pos);
            active.dispatchEvent(new Event("input", { bubbles: true }));
          }
        } else {
          navigator.clipboard.writeText(reply).catch(() => {});
        }
      });

      const copyBtn = document.createElement("button");
      copyBtn.className = "sr-copy";
      copyBtn.textContent = "Copy";
      copyBtn.addEventListener("click", ev => {
        ev.stopPropagation();
        navigator.clipboard.writeText(reply).then(() => {
          copyBtn.textContent = "Copied";
          setTimeout(() => (copyBtn.textContent = "Copy"), 1000);
        }).catch(() => {
          copyBtn.textContent = "Fail";
          setTimeout(() => (copyBtn.textContent = "Copy"), 1000);
        });
      });

      row.append(text, copyBtn);
      repliesContainer.appendChild(row);
    });
  }

  // Hide popup when clicking outside
  document.addEventListener("mousedown", e => { if (!popup.contains(e.target)) hide(); });

  // Tone change listener
  toneSelect.addEventListener("change", () => {
    if (popup._lastRect) {
      const label = toneSelect.value.charAt(0).toUpperCase() + toneSelect.value.slice(1);
      showAtRect(popup._lastRect, label);

      const selText = window.getSelection().toString().trim();
      if (selText && typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.sendMessage) {
        chrome.runtime.sendMessage({ type: "fetchReplies", message: selText, tone: toneSelect.value }, response => {
          if (!response) return setReplies(["No response from backend."]);
          if (response.error) return setReplies([`Error: ${response.error}`]);
          setReplies(Array.isArray(response.replies)
            ? response.replies.map(r => r.replace(/^\s*\d+[.)]\s*/, ""))
            : [String(response)]
          );
        });
      }
    }
  });

  return { el: popup, showAtRect, hide, setReplies, toneSelect };
}

// === Initialize and attach ===
const smartReplyPopup = window.smartReplyPopup = window.smartReplyPopup || createSmartReplyPopup();

// === Selection & fetch logic ===
(function () {
  const popup = smartReplyPopup;

  function nodeIsInPopup(node) {
    while (node) {
      if (node === popup.el) return true;
      node = node.parentNode;
    }
    return false;
  }

  function getSelectionRect(selection) {
    if (!selection || selection.rangeCount === 0) return null;
    try {
      const range = selection.getRangeAt(0);
      const rects = range.getClientRects();
      if (rects && rects.length) return rects[rects.length - 1];
      const br = range.getBoundingClientRect();
      return (br && br.width && br.height) ? br : null;
    } catch {
      return null;
    }
  }

  let lastQuery = "";
  let lastTimeout = null;

  document.addEventListener("mouseup", e => {
    try {
      if (nodeIsInPopup(e.target)) return;

      const sel = window.getSelection();
      const text = sel ? sel.toString().trim() : "";
      if (!text) return;
      if (nodeIsInPopup(sel.anchorNode)) { sel.removeAllRanges(); return; }
      if (text.split(/\s+/).length > 120) return;

      const rect = getSelectionRect(sel);
      if (!rect || rect.width === 0 || rect.height === 0) return;

      popup.showAtRect(rect, popup.toneSelect.value.charAt(0).toUpperCase() + popup.toneSelect.value.slice(1));

      if (text === lastQuery && popup.el._lastRect) return;
      lastQuery = text;

      if (lastTimeout) clearTimeout(lastTimeout);
      lastTimeout = setTimeout(() => {
        if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.sendMessage) {
          chrome.runtime.sendMessage({ type: "fetchReplies", message: text, tone: popup.toneSelect.value }, response => {
            if (!response) popup.setReplies(["No response from backend."]);
            else if (response.error) popup.setReplies([`Error: ${response.error}`]);
            else popup.setReplies(Array.isArray(response.replies)
              ? response.replies.map(r => r.replace(/^\s*\d+[.)]\s*/, ""))
              : [String(response)]
            );
          });
        } else {
          popup.setReplies([text]); // fallback
        }
      }, 120);
    } catch { /* ignore */ }
  });

  window.addEventListener("scroll", () => {
    try {
      if (popup.el._lastRect && popup.el.style.opacity === "1") {
        popup.showAtRect(popup.el._lastRect, popup.toneSelect.value.charAt(0).toUpperCase() + popup.toneSelect.value.slice(1));
      }
    } catch { /* ignore */ }
  }, { passive: true });

})();
