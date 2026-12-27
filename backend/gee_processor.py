"""
Google Earth Engine (GEE) Landsat 8/9 Thermal (LST) & NDVI Processor
Supports live Earth Engine Python API via a single batch reduceRegions call when
authenticated, falling back to live Open-Meteo real-time temperature + urban
heat-island (UHI) canopy calibration, and finally offline simulation.
"""
import os
import random
from datetime import datetime, timezone
import requests

try:
    import ee  # type: ignore
    EE_AVAILABLE = True
except ImportError:
    ee = None
    EE_AVAILABLE = False

_EE_INIT_STATE = None  # None = untested, True = ready, False = unavailable


def _ensure_ee_initialized() -> bool:
    global _EE_INIT_STATE
    if _EE_INIT_STATE is not None:
        return _EE_INIT_STATE
    if not EE_AVAILABLE:
        _EE_INIT_STATE = False
        return False
    try:
        gee_project = os.getenv("GEE_PROJECT", "coolspot-urban-heat-mapping")
        try:
            ee.Initialize(project=gee_project)
        except Exception:
            ee.Initialize()
        _EE_INIT_STATE = True
        return True
    except Exception:
        _EE_INIT_STATE = False
        return False


def _ward_centroid(ward) -> tuple[float, float]:
    ring = (ward.boundary_geojson or {}).get("coordinates", [[]])[0]
    if ring:
        avg_lon = sum(pt[0] for pt in ring) / len(ring)
        avg_lat = sum(pt[1] for pt in ring) / len(ring)
        return round(avg_lat, 4), round(avg_lon, 4)
    return 17.6868, 83.2185


def _try_gee_batch_for_wards(wards) -> dict | None:
    """Compute mean LST (°C) for all wards in a single GEE reduceRegions batch call."""
    if not _ensure_ee_initialized():
        return None
    try:
        features = []
        for w in wards:
            coords = (w.boundary_geojson or {}).get("coordinates", [])
            if coords:
                features.append(ee.Feature(ee.Geometry.Polygon(coords), {"wardId": w.ward_id}))
        if not features:
            return None

        fc = ee.FeatureCollection(features)
        collection = (
            ee.ImageCollection("LANDSAT/LC09/C02/T1_L2")
            .merge(ee.ImageCollection("LANDSAT/LC08/C02/T1_L2"))
            .filterBounds(fc.geometry())
            .filter(ee.Filter.lt("CLOUD_COVER", 20))
            .sort("system:time_start", False)
            .limit(5)
        )
        image = collection.median()
        lst = image.select("ST_B10").multiply(0.00341802).add(149.0).subtract(273.15).rename("LST")
        ndvi = image.normalizedDifference(["SR_B5", "SR_B4"]).rename("NDVI")

        reduced = lst.addBands(ndvi).reduceRegions(
            collection=fc,
            reducer=ee.Reducer.mean(),
            scale=30,
        ).getInfo()

        results = {}
        for feat in reduced.get("features", []):
            props = feat.get("properties", {})
            w_id = props.get("wardId")
            mean_lst = props.get("LST")
            if w_id and mean_lst is not None:
                results[w_id] = {
                    "mean_lst": round(float(mean_lst), 2),
                    "ndvi": round(float(props.get("NDVI") or 0.25), 3),
                    "mode": "LIVE_GEE",
                }
        return results if results else None
    except Exception:
        return None


def _fetch_open_meteo_surface_batch(wards) -> dict | None:
    """
    Fetch real-time Open-Meteo ambient & apparent temperature for all wards in a
    single batch request, and derive current surface LST (°C) using each ward's
    tree canopy coverage UHI offset.
    """
    if not wards:
        return None
    try:
        coords = [_ward_centroid(w) for w in wards]
        lats = ",".join(str(c[0]) for c in coords)
        lons = ",".join(str(c[1]) for c in coords)
        url = (
            f"https://api.open-meteo.com/v1/forecast?"
            f"latitude={lats}&longitude={lons}"
            f"&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m"
        )
        resp = requests.get(url, timeout=6)
        resp.raise_for_status()
        payload = resp.json()
        items = payload if isinstance(payload, list) else [payload]

        results = {}
        for idx, w in enumerate(wards):
            cur = items[idx].get("current", {}) if idx < len(items) else {}
            air_temp = cur.get("temperature_2m")
            if air_temp is None:
                continue
            canopy = float(w.latest_canopy_cover_percentage or 20.0)
            # Impervious/low-canopy wards run hotter on surface than ambient air
            uhi_offset = max(0.8, (1.0 - min(canopy, 60.0) / 100.0) * 3.8)
            surface_lst = round(float(air_temp) + uhi_offset, 2)
            results[w.ward_id] = {
                "mean_lst": surface_lst,
                "air_temperature": round(float(air_temp), 1),
                "feels_like": round(float(cur.get("apparent_temperature") or air_temp), 1),
                "humidity": int(round(float(cur.get("relative_humidity_2m") or (w.humidity or 75)))),
                "wind_speed": round(float(cur.get("wind_speed_10m") or (w.wind_speed or 12.0)), 1),
                "ndvi": None,
                "mode": "LIVE_OPEN_METEO",
            }
        return results if results else None
    except Exception:
        return None


def compute_all_wards_lst_ndvi(wards) -> dict:
    """
    Batch-compute latest LST (°C) and live weather for all wards:
    1) Live Google Earth Engine Landsat 8/9 (if authenticated) for daytime LST
    2) Live Open-Meteo real-time temperature, feels-like, humidity, wind speed
    3) Offline calibrated simulation fallback
    """
    gee_map = _try_gee_batch_for_wards(wards) or {}
    meteo_map = _fetch_open_meteo_surface_batch(wards) or {}

    now_iso = datetime.now(timezone.utc).isoformat()
    output = {}
    for w in wards:
        meteo = meteo_map.get(w.ward_id, {})
        gee = gee_map.get(w.ward_id)
        if gee:
            output[w.ward_id] = {**meteo, **gee}
        elif meteo:
            output[w.ward_id] = meteo
        else:
            delta = round(random.uniform(-0.7, 0.9), 2)
            new_lst = round(max(18.0, min(46.0, w.latest_mean_lst_celsius + delta)), 2)
            output[w.ward_id] = {
                "mean_lst": new_lst,
                "ndvi": None,
                "mode": "SIMULATED_GEE",
                "timestamp": now_iso,
            }
    return output


def compute_ward_lst_ndvi(ward_id: str, current_lst: float, ward_geojson: dict) -> dict:
    """Single-ward fallback helper."""
    delta = round(random.uniform(-0.7, 0.9), 2)
    new_lst = round(max(18.0, min(46.0, current_lst + delta)), 2)
    return {
        "mean_lst": new_lst,
        "ndvi": None,
        "mode": "SIMULATED_GEE",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
