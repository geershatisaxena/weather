/**
 * WeatherSphere Application
 * A professional weather application with real-time data, forecasts, and location-based insights.
 * 
 * @version 2.0.0
 * @author WeatherSphere Team
 * @license MIT
 */

// Application Configuration
const config = {
    apiKey: "bab281d79e5f1e9755a68d754cc313e7",
    baseUrl: "https://api.openweathermap.org/data/2.5/weather",
    forecastUrl: "https://api.openweathermap.org/data/2.5/forecast",
    geocodingUrl: "https://api.openweathermap.org/geo/1.0/direct",
    units: "metric",
    iconBaseUrl: "https://openweathermap.org/img/wn/",
    refreshInterval: 600000, // 10 minutes
    maxSearchHistory: 5,
    backgroundThemes: {
        Clear: "linear-gradient(135deg, #87CEEB 0%, #E0F7FA 100%)",
        Clouds: "linear-gradient(135deg, #B0BEC5 0%, #ECEFF1 100%)",
        Rain: "linear-gradient(135deg, #546E7A 0%, #90A4AE 100%)",
        Snow: "linear-gradient(135deg, #E3F2FD 0%, #BBDEFB 100%)",
        Thunderstorm: "linear-gradient(135deg, #263238 0%, #455A64 100%)",
        Drizzle: "linear-gradient(135deg, #80DEEA 0%, #B2EBF2 100%)",
        Mist: "linear-gradient(135deg, #CFD8DC 0%, #ECEFF1 100%)",
        Fog: "linear-gradient(135deg, #CFD8DC 0%, #ECEFF1 100%)",
        Haze: "linear-gradient(135deg, #FFE0B2 0%, #FFCC80 100%)",
        Smoke: "linear-gradient(135deg, #78909C 0%, #90A4AE 100%)",
        Dust: "linear-gradient(135deg, #D7CCC8 0%, #BCAAA4 100%)",
        Sand: "linear-gradient(135deg, #FFD180 0%, #FFB74D 100%)",
        Ash: "linear-gradient(135deg, #B0BEC5 0%, #90A4AE 100%)",
        Squall: "linear-gradient(135deg, #546E7A 0%, #78909C 100%)",
        Tornado: "linear-gradient(135deg, #455A64 0%, #607D8B 100%)",
        default: "linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)"
    }
};

// DOM Element References
const elements = {
    form: document.getElementById('weather-form'),
    searchInput: document.getElementById('search-input'),
    searchHistoryList: document.getElementById('search-history-list'),
    weatherDisplay: document.getElementById('weather-display'),
    loadingSpinner: document.getElementById('loading-spinner'),
    errorMessage: document.getElementById('error-message'),
    cityName: document.getElementById('city-name'),
    currentDate: document.getElementById('current-date'),
    currentTemp: document.getElementById('current-temp'),
    feelsLike: document.getElementById('feels-like'),
    weatherIcon: document.getElementById('weather-icon'),
    weatherCondition: document.getElementById('weather-condition'),
    conditionDescription: document.getElementById('condition-description'),
    minTemp: document.getElementById('min-temp'),
    maxTemp: document.getElementById('max-temp'),
    humidity: document.getElementById('humidity'),
    pressure: document.getElementById('pressure'),
    windSpeed: document.getElementById('wind-speed'),
    windDirection: document.getElementById('wind-direction'),
    visibility: document.getElementById('visibility'),
    sunrise: document.getElementById('sunrise'),
    sunset: document.getElementById('sunset'),
    uvIndex: document.getElementById('uv-index'),
    forecastContainer: document.getElementById('forecast-container'),
    currentYear: document.getElementById('current-year'),
    appContainer: document.querySelector('.app-container'),
    unitToggle: document.getElementById('unit-toggle'),
    darkModeToggle: document.getElementById('dark-mode-toggle'),
    locationButton: document.getElementById('location-button'),
    refreshButton: document.getElementById('refresh-button'),
    searchSuggestions: document.getElementById('search-suggestions')
};

// State Management
const state = {
    currentCity: null,
    currentWeather: null,
    forecast: null,
    units: localStorage.getItem('weather_units') || config.units,
    darkMode: localStorage.getItem('dark_mode') === 'true' || false,
    searchHistory: JSON.parse(localStorage.getItem('search_history') || '[]'),
    refreshTimer: null,
    lastUpdated: null
};

