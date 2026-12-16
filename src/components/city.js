import * as THREE from "three";

const FRAME_MS = 1000 / 30;

// Ray cast the avenue in a single full-screen pass.
const fragmentShader = `
uniform vec2 resolution;
uniform vec2 focus;
uniform vec2 look;
uniform float travel;
uniform vec3 brand;

float hash(vec2 p) {
  vec3 q = fract(p.xyx * vec3(.1031,.1030,.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float neon(float d) {
  return exp(-abs(d)*95.) + .28*exp(-abs(d)*10.);
}

vec3 sky(vec2 uv) {
  vec3 c = mix(brand*.075+.012,brand*.66+.085,exp(-5.*abs(uv.y)));
  vec2 star = uv*190.;
  c += mix(brand,vec3(1.),.75)*step(.991,hash(floor(star))) * exp(-12.*length(fract(star)-.5));
  vec2 moon = uv - vec2(.035,.215);
  float r = length(moon);
  c += (brand*.68+.08)*exp(-9.*r);
  float gap = smoothstep(-.02,.13,-moon.y)*.7;
  if (r < .128 && fract(moon.y*77.) >= gap)
    c = mix(brand,mix(brand,vec3(1.),.87),clamp(.5+moon.y*4.,0.,1.));
  return c;
}

vec3 avenue(vec3 ray) {
  vec3 highlight = mix(brand, vec3(1.), .32);
  float side = sign(ray.x);
  ray.x = max(abs(ray.x), .00001);
  vec3 origin = vec3(look.x*side, 0., travel);
  float ground = -2./min(ray.y,-.0001);

  // Rays start between the two sides of the street and travel outwards.
  // The inner and outer rows never overlap, so test the inner row first.
  const int blocks = 22;
  const float spacing = 6.;
  const float width = 3.9;
  const float setback = 2.;
  float lastBlock = floor(travel/spacing) + float(blocks-1);
  float invX = 1./ray.x;
  float invY = 1./max(ray.y, .00001);
  for (int j=0; j<2; j++) {
    float row = 4. + spacing*float(j);
    float maxHeight = 13. + 8.*float(j);
    // Clip the ray to the row's full envelope before generating any buildings.
    float enter = (row-origin.x)*invX;
    float exitSide = (row+setback+width-origin.x)*invX;
    float leave = min(ground, min(exitSide, maxHeight*invY));
    if (enter > leave) continue;

    float first = floor((travel+enter)/spacing);
    float last = min(lastBlock, floor((travel+leave)/spacing));
    for (int i=0; i<blocks; i++) {
      float block = first + float(i);
      if (block > last) break;
      float z = block*spacing;
      vec2 id = vec2(block,side + 4.*float(j));
      float seed = hash(id);
      float x = row + seed*setback;
      float height = 1. + 12.*hash(id+5.) + 8.*float(j);
      vec3 low = vec3(x,-2.,z+.3);
      vec3 high = vec3(x+width,height,z+5.6);
      vec3 a = (low-origin)/ray;
      vec3 b = (high-origin)/ray;
      float t = max(a.x,a.z);
      if (t > min(b.x,b.z) || t > ground || t*ray.y > height) continue;

      vec3 hit = origin + ray*t - low;
      bool front = a.z > a.x;
      vec2 face = vec2(front ? hit.x : hit.z,hit.y);
      vec2 cell = face*vec2(3.,5.);
      vec2 pane = fract(cell);
      float light = hash(floor(cell)+seed*88.);
      vec3 tint = mix(brand, highlight, seed);
      vec3 wall = (.13*brand + .016)*(front ? .55 : 1.);
      if (pane.x<.67 && pane.y<.48 && light>.66)
        wall += tint*light*light*(.35+.65*hash(vec2(seed,floor(cell.y))));
      float edge = height+2.-hit.y;
      wall += tint*neon(edge-.12);
      if (seed>.46) wall += tint*neon(face.x-.16);
      if (seed<.3 && edge<2.) wall += highlight*.7*neon(fract(edge*3.)-.5);
      vec3 haze = .55*brand + .09;
      return mix(wall,haze,1.-exp(-.018*t));
    }
  }
  if (ground>120.) return sky(vec2(ray.x*side,ray.y));
  vec2 street = (origin+ray*ground).xz;
  float x = abs(street.x);
  vec3 road = brand*.105+.012;
  road += brand*.38*neon(fract(street.y*.4)-.5);
  road += brand*.32*neon(fract(x)-.5);
  road += highlight*neon(x-3.45)+brand*neon(x-3.2);
  road += highlight*.55*neon(x-1.35)*step(.42,fract(street.y*.3));
  road += highlight*.23*exp(-x*x)*hash(floor(street*vec2(7.,36.)));
  return mix(road,brand*.7+.13,1.-exp(-.023*ground));
}

void main() {
  vec2 uv = gl_FragCoord.xy/resolution;

  vec2 dir = (uv-focus)*vec2(resolution.x/resolution.y,1.);
  if (focus.y > .5) dir *= 1.45;
  dir += look*vec2(.05,.045);
  vec3 color = avenue(vec3(dir,1.));
  color += (hash(gl_FragCoord.xy)-.5)*.026;
  gl_FragColor = vec4(color,1.);
}
`;

