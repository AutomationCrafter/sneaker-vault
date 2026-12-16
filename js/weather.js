// Current Amsterdam weather from Open-Meteo (no API key). Same code → icon mapping as the Flask version.
const URL = 'https://api.open-meteo.com/v1/forecast'
    + '?latitude=52.3676&longitude=4.9041'
    + '&current=temperature_2m,precipitation_probability,weathercode'
    + '&timezone=Europe/Amsterdam';

function describe(code) {
    if (code === 0) return ['Sunny', '☀️'];
    if ([1, 2, 3].includes(code)) return ['Cloudy', '⛅'];
    if ([45, 48].includes(code)) return ['Foggy', '🌫️'];
    if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return ['Rainy', '🌧️'];
    if ([71, 73, 75, 77, 85, 86].includes(code)) return ['Snowy', '❄️'];
    if ([95, 96, 99].includes(code)) return ['Stormy', '⛈️'];
    return ['Cloudy', '🌤️'];
}

export async function getWeather() {
    try {
        const r = await fetch(URL);
        if (!r.ok) return null;
        const current = (await r.json()).current;
        const [condition, icon] = describe(current.weathercode);
        return {
            temp: Math.round(current.temperature_2m),
            rain: current.precipitation_probability,
            condition,
            icon,
        };
    } catch {
        return null;
    }
}

export async function renderWeather(el) {
    const w = await getWeather();
    if (!w) return; // fail quietly, like the Flask version
    el.innerHTML = `
        <span class="weather-icon">${w.icon}</span>
        <span class="weather-temp">${w.temp}°C</span>
        <span class="weather-divider">·</span>
        <span class="weather-condition">${w.condition}</span>
        <span class="weather-divider">·</span>
        <span class="weather-rain"><span class="rain-drop">💧</span>${w.rain}%<span class="rain-word"> rain</span></span>`;
    el.style.display = '';
}
