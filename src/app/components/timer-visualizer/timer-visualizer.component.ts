import { Component, ElementRef, ViewChild, OnInit, OnDestroy, AfterViewInit, inject, DestroyRef, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { TimerService } from '../../services/timer.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
    selector: 'app-timer-visualizer',
    standalone: true,
    imports: [CommonModule],
    template: `
    <div class="visualizer-container" #canvasContainer></div>
    <div class="timer-overlay">
        <h1 class="time-display">{{ timerService.formattedTime() }}</h1>
    </div>
  `,
    styles: [`
    :host {
      display: block;
      width: 100%;
      height: 60vh;
      position: relative;
    }
    .visualizer-container {
      width: 100%;
      height: 100%;
    }
    .timer-overlay {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      pointer-events: none;
      text-align: center;
      z-index: 10;
    }
    .time-display {
      font-size: 5rem;
      font-weight: 700;
      letter-spacing: 2px;
      text-shadow: 0 0 20px rgba(0, 242, 96, 0.5);
      margin: 0;
      background: -webkit-linear-gradient(45deg, #00f260, #0575E6);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
  `]
})
export class TimerVisualizerComponent implements AfterViewInit, OnDestroy {
    @ViewChild('canvasContainer') canvasContainer!: ElementRef<HTMLDivElement>;

    timerService = inject(TimerService);
    destroyRef = inject(DestroyRef);

    private renderer!: THREE.WebGLRenderer;
    private scene!: THREE.Scene;
    private camera!: THREE.PerspectiveCamera;
    private currentAnimationFrameId: number | null = null;

    // 3D Objects
    private ring!: THREE.Mesh;
    private particles!: THREE.Points;

    constructor() {
        // React to changes in timer state efficiently
        effect(() => {
            const progress = this.timerService.progress();
            this.updateVisuals(progress);
        });
    }

    ngAfterViewInit(): void {
        this.initThree();
        this.animate();

        // Handle resize
        window.addEventListener('resize', this.onWindowResize.bind(this));
    }

    ngOnDestroy(): void {
        if (this.currentAnimationFrameId) {
            cancelAnimationFrame(this.currentAnimationFrameId);
        }
        window.removeEventListener('resize', this.onWindowResize.bind(this));
        // Cleanup Three.js resources
        this.renderer.dispose();
    }

    private composer!: EffectComposer;

    private initPostProcessing(width: number, height: number) {
        this.composer = new EffectComposer(this.renderer);

        const renderPass = new RenderPass(this.scene, this.camera);
        this.composer.addPass(renderPass);

        const bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 1.5, 0.4, 0.85);
        bloomPass.threshold = 0;
        bloomPass.strength = 1.5; // High glow
        bloomPass.radius = 0.5;
        this.composer.addPass(bloomPass);
    }

    private initThree() {
        const width = this.canvasContainer.nativeElement.clientWidth;
        const height = this.canvasContainer.nativeElement.clientHeight;

        // Scene
        this.scene = new THREE.Scene();
        // Transparent background to show CSS gradient
        this.scene.background = null;

        // Camera
        this.camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
        this.camera.position.z = 5;

        // Renderer
        this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.toneMapping = THREE.ReinhardToneMapping;
        this.canvasContainer.nativeElement.appendChild(this.renderer.domElement);

        // Objects
        this.createRing();
        this.createInnerCore();
        this.createParticles();

        // Lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        this.scene.add(ambientLight);

        const pointLight = new THREE.PointLight(0x00f260, 2, 50);
        pointLight.position.set(2, 2, 5);
        this.scene.add(pointLight);

        // Post Processing
        this.initPostProcessing(width, height);
    }

    private innerCore!: THREE.Mesh;

    private createInnerCore() {
        const geometry = new THREE.IcosahedronGeometry(1.2, 0);
        const material = new THREE.MeshBasicMaterial({
            color: 0x00f260,
            wireframe: true,
            transparent: true,
            opacity: 0.3
        });
        this.innerCore = new THREE.Mesh(geometry, material);
        this.scene.add(this.innerCore);
    }

    private createRing() {
        const geometry = new THREE.TorusGeometry(2, 0.15, 16, 100);
        const material = new THREE.MeshStandardMaterial({
            color: 0x0575E6,
            emissive: 0x0575E6,
            emissiveIntensity: 2, // Higher for bloom
            roughness: 0.2,
            metalness: 0.8
        });
        this.ring = new THREE.Mesh(geometry, material);
        this.scene.add(this.ring);
    }

    private createParticles() {
        const geometry = new THREE.BufferGeometry();
        const count = 800;
        const positions = new Float32Array(count * 3);

        for (let i = 0; i < count; i++) {
            const theta = Math.random() * Math.PI * 2;
            const r = 2.5 + Math.random() * 2.0;
            positions[i * 3] = r * Math.cos(theta);
            positions[i * 3 + 1] = r * Math.sin(theta);
            positions[i * 3 + 2] = (Math.random() - 0.5) * 3;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const material = new THREE.PointsMaterial({
            color: 0x00f260,
            size: 0.04,
            transparent: true,
            opacity: 0.6,
            blending: THREE.AdditiveBlending
        });

        this.particles = new THREE.Points(geometry, material);
        this.scene.add(this.particles);
    }

    private animate() {
        this.currentAnimationFrameId = requestAnimationFrame(() => this.animate());

        const time = Date.now() * 0.001;

        if (this.ring) {
            this.ring.rotation.x += 0.002;
            this.ring.rotation.y += 0.005;
        }

        if (this.innerCore) {
            this.innerCore.rotation.x -= 0.01;
            this.innerCore.rotation.y -= 0.01;
            // Pulse effect
            const scale = 1 + Math.sin(time * 2) * 0.1;
            this.innerCore.scale.set(scale, scale, scale);
        }

        if (this.particles) {
            this.particles.rotation.z -= 0.001;
            this.particles.rotation.y = Math.sin(time * 0.5) * 0.1;
        }

        // Use composer instead of renderer
        if (this.composer) {
            this.composer.render();
        } else {
            this.renderer.render(this.scene, this.camera);
        }
    }

    private updateVisuals(progress: number) {
        if (!this.ring) return;

        const targetColor = new THREE.Color();
        targetColor.setHSL(progress * 0.6, 1, 0.5);

        (this.ring.material as THREE.MeshStandardMaterial).color.lerp(targetColor, 0.1);
        (this.ring.material as THREE.MeshStandardMaterial).emissive.lerp(targetColor, 0.1);

        if (this.innerCore) {
            (this.innerCore.material as THREE.MeshBasicMaterial).color.lerp(targetColor, 0.1);
        }
    }

    private onWindowResize() {
        if (!this.canvasContainer) return;
        const width = this.canvasContainer.nativeElement.clientWidth;
        const height = this.canvasContainer.nativeElement.clientHeight;

        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
        if (this.composer) {
            this.composer.setSize(width, height);
        }
    }
}
