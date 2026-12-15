mountPageGradient();

function mountPageGradient() {
  const layer = document.querySelector(".page-gradient");
  const canvas = layer.querySelector("canvas");
  const hero = document.querySelector(".hero");
  const help = document.querySelector(".help");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = { x: .5, y: .5 };
  const target = { x: .5, y: .5 };
  let drawShader;
  let frame = 0;

  layer.dataset.active = "";

  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  function render() {
    frame = 0;
    const topProgress = Math.max(0, scrollY / hero.offsetHeight);
    const bottomDistance = help.getBoundingClientRect().bottom - innerHeight;
    const bottomProgress = Math.max(0, bottomDistance / help.offsetHeight);
    const fromBottom = bottomProgress < topProgress;
    const progress = Math.min(topProgress, bottomProgress);
    layer.hidden = progress >= 1;
    if (layer.hidden) return;
    layer.dataset.edge = fromBottom ? "bottom" : "top";

    const moving = Math.abs(target.x - pointer.x) + Math.abs(target.y - pointer.y) > .002;
    const blend = moving && !reducedMotion.matches ? .32 : 1;
    pointer.x += (target.x - pointer.x) * blend;
    pointer.y += (target.y - pointer.y) * blend;

    if (drawShader) {
      drawShader(progress, pointer, fromBottom);
    } else {
      const eased = progress * progress * (3 - 2 * progress);
      layer.style.setProperty("--gradient-height", 1 - .93 * eased);
      layer.style.setProperty("--gradient-opacity", 1 - eased);
      layer.style.setProperty("--glow-x", pointer.x * 100 + "%");
      layer.style.setProperty("--glow-y", pointer.y * 100 + "%");
    }

    if (moving && !reducedMotion.matches) schedule();
  }

  function resetPointer() {
    target.x = .5;
    target.y = .5;
    schedule();
  }

  function loadRenderer() {
    drawShader = createGradientRenderer(canvas);
    layer.dataset.renderer = drawShader ? "webgl" : "css";
    schedule();
  }

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    drawShader = null;
    layer.dataset.renderer = "css";
    schedule();
  });
  canvas.addEventListener("webglcontextrestored", loadRenderer);
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  window.addEventListener("blur", resetPointer);
  reducedMotion.addEventListener("change", resetPointer);

  window.addEventListener("pointermove", (event) => {
    if (reducedMotion.matches || event.pointerType === "touch" || layer.hidden) return;
    target.x = Math.min(1, event.clientX / layer.clientWidth);
    target.y = Math.min(1, event.clientY / layer.clientHeight);
    schedule();
  }, { passive: true });

  window.addEventListener("pointerout", (event) => {
    if (!event.relatedTarget) resetPointer();
  });

  loadRenderer();
}

function createGradientRenderer(canvas) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    depth: false,
    premultipliedAlpha: false
  });
  if (!gl) return null;

  const vertexSource = `
    attribute vec2 position;
    varying vec2 uv;

    void main() {
      uv = vec2(position.x + 1.0, 1.0 - position.y) * 0.5;
      gl_Position = vec4(position, 0.0, 1.0);
    }
  `;

  const fragmentSource = `
    precision mediump float;
    varying vec2 uv;
    uniform vec2 pointer;
    uniform float scrollProgress;
    uniform float fromBottom;

    void main() {
      vec2 field = vec2(uv.x, mix(uv.y, 1.0 - uv.y, fromBottom));
      vec2 mouse = vec2(pointer.x, mix(pointer.y, 1.0 - pointer.y, fromBottom));
      vec2 offset = mouse - 0.5;
      float displacement = length(offset);
      vec2 delta = (field - mouse) * vec2(1.05, 0.84);
      float light = exp(-8.0 * dot(delta, delta));
      float narrow = smoothstep(0.0, 1.0, scrollProgress);
      float height = mix(1.0, 0.07, narrow);
      float y = field.y / height;
      float edge = 1.0 - smoothstep(0.41, 0.99, y);
      float fade = 1.0 - smoothstep(0.32, 1.0, scrollProgress);

      float wave = sin(field.x * 5.0 + offset.x * 6.4) * (0.073 + displacement * 0.14);
      float band = y + wave + (field.x - 0.5) * 0.13 - offset.y * 0.48;
      band += light * displacement * 0.36;
      vec3 pink = vec3(1.0, 0.27, 0.60);
      vec3 coral = vec3(1.0, 0.43, 0.48);
      vec3 orange = vec3(1.0, 0.63, 0.35);
      vec3 yellow = vec3(1.0, 0.92, 0.54);
      vec3 color = mix(pink, coral, smoothstep(0.03, 0.40, band));
      color = mix(color, orange, smoothstep(0.33, 0.65, band));
      color = mix(color, yellow, smoothstep(0.59, 0.96, band));

      color = mix(color, vec3(1.0, 0.91, 0.65), light * (0.24 + displacement * 0.48));
      gl_FragColor = vec4(color, edge * fade);
    }
  `;

  function compile(type, source) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    gl.deleteShader(shader);
    return null;
  }

  const shaders = [
    compile(gl.VERTEX_SHADER, vertexSource),
    compile(gl.FRAGMENT_SHADER, fragmentSource)
  ];
  const program = gl.createProgram();
  if (!program || shaders.some((shader) => !shader)) {
    shaders.filter(Boolean).forEach((shader) => gl.deleteShader(shader));
    if (program) gl.deleteProgram(program);
    return null;
  }

  shaders.forEach((shader) => gl.attachShader(program, shader));
  gl.linkProgram(program);
  shaders.forEach((shader) => gl.deleteShader(shader));
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }

  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const pointer = gl.getUniformLocation(program, "pointer");
  const scrollProgress = gl.getUniformLocation(program, "scrollProgress");
  const fromBottom = gl.getUniformLocation(program, "fromBottom");

  return (progress, mouse, reversed) => {
    const density = Math.min(devicePixelRatio, 1.5);
    const width = Math.max(1, Math.round(canvas.clientWidth * density));
    const height = Math.max(1, Math.round(canvas.clientHeight * density));
    if (width !== canvas.width || height !== canvas.height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.uniform2f(pointer, mouse.x, mouse.y);
    gl.uniform1f(scrollProgress, progress);
    gl.uniform1f(fromBottom, reversed ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
