// Shared page chrome (navbar, weather, What to wear? picker) — replaces templates/base.html.
import { supabase, TABLE } from './supabase.js';
import { requireAuth, signOut } from './auth.js';
import { renderWeather } from './weather.js';
import { initPicker } from './picker.js';

const NAV_HTML = `
<nav class="navbar navbar-expand-lg">
    <div class="container nav-inner">
        <a class="navbar-brand" href="index.html">👟 Sneaker Vault</a>
        <div class="navbar-center">
            <button class="btn-wear" id="openPicker">What to wear?</button>
        </div>
        <div class="weather-widget" id="weatherWidget" style="display:none;"></div>
        <div class="nav-actions">
            <a href="add.html" class="btn btn-add">+ Add<span class="btn-add-long"> Sneaker</span></a>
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

// "Install app" banner. Chrome fires beforeinstallprompt only when the site is installable
// and not yet installed; we keep the event and offer our own button, since Chrome's own
// mini-infobar on Android is shown rarely and not again for months once dismissed.
const INSTALL_DISMISSED = 'sv-install-dismissed';
let installPrompt = null;
window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    installPrompt = e;
    showInstallBanner();
});
window.addEventListener('appinstalled', () => document.getElementById('installBanner')?.remove());

function showInstallBanner() {
    if (!installPrompt || !document.body || document.getElementById('installBanner')) return;
    if (localStorage.getItem(INSTALL_DISMISSED)) return;
    document.body.insertAdjacentHTML('beforeend', `
        <div class="install-banner" id="installBanner">
            <span>Get Sneaker Vault as an app</span>
            <button class="btn btn-add" id="installBtn">Install</button>
            <button class="install-dismiss" id="installDismiss" aria-label="Not now">✕</button>
        </div>`);
    const banner = document.getElementById('installBanner');
    document.getElementById('installBtn').addEventListener('click', async () => {
        banner.remove();
        installPrompt.prompt();
        await installPrompt.userChoice;
        installPrompt = null;
    });
    document.getElementById('installDismiss').addEventListener('click', () => {
        localStorage.setItem(INSTALL_DISMISSED, '1');
        banner.remove();
    });
}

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
