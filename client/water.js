// Render the painted town through a moving water surface. The shop, sign and
// controls remain separate DOM layers, so refraction never distorts the type.
const vertex = `
  attribute vec2 corner;
  varying vec2 uv;
  void main() {
    uv = vec2(0.5 + corner.x * 0.5, 0.5 - corner.y * 0.5);
    gl_Position = vec4(corner, 0., 1.);
  }`;

const fragment = `
  precision highp float;
  varying vec2 uv;
  uniform sampler2D town;
  uniform float time, aspect, mobile;
  uniform vec3 ripple;

  // Smooth waves bend both the painted backdrop and the pools of light.
  vec2 waves(vec2 p) {
    vec2 a = sin(p.xy * vec2(13., 9.) + time * vec2(.65, -.8));
    vec2 b = cos(p.yx * vec2(18., 15.) + a + time * .53);
    return a + b * .6 + .3 * sin(31. * p + b);
  }

  vec2 randomPair(vec2 p) {
    vec3 q = fract(p.xyx * vec3(.1031,.1030,.0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.xx + q.yz) * q.zy);
  }

  // Intersections of refracted light on the surface and the sand.
  float caustics(vec2 p) {
    p += waves(p * .115) * .32;
    vec2 cell = floor(p);
    vec2 f = fract(p);
    float near = 5., next = 5.;
    for (int i = -1; i <= 1; i++) {
      for (int j = -1; j <= 1; j++) {
        vec2 offset = vec2(float(i),float(j));
        vec2 center = .5 + .36 * sin(time * .41 + 6.283 * randomPair(cell + offset));
        vec2 delta = offset + center - f;
        float d = dot(delta,delta);
        next = min(next, max(near, d));
        near = min(near, d);
      }
    }
    float edge = next - near;
    return .68 * (1. - smoothstep(.0,.075,edge)) + .32 * exp(-edge * 6.);
  }

  float shafts(vec2 p, float source) {
    float angle = (p.x - source) / (p.y + .62);
    float a = angle + .014 * sin(13. * angle + time * .46);
    float bands = sin(17. * a - time*.35) + .65 * sin(48. * a + time*.57)
                + .43 * cos(79. * a - time*.51) + .18 * cos(178. * a + time);
    return exp(-abs(angle)*1.42) * (.14 + .55 * smoothstep(-.45,1.9,bands));
  }

  float motes(vec2 p) {
    p *= 12.;
    p.y += time*.19;
    vec2 seed = randomPair(floor(p));
    vec2 dust = fract(p) - .2 - seed*.6;
    dust.x += .11 * sin(3.*seed.y + time*.61);
    float flash = .5 + .5 * sin(time*1.7 + seed.x * 50.);
    return smoothstep(.59,.85,seed.y) * flash *
      (.68 * exp(-dot(dust,dust)*840.) + .24 * exp(-dot(dust,dust)*81.));
  }

  void main() {
    vec2 p = uv * vec2(aspect, 1.);
    vec2 wave = waves(p);
    vec2 delta = p - ripple.xy;
    float dist = length(delta);
    float front = dist - ripple.z * .44;
    float ring = sin(90. * front) * exp(-abs(front) * 19.) *
      (1. - smoothstep(.0,1.65,ripple.z));
    vec2 view = uv + (wave * .0023 + delta / max(dist,.01) * ring * .028) / vec2(aspect,1.);
    float floorY = mix(.825,.916,mobile);
    vec2 tex = view;
    if (mobile > .5) {
      // Keep the skyline low in portrait without stretching the flowers.
      tex.y = (view.y - .52) / .48;
      tex.x = .5 + (view.x - .5) / 1.1;
    }
    vec3 paint = texture2D(town,tex).rgb;
    if (mobile > .5) {
      vec2 sky = vec2(view.x * aspect * .36, view.y * 1.05);
      vec3 left = texture2D(town,sky+vec2(.16,0.)).rgb;
      vec3 right = texture2D(town,sky+vec2(.87-aspect*.36,0.)).rgb;
      vec3 flowers = mix(left,right,smoothstep(.4,.6,view.x));
      paint = mix(flowers,paint,smoothstep(.5,.66,view.y));
    }

    float y = view.y;
    float sand = smoothstep(floorY-.018, floorY+.012, y);
    float top = 1. - smoothstep(.0,.155,y);
    float sun = .515 * aspect;
    float haze = exp(-length(vec2(p.x-sun, y*1.65))*3.1);
    float beam = shafts(p, sun) + .54*shafts(p, aspect*.13) + .56*shafts(p, aspect*.92);
    float edge = smoothstep(.17,.59,abs(uv.x-.5));
    vec3 tint = vec3(.01,.19,.46);
    float depth = .18 + edge*.28 + .24*smoothstep(.44,.82,y) + top*.28;
    vec3 color = mix(paint, tint, depth*(1.-sand));
    color += vec3(.04,.12,.01) * exp(-abs(y-.54)*5.) * (1.-sand);
    color += vec3(1.,.95,.67)*haze*.58;
    color += vec3(.74,.99,.85)*beam*max(.0,1.-.89*y);
    if (sand + top > .0) {
      float h = mix(y, 1.-y, sand);
      vec2 surface = vec2(p.x - sun + wave.x*.018, 1.55 + wave.y*.023) * (2.8 / (.65 + h * 3.9));
      float light = caustics(surface);
      color += vec3(.72,.98,1.) * light * (top*.62 + sand*.46);
    }
    color += vec3(.86,1.,.88) * (motes(p) + max(0.,ring)*.42);
    gl_FragColor = vec4(color,1.);
  }`;

