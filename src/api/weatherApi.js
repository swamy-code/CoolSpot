// Live Real-Time Weather Service for Visakhapatnam (Vizag), India
// Uses free Open-Meteo public API (Lat: 17.6868° N, Lon: 83.2185° E)

export const fetchLiveVizagWeather = async () => {
  try {
    const res = await fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=17.6868&longitude=83.2185&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m'
    );
    if (!res.ok) throw new Error('Weather API error');
    const data = await res.json();

    const current = data.current || {};
    return {
      airTemperature: current.temperature_2m != null ? Math.round(current.temperature_2m * 10) / 10 : 34.5,
      feelsLike: current.apparent_temperature != null ? Math.round(current.apparent_temperature * 10) / 10 : 41.2,
      humidity: current.relative_humidity_2m != null ? current.relative_humidity_2m : 76,
      windSpeed: current.wind_speed_10m != null ? current.wind_speed_10m : 12.4,
      updatedAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      isLive: true
    };
  } catch (err) {
    console.warn('Fallback to local weather metrics:', err);
    return {
      airTemperature: 34.8,
      feelsLike: 41.5,
      humidity: 78,
      windSpeed: 14.2,
      updatedAt: 'Live (Simulated)',
      isLive: false
    };
  }
};

function getWardCentroid(ward) {
  if (Array.isArray(ward.center) && ward.center.length === 2) {
    return { lat: ward.center[1], lon: ward.center[0] };
  }
  const ring = ward?.boundaryGeojson?.coordinates?.[0];
  if (Array.isArray(ring) && ring.length > 0) {
    let sumLon = 0;
    let sumLat = 0;
    for (const pt of ring) {
      sumLon += pt[0];
      sumLat += pt[1];
    }
    return {
      lat: Number((sumLat / ring.length).toFixed(4)),
      lon: Number((sumLon / ring.length).toFixed(4)),
    };
  }
  return { lat: 17.6868, lon: 83.2185 };
}

/**
 * Fetch live Open-Meteo air temperature, feels-like, humidity, and wind speed
 * for all wards in a single batch HTTP request using each ward's coordinates.
 */
export const fetchLiveWardsWeather = async (wards) => {
  if (!Array.isArray(wards) || wards.length === 0) return {};
  try {
    const coords = wards.map(getWardCentroid);
    const lats = coords.map(c => c.lat).join(',');
    const lons = coords.map(c => c.lon).join(',');
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Batch weather API error');
    const data = await res.json();
    const list = Array.isArray(data) ? data : [data];

    const weatherMap = {};
    wards.forEach((w, idx) => {
      const cur = list[idx]?.current;
      if (cur) {
        weatherMap[w.wardId] = {
          airTemperature: cur.temperature_2m != null ? Math.round(cur.temperature_2m * 10) / 10 : w.airTemperature,
          feelsLike: cur.apparent_temperature != null ? Math.round(cur.apparent_temperature * 10) / 10 : w.feelsLike,
          humidity: cur.relative_humidity_2m != null ? Math.round(cur.relative_humidity_2m) : w.humidity,
          windSpeed: cur.wind_speed_10m != null ? Math.round(cur.wind_speed_10m * 10) / 10 : w.windSpeed,
          isLiveWeather: true,
        };
      }
    });
    return weatherMap;
  } catch (err) {
    console.warn('Batch ward weather fallback:', err);
    return {};
  }
};
