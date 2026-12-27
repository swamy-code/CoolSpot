import React, { useState, useEffect } from 'react';
import { fetchLiveVizagWeather } from '../../api/weatherApi.js';
import { Thermometer, Sun, Droplets, Wind, RefreshCw, Info } from 'lucide-react';

export const LiveWeatherCard = () => {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadLiveWeather = async () => {
    setLoading(true);
    const data = await fetchLiveVizagWeather();
    setWeather(data);
    setLoading(false);
  };

  useEffect(() => {
    loadLiveWeather();
    // Auto-refresh weather every 5 minutes
    const interval = setInterval(loadLiveWeather, 300000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="live-weather-card animate-pulse">
        <div className="skeleton-line short"></div>
        <div className="skeleton-line large"></div>
      </div>
    );
  }

  return (
    <div className="live-weather-card">
      <div className="weather-card-header">
        <div className="weather-title-group">
          <span className="live-pill-badge">
            <span className="live-pulse"></span> LIVE VIZAG WEATHER
          </span>
          <span className="weather-city-title">Visakhapatnam Ambient Air</span>
        </div>
        <button 
          className="weather-refresh-btn" 
          onClick={loadLiveWeather} 
          title="Refresh Present Temperature"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      <div className="weather-card-body">
        <div className="weather-temp-main">
          <Thermometer className="temp-icon" size={36} />
          <div className="temp-num-container">
            <span className="temp-large-num">{weather?.airTemperature}°C</span>
            <span className="temp-label">Air Temperature</span>
          </div>
        </div>

        <div className="weather-stats-grid">
          <div className="weather-substat">
            <Sun className="substat-icon heat" size={16} />
            <div className="substat-text">
              <span className="substat-val">{weather?.feelsLike}°C</span>
              <span className="substat-label">Feels Like</span>
            </div>
          </div>

          <div className="weather-substat">
            <Droplets className="substat-icon humidity" size={16} />
            <div className="substat-text">
              <span className="substat-val">{weather?.humidity}%</span>
              <span className="substat-label">Humidity</span>
            </div>
          </div>

          <div className="weather-substat">
            <Wind className="substat-icon wind" size={16} />
            <div className="substat-text">
              <span className="substat-val">{weather?.windSpeed} km/h</span>
              <span className="substat-label">Wind Speed</span>
            </div>
          </div>
        </div>
      </div>

      <div className="weather-card-footer">
        <Info size={12} className="info-icon" />
        <span>
          Present Air Temp ({weather?.airTemperature}°C) vs. Landsat Surface Heat (LST 38-43°C). Updated at {weather?.updatedAt}.
        </span>
      </div>
    </div>
  );
};
