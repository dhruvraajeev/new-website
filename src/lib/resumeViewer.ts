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
dialog.resume iframe,
dialog.resume .pages {
  flex: 1;
  width: 100%;
  border: 0;
  background: rgb(var(--edge));
}
dialog.resume .pages {
  overflow-y: auto;
  padding: 0.5rem;
}
dialog.resume .pages canvas {
  display: block;
  width: 100%;
  margin-bottom: 0.5rem;
  background: #fff;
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

// Phones can't show a PDF inside a page (Android shows nothing, iOS only page
// one), so there we draw every page to a canvas with pdf.js, loaded on demand.
const drawPages = () => matchMedia("(pointer: coarse)").matches || !navigator.pdfViewerEnabled;

async function renderPages(box: HTMLElement) {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  const doc = await pdfjs.getDocument({ url: PDF }).promise;
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const viewport = page.getViewport({ scale: (box.clientWidth / page.getViewport({ scale: 1 }).width) * devicePixelRatio });
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    box.append(canvas);
    await page.render({ canvas, viewport }).promise;
  }
}

function open() {
  if (!dialog) build();
  const frame = dialog!.querySelector("iframe");
  dialog!.showModal();
  if (!frame) return; // already loaded
  if (!drawPages()) {
    if (!frame.src) frame.src = PDF; // load once, on first open
    return;
  }
  const box = document.createElement("div");
  box.className = "pages";
  frame.replaceWith(box);
  renderPages(box).catch(() => {
    box.innerHTML = `<p style="padding:1rem">couldn't load the résumé here, use new tab ↗ above.</p>`;
  });
}

export function initResumeViewer() {
  document.addEventListener("click", (e) => {
    const a = (e.target as Element).closest?.("a");
    if (!a || a.closest("dialog.resume") || new URL(a.href, location.href).pathname !== PDF) return;
    // Let cmd/ctrl/shift/middle clicks do their normal new-tab thing.
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    open();
  });
}
