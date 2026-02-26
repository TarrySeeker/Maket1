// webgl.js - Interactive Background using Three.js

document.addEventListener("DOMContentLoaded", () => {
    initWebGL();
});

function initWebGL() {
    const container = document.getElementById("webgl-canvas");
    if (!container) return; // fail gracefully

    // Scene Setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050505);

    // Camera Setup
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 30;
    camera.position.y = 15;
    camera.lookAt(0, 0, 0);

    // Renderer Setup
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // Geometry: A grid of points creating a wireframe "scanning" surface
    const size = 100;
    const segments = 100;
    const geometry = new THREE.PlaneGeometry(size, size, segments, segments);

    // Rotate to lay flat
    geometry.rotateX(-Math.PI / 2);

    // Add noise to geometry (initial state)
    const positionAttribute = geometry.attributes.position;
    const v3 = new THREE.Vector3();
    const originalPositions = [];

    for (let i = 0; i < positionAttribute.count; i++) {
        v3.fromBufferAttribute(positionAttribute, i);
        originalPositions.push(new THREE.Vector3().copy(v3));
    }

    // Material: Custom Shader for "Liquid/Scanning" Grid
    const uniforms = {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector3(0, 0, 0) },
        uColorBase: { value: new THREE.Color(0xA3A3A3) }, // Silver
        uColorAccent: { value: new THREE.Color(0xff5f00) } // Safety Orange
    };

    // Use a basic material for fallback, but let's do a PointsMaterial for the "X-ray / LiDAR scan" look
    const material = new THREE.PointsMaterial({
        size: 0.15,
        color: 0xA3A3A3,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending
    });

    // Alternatively, inject vertex shader into PointsMaterial for waving
    material.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = uniforms.uTime;
        shader.uniforms.uMouse = uniforms.uMouse;
        shader.uniforms.uColorAccent = uniforms.uColorAccent;

        shader.vertexShader = `
            uniform float uTime;
            uniform vec3 uMouse;
            varying float vDistance;
            ${shader.vertexShader}
        `.replace(
            `#include <begin_vertex>`,
            `
            vec3 transformed = vec3(position);
            
            // Base Wave
            float wave = sin(transformed.x * 0.2 + uTime) * cos(transformed.z * 0.2 + uTime) * 1.5;
            
            // Mouse Interaction Wave
            float mouseDist = distance(transformed.xz, uMouse.xz);
            float maxDist = 15.0;
            float influence = smoothstep(maxDist, 0.0, mouseDist);
            
            // Push up and create a liquid ripple based on mouse
            float ripple = sin(mouseDist * 1.5 - uTime * 4.0) * influence * 3.0;
            
            transformed.y += wave + ripple;
            
            // Pass distance to fragment for coloring
            vDistance = influence;
            `
        );

        shader.fragmentShader = `
            uniform vec3 uColorAccent;
            varying float vDistance;
            ${shader.fragmentShader}
        `.replace(
            `vec4 diffuseColor = vec4( diffuse, opacity );`,
            `
            // Mix base color with accent color based on mouse proximity
            vec3 finalColor = mix(diffuse, uColorAccent, vDistance * 1.5);
            vec4 diffuseColor = vec4( finalColor, opacity + (vDistance * 0.4) );
            `
        );
    };

    const points = new THREE.Points(geometry, material);
    scene.add(points);

    // Mouse Tracking Setup
    const mouse = new THREE.Vector2();
    const raycaster = new THREE.Raycaster();
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const planeIntersect = new THREE.Vector3();

    window.addEventListener('mousemove', (event) => {
        mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

        raycaster.setFromCamera(mouse, camera);
        raycaster.ray.intersectPlane(plane, planeIntersect);

        // Smoothly interpolate mouse uniform
        gsap.to(uniforms.uMouse.value, {
            x: planeIntersect.x,
            z: planeIntersect.z,
            duration: 0.5,
            ease: "power2.out"
        });
    });

    // Responsive Design
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // Animation Loop
    const clock = new THREE.Clock();

    function animate() {
        requestAnimationFrame(animate);

        const elapsedTime = clock.getElapsedTime();
        uniforms.uTime.value = elapsedTime * 0.5;

        // Subtle camera pan based on mouse
        const targetX = mouse.x * 2;
        const targetY = 15 + mouse.y * 2;

        camera.position.x += (targetX - camera.position.x) * 0.02;
        camera.position.y += (targetY - camera.position.y) * 0.02;
        camera.lookAt(0, 0, 0);

        renderer.render(scene, camera);
    }

    animate();
}
