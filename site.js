const prompt = document.querySelector(".prompt");
const copyButton = document.querySelector(".copy-button");
const copyStatus = document.querySelector(".copy-status");
const copyLabel = copyButton.textContent;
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
  copyButton.textContent = message;
  copyStatus.textContent = message;
  resetCopyState = setTimeout(() => {
    copyButton.textContent = copyLabel;
    copyStatus.textContent = "";
  }, 2000);
}

const victoryButton = document.querySelector(".victory-button");
const celebrationLayer = document.querySelector(".celebration-layer");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const celebrationDuration = 5000;
const flakeCount = 20;
let celebrationFrame;
let celebrationTimer;

victoryButton.addEventListener("click", () => {
  stopCelebration();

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

  if (reducedMotion.matches) {
    draw(.3);
  } else {
    const startTime = performance.now();
    function animate(now) {
      const elapsed = now - startTime;
      if (elapsed < celebrationDuration) {
        draw(elapsed / 1000);
        celebrationFrame = requestAnimationFrame(animate);
      }
    }
    draw(0);
    celebrationFrame = requestAnimationFrame(animate);
  }

  celebrationTimer = setTimeout(stopCelebration, celebrationDuration);
});

function stopCelebration() {
  cancelAnimationFrame(celebrationFrame);
  clearTimeout(celebrationTimer);
  celebrationLayer.hidden = true;
  celebrationLayer.replaceChildren();
}

function bounce(position, limit) {
  if (!limit) return 0;
  const span = 2 * limit;
  const distance = (position % span + span) % span;
  return limit - Math.abs(distance - limit);
}
