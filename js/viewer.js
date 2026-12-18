// Full-screen picture viewer for the detail page.
// Pinch (touch) or scroll wheel (mouse) to zoom, drag to pan when zoomed,
// swipe or use the arrows / arrow keys to switch between views, double-tap to zoom.
// Nothing is stored: zoom resets every time the viewer opens or the view changes.
import { esc } from './cards.js?v=202612182201';

const MAX_SCALE = 5;
const DOUBLE_TAP_SCALE = 2.5;

export function openViewer(views, startIndex = 0, title = '') {
    if (!views.length) return;
    let index = startIndex;
    let scale = 1, tx = 0, ty = 0;           // zoom of the current slide, pan in px
    let dragX = 0;                            // swipe offset in px while scale is 1
    const pointers = new Map();
    let gesture = null;                       // { type: 'pan'|'swipe'|'pinch', ... }
    let lastTap = 0;
    const multi = views.length > 1;

    const el = document.createElement('div');
    el.className = 'viewer';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', `${title} pictures`);
    el.innerHTML = `
        <div class="viewer-track">
            ${views.map(v => `
            <div class="viewer-slide"><img src="${esc(v.url)}" alt="${esc(title)} — ${v.label.toLowerCase()} view" draggable="false"></div>`).join('')}
        </div>
        <div class="viewer-top">
            <span class="viewer-label"></span>
            <button type="button" class="viewer-btn viewer-close" aria-label="Close">${icon('close')}</button>
        </div>
        ${multi ? `
        <button type="button" class="viewer-btn viewer-arrow viewer-prev" aria-label="Previous view">${icon('prev')}</button>
        <button type="button" class="viewer-btn viewer-arrow viewer-next" aria-label="Next view">${icon('next')}</button>
        <div class="viewer-dots">${views.map((v, i) => `<button type="button" class="viewer-dot" data-i="${i}" aria-label="${v.label} view"></button>`).join('')}</div>` : ''}
        <div class="viewer-hint">${matchMedia('(hover: none)').matches ? 'Pinch or double-tap to zoom' : 'Scroll or double-click to zoom'}</div>`;
    document.body.appendChild(el);
    document.body.classList.add('viewer-open');

    const track = el.querySelector('.viewer-track');
    const slides = [...el.querySelectorAll('.viewer-slide')];
    const imgs = slides.map(s => s.querySelector('img'));

    // ── Rendering ──
    function render(animate) {
        track.classList.toggle('animate', !!animate);
        track.style.transform = `translateX(calc(${-index * 100}% + ${dragX}px))`;
        imgs.forEach((img, i) => {
            img.classList.toggle('animate', !!animate);
            img.style.transform = i === index ? `translate(${tx}px, ${ty}px) scale(${scale})` : '';
        });
        el.classList.toggle('zoomed', scale > 1.01);
        el.querySelector('.viewer-label').textContent = multi ? `${views[index].label} · ${index + 1}/${views.length}` : views[index].label;
        if (multi) {
            el.querySelector('.viewer-prev').disabled = index === 0;
            el.querySelector('.viewer-next').disabled = index === views.length - 1;
            el.querySelectorAll('.viewer-dot').forEach((d, i) => d.classList.toggle('active', i === index));
        }
    }

    function go(i) {
        index = Math.max(0, Math.min(views.length - 1, i));
        scale = 1; tx = 0; ty = 0; dragX = 0;
        render(true);
    }

    // Size of the picture as shown at scale 1 (object-fit: contain inside its slide).
    function baseSize() {
        const img = imgs[index], box = slides[index].getBoundingClientRect();
        const bw = img.offsetWidth, bh = img.offsetHeight;   // layout size, ignores the zoom transform
        const r = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : bw / bh;
        return bw / bh > r ? { w: bh * r, h: bh, box } : { w: bw, h: bw / r, box };
    }

    // Keep the zoomed picture covering the screen where it can: no empty edges.
    function clamp() {
        const { w, h, box } = baseSize();
        const mx = Math.max(0, (w * scale - box.width) / 2);
        const my = Math.max(0, (h * scale - box.height) / 2);
        tx = Math.max(-mx, Math.min(mx, tx));
        ty = Math.max(-my, Math.min(my, ty));
    }

    // Zoom to newScale keeping the screen point (cx, cy) under the finger/cursor.
    function zoomAt(newScale, cx, cy) {
        newScale = Math.max(1, Math.min(MAX_SCALE, newScale));
        const box = slides[index].getBoundingClientRect();
        const px = cx - (box.left + box.width / 2), py = cy - (box.top + box.height / 2);
        tx = px - (px - tx) * (newScale / scale);
        ty = py - (py - ty) * (newScale / scale);
        scale = newScale;
        if (scale === 1) { tx = 0; ty = 0; }
        clamp();
    }

    // ── Pointer gestures ──
    function midpoint() {
        const [a, b] = [...pointers.values()];
        return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) };
    }

    track.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        track.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.size === 2) {
            const m = midpoint();
            dragX = 0;
            gesture = { type: 'pinch', d: m.d, x: m.x, y: m.y, scale };
        } else if (pointers.size === 1) {
            gesture = { type: scale > 1.01 ? 'pan' : 'swipe', x: e.clientX, y: e.clientY, tx, ty, moved: false, t: Date.now() };
        }
        render(false);
    });

    track.addEventListener('pointermove', e => {
        if (!pointers.has(e.pointerId)) return;
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (!gesture) return;
        if (gesture.type === 'pinch' && pointers.size >= 2) {
            const m = midpoint();
            // zoom around the pinch centre, and follow the centre as the fingers move
            zoomAt(gesture.scale * (m.d / gesture.d), m.x, m.y);
            tx += m.x - gesture.x; ty += m.y - gesture.y;
            gesture.x = m.x; gesture.y = m.y;
            clamp();
        } else if (gesture.type === 'pan') {
            tx = gesture.tx + e.clientX - gesture.x;
            ty = gesture.ty + e.clientY - gesture.y;
            clamp();
        } else if (gesture.type === 'swipe') {
            dragX = e.clientX - gesture.x;
            // resist at the first and last view
            if ((index === 0 && dragX > 0) || (index === views.length - 1 && dragX < 0)) dragX /= 3;
        }
        if (Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) > 8) gesture.moved = true;
        render(false);
    });

    function endPointer(e) {
        if (!pointers.has(e.pointerId)) return;
        pointers.delete(e.pointerId);
        if (!gesture) return;
        if (gesture.type === 'pinch') {
            // one finger left after a pinch: carry on as a pan, never as a swipe
            if (pointers.size === 1) {
                const [p] = pointers.values();
                gesture = { type: 'pan', x: p.x, y: p.y, tx, ty, moved: true };
            } else gesture = null;
            if (scale < 1.01) { scale = 1; tx = 0; ty = 0; }
            render(true);
            return;
        }
        if (gesture.type === 'swipe') {
            const width = track.getBoundingClientRect().width;
            const fast = Math.abs(dragX) > 30 && Date.now() - gesture.t < 300;
            if (multi && (Math.abs(dragX) > width * 0.2 || fast)) {
                const target = index + (dragX < 0 ? 1 : -1);
                dragX = 0;
                go(target);
            } else {
                dragX = 0;
                render(true);
            }
        }
        // a tap without movement: double-tap zooms in or back out
        if (!gesture.moved && e.type === 'pointerup') {
            const now = Date.now();
            if (now - lastTap < 300) {
                lastTap = 0;
                if (scale > 1.01) { scale = 1; tx = 0; ty = 0; } else zoomAt(DOUBLE_TAP_SCALE, e.clientX, e.clientY);
                render(true);
            } else lastTap = now;
        }
        gesture = null;
    }
    track.addEventListener('pointerup', endPointer);
    track.addEventListener('pointercancel', endPointer);

    track.addEventListener('wheel', e => {
        e.preventDefault();
        // trackpad pinch arrives as ctrl+wheel with small deltas; a mouse wheel as larger steps
        const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0025));
        zoomAt(scale * factor, e.clientX, e.clientY);
        render(false);
    }, { passive: false });

    // ── Buttons & keys ──
    el.querySelector('.viewer-close').addEventListener('click', () => history.state?.svViewer ? history.back() : close());
    if (multi) {
        el.querySelector('.viewer-prev').addEventListener('click', () => go(index - 1));
        el.querySelector('.viewer-next').addEventListener('click', () => go(index + 1));
        el.querySelectorAll('.viewer-dot').forEach(d => d.addEventListener('click', () => go(+d.dataset.i)));
    }
    function onKey(e) {
        if (e.key === 'Escape') el.querySelector('.viewer-close').click();
        else if (e.key === 'ArrowLeft' && multi) go(index - 1);
        else if (e.key === 'ArrowRight' && multi) go(index + 1);
        else if (e.key === '+' || e.key === '=' || e.key === '-') {
            const box = slides[index].getBoundingClientRect();
            zoomAt(scale * (e.key === '-' ? 1 / 1.5 : 1.5), box.left + box.width / 2, box.top + box.height / 2);
            render(true);
        }
    }
    document.addEventListener('keydown', onKey);
    function onResize() { clamp(); render(false); }
    window.addEventListener('resize', onResize);

    // The phone's back button closes the viewer instead of leaving the page.
    history.pushState({ svViewer: true }, '');
    window.addEventListener('popstate', close);

    const opener = document.activeElement;
    function close() {
        window.removeEventListener('popstate', close);
        document.removeEventListener('keydown', onKey);
        window.removeEventListener('resize', onResize);
        document.body.classList.remove('viewer-open');
        el.remove();
        opener?.focus?.();
    }

    render(false);
    requestAnimationFrame(() => el.classList.add('open'));
    el.querySelector('.viewer-close').focus();
}

function icon(name) {
    const paths = {
        close: '<path d="M6 6l12 12M18 6L6 18"/>',
        prev: '<path d="M15 5l-7 7 7 7"/>',
        next: '<path d="M9 5l7 7-7 7"/>',
    };
    return `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
}
