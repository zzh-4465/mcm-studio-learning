"use strict";

const tutorButton = document.querySelector("#open-tutor");
if (tutorButton) {
  const publicUrl = "https://udify.app/chat/xJuY6fElZWoEeO36";
  const embedUrl = "https://udify.app/chatbot/xJuY6fElZWoEeO36";

  const panel = document.createElement("aside");
  panel.id = "studio-tutor";
  panel.className = "tutor-panel";
  panel.setAttribute("aria-labelledby", "tutor-title");
  panel.hidden = true;
  panel.innerHTML = [
    "<div class='tutor-panel-header'>",
    "<h2 id='tutor-title'>建模助教 · 问答 / 代练</h2>",
    "<div class='tutor-panel-actions'>",
    "<a class='button tutor-new-tab' target='_blank' rel='noopener noreferrer'>在新窗口打开 ↗</a>",
    "<button type='button' id='close-tutor' aria-label='关闭助教'>关闭</button>",
    "</div></div>",
    "<iframe title='MCM Studio Dify 建模助教：问答与代练' referrerpolicy='strict-origin-when-cross-origin'></iframe>"
  ].join("");
  panel.querySelector("a").href = publicUrl;
  document.body.append(panel);

  const iframe = panel.querySelector("iframe");
  const canEmbed = location.protocol === "http:" || location.protocol === "https:";
  if (!canEmbed) {
    const guidance = document.createElement("p");
    guidance.className = "tutor-local-guidance";
    guidance.textContent = "当前是本地文件预览。可在新窗口使用助教，从本地工作台或发布网址打开时可在侧栏对话。";
    iframe.replaceWith(guidance);
  }
  const closeButton = panel.querySelector("#close-tutor");

  function setTutorOpen(open) {
    if (open && canEmbed && !iframe.hasAttribute("src")) iframe.src = embedUrl;
    panel.hidden = !open;
    document.body.classList.toggle("studio-tutor-open", open);
    tutorButton.setAttribute("aria-expanded", String(open));
    if (open) closeButton.focus();
    else tutorButton.focus();
  }

  tutorButton.addEventListener("click", () => setTutorOpen(panel.hidden));
  closeButton.addEventListener("click", () => setTutorOpen(false));
  panel.addEventListener("keydown", event => {
    if (event.key === "Escape") setTutorOpen(false);
  });
}