/**
 * Initialize the application
 */
function init() {
    // Set current year in footer
    elements.currentYear.textContent = new Date().getFullYear();
    
    // Load saved preferences
    loadUserPreferences();
    
    // Set up event listeners
    setupEventListeners();
    
    // Load search history
    updateSearchHistoryUI();
    
    // Load default city or use geolocation
    loadDefaultWeather();
}

/**
 * Load user preferences from localStorage
 */
function loadUserPreferences() {
    // Apply dark mode if enabled
    if (state.darkMode) {
        document.body.classList.add('dark-mode');
        if (elements.darkModeToggle) {
            elements.darkModeToggle.checked = true;
        }
    }
    
    // Apply saved unit preference
    if (elements.unitToggle) {
        elements.unitToggle.checked = state.units === 'imperial';
    }
}

/**
 * Set up all event listeners
 */
function setupEventListeners() {
    // Form submission
    elements.form.addEventListener('submit', handleFormSubmit);
    
    // Unit toggle
    if (elements.unitToggle) {
        elements.unitToggle.addEventListener('change', handleUnitToggle);
    }
    
    // Dark mode toggle
    if (elements.darkModeToggle) {
        elements.darkModeToggle.addEventListener('change', handleDarkModeToggle);
    }
    
    // Location button
    if (elements.locationButton) {
        elements.locationButton.addEventListener('click', handleLocationRequest);
    }
    
    // Refresh button
    if (elements.refreshButton) {
        elements.refreshButton.addEventListener('click', handleRefresh);
    }
    
    // Search input suggestions
    if (elements.searchInput && elements.searchSuggestions) {
        elements.searchInput.addEventListener('input', debounce(handleSearchInput, 300));
        elements.searchInput.addEventListener('focus', () => {
            if (state.searchHistory.length > 0) {
                elements.searchSuggestions.classList.add('active');
            }
        });
        
        // Close suggestions when clicking outside
        document.addEventListener('click', (e) => {
            if (!elements.searchInput.contains(e.target) && !elements.searchSuggestions.contains(e.target)) {
                elements.searchSuggestions.classList.remove('active');
            }
        });
    }
    
    // Add keyboard shortcut (Ctrl+K) to focus search input
    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.key === 'k') {
            e.preventDefault();
            elements.searchInput.focus();
        }
        
        // Escape key to close suggestions
        if (e.key === 'Escape') {
            elements.searchSuggestions.classList.remove('active');
        }
    });
}

/**
 * Handle form submission
 * @param {Event} event - The form submit event
 */
async function handleFormSubmit(event) {
    event.preventDefault();
    
    const city = elements.searchInput.value.trim();
    if (!city) {
        showError("Please enter a city name");
        return;
    }
    
    await fetchWeatherData(city);
    elements.searchSuggestions.classList.remove('active');
}

/**
 * Handle search input for suggestions
 * @param {Event} event - The input event
 */
async function handleSearchInput(event) {
    const query = event.target.value.trim();
    
    if (!query) {
        // Show search history instead
        updateSearchHistoryUI();
        if (state.searchHistory.length > 0) {
            elements.searchSuggestions.classList.add('active');
        }
        return;
    }
    
    if (query.length < 3) return;
    
    try {
        const suggestions = await fetchLocationSuggestions(query);
        renderSuggestions(suggestions);
    } catch (error) {
        console.error("Error fetching suggestions:", error);
    }
}

/**
 * Fetch location suggestions from API
 * @param {string} query - The search query
 * @returns {Promise<Array>} - Array of location suggestions
 */
async function fetchLocationSuggestions(query) {
    const url = `${config.geocodingUrl}?q=${encodeURIComponent(query)}&limit=5&appid=${config.apiKey}`;
    
    try {
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error("Failed to fetch location suggestions");
        }
        
        return await response.json();
    } catch (error) {
        console.error(error);
        return [];
    }
}

/**
 * Render location suggestions
 * @param {Array} suggestions - Array of location objects
 */
function renderSuggestions(suggestions) {
    if (!elements.searchSuggestions) return;
    
    if (suggestions.length === 0) {
        elements.searchSuggestions.classList.remove('active');
        return;
    }
    
    elements.searchSuggestions.innerHTML = '';
    
    suggestions.forEach(location => {
        const li = document.createElement('li');
        const state = location.state ? `${location.state}, ` : '';
        li.textContent = `${location.name}, ${state}${location.country}`;
        li.addEventListener('click', () => {
            elements.searchInput.value = location.name;
            elements.searchSuggestions.classList.remove('active');
            fetchWeatherData(location.name);
        });
        elements.searchSuggestions.appendChild(li);
    });
    
    elements.searchSuggestions.classList.add('active');
}

