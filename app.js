const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city");
const searchButton = searchForm.querySelector("button");
const statusMessage = document.getElementById("status");

searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    void searchCity();
});

async function fetchJson(url) {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Weather service returned ${response.status}`);
    }
    return response.json();
}

async function getWeather(latitude, longitude, cityName) {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.search = new URLSearchParams({
        latitude,
        longitude,
        current: "temperature_2m,wind_speed_10m,weather_code",
        daily: "weather_code,temperature_2m_max,temperature_2m_min",
        timezone: "auto"
    });

    const data = await fetchJson(url);
    if (!data.current || !data.daily) {
        throw new Error("Weather service returned incomplete data");
    }

    document.getElementById("location").textContent = cityName;
    document.getElementById("temperature").textContent =
        `${Math.round(data.current.temperature_2m)}°C`;
    document.getElementById("wind").textContent =
        `Wind: ${data.current.wind_speed_10m} km/h`;

    const weather = getDescription(data.current.weather_code);
    document.getElementById("icon").textContent = weather.icon;
    document.getElementById("description").textContent = weather.text;

    const forecast = document.getElementById("forecast");
    forecast.replaceChildren();

    data.daily.time.forEach((day, index) => {
        const item = document.createElement("div");
        item.className = "day";

        const date = document.createElement("span");
        date.textContent = new Date(`${day}T12:00:00`).toLocaleDateString(
            "en",
            { weekday: "short" }
        );

        const icon = document.createElement("span");
        icon.textContent = getDescription(data.daily.weather_code[index]).icon;
        icon.setAttribute("aria-hidden", "true");

        const temperatures = document.createElement("span");
        temperatures.textContent =
            `${Math.round(data.daily.temperature_2m_min[index])}° / ` +
            `${Math.round(data.daily.temperature_2m_max[index])}°`;

        item.append(date, icon, temperatures);
        forecast.appendChild(item);
    });

    statusMessage.textContent = `Weather updated for ${cityName}.`;
}

function getDescription(code) {
    if (code === 0) return { icon: "☀️", text: "Clear sky" };
    if (code <= 2) return { icon: "🌤️", text: "Partly cloudy" };
    if (code === 3) return { icon: "☁️", text: "Cloudy" };
    if (code <= 48) return { icon: "🌫️", text: "Fog" };
    if (code <= 67) return { icon: "🌧️", text: "Rain" };
    if (code <= 77) return { icon: "❄️", text: "Snow" };
    if (code <= 82) return { icon: "🌦️", text: "Showers" };
    if (code <= 86) return { icon: "🌨️", text: "Snow showers" };
    return { icon: "⛈️", text: "Thunderstorm" };
}

async function searchCity() {
    const city = cityInput.value.trim();
    if (!city) {
        statusMessage.textContent = "Enter a city name to search.";
        cityInput.focus();
        return;
    }

    searchButton.disabled = true;
    statusMessage.textContent = `Searching for ${city}...`;

    try {
        const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
        url.search = new URLSearchParams({
            name: city,
            count: "1",
            language: "en",
            format: "json"
        });

        const data = await fetchJson(url);
        if (!data.results || data.results.length === 0) {
            statusMessage.textContent = `Couldn't find "${city}". Try another city.`;
            return;
        }

        const place = data.results[0];
        await getWeather(place.latitude, place.longitude, place.name);
    } catch (error) {
        console.error("Could not search for weather:", error);
        statusMessage.textContent =
            "Couldn't load weather. Check your connection and try again.";
    } finally {
        searchButton.disabled = false;
    }
}

getWeather(49.1951, 16.6068, "Brno").catch((error) => {
    console.error("Could not load default weather:", error);
    statusMessage.textContent =
        "Couldn't load weather. Check your connection and try again.";
});
