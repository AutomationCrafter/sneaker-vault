// "What to wear?" picker: same eligibility rules as the Flask version.
import { esc, shuffle } from './cards.js?v=202612182201';

// Occasion button → which occasions it includes. Casual is the everyday tier:
// office pairs, vacation pairs and beaters are all fine for a casual day.
const OCCASION_TIERS = {
    'Casual': ['Casual', 'Office', 'Vacation', 'Beater'],
    'Office': ['Office'],
    'Workout': ['Workout'],
    'Special Occasions': ['Special Occasions'],
};

export function getEligible(sneakers, season, occasion) {
    const tier = OCCASION_TIERS[occasion] || [occasion];
    return sneakers.filter(s => {
        if (!tier.includes(s.occasion)) return false;
        // Summer: exclude Boxed + Winter, except for Special Occasions
        // (those pairs are often boxed on purpose)
        if (season === 'Summer' && s.storage_place === 'Boxes' && s.season === 'Winter'
            && occasion !== 'Special Occasions') return false;
        // Winter: exclude all Summer sneakers, shelved too
        if (season === 'Winter' && s.season === 'Summer') return false;
        return true;
    });
}

function buildCard(s) {
    return `
        <div class="carousel-card">
            <div class="carousel-img-wrap">
                ${s.image_url
                    ? `<img src="${esc(s.image_url)}" alt="${esc(s.model_name)}" draggable="false">`
                    : '<div class="carousel-placeholder">👟</div>'}
            </div>
            <div class="carousel-info">
                <div class="carousel-brand">${esc(s.brand)}</div>
                <div class="carousel-model">${esc(s.model_name)}</div>
                ${s.nickname ? `<div class="carousel-nickname">"${esc(s.nickname)}"</div>` : ''}
            </div>
        </div>`;
}

const MIN_TRACK = 48;   // cards in the track, so a spin always has room to run
const SPIN_CARDS = 22;  // a spin passes at least this many cards
const SPIN_MS = 1700;   // quick wheel spin
const SNAP_MS = 280;

// Starts fast and slows down hard at the end, like a wheel coming to rest.
const easeOutQuart = t => 1 - Math.pow(1 - t, 4);
const easeOutCubic = t => 1 - Math.pow(1 - t, 3);

