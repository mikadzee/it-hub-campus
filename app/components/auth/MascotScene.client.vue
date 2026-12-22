<script setup lang="ts">
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const host = ref<HTMLElement>();
let renderer: THREE.WebGLRenderer | undefined;
let animation = 0;
let observer: ResizeObserver | undefined;
let head: THREE.Object3D | undefined;
let body: THREE.Object3D | undefined;
let targetX = 0, targetY = 0;
let disposed = false;
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function move(e: PointerEvent) {
  if (e.pointerType === 'touch' || reduced() || !host.value) return;
  const r = host.value.getBoundingClientRect();
  targetX = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (window.innerWidth / 2)));
  targetY = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / (window.innerHeight / 2)));
}
onMounted(() => {
  if (!host.value) return;
  try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }); } catch { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  host.value.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, .1, 100);
  camera.position.set(0, 1.2, 5.2); camera.lookAt(0, 1.1, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x7d8ba1, 2.2));
  const light = new THREE.DirectionalLight(0xffffff, 3); light.position.set(-3, 5, 6); scene.add(light);
  const resize = () => { if (!host.value || !renderer) return; const {clientWidth:w,clientHeight:h} = host.value; renderer.setSize(w,h); camera.aspect=w/h; camera.updateProjectionMatrix(); };
  observer = new ResizeObserver(resize); observer.observe(host.value); resize();
  new GLTFLoader().load('/images/auth/yeti.glb', gltf => {
    if (disposed) return;
    body = gltf.scene; const box = new THREE.Box3().setFromObject(body); const size = box.getSize(new THREE.Vector3()); const center = box.getCenter(new THREE.Vector3());
    const scale = 2.3 / size.y; body.scale.setScalar(scale); body.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
    head = body.getObjectByName('Head'); scene.add(body);
  });
  window.addEventListener('pointermove', move, {passive:true});
  const tick = (time:number) => {
    animation = requestAnimationFrame(tick);
    if (head) { head.rotation.y += (targetX * .48 - head.rotation.y) * .06; head.rotation.x += (targetY * .2 - head.rotation.x) * .06; }
    if (body && !reduced()) body.rotation.y += (targetX * .16 - body.rotation.y) * .025;
    renderer?.render(scene,camera);
  }; tick(0);
});
onBeforeUnmount(() => { disposed = true; cancelAnimationFrame(animation); window.removeEventListener('pointermove',move); observer?.disconnect(); renderer?.dispose(); renderer?.domElement.remove(); });
</script>
<template><div ref="host" class="mascot-3d" aria-hidden="true"></div></template>
<style scoped>.mascot-3d{position:absolute;inset:0}.mascot-3d :deep(canvas){display:block;width:100%;height:100%}</style>