/**
 * Handle unit toggle
 * @param {Event} event - The change event
 */
function handleUnitToggle(event) {
    const newUnit = event.target.checked ? 'imperial' : 'metric';
    
    if (newUnit !== state.units) {
        state.units = newUnit;
        localStorage.setItem('weather_units', newUnit);
        
        // Refresh current weather data with new units
        if (state.currentCity) {
            fetchWeatherData(state.currentCity);
        }
    }
}

/**
 * Handle dark mode toggle
 * @param {Event} event - The change event
 */
function handleDarkModeToggle(event) {
    const isDarkMode = event.target.checked;
    state.darkMode = isDarkMode;
    localStorage.setItem('dark_mode', isDarkMode);
    
    document.body.classList.toggle('dark-mode', isDarkMode);
}

/**
 * Handle location button click
 */
function handleLocationRequest() {
    if (navigator.geolocation) {
        elements.locationButton.classList.add('loading');
        
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                await fetchWeatherByCoords(latitude, longitude);
                elements.locationButton.classList.remove('loading');
            },
            (error) => {
                console.warn("Geolocation error:", error);
                showError("Unable to access your location. Please check your browser permissions.");
                elements.locationButton.classList.remove('loading');
            },
            { timeout: 10000 }
        );
    } else {
        showError("Geolocation is not supported by your browser");
    }
}

/**
 * Handle refresh button click
 */
function handleRefresh() {
    elements.refreshButton.classList.add('loading');
    
    if (state.currentCity) {
        fetchWeatherData(state.currentCity)
            .finally(() => {
                elements.refreshButton.classList.remove('loading');
            });
    } else {
        loadDefaultWeather()
            .finally(() => {
                elements.refreshButton.classList.remove('loading');
            });
    }
}

/**
 * Load default weather data
 */
async function loadDefaultWeather() {
    // Try to load last searched city
    if (state.searchHistory.length > 0) {
        await fetchWeatherData(state.searchHistory[0]);
        return;
    }
    
    // Try to get user's location
    if (navigator.geolocation) {
        showLoading();
        
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                await fetchWeatherByCoords(latitude, longitude);
            },
            async (error) => {
                console.warn("Geolocation error:", error);
                // Fallback to default city
                await fetchWeatherData("London");
            },
            { timeout: 10000 }
        );
    } else {
        // Geolocation not available, use default city
        await fetchWeatherData("London");
    }
}

/**
 * Fetch weather data by coordinates
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 */
async function fetchWeatherByCoords(lat, lon) {
    showLoading();
    hideError();
    hideWeatherDisplay();
    
    try {
        // Get current weather
        const weatherUrl = `${config.baseUrl}?lat=${lat}&lon=${lon}&appid=${config.apiKey}&units=${state.units}`;
        const weatherResponse = await fetchWithTimeout(weatherUrl);
        
        if (!weatherResponse.ok) {
            throw new Error("Failed to fetch weather data for your location");
        }
        
        const weatherData = await weatherResponse.json();
        
        // Get forecast data
        const forecastUrl = `${config.forecastUrl}?lat=${lat}&lon=${lon}&appid=${config.apiKey}&units=${state.units}`;
        const forecastResponse = await fetchWithTimeout(forecastUrl);
        
        if (!forecastResponse.ok) {
            throw new Error("Failed to fetch forecast data");
        }
        
        const forecastData = await forecastResponse.json();
        
        // Update state
        state.currentCity = weatherData.name;
        state.currentWeather = weatherData;
        state.forecast = forecastData;
        state.lastUpdated = new Date();
        
        // Update search history
        updateSearchHistory(weatherData.name);
        
        // Update UI
        updateWeatherUI(weatherData, forecastData);
        
        // Set refresh timer
        setRefreshTimer();
    } catch (error) {
        console.error(error);
        showError(error.message);
    } finally {
        hideLoading();
    }
}

/**
 * Fetch weather data from API
 * @param {string} city - City name
 */
