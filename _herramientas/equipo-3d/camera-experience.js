// Controlador de la experiencia 3D. Requiere three (probado con r180).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const LENSES = ['18_135', '70_200'];

export class CameraExperience {
  static async load(url) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); // solo hace falta para *_web.glb
    return new CameraExperience(await loader.loadAsync(url));
  }

  constructor(gltf) {
    this.scene = gltf.scene;
    this.mixer = new THREE.AnimationMixer(this.scene);
    this.actions = {};
    for (const clip of gltf.animations) {
      const action = this.mixer.clipAction(clip);
      if (clip.name !== 'IDLE') {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true; // se queda en el ultimo fotograma
      }
      this.actions[clip.name] = action;
    }
    this.lensRoots = Object.fromEntries(LENSES.map((k) => [k, this.scene.getObjectByName(`LENS_ROOT_${k}`)]));
    LENSES.forEach((k) => (this.lensRoots[k].visible = false)); // la camara empieza sin objetivo
    this.current = null; // objetivo montado
    this.wanted = null;  // ultimo pedido por el usuario
    this.running = null;
    // Sin animaciones si el visitante lo ha pedido en su sistema
    this.instant = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }

  // Reproduce un clip y se resuelve al terminar. `previous` son los clips del mismo nodo que hay que soltar.
  play(name, previous = []) {
    const action = this.actions[name];
    previous.forEach((n) => this.actions[n].stop());
    action.reset().play();
    if (this.instant) action.time = action.getClip().duration;
    this.mixer.update(0);
    if (this.instant) return Promise.resolve();
    return new Promise((resolve) => {
      const done = (e) => {
        if (e.action !== action) return;
        this.mixer.removeEventListener('finished', done);
        resolve();
      };
      this.mixer.addEventListener('finished', done);
    });
  }

  async intro() {
    await this.play('INTRO', ['IDLE']);
    if (!this.instant) this.play('IDLE', ['INTRO']); // INTRO acaba donde IDLE empieza: no hay salto
  }

  // lens: '18_135', '70_200' o null (sin objetivo). Nunca hay dos montados: antes desmonta el actual.
  setLens(lens) {
    this.wanted = lens;
    this.running ??= this.#run().finally(() => (this.running = null));
    return this.running;
  }

  async #run() {
    while (this.current !== this.wanted) {
      if (this.current) {
        const k = this.current;
        await this.play(`DETACH_${k}`, [`ATTACH_${k}`]);
        this.lensRoots[k].visible = false;
        this.current = null;
      } else {
        const k = this.wanted;
        this.lensRoots[k].visible = true;
        await this.play(`ATTACH_${k}`, [`DETACH_${k}`]);
        this.current = k;
      }
    }
  }

  update(delta) { this.mixer.update(delta); }
}
