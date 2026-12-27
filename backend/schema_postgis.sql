-- PostgreSQL + PostGIS Spatial Schema for CoolSpot Vizag
-- Urban Heat Island Mapping & Cool Spot Identification

CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE IF NOT EXISTS users (
    user_id VARCHAR(32) PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(160) UNIQUE NOT NULL,
    role VARCHAR(32) NOT NULL DEFAULT 'FIELD_OFFICER',
    ward_id VARCHAR(32)
);

CREATE TABLE IF NOT EXISTS wards (
    ward_id VARCHAR(32) PRIMARY KEY,
    ward_name VARCHAR(160) NOT NULL,
    ward_number INTEGER NOT NULL,
    population INTEGER NOT NULL DEFAULT 0,
    area_sq_km DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    is_pilot_zone BOOLEAN NOT NULL DEFAULT TRUE,
    boundary_geom GEOMETRY(Polygon, 4326),
    boundary_geojson JSONB,
    latest_mean_lst_celsius DOUBLE PRECISION NOT NULL,
    latest_canopy_cover_percentage DOUBLE PRECISION NOT NULL,
    air_temperature DOUBLE PRECISION,
    feels_like DOUBLE PRECISION,
    aqi INTEGER,
    aqi_label VARCHAR(64),
    humidity INTEGER,
    wind_speed DOUBLE PRECISION,
    zone_type VARCHAR(64)
);

CREATE INDEX IF NOT EXISTS idx_wards_boundary_geom ON wards USING GIST (boundary_geom);

CREATE TABLE IF NOT EXISTS heat_readings (
    heat_reading_id VARCHAR(64) PRIMARY KEY,
    ward_id VARCHAR(32) NOT NULL REFERENCES wards(ward_id) ON DELETE CASCADE,
    capture_date VARCHAR(32) NOT NULL,
    mean_lst_celsius DOUBLE PRECISION NOT NULL,
    max_lst_celsius DOUBLE PRECISION NOT NULL,
    min_lst_celsius DOUBLE PRECISION NOT NULL,
    heat_index_score DOUBLE PRECISION NOT NULL,
    satellite_source VARCHAR(32) NOT NULL,
    created_at VARCHAR(64) NOT NULL
);

CREATE TABLE IF NOT EXISTS tree_canopy_data (
    canopy_id VARCHAR(64) PRIMARY KEY,
    ward_id VARCHAR(32) NOT NULL REFERENCES wards(ward_id) ON DELETE CASCADE,
    capture_date VARCHAR(32) NOT NULL,
    canopy_cover_percentage DOUBLE PRECISION NOT NULL,
    canopy_area_sq_km DOUBLE PRECISION NOT NULL,
    data_source VARCHAR(32) NOT NULL DEFAULT 'LANDSAT_NDVI',
    created_at VARCHAR(64) NOT NULL
);

CREATE TABLE IF NOT EXISTS cooling_interventions (
    intervention_id VARCHAR(64) PRIMARY KEY,
    ward_id VARCHAR(32) NOT NULL REFERENCES wards(ward_id) ON DELETE CASCADE,
    intervention_type VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'PROPOSED',
    planned_units INTEGER NOT NULL,
    completed_units INTEGER NOT NULL DEFAULT 0,
    budget_allocated_inr DOUBLE PRECISION NOT NULL,
    start_date VARCHAR(32) NOT NULL,
    target_completion_date VARCHAR(32) NOT NULL,
    actual_completion_date VARCHAR(32),
    completion_photo_url TEXT,
    created_by VARCHAR(32)
);

CREATE TABLE IF NOT EXISTS heat_alerts (
    alert_id VARCHAR(64) PRIMARY KEY,
    ward_id VARCHAR(32) NOT NULL REFERENCES wards(ward_id) ON DELETE CASCADE,
    alert_type VARCHAR(64) NOT NULL,
    severity VARCHAR(32) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
    triggered_at VARCHAR(64) NOT NULL,
    acknowledged_by VARCHAR(32),
    acknowledged_at VARCHAR(64),
    resolved_at VARCHAR(64)
);
