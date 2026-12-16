// Shared card / tag rendering, used by the collection, shelves, boxes, rotation and picker.

export const BRANDS = ['Jordan', 'Nike', 'Adidas', 'Puma', 'Reebok', 'Other'];
export const OCCASIONS = ['Special Occasions', 'Office', 'Casual', 'Workout', 'Vacation', 'Beater'];
export const SIZES = ['44.5', '45'];
export const STORAGE_PLACES = ['Shelves', 'Boxes', 'In rotation'];

const OCCASION_CLASS = {
    'Special Occasions': 'tag-special',
    'Office': 'tag-office',
    'Casual': 'tag-casual',
    'Workout': 'tag-workout',
    'Vacation': 'tag-vacation',
    'Beater': 'tag-beater',
};

export function esc(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function imgTransform(s) {
    return `translate(calc(-50% + ${Number(s.image_x) || 0}%), calc(-50% + ${Number(s.image_y) || 0}%)) scale(${Number(s.image_zoom) || 1.0})`;
}

export function brandDisplay(brand) {
    if (brand === 'Nike') return '<img src="https://cdn.simpleicons.org/nike/000000" class="brand-logo" alt="Nike">';
    if (brand === 'Jordan') return '<img src="static/logos/jumpman.svg" class="brand-logo brand-logo-jordan" alt="Jordan">';
    return esc(brand);
}

export function tagsHtml(s) {
    const season = s.season
        ? `<span class="tag ${s.season === 'Winter' ? 'tag-winter' : 'tag-season'}">${esc(s.season)}</span>` : '';
    const occasion = s.occasion
        ? `<span class="tag ${OCCASION_CLASS[s.occasion] || 'tag-casual'}">${esc(s.occasion)}</span>` : '';
    return season + occasion;
}

export function buildCard(s) {
    const img = s.image_url
        ? `<img src="${esc(s.image_url)}" alt="${esc(s.model_name)}" class="sneaker-img" style="transform: ${imgTransform(s)};">`
        : '<div class="sneaker-img-placeholder">👟</div>';
    const nickname = s.nickname ? `<div class="sneaker-nickname">"${esc(s.nickname)}"</div>` : '';
    return `
    <div class="col-6 col-md-4 col-lg-3 sneaker-col" data-storage="${esc(s.storage_place)}">
        <a href="sneaker.html?id=${encodeURIComponent(s.id)}" class="card-link">
            <div class="sneaker-card">
                <div class="sneaker-img-wrap">${img}</div>
                <div class="sneaker-info">
                    <div class="sneaker-brand">${esc(s.brand)}</div>
                    <div class="sneaker-model">${esc(s.model_name)}</div>
                    ${nickname}
                    <div class="sneaker-tags mt-2">${tagsHtml(s)}</div>
                </div>
            </div>
        </a>
    </div>`;
}

export function shuffle(arr) {
    // Fisher–Yates: an unbiased shuffle, done once per page load.
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}