async function fetchWeatherData(city) {
    showLoading();
    hideError();
    hideWeatherDisplay();
    
    try {
        // Get current weather
        const weatherUrl = `${config.baseUrl}?q=${encodeURIComponent(city)}&appid=${config.apiKey}&units=${state.units}`;
        const weatherResponse = await fetchWithTimeout(weatherUrl);
        
        if (!weatherResponse.ok) {
            throw new Error(weatherResponse.status === 404 ? 
                "City not found. Please try another location." : 
                "Failed to fetch weather data. Please try again later.");
        }
        
        const weatherData = await weatherResponse.json();
        
        // Get forecast data
        const forecastUrl = `${config.forecastUrl}?q=${encodeURIComponent(city)}&appid=${config.apiKey}&units=${state.units}`;
        const forecastResponse = await fetchWithTimeout(forecastUrl);
        
        if (!forecastResponse.ok) {
            throw new Error("Failed to fetch forecast data");
        }
        
        const forecastData = await forecastResponse.json();
        
        // Update state
        state.currentCity = city;
        state.currentWeather = weatherData;
        state.forecast = forecastData;
        state.lastUpdated = new Date();
        
        // Update search history
        updateSearchHistory(city);
        
        // Update UI
        updateWeatherUI(weatherData, forecastData);
        
        // Set refresh timer
        setRefreshTimer();
    } catch (error) {
        console.error(error);
        showError(error.message);
    } finally {
        hideLoading();
    }
}

/**
 * Update UI with weather data
 * @param {Object} data - Current weather data
 * @param {Object} forecastData - Forecast weather data
 */
function updateWeatherUI(data, forecastData) {
    // Location info
    elements.cityName.textContent = `${data.name}, ${data.sys.country}`;
    elements.currentDate.textContent = formatDate(new Date());
    
    // Main weather info
    const tempUnit = state.units === 'metric' ? 'C' : 'F';
    const speedUnit = state.units === 'metric' ? 'km/h' : 'mph';
    const speedConversion = state.units === 'metric' ? 3.6 : 2.237;
    
    elements.currentTemp.innerHTML = `${Math.round(data.main.temp)}&deg;${tempUnit}`;
    elements.feelsLike.innerHTML = `Feels like ${Math.round(data.main.feels_like)}&deg;${tempUnit}`;
    elements.weatherCondition.textContent = data.weather[0].main;
    elements.conditionDescription.textContent = capitalizeFirstLetter(data.weather[0].description);
    elements.weatherIcon.src = `${config.iconBaseUrl}${data.weather[0].icon}@2x.png`;
    elements.weatherIcon.alt = data.weather[0].description;
    
    // Weather details
    elements.minTemp.innerHTML = `${Math.floor(data.main.temp_min)}&deg;${tempUnit}`;
    elements.maxTemp.innerHTML = `${Math.ceil(data.main.temp_max)}&deg;${tempUnit}`;
    elements.humidity.textContent = `${data.main.humidity}%`;
    elements.pressure.textContent = `${data.main.pressure} hPa`;
    elements.windSpeed.textContent = `${(data.wind.speed * speedConversion).toFixed(1)} ${speedUnit}`;
    
    if (elements.windDirection) {
        elements.windDirection.textContent = getWindDirection(data.wind.deg);
        elements.windDirection.style.transform = `rotate(${data.wind.deg}deg)`;
    }
    
    elements.visibility.textContent = `${(data.visibility / 1000).toFixed(1)} km`;
    
    if (elements.sunrise) {
        elements.sunrise.textContent = formatTime(new Date(data.sys.sunrise * 1000));
    }
    
    if (elements.sunset) {
        elements.sunset.textContent = formatTime(new Date(data.sys.sunset * 1000));
    }
    
    // Update forecast
    if (elements.forecastContainer && forecastData) {
        updateForecastUI(forecastData);
    }
    
    // Update background based on weather condition
    updateBackgroundTheme(data.weather[0].main);
    
    // Show weather display
    showWeatherDisplay();
}

/**
 * Update forecast UI
 * @param {Object} forecastData - Forecast data from API
 */
