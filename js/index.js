// app.js - Classic Weather App
const API_KEY = 'c3acdb42215beb2bdb88ca0939686ca3'; // <<<< REPLACE THIS
// const API_KEY = 'b6907d289e1d4b9c4c8f6a5d6e5f7e8f';
const API_BASE = 'https://api.openweathermap.org/data/2.5';

// DOM Elements
const searchForm = document.getElementById('searchForm');
const cityInput = document.getElementById('cityInput');
const currentWeatherCard = document.getElementById('currentWeatherCard');
const forecastContainer = document.getElementById('forecastContainer');
const errorAlert = document.getElementById('errorAlert');
const errorMessage = document.getElementById('errorMessage');

// Icons mapping
const weatherIcons = {
  '01d': 'bi-sun', '01n': 'bi-moon',
  '02d': 'bi-cloud-sun', '02n': 'bi-cloud-moon',
  '03d': 'bi-cloud', '03n': 'bi-cloud',
  '04d': 'bi-clouds', '04n': 'bi-clouds',
  '09d': 'bi-cloud-rain', '09n': 'bi-cloud-rain',
  '10d': 'bi-cloud-sun-rain', '10n': 'bi-cloud-moon-rain',
  '11d': 'bi-cloud-lightning', '11n': 'bi-cloud-lightning',
  '13d': 'bi-snow', '13n': 'bi-snow',
  '50d': 'bi-cloud-fog', '50n': 'bi-cloud-fog'
};

// Format date
function formatDate(timestamp, timezone) {
  const date = new Date((timestamp + timezone) * 1000);
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' };
  return date.toLocaleString('en-US', options);
}

// Format day for forecast
function formatDay(timestamp) {
  return new Date(timestamp * 1000).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

// Convert Kelvin to Celsius
function kelvinToCelsius(k) {
  return Math.round(k - 273.15);
}

// Show error
function showError(msg) {
  errorMessage.textContent = msg;
  errorAlert.classList.remove('d-none');
  currentWeatherCard.style.display = 'none';
  forecastContainer.innerHTML = '';
}

// Hide error
function hideError() {
  errorAlert.classList.add('d-none');
}

// Fetch weather by city
async function fetchWeather(city) {
  hideError();
  currentWeatherCard.style.display = 'none';
  forecastContainer.innerHTML = '<div class="col-12 text-center"><div class="spinner-border text-gold" role="status"></div></div>';

  try {
    const geoRes = await fetch(`${API_BASE}/weather?q=${city}&appid=${API_KEY}`);
    if (!geoRes.ok) throw new Error('City not found. Please try again.');

    const geoData = await geoRes.json();
    const { lat, lon, name, sys, timezone } = geoData;

    // Fetch current + forecast in one call
    const res = await fetch(`${API_BASE}/onecall?lat=${lat}&lon=${lon}&exclude=minutely,hourly,alerts&appid=${API_KEY}`);
    if (!res.ok) throw new Error('Weather data unavailable.');

    const data = await res.json();

    displayCurrentWeather(name, sys.country, data.current, timezone);
    displayForecast(data.daily.slice(1, 6)); // Next 5 days

  } catch (err) {
    showError(err.message);
    forecastContainer.innerHTML = '';
  }
}

// Display current weather
function displayCurrentWeather(city, country, current, timezone) {
  document.getElementById('cityName').textContent = `${city}, ${country}`;
  document.getElementById('dateTime').textContent = formatDate(current.dt, timezone);

  const iconCode = current.weather[0].icon;
  const iconClass = weatherIcons[iconCode] || 'bi-cloud';
  document.getElementById('weatherIcon').className = `bi ${iconClass} weather-icon`;

  document.getElementById('temperature').textContent = `${kelvinToCelsius(current.temp)}°`;
  document.getElementById('description').textContent = current.weather[0].description;

  document.getElementById('humidity').textContent = `${current.humidity}%`;
  document.getElementById('windSpeed').textContent = `${current.wind_speed.toFixed(1)} m/s`;
  document.getElementById('feelsLike').textContent = `${kelvinToCelsius(current.feels_like)}°`;

  currentWeatherCard.style.display = 'block';
}

// Display 5-day forecast
function displayForecast(daily) {
  forecastContainer.innerHTML = '';

  daily.forEach(day => {
    const iconCode = day.weather[0].icon;
    const iconClass = weatherIcons[iconCode] || 'bi-cloud';

    const card = `
      <div class="col-md-6 col-lg forecast-card p-3">
        <div class="card h-100 border-0 shadow-sm">
          <div class="card-body text-center py-4">
            <h5 class="card-title mb-2">${formatDay(day.dt)}</h5>
            <i class="bi ${iconClass} fs-1 text-gold mb-2"></i>
            <p class="h4 fw-bold mb-1">${kelvinToCelsius(day.temp.max)}°</p>
            <p class="text-muted mb-0">${kelvinToCelsius(day.temp.min)}°</p>
            <p class="text-capitalize small mt-2">${day.weather[0].description}</p>
          </div>
        </div>
      </div>
    `;
    forecastContainer.innerHTML += card;
  });
}

// Form submit
searchForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const city = cityInput.value.trim();
  if (city) {
    fetchWeather(city);
    cityInput.value = '';
  }
});

// Optional: Geolocation on load
window.addEventListener('load', () => {
  if (navigator.geolocation) {
    // Uncomment to auto-detect location on load
    // navigator.geolocation.getCurrentPosition(pos => {
    //   fetchWeatherByCoords(pos.coords.latitude, pos.coords.longitude);
    // }, () => console.log('Geolocation denied'));
  }
});

// Optional: Fetch by coordinates (for geolocation)
async function fetchWeatherByCoords(lat, lon) {
  try {
    const res = await fetch(`${API_BASE}/onecall?lat=${lat}&lon=${lon}&exclude=minutely,hourly,alerts&appid=${API_KEY}`);
    const data = await res.json();

    // Get city name from reverse geocoding
    const geoRes = await fetch(`https://api.openweathermap.org/geo/1.0/reverse?lat=${lat}&lon=${lon}&limit=1&appid=${API_KEY}`);
    const [geo] = await geoRes.json();

    displayCurrentWeather(geo.name, geo.country, data.current, data.timezone_offset);
    displayForecast(data.daily.slice(1, 6));
  } catch (err) {
    showError('Unable to fetch location weather.');
  }
}