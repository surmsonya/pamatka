const prompt = document.querySelector(".prompt");
const copyButton = document.querySelector(".copy-button");
const copyStatus = document.querySelector(".copy-status");
let resetCopyState;

copyButton.hidden = false;
copyButton.addEventListener("click", async () => {
  const text = [...prompt.querySelectorAll("p")]
    .map((paragraph) => paragraph.textContent.replaceAll("\u00a0", " "))
    .join("\n\n")
    .slice(1, -1);

  clearTimeout(resetCopyState);
  copyStatus.textContent = "";
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.className = "visually-hidden";
    copyButton.after(field);
    field.select();
    const copied = document.execCommand("copy");
    field.remove();
    copyButton.focus({ preventScroll: true });
    if (!copied) {
      const range = document.createRange();
      range.selectNodeContents(prompt);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      showCopyStatus("Промпт выделен");
      return;
    }
  }

  showCopyStatus("Промпт скопирован");
});

function showCopyStatus(message) {
  clearTimeout(resetCopyState);
  copyStatus.textContent = message;
  resetCopyState = setTimeout(() => {
    copyStatus.textContent = "";
  }, 2000);
}

const victoryButton = document.querySelector(".victory-button");
const celebrationLayer = document.querySelector(".celebration-layer");
const hoverPointer = matchMedia("(hover: hover) and (pointer: fine)");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const celebrationDuration = 5000;
const flakeCount = 20;

victoryButton.addEventListener("pointerenter", (event) => {
  if (hoverPointer.matches && event.pointerType !== "touch") celebrate();
});
victoryButton.addEventListener("click", celebrate);

function celebrate() {
  if (!celebrationLayer.hidden) return;

  const { left, top, width, height } = victoryButton.getBoundingClientRect();
  const originX = left + width / 2;
  const originY = top + height / 2;
  const startAngle = Math.random() * Math.PI * 2;
  const sizeScale = Math.min(1, document.documentElement.clientWidth / 580);
  const flakes = Array.from({ length: flakeCount }, (_, index) => {
    const element = document.createElement("span");
    const size = Math.round(34 + (16 + Math.random() * 30) * sizeScale);
    const angle = startAngle + index / flakeCount * Math.PI * 2;
    const speed = 230 + Math.random() * 290;

    element.className = "celebration-flake";
    element.style.setProperty("--size", size + "px");
    return {
      element,
      size,
      velocityX: Math.cos(angle) * speed,
      velocityY: Math.sin(angle) * speed
    };
  });

  celebrationLayer.replaceChildren(...flakes.map((flake) => flake.element));
  celebrationLayer.style.opacity = "1";
  celebrationLayer.hidden = false;

  function draw(seconds) {
    const { clientWidth, clientHeight } = celebrationLayer;
    for (const { element, size, velocityX, velocityY } of flakes) {
      const maxX = Math.max(0, clientWidth - size);
      const maxY = Math.max(0, clientHeight - size);
      const startX = Math.min(maxX, Math.max(0, originX - size / 2));
      const startY = Math.min(maxY, Math.max(0, originY - size / 2));
      const x = bounce(startX + velocityX * seconds, maxX);
      const y = bounce(startY + velocityY * seconds, maxY);
      element.style.transform = "translate3d(" + x + "px, " + y + "px, 0)";
    }
  }

  const start = performance.now();
  const fadeDuration = celebrationDuration * .24;
  const still = reducedMotion.matches;
  draw(still ? .3 : 0);

  function animate(now) {
    const elapsed = now - start;
    if (elapsed >= celebrationDuration) {
      celebrationLayer.hidden = true;
      celebrationLayer.replaceChildren();
      return;
    }

    celebrationLayer.style.opacity = Math.min(1, (celebrationDuration - elapsed) / fadeDuration);
    if (!still) draw(Math.max(0, elapsed) / 1000);
    requestAnimationFrame(animate);
  }

  requestAnimationFrame(animate);
}

function bounce(position, limit) {
  if (!limit) return 0;
  const span = 2 * limit;
  const distance = (position % span + span) % span;
  return limit - Math.abs(distance - limit);
}

const headings = document.querySelectorAll(".gradient-heading");
let headingFrame = 0;

function scheduleHeadingHighlights() {
  if (!hoverPointer.matches && !headingFrame) {
    headingFrame = requestAnimationFrame(highlightCenteredHeadings);
  }
}

function highlightCenteredHeadings() {
  headingFrame = 0;
  if (hoverPointer.matches) return;

  const viewport = window.visualViewport;
  const height = viewport?.height ?? innerHeight;
  const center = (viewport?.offsetTop ?? 0) + height / 2;
  const margin = height * .055;
  for (const heading of headings) {
    const { top, bottom } = heading.getBoundingClientRect();
    heading.toggleAttribute("data-centered", top <= center + margin && bottom >= center - margin);
  }
}

hoverPointer.addEventListener("change", () => {
  if (hoverPointer.matches) {
    headings.forEach((heading) => heading.removeAttribute("data-centered"));
  } else {
    scheduleHeadingHighlights();
  }
});
window.addEventListener("scroll", scheduleHeadingHighlights, { passive: true });
window.addEventListener("resize", scheduleHeadingHighlights);
window.visualViewport?.addEventListener("resize", scheduleHeadingHighlights);
document.fonts.ready.then(scheduleHeadingHighlights);
scheduleHeadingHighlights();
