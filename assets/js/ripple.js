// Water ripples drawn on a canvas behind the page:
// - small rings follow the mouse;
// - leaving a card (or a profile icon) sends a soft wave out from its outline;
// - clicking one sends three stronger waves.
// Off for touch screens and for visitors who prefer reduced motion.
const fine = matchMedia('(hover: hover) and (pointer: fine)');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

if (fine.matches && !calm.matches) {
    const canvas = document.createElement('canvas');
    canvas.className = 'ripples';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);
    const context = canvas.getContext('2d');
    const color = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#0b6477';
    const SPACING = 26;
    const TARGETS = 'a.link-card, .social a';
    const ripples = [];
    let frame = null;
    let last = null;

    function resize() {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(innerWidth * ratio);
        canvas.height = Math.round(innerHeight * ratio);
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    // Positions are stored in page coordinates so waves stay in place while scrolling.
    function shape(ripple, grow) {
        const x = ripple.x - scrollX;
        const y = ripple.y - scrollY;
        context.beginPath();
        if (ripple.width) {
            context.roundRect(x - grow, y - grow, ripple.width + grow * 2, ripple.height + grow * 2, ripple.radius + grow);
        } else {
            context.arc(x, y, 4 + grow, 0, Math.PI * 2);
        }
        context.stroke();
    }

    function draw(now) {
        context.clearRect(0, 0, innerWidth, innerHeight);
        context.strokeStyle = color;
        for (let i = ripples.length - 1; i >= 0; i--) {
            const ripple = ripples[i];
            const t = (now - ripple.start) / ripple.duration;
            if (t >= 1) { ripples.splice(i, 1); continue; }
            if (t < 0) continue;
            const eased = 1 - (1 - t) ** 3;
            const fade = (1 - t) ** 2;
            for (const [scale, weight, alpha] of [[1, 1.5, 0.34], [0.6, 1, 0.2]]) {
                context.globalAlpha = Math.min(1, fade * ripple.strength * alpha);
                context.lineWidth = weight * ripple.weight;
                shape(ripple, eased * ripple.size * scale);
            }
        }
        context.globalAlpha = 1;
        frame = ripples.length ? requestAnimationFrame(draw) : null;
    }

    function add(ripple, delay = 0) {
        ripples.push({ duration: 1400, weight: 1, ...ripple, start: performance.now() + delay });
        if (ripples.length > 60) ripples.shift();
        if (frame === null) frame = requestAnimationFrame(draw);
    }

    function outline(element) {
        const box = element.getBoundingClientRect();
        return {
            x: box.left + scrollX, y: box.top + scrollY, width: box.width, height: box.height,
            radius: parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0
        };
    }

    window.addEventListener('pointermove', (event) => {
        if (event.pointerType !== 'mouse') return;
        if (last && Math.hypot(event.clientX - last.x, event.clientY - last.y) < SPACING) return;
        last = { x: event.clientX, y: event.clientY };
        add({ x: event.clientX + scrollX, y: event.clientY + scrollY, size: 46, strength: 1 });
    }, { passive: true });

    window.addEventListener('pointerdown', (event) => {
        if (event.pointerType !== 'mouse') return;
        const target = event.target.closest(TARGETS);
        if (target) {
            // Click on a card: three strong waves out of its outline, one after the other.
            const box = outline(target);
            [0, 140, 280].forEach((delay, index) => add({ ...box, size: 90 - index * 15, strength: 2.4 - index * 0.4, weight: 1.8, duration: 1600 }, delay));
        } else {
            add({ x: event.clientX + scrollX, y: event.clientY + scrollY, size: 110, strength: 1.4 });
        }
    }, { passive: true });

    // Leaving a card: one soft wave from its outline.
    document.addEventListener('pointerout', (event) => {
        if (event.pointerType !== 'mouse') return;
        const target = event.target.closest(TARGETS);
        if (!target || target.contains(event.relatedTarget)) return;
        add({ ...outline(target), size: 36, strength: 1.3, weight: 1.2, duration: 1200 });
    }, { passive: true });

    window.addEventListener('resize', resize);
    resize();
}
