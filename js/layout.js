// Shared page chrome (navbar, weather, What to wear? picker) — replaces templates/base.html.
import { supabase, TABLE } from './supabase.js';
import { requireAuth, signOut } from './auth.js';
import { renderWeather } from './weather.js';
import { initPicker } from './picker.js';

const NAV_HTML = `
<nav class="navbar navbar-expand-lg">
    <div class="container position-relative d-flex align-items-center">
        <a class="navbar-brand" href="index.html">👟 Sneaker Vault</a>
        <div class="navbar-center">
            <button class="btn-wear" id="openPicker">What to wear?</button>
        </div>
        <div class="ms-auto d-flex align-items-center gap-3">
            <div class="weather-widget" id="weatherWidget" style="display:none;"></div>
            <a href="add.html" class="btn btn-add">+ Add Sneaker</a>
            <a href="#" class="nav-link-subtle" id="signOut">Sign out</a>
        </div>
    </div>
</nav>

<div id="pickerPanel" class="picker-panel">
    <div class="picker-inner">
        <button class="picker-close" id="closePicker">✕</button>
        <div class="picker-controls">
            <div class="picker-control-group">
                <span class="picker-label">Season</span>
                <div class="toggle-switch">
                    <button class="toggle-btn active" data-season="Summer">Summer</button>
                    <button class="toggle-btn" data-season="Winter">Winter</button>
                </div>
            </div>
            <div class="picker-control-group">
                <span class="picker-label">Occasion</span>
                <div class="toggle-switch">
                    <button class="toggle-btn active" data-occasion="Casual">Casual</button>
                    <button class="toggle-btn" data-occasion="Office">Office</button>
                </div>
            </div>
            <button class="btn-spin" id="spinBtn">Spin</button>
        </div>
        <div class="carousel-wrap">
            <div class="sneaker-carousel" id="sneakerCarousel"></div>
        </div>
        <div class="picker-empty" id="pickerEmpty" style="display:none;">
            No sneakers match your filters. Try changing season or occasion.
        </div>
    </div>
</div>
<div class="picker-overlay" id="pickerOverlay"></div>`;

export async function fetchAllSneakers() {
    const { data, error } = await supabase.from(TABLE).select('*');
    if (error) throw error;
    return data;
}

// Call once per page. Resolves with the session after the chrome is in place.
export async function initLayout() {
    const session = await requireAuth();
    document.body.insertAdjacentHTML('afterbegin', NAV_HTML);
    document.getElementById('signOut').addEventListener('click', e => { e.preventDefault(); signOut(); });
    renderWeather(document.getElementById('weatherWidget'));
    initPicker(fetchAllSneakers);
    return session;
}

export function showError(message) {
    const main = document.querySelector('main');
    main.insertAdjacentHTML('afterbegin',
        `<div class="alert alert-danger" role="alert">${String(message).replace(/</g, '&lt;')}</div>`);
}