export function startCity(canvas) {
  // The opaque plane covers the entire buffer. No depth attachment or clear pass needed.
  const renderer = new THREE.WebGLRenderer({ canvas, depth: false });
  renderer.autoClear = false;
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  camera.position.z = 1;
  const scene = new THREE.Scene();
  const brand = new THREE.Vector3().fromArray(canvas.dataset.color.split(",").map(Number));
  let stop = Number(canvas.dataset.stop);
  const uniforms = {
    resolution: { value: new THREE.Vector2() },
    focus: { value: new THREE.Vector2() },
    look: { value: new THREE.Vector2() },
    brand: { value: brand.clone() },
    travel: { value: 0 }
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: "void main(){ gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader
  });
  const geometry = new THREE.PlaneGeometry(2, 2);
  scene.add(new THREE.Mesh(geometry, material));

  const target = new THREE.Vector2();
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  function pointer(event) {
    target.set(event.clientX / window.innerWidth - .5, .5 - event.clientY / window.innerHeight);
  }

  let frame = null;
  let needsResize = true;
  let previous = 0;
  let nextFrameAt = null;
  let distance = 0;

  function schedule() {
    if (frame === null && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function updateView() {
    stop = Number(canvas.dataset.stop);
    brand.fromArray(canvas.dataset.color.split(",").map(Number));
    schedule();
  }

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    // Keep the vanishing point behind the projection on both layouts.
    const mobile = window.matchMedia("(max-width: 700px)").matches;
    uniforms.focus.value.set(mobile ? .55 : .69, mobile ? .665 : .44);
    const scale = Math.min(window.devicePixelRatio, 1.5, Math.sqrt(1500000 / (w*h)));
    renderer.setSize(w*scale, h*scale, false);
    renderer.getDrawingBufferSize(uniforms.resolution.value);
    needsResize = false;
  }

  function draw(time) {
    frame = null;
    if (document.hidden) return;
    // Keep fractional deadlines across refreshes, but discard missed frames after a stall.
    if (nextFrameAt === null || time >= nextFrameAt + FRAME_MS) nextFrameAt = time;
    if (time + 0.5 < nextFrameAt) {
      schedule();
      return;
    }
    nextFrameAt += FRAME_MS;

    if (needsResize) resize();
    const delta = Math.min(.05, (time-previous)/1000);
    previous = time;
    const blend = reduced.matches ? 1 : 1-Math.exp(-delta*4);
    uniforms.brand.value.lerp(brand, blend);
    distance += (stop*18-distance)*blend;
    if (!reduced.matches) uniforms.look.value.lerp(target, blend);
    uniforms.travel.value = distance + (reduced.matches ? 0 : Math.sin(time*.00035)*.7);
    renderer.render(scene, camera);
    if (!reduced.matches) schedule();
  }

  // A static view only needs a frame when the stop, colour or viewport changes.
  const view = new MutationObserver(updateView);
  view.observe(canvas, { attributeFilter: ["data-stop", "data-color"] });
  const size = new ResizeObserver(() => {
    needsResize = true;
    schedule();
  });
  size.observe(canvas);
  window.addEventListener("pointermove", pointer);
  document.addEventListener("visibilitychange", schedule);
  reduced.addEventListener("change", schedule);
  schedule();
  return () => {
    view.disconnect();
    size.disconnect();
    window.removeEventListener("pointermove", pointer);
    document.removeEventListener("visibilitychange", schedule);
    reduced.removeEventListener("change", schedule);
    if (frame !== null) cancelAnimationFrame(frame);
    material.dispose();
    geometry.dispose();
    renderer.dispose();
  };
}