function updateForecastUI(forecastData) {
    const forecastContainer = elements.forecastContainer;
    forecastContainer.innerHTML = '';
    
    // Group forecast by day
    const dailyForecasts = groupForecastByDay(forecastData.list);
    const tempUnit = state.units === 'metric' ? 'C' : 'F';
    
    // Display each day's forecast
    dailyForecasts.forEach(day => {
        const dayCard = document.createElement('div');
        dayCard.className = 'forecast-card';
        
        // Get the date
        const date = new Date(day.dt * 1000);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        const dayDate = date.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
        
        dayCard.innerHTML = `
            <div class="forecast-date">${dayName}<br>${dayDate}</div>
            <div class="forecast-icon">
                <img src="${config.iconBaseUrl}${day.weather[0].icon}.png" alt="${day.weather[0].description}">
            </div>
            <div class="forecast-temp">
                <span class="max-temp">${Math.round(day.temp.max)}&deg;${tempUnit}</span>
                <span class="min-temp">${Math.round(day.temp.min)}&deg;${tempUnit}</span>
            </div>
            <div class="forecast-condition">${day.weather[0].main}</div>
        `;
        
        forecastContainer.appendChild(dayCard);
    });
}

/**
 * Group forecast data by day
 * @param {Array} forecastList - List of forecasts
 * @returns {Array} - Grouped daily forecasts
 */
function groupForecastByDay(forecastList) {
    const dailyForecasts = [];
    const groupedByDay = {};
    
    // Group forecasts by day
    forecastList.forEach(item => {
        const date = new Date(item.dt * 1000);
        const day = date.toLocaleDateString('en-US');
        
        if (!groupedByDay[day]) {
            groupedByDay[day] = [];
        }
        
        groupedByDay[day].push(item);
    });
    
    // Process each day's forecasts
    Object.keys(groupedByDay).forEach(day => {
        const items = groupedByDay[day];
        
        // Find min and max temperatures
        let minTemp = Infinity;
        let maxTemp = -Infinity;
        items.forEach(item => {
            minTemp = Math.min(minTemp, item.main.temp_min);
            maxTemp = Math.max(maxTemp, item.main.temp_max);
        });
        
        // Use noon forecast (or closest to it) for the day's weather
        let midDayForecast = items[0];
        let midDayDiff = Infinity;
        
        items.forEach(item => {
            const date = new Date(item.dt * 1000);
            const hoursDiff = Math.abs(12 - date.getHours());
            
            if (hoursDiff < midDayDiff) {
                midDayDiff = hoursDiff;
                midDayForecast = item;
            }
        });
        
        // Create daily forecast object
        dailyForecasts.push({
            dt: midDayForecast.dt,
            weather: midDayForecast.weather,
            temp: {
                min: minTemp,
                max: maxTemp
            }
        });
    });
    
    // Only return next 5 days
    return dailyForecasts.slice(0, 5);
}

/**
 * Update background theme based on weather
 * @param {string} weatherCondition - Weather condition
 */
function updateBackgroundTheme(weatherCondition) {
    const theme = config.backgroundThemes[weatherCondition] || config.backgroundThemes.default;
    elements.appContainer.style.background = theme;
    
    // Add weather condition as a class to body for additional styling
    document.body.className = document.body.className
        .replace(/weather-\w+/g, '')
        .trim();
    document.body.classList.add(`weather-${weatherCondition.toLowerCase()}`);
}

/**
 * Update search history
 * @param {string} city - City name
 */
function updateSearchHistory(city) {
    // Remove the city if it's already in the history
    state.searchHistory = state.searchHistory.filter(item => item.toLowerCase() !== city.toLowerCase());
    
    // Add the city to the beginning of the history
    state.searchHistory.unshift(city);
    
    // Limit the history to the maximum number of items
    if (state.searchHistory.length > config.maxSearchHistory) {
        state.searchHistory = state.searchHistory.slice(0, config.maxSearchHistory);
    }
    
    // Save the history to localStorage
    localStorage.setItem('search_history', JSON.stringify(state.searchHistory));
    
    // Update the UI
    updateSearchHistoryUI();
}

/**
 * Update search history UI
 */
