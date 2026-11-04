// Résumé viewer shared by the homepage and standalone /thoughts/*.html pages.
// Any click on a link to resume.pdf opens the PDF in a popup instead of
// downloading it. Plain DOM (no React) so every page can import it; colors
// come from the --ink/--edge/--soft/--muted variables both pages define, so
// it follows the light/dark toggle on its own.

const PDF = "/resume.pdf";

const css = `
dialog.resume {
  width: min(56rem, calc(100vw - 2rem));
  height: calc(100dvh - 2rem);
  max-width: none;
  max-height: none;
  padding: 0;
  border: 1px solid rgb(var(--edge));
  border-radius: 10px;
  background: rgb(var(--ink));
  color: rgb(var(--soft));
  overflow: hidden;
  box-shadow: 0 24px 60px -20px rgb(0 0 0 / 0.5);
}
dialog.resume[open] {
  display: flex;
  flex-direction: column;
  animation: resume-in 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}
dialog.resume::backdrop {
  background: rgb(0 0 0 / 0.55);
  backdrop-filter: blur(4px);
}
dialog.resume .bar {
  display: flex;
  align-items: center;
  gap: 1.25rem;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid rgb(var(--edge));
  font: 0.75rem/1 "JetBrains Mono", ui-monospace, monospace;
  text-transform: lowercase;
}
dialog.resume .bar span {
  margin-right: auto;
  color: rgb(var(--soft));
}
dialog.resume .bar a,
dialog.resume .bar button {
  font: inherit;
  color: rgb(var(--muted));
  background: none;
  border: 0;
  padding: 0;
  cursor: pointer;
  text-decoration: none;
}
dialog.resume .bar a:hover,
dialog.resume .bar button:hover {
  color: rgb(var(--soft));
}
dialog.resume iframe {
  flex: 1;
  width: 100%;
  border: 0;
  background: rgb(var(--edge));
}
@keyframes resume-in {
  from { opacity: 0; transform: translateY(8px) scale(0.99); }
}
@media (prefers-reduced-motion: reduce) {
  dialog.resume[open] { animation: none; }
}
`;

let dialog: HTMLDialogElement | null = null;

function build() {
  const style = document.createElement("style");
  style.textContent = css;
  document.head.append(style);

  dialog = document.createElement("dialog");
  dialog.className = "resume";
  dialog.setAttribute("aria-label", "Résumé");
  dialog.innerHTML = `
    <div class="bar">
      <span>résumé</span>
      <a href="${PDF}" target="_blank" rel="noreferrer">new tab ↗</a>
      <a href="${PDF}" download>download ↓</a>
      <button type="button" autofocus>close ✕</button>
    </div>
    <iframe title="Dhruv Raajeev résumé"></iframe>`;
  dialog.querySelector("button")!.addEventListener("click", () => dialog!.close());
  // A click on the dialog itself (not its contents) is a click on the backdrop.
  dialog.addEventListener("click", (e) => e.target === dialog && dialog!.close());
  document.body.append(dialog);
}

function open() {
  if (!dialog) build();
  const frame = dialog!.querySelector("iframe")!;
  if (!frame.src) frame.src = PDF; // load once, on first open
  dialog!.showModal();
}

export function initResumeViewer() {
  document.addEventListener("click", (e) => {
    const a = (e.target as Element).closest?.("a");
    if (!a || a.closest("dialog.resume") || new URL(a.href, location.href).pathname !== PDF) return;
    // Let cmd/ctrl/shift/middle clicks do their normal new-tab thing.
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    // Phones don't render a multi-page PDF inside an iframe; their own
    // viewer in a new tab does it properly.
    if (matchMedia("(pointer: coarse)").matches) window.open(PDF, "_blank", "noreferrer");
    else open();
  });
}