// A real carousel: one horizontal track of cards, positioned by a fractional index
// (pos). Cards scale and fade by their distance to the centre. Swipe/drag, arrows,
// arrow keys and clicking a side card move it; a spin runs it fast and lands on the pick.
function createCarousel(wrap, track) {
    let list = [];      // the eligible pairs, in shuffled order
    let cards = [];     // card elements in the track (list repeated)
    let pos = 0;        // fractional index of the card in the centre
    let anim = null;    // running requestAnimationFrame id
    let step = 0;       // card width + gap, in px

    let radius = 0;     // wheel radius, in px
    const ANGLE = 30;   // degrees between two neighbouring cards on the wheel

    // Cards sit on the rim of a wheel seen from the front (a round 3D carousel).
    // The radius is chosen so neighbouring cards just don't touch.
    function measure() {
        if (!cards.length) return;
        const w = cards[0].offsetWidth;
        const gap = parseFloat(getComputedStyle(track).columnGap) || 16;
        radius = (w + gap) / (2 * Math.sin((ANGLE / 2) * Math.PI / 180));
        step = (w + gap);   // px of drag per card
        track.style.height = cards[0].offsetHeight + 'px';
    }

    function render() {
        if (!cards.length) return;
        cards.forEach((c, i) => {
            const deg = (i - pos) * ANGLE;
            if (Math.abs(deg) > 95) { c.style.visibility = 'hidden'; return; }
            const rad = deg * Math.PI / 180;
            c.style.visibility = '';
            c.style.transform = `translateZ(${-radius}px) rotateY(${deg}deg) translateZ(${radius}px)`;
            // Cards turning away get darker, like they leave the light
            c.style.filter = `brightness(${(0.55 + 0.45 * Math.cos(rad)).toFixed(3)})`;
            c.style.zIndex = String(100 - Math.round(Math.abs(deg)));
        });
    }

    function setCenter() {
        const ci = Math.round(pos);
        cards.forEach((c, i) => c.classList.toggle('center', i === ci));
    }

    // Keep pos in the middle of the track so browsing never runs off the end.
    // The track repeats the same list, so jumping by whole lists looks identical.
    function recentre() {
        const L = list.length;
        if (!L) return;
        const reps = cards.length / L;
        const mid = Math.floor(reps / 2) * L;
        const ci = Math.round(pos);
        const target = mid + (((ci % L) + L) % L);
        pos += target - ci;
        render();
        setCenter();
    }

    function animateTo(to, ms, ease, done) {
        cancelAnimationFrame(anim);
        const from = pos;
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) ms = Math.min(ms, 150);
        const t0 = performance.now();
        wrap.classList.add('moving');
        const tick = now => {
            const t = Math.min(1, (now - t0) / ms);
            pos = from + (to - from) * ease(t);
            render();
            if (t < 1) { anim = requestAnimationFrame(tick); return; }
            anim = null;
            wrap.classList.remove('moving');
            setCenter();
            done?.();
        };
        anim = requestAnimationFrame(tick);
    }

    function go(delta) {
        if (!cards.length || spinning) return;
        animateTo(Math.round(pos) + delta, SNAP_MS, easeOutCubic, recentre);
    }

    let spinning = false;
    function spin(eligible) {
        cancelAnimationFrame(anim);
        list = shuffle(eligible);
        const L = list.length;
        const reps = Math.max(3, Math.ceil(MIN_TRACK / L));
        track.innerHTML = Array.from({ length: reps }, () => list.map(buildCard).join('')).join('');
        cards = [...track.children];
        measure();
        // Start near the beginning, land on list[0] (the pick) at least SPIN_CARDS later.
        const start = Math.min(2, cards.length - 1);
        let target = Math.ceil((start + SPIN_CARDS) / L) * L;
        if (target >= cards.length) target -= L;
        pos = start;
        cards.forEach(c => c.classList.remove('center'));
        render();
        spinning = true;
        wrap.classList.add('spinning');
        animateTo(target, SPIN_MS, easeOutQuart, () => {
            spinning = false;
            wrap.classList.remove('spinning');
            recentre();
            cards[Math.round(pos)]?.classList.add('landed');
            setTimeout(() => cards.forEach(c => c.classList.remove('landed')), 600);
        });
    }

    function clear() {
        cancelAnimationFrame(anim);
        spinning = false;
        list = []; cards = [];
        track.innerHTML = '';
        track.style.transform = '';
    }

    // Swipe / drag with one pointer; a tap on a side card moves to it.
    let drag = null;
    wrap.addEventListener('pointerdown', e => {
        if (!cards.length || spinning || e.button > 0) return;
        cancelAnimationFrame(anim);
        drag = { x: e.clientX, pos, moved: false, id: e.pointerId, t: performance.now(), lastX: e.clientX, v: 0 };
    });
    wrap.addEventListener('pointermove', e => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x;
        if (!drag.moved && Math.abs(dx) > 6) {
            drag.moved = true;
            wrap.setPointerCapture(e.pointerId);
            wrap.classList.add('dragging');
        }
        if (!drag.moved) return;
        const now = performance.now();
        drag.v = (e.clientX - drag.lastX) / Math.max(1, now - drag.t); // px per ms
        drag.t = now; drag.lastX = e.clientX;
        pos = drag.pos - dx / step;
        render();
    });
    const endDrag = e => {
        if (!drag || e.pointerId !== drag.id) return;
        const d = drag; drag = null;
        wrap.classList.remove('dragging');
        if (!d.moved) {
            const card = e.target.closest?.('.carousel-card');
            const i = cards.indexOf(card);
            if (i >= 0 && i !== Math.round(pos)) animateTo(i, SNAP_MS, easeOutCubic, recentre);
            return;
        }
        // A flick carries on a few cards, depending on its speed.
        const fling = Math.max(-6, Math.min(6, -d.v * 180 / step));
        const to = Math.max(0, Math.min(cards.length - 1, Math.round(pos + fling)));
        animateTo(to, SNAP_MS + Math.abs(to - pos) * 40, easeOutCubic, recentre);
    };
    wrap.addEventListener('pointerup', endDrag);
    wrap.addEventListener('pointercancel', endDrag);

    window.addEventListener('resize', () => { if (cards.length) { measure(); render(); } });

    return { spin, clear, go, refresh() { if (cards.length) { measure(); render(); } } };
}

// loadSneakers: async () => array. Called lazily the first time the picker opens.
export function initPicker(loadSneakers) {
    const panel = document.getElementById('pickerPanel');
    const overlay = document.getElementById('pickerOverlay');
    const wrap = document.getElementById('carouselWrap');
    const emptyMsg = document.getElementById('pickerEmpty');
    const carousel = createCarousel(wrap, document.getElementById('sneakerCarousel'));

    let season = 'Summer';
    let occasion = 'Casual';
    let all = null;

    async function ensureLoaded() {
        if (!all) all = await loadSneakers();
        return all;
    }

    document.getElementById('openPicker').addEventListener('click', () => {
        panel.classList.add('open');
        overlay.classList.add('open');
        ensureLoaded();
        carousel.refresh();
    });
    const close = () => {
        panel.classList.remove('open');
        overlay.classList.remove('open');
    };
    document.getElementById('closePicker').addEventListener('click', close);
    overlay.addEventListener('click', close);

    document.getElementById('carouselPrev').addEventListener('click', () => carousel.go(-1));
    document.getElementById('carouselNext').addEventListener('click', () => carousel.go(1));
    document.addEventListener('keydown', e => {
        if (!panel.classList.contains('open')) return;
        if (e.key === 'ArrowLeft') carousel.go(-1);
        else if (e.key === 'ArrowRight') carousel.go(1);
        else if (e.key === 'Escape') close();
    });

    document.querySelectorAll('[data-season]').forEach(btn => btn.addEventListener('click', () => {
        document.querySelectorAll('[data-season]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        season = btn.dataset.season;
    }));
    document.querySelectorAll('[data-occasion]').forEach(btn => btn.addEventListener('click', () => {
        document.querySelectorAll('[data-occasion]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        occasion = btn.dataset.occasion;
    }));

    document.getElementById('spinBtn').addEventListener('click', async () => {
        const eligible = getEligible(await ensureLoaded(), season, occasion);
        if (eligible.length === 0) {
            carousel.clear();
            wrap.classList.remove('has-cards');
            emptyMsg.style.display = 'block';
            return;
        }
        emptyMsg.style.display = 'none';
        wrap.classList.add('has-cards');
        carousel.spin(eligible);
    });
}
