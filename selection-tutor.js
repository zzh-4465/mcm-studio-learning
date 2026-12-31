"use strict";

(() => {
  if (document.querySelector("#selection-ask")) return;
  const button = document.createElement("button");
  button.id = "selection-ask";
  button.type = "button";
  button.className = "selection-ask";
  button.textContent = "引用这段问助教";
  button.hidden = true;
  const toast = document.createElement("div");
  toast.id = "selection-tutor-toast";
  toast.className = "selection-tutor-toast";
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  toast.hidden = true;
  document.body.append(button, toast);

  let pending = null;
  let toastTimer = null;
  function hide() { button.hidden = true; }
  function saveSelection() {
    const selection = window.getSelection();
    if (!selection || !selection.rangeCount || selection.isCollapsed) { pending = null; hide(); return; }
    const range = selection.getRangeAt(0);
    const node = range.commonAncestorContainer.nodeType === 1 ? range.commonAncestorContainer : range.commonAncestorContainer.parentElement;
    if (!node || !node.closest("#app, #coaching")) { hide(); return; }
    if (node.closest("input, textarea, select, #open-tutor, #selection-ask")) { pending = null; hide(); return; }
    const text = selection.toString().replace(/\s+/g, " ").trim();
    if (text.length < 2) { pending = null; hide(); return; }
    const clipped = text.length > 1200 ? text.slice(0, 1200) + "…" : text;
    const section = node.closest("section, article, .active-task");
    const heading = (section?.querySelector("h1, h2, h3, h4")?.textContent || document.querySelector("main h1")?.textContent || document.title).replace(/\s+/g, " ").trim().slice(0, 100);
    const rects = range.getClientRects();
    const rect = rects[rects.length - 1] || range.getBoundingClientRect();
    if (!rect || (!rect.width && !rect.height)) { hide(); return; }
    pending = {text: clipped, heading};
    const left = Math.max(8, Math.min(window.innerWidth - 160, rect.left + rect.width / 2 - 55));
    let top = rect.bottom + 7;
    if (top + 44 > window.innerHeight) top = Math.max(8, rect.top - 43);
    button.style.left = left + "px";
    button.style.top = top + "px";
    button.hidden = false;
  }
  function schedule() { setTimeout(saveSelection, 0); }
  function legacyCopy(text) {
    const area = document.createElement("textarea");
    area.value = text; area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;left:-9999px;top:0";
    document.body.append(area); area.select();
    let copied = false; try { copied = document.execCommand("copy"); } catch {}
    area.remove(); return copied;
  }
  async function copyPrompt(text) {
    const clipboard = navigator.clipboard?.writeText(text).then(() => true).catch(() => false);
    if (clipboard && await Promise.race([clipboard, new Promise(resolve => setTimeout(() => resolve(false), 500))])) return true;
    return legacyCopy(text);
  }

  button.addEventListener("pointerdown", event => event.preventDefault());
  window.addEventListener("mouseup", event => { if (event.target !== button) schedule(); });
  window.addEventListener("keyup", event => { if (event.key === "Escape") hide(); else schedule(); });
  document.addEventListener("mousedown", event => { if (event.target !== button) hide(); });
  window.addEventListener("scroll", hide, true);
  window.addEventListener("resize", hide);

  button.addEventListener("click", async () => {
    const item = pending;
    if (!item) return;
    const prompt = "【选中文本提问】\n页面：" + document.title + " · " + item.heading + "\n\n我想请教这段内容：\n“" + item.text + "”\n\n请先解释这段话的意思，再说明它在本页或当前方法中的作用；涉及公式时逐项解释符号。如果缺少上下文或依据，请直接说明，不要编造。";
    const copied = await copyPrompt(prompt);
    const tutor = document.querySelector("#open-tutor");
    if (tutor && tutor.getAttribute("aria-expanded") !== "true") tutor.click();
    toast.textContent = copied
      ? "已复制选中原文和提问。请在右侧“建模助教”输入框按 Ctrl+V 粘贴后发送（网页不能跨域自动代发）。"
      : "请复制选中的原文，再到右侧“建模助教”中提问。";
    toast.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { toast.hidden = true; }, 12000);
    hide();
  });
})();