function updateSearchHistoryUI() {
    if (!elements.searchHistoryList) return;
    
    elements.searchHistoryList.innerHTML = '';
    
    if (state.searchHistory.length === 0) {
        const emptyItem = document.createElement('li');
        emptyItem.className = 'empty-history';
        emptyItem.textContent = 'No search history';
        elements.searchHistoryList.appendChild(emptyItem);
        return;
    }
    
    state.searchHistory.forEach(city => {
        const li = document.createElement('li');
        
        li.innerHTML = `
            <span class="history-city">${city}</span>
            <button class="history-delete" aria-label="Remove ${city} from history">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        li.querySelector('.history-city').addEventListener('click', () => {
            elements.searchInput.value = city;
            elements.searchSuggestions.classList.remove('active');
            fetchWeatherData(city);
        });
        
        li.querySelector('.history-delete').addEventListener('click', (e) => {
            e.stopPropagation();
            removeFromSearchHistory(city);
        });
        
        elements.searchHistoryList.appendChild(li);
    });
    
    // Update search suggestions
    if (elements.searchSuggestions) {
        elements.searchSuggestions.innerHTML = '';
        
        const historyTitle = document.createElement('li');
        historyTitle.className = 'suggestion-title';
        historyTitle.textContent = 'Recent Searches';
        elements.searchSuggestions.appendChild(historyTitle);
        
        state.searchHistory.forEach(city => {
            const li = document.createElement('li');
            li.innerHTML = `<i class="fas fa-history"></i> ${city}`;
            li.addEventListener('click', () => {
                elements.searchInput.value = city;
                elements.searchSuggestions.classList.remove('active');
                fetchWeatherData(city);
            });
            elements.searchSuggestions.appendChild(li);
        });
    }
}

/**
 * Remove city from search history
 * @param {string} city - City name to remove
 */
function removeFromSearchHistory(city) {
    state.searchHistory = state.searchHistory.filter(item => item !== city);
    localStorage.setItem('search_history', JSON.stringify(state.searchHistory));
    updateSearchHistoryUI();
}

/**
 * Set refresh timer for weather data
 */
function setRefreshTimer() {
    // Clear existing timer
    if (state.refreshTimer) {
        clearTimeout(state.refreshTimer);
    }
    
    // Set new timer
    state.refreshTimer = setTimeout(() => {
        if (state.currentCity) {
            fetchWeatherData(state.currentCity);
        }
    }, config.refreshInterval);
}

/**
 * Format date for display
 * @param {Date} date - Date object
 * @returns {string} - Formatted date string
 */
function formatDate(date) {
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    return date.toLocaleDateString('en-US', options);
}

/**
 * Format time for display
 * @param {Date} date - Date object
 * @returns {string} - Formatted time string
 */
function formatTime(date) {
    const options = {
        hour: '2-digit',
        minute: '2-digit'
    };
    return date.toLocaleTimeString('en-US', options);
}

/**
 * Get wind direction text
 * @param {number} degrees - Wind direction in degrees
 * @returns {string} - Wind direction text
 */
function getWindDirection(degrees) {
    const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    const index = Math.round(degrees / 22.5) % 16;
    return directions[index];
}

/**
 * Capitalize first letter of each word
 * @param {string} text - Input text
 * @returns {string} - Text with first letter of each word capitalized
 */
function capitalizeFirstLetter(text) {
    return text.replace(/\b\w/g, letter => letter.toUpperCase());
}

/**
 * Fetch with timeout function
 * @param {string} url - URL to fetch
 * @param {Object} options - Fetch options
 * @param {number} timeout - Timeout in milliseconds
 * @returns {Promise} - Fetch promise
 */
function fetchWithTimeout(url, options = {}, timeout = 10000) {
    return Promise.race([
        fetch(url, options),
        new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Request timed out')), timeout)
        )
    ]);
}

/**
 * Debounce function to limit function calls
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} - Debounced function
 */
function debounce(func, wait) {
    let timeout;
    
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * Show loading spinner
 */
function showLoading() {
    elements.loadingSpinner.classList.add('active');
}

/**
 * Hide loading spinner
 */
function hideLoading() {
    elements.loadingSpinner.classList.remove('active');
}

/**
 * Show error message
 * @param {string} message - Error message to display
 */
function showError(message) {
    elements.errorMessage.textContent = message;
    elements.errorMessage.classList.add('active');
    
    // Auto hide after 5 seconds
    setTimeout(() => {
        hideError();
    }, 5000);
}

/**
 * Hide error message
 */
function hideError() {
    elements.errorMessage.classList.remove('active');
}

/**
 * Show weather display
 */
function showWeatherDisplay() {
    elements.weatherDisplay.style.display = 'flex';
}

/**
 * Hide weather display
 */
function hideWeatherDisplay() {
    elements.weatherDisplay.style.display = 'none';
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', init);