// app.js - Core architecture setup

document.addEventListener("DOMContentLoaded", () => {

    // 1. Initialize Lenis (Smooth Scroll)
    const lenis = new Lenis({
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // easeOutExpo
        smoothWheel: true,
        wheelMultiplier: 1,
        touchMultiplier: 2,
    });

    function raf(time) {
        lenis.raf(time);
        requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    // 2. Setup GSAP ScrollTrigger to work with Lenis
    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
        gsap.registerPlugin(ScrollTrigger);

        // Let ScrollTrigger know Lenis's current scroll position
        lenis.on('scroll', ScrollTrigger.update);

        gsap.ticker.add((time) => {
            lenis.raf(time * 1000);
        });

        gsap.ticker.lagSmoothing(0);

        // 3. Initial Hero Animations
        initHeroAnimations();

        // 4. Initialize X-Ray Interactions
        initXRay();

        // 5. Initialize Gallery
        initGallery();
    }
});

function initHeroAnimations() {
    const tl = gsap.timeline({ defaults: { ease: "power4.out" } });

    // Animate the title lines up
    tl.fromTo(".hero-title .line",
        { yPercent: 100, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 1.5, stagger: 0.15 },
        "+=0.2"
    );

    // Fade in subtitle
    tl.fromTo(".hero-subtitle",
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 1 },
        "-=1"
    );

    // Fade in Trust Hub
    tl.fromTo(".trust-hub",
        { opacity: 0, x: 50 },
        { opacity: 1, x: 0, duration: 1 },
        "-=0.8"
    );

    // Fade in Navigation
    tl.fromTo(".tactical-nav",
        { opacity: 0, y: -20 },
        { opacity: 1, y: 0, duration: 1 },
        "-=1"
    );
}

function initXRay() {
    const parts = document.querySelectorAll('.xray-part');
    const tooltip = document.getElementById('tooltip');
    const ttTitle = tooltip.querySelector('.tt-title');
    const ttStatus = tooltip.querySelector('.tt-status');
    const ttDesc = tooltip.querySelector('.tt-desc');

    const xrayData = {
        'frame': {
            title: 'Chassis Alignment',
            status: 'Precision 0.5mm',
            desc: 'Restoring factory body geometry using 3D measurement systems (Stappel).'
        },
        'panels': {
            title: 'Panel Beating (PDR)',
            status: 'Surface Integrity',
            desc: 'Paintless dent removal and precision metal shaping for perfect curves.'
        },
        'paint': {
            title: 'Automotive Painting',
            status: 'Spectrophotometry',
            desc: 'Professional spray booth application with exact OEM color matching.'
        }
    };

    parts.forEach(part => {
        part.addEventListener('mouseenter', (e) => {
            const service = part.getAttribute('data-service');
            const data = xrayData[service];

            ttTitle.textContent = data.title;
            ttStatus.textContent = data.status;
            ttDesc.textContent = data.desc;

            gsap.to(tooltip, {
                opacity: 1,
                duration: 0.3,
                ease: "power2.out"
            });
        });

        part.addEventListener('mousemove', (e) => {
            const container = document.querySelector('.xray-container');
            const rect = container.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;

            gsap.to(tooltip, {
                x: mouseX + 20,
                y: mouseY + 20,
                duration: 0.1,
                ease: "power2.out"
            });
        });

        part.addEventListener('mouseleave', () => {
            gsap.to(tooltip, {
                opacity: 0,
                duration: 0.3,
                ease: "power2.in"
            });
        });
    });
}

function initGallery() {
    const galleryHorizontal = document.querySelector('.gallery-horizontal');

    // Horizontal Scroll with GSAP
    if (galleryHorizontal && window.innerWidth > 768) {
        // Calculate the total scroll distance based on width
        const scrollWidth = galleryHorizontal.scrollWidth - window.innerWidth + (window.innerWidth * 0.2);

        gsap.to(galleryHorizontal, {
            x: -scrollWidth,
            ease: "none",
            scrollTrigger: {
                trigger: ".gallery",
                pin: true,
                scrub: 1,
                end: () => "+=" + scrollWidth
            }
        });
    }

    // Before/After Slider Logic
    const sliders = document.querySelectorAll('.ba-slider');

    sliders.forEach(slider => {
        const beforeImg = slider.querySelector('.ba-before');
        let isDragging = false;

        const updateSlider = (e) => {
            const rect = slider.getBoundingClientRect();
            // Get mouse position relative to slider
            let clientX = e.clientX;
            if (e.touches && e.touches.length > 0) {
                clientX = e.touches[0].clientX;
            }
            let x = clientX - rect.left;

            // Boundary constraints
            x = Math.max(0, Math.min(x, rect.width));

            // Calculate percentage
            const percent = (x / rect.width) * 100;

            // Apply to before image width
            beforeImg.style.width = `${percent}%`;

            // Glitch effect trigger based on sliding action
            if (slider.dataset.glitch === 'true') {
                slider.classList.add('glitch-anim');
                clearTimeout(slider.glitchTimeout);
                slider.glitchTimeout = setTimeout(() => {
                    slider.classList.remove('glitch-anim');
                }, 100);
            }
        };

        // Mouse Events
        slider.addEventListener('mousedown', () => isDragging = true);
        window.addEventListener('mouseup', () => isDragging = false);
        window.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            updateSlider(e);
        });

        // Touch Events
        slider.addEventListener('touchstart', () => isDragging = true, { passive: true });
        window.addEventListener('touchend', () => isDragging = false);
        window.addEventListener('touchmove', (e) => {
            if (!isDragging) return;
            updateSlider(e);
        }, { passive: true });
    });
}
