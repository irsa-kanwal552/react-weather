import React, { useEffect, useState } from 'react';
import Weatherbackground from './components/Weatherbackground';
import {
  convertTemperature,
  getHumidityValue,
  getVisibilityValue,
  getWindDirection,
} from './components/Helper';
import {
  SunriseIcon,
  SunsetIcon,
  VisibilityIcon,
  WindIcon,
  HumidityIcon,
} from './components/Icons';

const App = () => {
  const [weather, setWeather] = useState(null);
  const [city, setCity] = useState('');
  const [suggestion, setSuggestion] = useState([]);
  const [unit, setUnit] = useState('C');
  const [error, setError] = useState('');

  const API_KEY = '9de8a9aea75641852681f3f631e93c64';

  // Fetch suggestions based on city input
  useEffect(() => {
    if (city.trim().length >= 3 && !weather) {
      const timer = setTimeout(() => fetchSuggestions(city), 500);
      return () => clearTimeout(timer);
    }
    setSuggestion([]);
  }, [city, weather]);

  const fetchSuggestions = async (query) => {
    try {
      const res = await fetch(
        `https://api.openweathermap.org/geo/1.0/direct?q=${query}&limit=5&appid=${API_KEY}`
      );
      res.ok ? setSuggestion(await res.json()) : setSuggestion([]);
    } catch {
      setSuggestion([]);
    }
  };

  // Fetch weather data using lat/lon or URL
  const fetchweatherData = async (url, name = '') => {
    setError('');
    setWeather(null);

    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('City not found');
      const data = await response.json();

      // Ensure valid data
      if (!data || !data.main || !data.weather) {
        setError('Invalid weather data received.');
        return;
      }

      setWeather(data);
      setCity(name || data.name);
      setSuggestion([]);
    } catch (err) {
      setError(err.message || 'Error fetching weather data.');
    }
  };

  // Handle search submit
  const handleSearch = async (e) => {
    e.preventDefault();
    setError('');

    if (!city.trim()) {
      setError('Please enter a valid city name.');
      return;
    }

    try {
      // Step 1: Get coordinates
      const geoRes = await fetch(
        `https://api.openweathermap.org/geo/1.0/direct?q=${city.trim()}&limit=1&appid=${API_KEY}`
      );
      const geoData = await geoRes.json();

      if (!geoData.length) {
        setError('City not found.');
        return;
      }

      const { lat, lon, name, country } = geoData[0];

      // Step 2: Fetch actual weather
      await fetchweatherData(
        `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`,
        `${name}, ${country}`
      );
    } catch {
      setError('Error fetching weather data.');
    }
  };

  // Determine background condition
  const getweatherCondition = () => {
    if (!weather || !weather.weather || !weather.weather[0]) return null;

    return {
      main: weather.weather[0].main,
      isDay:
        Date.now() / 1000 > weather.sys.sunrise &&
        Date.now() / 1000 < weather.sys.sunset,
    };
  };

  return (
    <div className="min-h-screen">
      <Weatherbackground condition={getweatherCondition()} />

      <div className="flex items-center justify-center p-6 min-h-screen">
        <div className="bg-transparent backdrop-filter backdrop-blur-md rounded-xl shadow-2xl p-8 max-w-md text-white w-full border border-white/30 relative z-10">
          <h1 className="text-4xl font-extrabold text-center mb-6">
            Weather App
          </h1>

          {!weather ? (
            <form onSubmit={handleSearch} className="flex flex-col relative">
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Enter City or Country (min 3 letters)"
                className="mb-4 p-3 rounded border border-white bg-transparent text-white placeholder-white focus:outline-none focus:border-blue-300 transition duration-300"
              />

              {suggestion.length > 0 && (
                <div className="absolute top-12 left-0 right-0 bg-transparent shadow-md rounded z-10">
                  {suggestion.map((s) => (
                    <button
                      type="button"
                      key={`${s.lat}-${s.lon}`}
                      onClick={() =>
                        fetchweatherData(
                          `https://api.openweathermap.org/data/2.5/weather?lat=${s.lat}&lon=${s.lon}&appid=${API_KEY}&units=metric`,
                          `${s.name}, ${s.country}${s.state ? `, ${s.state}` : ''}`
                        )
                      }
                      className="block hover:bg-blue-700 bg-transparent px-4 py-2 text-sm text-left w-full transition-colors"
                    >
                      {s.name}, {s.country}
                      {s.state && `, ${s.state}`}
                    </button>
                  ))}
                </div>
              )}

              <button
                type="submit"
                className="bg-purple-700 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded transition-colors"
              >
                Get Weather
              </button>
            </form>
          ) : (
            <div className="mt-6 text-center transition-opacity duration-500">
              <button
                onClick={() => {
                  setWeather(null);
                  setCity('');
                }}
                className="mb-4 bg-purple-900 hover:bg-blue-700 text-white font-semibold py-1 px-3 rounded transition-colors"
              >
                New Search
              </button>

              <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold">{weather.name}</h2>
                <button
                  onClick={() => setUnit((u) => (u === 'C' ? 'F' : 'C'))}
                  className="bg-blue-700 hover:bg-blue-800 text-white font-semibold py-1 px-3 rounded transition-colors"
                >
                  &deg;{unit}
                </button>
              </div>

              {weather && weather.weather && weather.weather[0] && (
                <>
                  <img
                    src={`https://openweathermap.org/img/wn/${weather.weather[0].icon}@2x.png`}
                    alt={weather.weather[0].description}
                    className="mx-auto my-4 animate-bounce"
                  />
                  <p className="text-4xl">
                    {convertTemperature(weather.main.temp, unit)} &deg;{unit}
                  </p>
                  <p className="capitalize">{weather.weather[0].description}</p>
                </>
              )}

              {/* Weather Details */}
              <div className="flex flex-wrap justify-around mt-6">
                {[
                  [
                    HumidityIcon,
                    'Humidity',
                    weather?.main?.humidity
                      ? `${weather.main.humidity}% (${getHumidityValue(
                          weather.main.humidity
                        )})`
                      : 'N/A',
                  ],
                  [
                    WindIcon,
                    'Wind',
                    weather?.wind
                      ? `${weather.wind.speed} m/s ${
                          weather.wind.deg
                            ? `(${getWindDirection(weather.wind.deg)})`
                            : ''
                        }`
                      : 'N/A',
                  ],
                  [
                    VisibilityIcon,
                    'Visibility',
                    weather?.visibility
                      ? getVisibilityValue(weather.visibility)
                      : 'N/A',
                  ],
                ].map(([Icon, label, value]) => (
                  <div key={label} className="flex flex-col items-center m-2">
                    <Icon />
                    <p className="mt-1 font-semibold">{label}</p>
                    <p className="text-sm">{value}</p>
                  </div>
                ))}
              </div>

              {/* Sunrise / Sunset */}
              <div className="flex flex-wrap justify-around mt-6">
                {[
                  [SunriseIcon, 'Sunrise', weather?.sys?.sunrise],
                  [SunsetIcon, 'Sunset', weather?.sys?.sunset],
                ].map(([Icon, label, time]) => (
                  <div key={label} className="flex flex-col items-center m-2">
                    <Icon />
                    <p className="mt-1 font-semibold">{label}</p>
                    <p className="text-sm">
                      {time
                        ? new Date(time * 1000).toLocaleTimeString('en-GB', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'N/A'}
                    </p>
                  </div>
                ))}
              </div>

              {/* Feels like / Pressure */}
              <div className="mt-6 text-sm">
                <p>
                  <strong>Feels Like: </strong>
                  {weather?.main?.feels_like
                    ? `${convertTemperature(weather.main.feels_like, unit)} °${unit}`
                    : 'N/A'}
                </p>
                <p>
                  <strong>Pressure: </strong>
                  {weather?.main?.pressure
                    ? `${weather.main.pressure} hPa`
                    : 'N/A'}
                </p>
              </div>
            </div>
          )}

          {error && (
            <p className="text-red-400 text-center mt-4">{error}</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default App;
