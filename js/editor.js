// Image framing editor. Position is stored as % of the canvas, so it is screen-size independent:
// transform: translate(calc(-50% + X%), calc(-50% + Y%)) scale(zoom)
export function initEditor({ zoom = 1, x = 0, y = 0 } = {}) {
    const canvas = document.getElementById('editorCanvas');
    const img = document.getElementById('editorImg');
    const outline = document.getElementById('outlineOverlay');
    const previewImg = document.getElementById('previewImg');

    const state = { zoom: Number(zoom) || 1, x: Number(x) || 0, y: Number(y) || 0 };
    let flipped = false;
    let dragging = false;
    let startX, startY, startImgX, startImgY;

    function apply() {
        const t = `translate(calc(-50% + ${state.x}%), calc(-50% + ${state.y}%)) scale(${state.zoom})`;
        img.style.transform = t;
        previewImg.style.transform = t;
    }
    apply();

    // Pointer events cover mouse, pen and touch: one pointer drags, two pinch to zoom.
    const pointers = new Map();
    let pinchStartDist = 0, pinchStartZoom = 1;
    const dist = () => {
        const [a, b] = [...pointers.values()];
        return Math.hypot(a.x - b.x, a.y - b.y);
    };
    const startDrag = () => {
        const [p] = [...pointers.values()];
        dragging = true;
        startX = p.x;
        startY = p.y;
        startImgX = state.x;
        startImgY = state.y;
    };

    canvas.addEventListener('pointerdown', e => {
        canvas.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.size === 1) startDrag();
        if (pointers.size === 2) {
            dragging = false;
            pinchStartDist = dist();
            pinchStartZoom = state.zoom;
        }
        canvas.style.cursor = 'grabbing';
        e.preventDefault();
    });
    canvas.addEventListener('pointermove', e => {
        if (!pointers.has(e.pointerId)) return;
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.size === 2 && pinchStartDist > 0) {
            state.zoom = Math.max(0.3, Math.min(5, pinchStartZoom * dist() / pinchStartDist));
            apply();
            return;
        }
        if (!dragging) return;
        const rect = canvas.getBoundingClientRect();
        state.x = startImgX + ((e.clientX - startX) / rect.width) * 100;
        state.y = startImgY + ((e.clientY - startY) / rect.height) * 100;
        apply();
    });
    const endPointer = e => {
        pointers.delete(e.pointerId);
        if (pointers.size === 1) startDrag(); // lifted one finger of a pinch: keep dragging
        if (pointers.size === 0) {
            dragging = false;
            canvas.style.cursor = 'grab';
        }
    };
    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);

    canvas.addEventListener('wheel', e => {
        e.preventDefault();
        state.zoom = Math.max(0.3, Math.min(5, state.zoom - e.deltaY * 0.001));
        apply();
    }, { passive: false });

    document.getElementById('zoomIn').addEventListener('click', () => { state.zoom = Math.min(5, state.zoom + 0.1); apply(); });
    document.getElementById('zoomOut').addEventListener('click', () => { state.zoom = Math.max(0.3, state.zoom - 0.1); apply(); });
    document.getElementById('resetImg').addEventListener('click', () => { state.zoom = 1; state.x = 0; state.y = 0; apply(); });
    document.getElementById('flipOutline').addEventListener('click', () => {
        flipped = !flipped;
        outline.style.transform = flipped ? 'translateY(10%) scaleX(-1)' : 'translateY(10%) scaleX(1)';
    });

    const urlInput = document.getElementById('imageUrlInput');
    urlInput?.addEventListener('change', () => {
        img.src = urlInput.value;
        previewImg.src = urlInput.value;
    });

    // Values rounded the same way the Flask form stored them.
    return {
        values: () => ({
            image_zoom: Number(state.zoom.toFixed(3)),
            image_x: Number(state.x.toFixed(2)),
            image_y: Number(state.y.toFixed(2)),
        }),
    };
}
