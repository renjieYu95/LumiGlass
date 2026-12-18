import { draw } from "./software";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { solid } from "./solids";
import * as shaders from "./shaders";
import type { Dot } from "./patterns";

export function setup(canvas: HTMLCanvasElement) {
  const renderer = canvas.getContext("webgl2", { antialias: true })
    ? new T.WebGLRenderer({ canvas, antialias: true })
    : null;
  if (!renderer) document.querySelector("footer")!.append(" · 兼容模式");
  let points: Dot[] = [];
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.1, 100);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.maxPolarAngle = Math.PI * 0.499;
  controls.enableDamping = true;
  controls.dampingFactor = 0.14;
  let model = solid(0),
    shapeIndex = 0;
  const interior = new T.Scene();
  const layer = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1),
  });
  const u = {
    innerImage: { value: layer.texture },
    innerDepth: { value: layer.depthTexture },
    viewport: { value: new T.Vector2(1, 1) },
    planes: {
      value: Array.from(
        { length: 20 },
        (_, i) => model.planes[i] ?? new T.Vector4(),
      ),
    },
    floorY: { value: -1.56 },
    footprint: { value: new T.Vector2(1.95, 0.55) },
    planeCount: { value: model.planes.length },
    colored: { value: false },
    power: { value: 1 },
    angle: { value: 0 },
    wave: { value: 0 },
    scale: { value: 30 },
    inspect: { value: 0 },
    lamp: { value: new T.Vector3() },
    tint: { value: new T.Vector3(0.2, 0.84, 1) },
  };
  const sky = new T.Mesh(
    new T.SphereGeometry(55, 48, 32),
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: shaders.world,
      side: T.BackSide,
      fragmentShader:
        shaders.environment +
        "void main(){gl_FragColor=vec4(studio(cameraPosition,normalize(p-cameraPosition)),1.);}",
    }),
  );
  const block = new T.Mesh(
    model.geometry,
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: shaders.world,
      fragmentShader: shaders.glass,
    }),
  );
  const cloud = new T.Points(
    new T.BufferGeometry(),
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: shaders.pointVertex,
      fragmentShader: shaders.pointFragment,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  // Resolve the nearest colored sample first. Otherwise translucent points
  // accumulate at low power and make the back surface shine through.
  const depthPass = new T.Points(
    cloud.geometry,
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: shaders.pointVertex,
      fragmentShader: shaders.pointFragment,
      transparent: true,
      colorWrite: false,
      depthWrite: true,
    }),
  );
  depthPass.renderOrder = -1;
  depthPass.visible = false;
  scene.add(sky, block, cloud);
  interior.add(depthPass);
  const rays = new T.Group();
  for (let i = -1; i <= 1; i++)
    rays.add(
      new T.ArrowHelper(
        new T.Vector3(0, 0, -1),
        new T.Vector3(0, i * 0.36, 0),
        2,
        0.0,
        0.14,
        0.085,
      ),
    );
  scene.add(rays);
  let distance = 9,
    target = 1,
    dirty = true,
    scheduled = false;
  let last: number | undefined;
  const previousPosition = new T.Vector3();
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(frame);
  }
  function invalidate() {
    dirty = true;
    schedule();
  }
  const framing = [1, 1.12, 1.055, 1.035, 1, 1, 1.09, 1];
  function reset() {
    controls.enableDamping = false;
    controls.update();
    controls.enableDamping = true;
    camera.position.set(3.8, 2.55, 8).setLength(distance * framing[shapeIndex]);
    controls.target.set(0, 0, 0);
    controls.update();
    invalidate();
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    renderer?.setPixelRatio(
      Math.min(devicePixelRatio, 1.75, Math.sqrt(2400000 / (w * h))),
    );
    if (renderer) renderer.setSize(w, h, false);
    else {
      canvas.width = w;
      canvas.height = h;
    }
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    distance = Math.max(9.05, 10.45 / camera.aspect);
    controls.minDistance = 4.45;
    controls.maxDistance = distance * 2;
    reset();
  }
  resize();
  new ResizeObserver(resize).observe(canvas);
  controls.addEventListener("change", invalidate);
  controls.addEventListener("end", schedule);
  const axis = document.querySelectorAll<HTMLElement>("#axis i");
  const axisRotation = new T.Quaternion();
  const inverseRotation = new T.Quaternion();
  const direction = new T.Vector3();
  let axisReady = false;
  function updateAxis() {
    // Compare against the last displayed orientation, ignoring round-off and q/-q.
    if (
      axisReady &&
      1 - Math.abs(axisRotation.dot(camera.quaternion)) < 1e-12
    ) return;
    axisReady = true;
    axisRotation.copy(camera.quaternion);
    inverseRotation.copy(axisRotation).invert();
    axis.forEach((el, i) => {
      const v = direction
        .set(0, 0, 0)
        .setComponent(i, 1)
        .applyQuaternion(inverseRotation);
      el.style.transform = "rotate(" + Math.atan2(-v.y, v.x) + "rad)";
      el.style.width = 26 * Math.hypot(v.x, v.y) + "px";
      el.firstElementChild!.setAttribute(
        "style",
        "transform:rotate(" + Math.atan2(v.y, v.x) + "rad)",
      );
    });
  }
  function frame(time: number) {
    scheduled = false;
    const dt = last === undefined ? 1 / 60 : Math.min(0.1, (time - last) / 1000);
    previousPosition.copy(camera.position);
    controls.update(dt);
    if (target !== u.power.value) {
      u.power.value = T.MathUtils.damp(u.power.value, target, 6, dt);
      if (Math.abs(target - u.power.value) < 0.001) u.power.value = target;
      dirty = true;
    }
    // Damping can keep moving below the threshold for a single change event.
    if (
      controls.autoRotate ||
      target !== u.power.value ||
      previousPosition.distanceToSquared(camera.position) > 1e-10
    ) {
      schedule();
    }
    last = scheduled ? time : undefined;
    if (!dirty) return;
    dirty = false;
    u.scale.value = canvas.height * 0.031;
    updateAxis();
    if (renderer) {
      if (u.colored.value) {
        layer.setSize(canvas.width, canvas.height);
        u.viewport.value.set(canvas.width, canvas.height);
        renderer.setRenderTarget(layer);
        renderer.setClearColor(0, 0);
        renderer.render(interior, camera);
        renderer.setRenderTarget(null);
        renderer.setClearColor(0, 1);
      }
      renderer.render(scene, camera);
    } else draw(canvas, camera, points, u, rays.visible, model);
  }
  return {
    reset,
    rotate(enabled: boolean) {
      controls.autoRotate = enabled;
      controls.autoRotateSpeed = 1.35;
      schedule();
    },
    pattern(source: Dot[], index = 0, inset = 1) {
      if (shapeIndex !== index) {
        camera.position.multiplyScalar(framing[index] / framing[shapeIndex]);
        shapeIndex = index;
        block.geometry.dispose();
        model = solid(index);
        block.geometry = model.geometry;
        u.planes.value = Array.from(
          { length: 20 },
          (_, i) => model.planes[i] ?? new T.Vector4(),
        );
        u.planeCount.value = model.planes.length;
        u.floorY.value = model.bottom - 0.06;
        const spread = [1.95, 1.45, 1.02, 0.28, 0.82, 0.7, 1.38, 0.46][index];
        u.footprint.value.set(spread, index ? spread : 0.55);
      }
      const dots = (points = model.fit(source, inset));
      const colored = (u.colored.value = dots[0]?.[5] !== undefined);
      if (!renderer) {
        invalidate();
        return;
      }
      (colored ? interior : scene).add(cloud);
      depthPass.visible = colored;
      cloud.material.depthTest = colored;
      cloud.material.depthFunc = colored ? T.EqualDepth : T.LessEqualDepth;
      cloud.material.blending = colored ? T.NormalBlending : T.AdditiveBlending;
      cloud.geometry.dispose();
      const g = (cloud.geometry = new T.BufferGeometry());
      depthPass.geometry = g;
      const positions = new Float32Array(dots.length * 3);
      const weights = new Float32Array(dots.length);
      const pigments = new Uint8Array(dots.length * 3);
      const normals = new Float32Array(dots.length * 3);
      for (let i = 0; i < dots.length; i++) {
        const dot = dots[i];
        const offset = 3 * i;
        positions[offset] = dot[0];
        positions[offset + 1] = dot[1];
        positions[offset + 2] = dot[2];
        weights[i] = dot[3];
        dot[4]?.toArray(normals, offset);
        if (colored) {
          const color = dot[5]!;
          pigments[offset] = color >> 16;
          pigments[offset + 1] = color >> 8;
          pigments[offset + 2] = color;
        }
      }
      g.setAttribute("position", new T.BufferAttribute(positions, 3));
      g.setAttribute("weight", new T.BufferAttribute(weights, 1));
      g.setAttribute("pigment", new T.BufferAttribute(pigments, 3, true));
      g.setAttribute("surface", new T.BufferAttribute(normals, 3));
      invalidate();
    },
    update(
      on: boolean,
      strength: number,
      degrees: number,
      nm: number,
      inspect: boolean,
      show: boolean,
    ) {
      target = on ? strength / 80 : 0;
      u.inspect.value = +inspect;
      u.angle.value = ((degrees - 30) * Math.PI) / 180;
      u.wave.value = (nm - 490) / 93;
      const hue = T.MathUtils.clamp((650 - nm) * 1.22, 0, 270);
      const color = new T.Color().setHSL(hue / 360, 0.98, 0.58);
      u.tint.value.set(color.r ** 0.48, color.g ** 0.48, color.b ** 0.48);
      const a = (degrees * Math.PI) / 180;
      const dir = u.lamp.value.set(-Math.sin(a), 0.27, Math.cos(a)).normalize();
      rays.visible = show && on && strength > 0;
      rays.children.forEach((obj, i) => {
        const ray = obj as T.ArrowHelper;
        ray.position
          .copy(dir)
          .multiplyScalar(3.8)
          .add(new T.Vector3(0, (i - 1) * 0.36, 0));
        ray.setDirection(dir.clone().negate());
        ray.setLength(
          3.8 - model.radius(dir.x, dir.y, dir.z, (i - 1) * 0.36) - 0.025,
          0.12,
          0.08,
        );
        ray.setColor(color);
      });
      invalidate();
    },
  };
}