const canvas = document.querySelector('#waterlight');
const hero = document.querySelector('.hero');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const small = matchMedia('(max-width: 740px)');
const image = new Image();
image.src = 'assets/town.webp';

function prepare(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'corner');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  const uniform = (name) => gl.getUniformLocation(program, name);
  const time = uniform('time'),
    aspect = uniform('aspect'),
    mobile = uniform('mobile'),
    ripple = uniform('ripple');
  return (seconds, x, y, age) => {
    const ratio = canvas.width / canvas.height;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(time, seconds);
    gl.uniform1f(aspect, ratio);
    gl.uniform1f(mobile, Number(small.matches));
    gl.uniform3f(ripple, x * ratio, y, age);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

function startWater() {
  const gl = canvas.getContext('webgl', {
    alpha: false,
    depth: false,
    antialias: false,
    powerPreference: 'low-power',
  });
  if (!gl) return;
  let draw = prepare(gl);
  let visible = false;
  let frame,
    last = 0,
    seconds = 0;
  let x = 0,
    y = 0,
    hit = -10;
  function render(now) {
    const elapsed = now - last;
    if (elapsed >= 1000 / 30 - 1 || !last) {
      if (last) seconds += Math.min(elapsed, 100) / 1000;
      last = now;
      draw(seconds, x, y, seconds - hit);
      if (!canvas.classList.contains('ready')) canvas.classList.add('ready');
    }
    if (!reduced.matches) frame = requestAnimationFrame(render);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    if (
      !visible ||
      document.hidden ||
      !draw ||
      !document.documentElement.classList.contains('aero') ||
      document.querySelector('#item[open],#secret[open],#wheel[open]')
    )
      return;
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    const scale = Math.min(devicePixelRatio, 1.5, Math.sqrt(850000 / (w * h)));
    if (canvas.width !== Math.round(w * scale) || canvas.height !== Math.round(h * scale)) {
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
    }
    render(performance.now());
  }
  function splash(event) {
    if (reduced.matches) return;
    const bounds = canvas.getBoundingClientRect();
    x = (event.clientX - bounds.left) / bounds.width;
    y = (event.clientY - bounds.top) / bounds.height;
    hit = seconds;
  }
  hero.addEventListener('pointerdown', splash, { passive: true });
  hero.querySelector('.bubbles').addEventListener('pointerover', splash);
  const dialogs = new MutationObserver(sync);
  for (const dialog of document.querySelectorAll('#item,#secret,#wheel')) {
    dialogs.observe(dialog, { attributeFilter: ['open'] });
  }
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    draw = null;
    canvas.classList.remove('ready');
    sync();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    draw = prepare(gl);
    sync();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(hero);
  new ResizeObserver(sync).observe(canvas);
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  new MutationObserver(sync).observe(document.documentElement, { attributeFilter: ['class'] });
}

// Keep the original CSS town when WebGL or the texture is unavailable.
image
  .decode()
  .then(startWater)
  .catch(() => canvas.classList.remove('ready'));
