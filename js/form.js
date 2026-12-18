// Shared add/edit form fields.
import { BRANDS, OCCASIONS, SIZES, STORAGE_PLACES, esc } from './cards.js?v=202612182201';

function options(values, selected) {
    return '<option value="">— Select —</option>'
        + values.map(v => `<option value="${esc(v)}"${v === selected ? ' selected' : ''}>${esc(v)}</option>`).join('');
}

export function fieldsHtml(s = {}) {
    return `
        <div class="col-md-6">
            <label class="form-label">Brand *</label>
            <select name="brand" class="form-select" required>${options(BRANDS, s.brand)}</select>
        </div>
        <div class="col-md-6">
            <label class="form-label">Model Name *</label>
            <input type="text" name="model_name" class="form-control" placeholder="e.g. Air Force 1, Samba" value="${esc(s.model_name)}" required>
        </div>
        <div class="col-md-6">
            <label class="form-label">Nickname</label>
            <input type="text" name="nickname" class="form-control" placeholder="e.g. Bred, Shadow, Panda" value="${esc(s.nickname)}">
        </div>
        <div class="col-md-6">
            <label class="form-label">Colorway</label>
            <input type="text" name="colorway" class="form-control" placeholder="e.g. White/Black/Red" value="${esc(s.colorway)}">
        </div>
        <div class="col-12">
            <label class="form-label">Image URL</label>
            <input type="url" name="image_url" id="imageUrlInput" class="form-control" placeholder="https://..." value="${esc(s.image_url)}">
        </div>
        <div class="col-md-6">
            <label class="form-label">Profile View URL <span class="form-optional">(optional)</span></label>
            <input type="url" name="image_profile_url" class="form-control" placeholder="https://... side view" value="${esc(s.image_profile_url)}">
        </div>
        <div class="col-md-6">
            <label class="form-label">Top View URL <span class="form-optional">(optional)</span></label>
            <input type="url" name="image_top_url" class="form-control" placeholder="https://... from above" value="${esc(s.image_top_url)}">
        </div>
        <div class="col-md-4">
            <label class="form-label">Season</label>
            <select name="season" class="form-select">${options(['Summer', 'Winter'], s.season)}</select>
        </div>
        <div class="col-md-4">
            <label class="form-label">Occasion</label>
            <select name="occasion" class="form-select">${options(OCCASIONS, s.occasion)}</select>
        </div>
        <div class="col-md-4">
            <label class="form-label">Storage Place</label>
            <select name="storage_place" class="form-select">${options(STORAGE_PLACES, s.storage_place)}</select>
        </div>
        <div class="col-md-4">
            <label class="form-label">Size</label>
            <select name="size" class="form-select">${options(SIZES, s.size)}</select>
        </div>
        <div class="col-md-4">
            <label class="form-label">Style Code <span class="form-optional">(optional)</span></label>
            <input type="text" name="style_code" class="form-control" placeholder="e.g. HF3450-800" value="${esc(s.style_code)}">
        </div>`;
}

// Empty strings become null, like `request.form.get('size') or None` did for size.
export function readForm(form) {
    const fd = new FormData(form);
    const out = {};
    for (const key of ['brand', 'model_name', 'nickname', 'colorway', 'image_url', 'image_profile_url', 'image_top_url', 'season', 'occasion', 'storage_place', 'size', 'style_code']) {
        const v = (fd.get(key) ?? '').toString();
        out[key] = v === '' ? null : v;
    }
    return out;
}
