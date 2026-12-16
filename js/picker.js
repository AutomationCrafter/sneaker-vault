// "What to wear?" picker: same eligibility rules as the Flask version.
import { esc, shuffle } from './cards.js?v=20261216b';

export function getEligible(sneakers, season, occasion) {
    return sneakers.filter(s => {
        // Summer: exclude Boxed + Winter
        if (season === 'Summer' && s.storage_place === 'Boxes' && s.season === 'Winter') return false;
        // Winter: exclude all Summer sneakers, shelved too
        if (season === 'Winter' && s.season === 'Summer') return false;
        // Occasion: Office = strict, Casual = Casual + Office
        if (occasion === 'Office' && s.occasion !== 'Office') return false;
        if (occasion === 'Casual' && s.occasion !== 'Casual' && s.occasion !== 'Office') return false;
        return true;
    });
}

function buildCard(s, cls) {
    return `
        <div class="carousel-card ${cls}">
            <div class="carousel-img-wrap">
                ${s.image_url
                    ? `<img src="${esc(s.image_url)}" alt="${esc(s.model_name)}">`
                    : '<div class="carousel-placeholder">👟</div>'}
            </div>
            <div class="carousel-info">
                <div class="carousel-brand">${esc(s.brand)}</div>
                <div class="carousel-model">${esc(s.model_name)}</div>
                ${s.nickname ? `<div class="carousel-nickname">"${esc(s.nickname)}"</div>` : ''}
            </div>
        </div>`;
}

// loadSneakers: async () => array. Called lazily the first time the picker opens.
export function initPicker(loadSneakers) {
    const panel = document.getElementById('pickerPanel');
    const overlay = document.getElementById('pickerOverlay');
    const carousel = document.getElementById('sneakerCarousel');
    const emptyMsg = document.getElementById('pickerEmpty');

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
    });
    const close = () => {
        panel.classList.remove('open');
        overlay.classList.remove('open');
    };
    document.getElementById('closePicker').addEventListener('click', close);
    overlay.addEventListener('click', close);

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
        const eligible = shuffle(getEligible(await ensureLoaded(), season, occasion));
        carousel.innerHTML = '';
        emptyMsg.style.display = 'none';
        if (eligible.length === 0) {
            emptyMsg.style.display = 'block';
            return;
        }
        // Up to 5 cards: the middle one is the pick
        const picks = eligible.slice(0, 5);
        const classes = ['far-left', 'left', 'center', 'right', 'far-right'];
        const offset = Math.max(0, Math.floor((5 - picks.length) / 2));
        carousel.innerHTML = picks.map((s, i) => buildCard(s, classes[i + offset])).join('');

        carousel.classList.remove('spin');
        void carousel.offsetWidth;
        carousel.classList.add('spin');
    });
}
