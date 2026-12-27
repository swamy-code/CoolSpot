import json
import math
from pathlib import Path
from sqlalchemy.orm import Session
from .auth_utils import hash_password
from .models import User, Ward, HeatReading, TreeCanopy, Intervention, Alert, SystemMeta

CAPTURE_DATES = [
    "2026-05-01",
    "2026-05-17",
    "2026-06-02",
    "2026-06-18",
    "2026-07-04",
    "2026-07-20",
    "2026-07-30",
]

WARD_BASE_METRICS = {
    "w-104": {"meanLst": 41.8, "canopy": 12.4, "airTemp": 36.8, "feelsLike": 44.5, "aqi": 168, "aqiLabel": "Unhealthy", "humidity": 82, "windSpeed": 11.2, "zoneType": "Industrial Core"},
    "w-101": {"meanLst": 39.4, "canopy": 18.2, "airTemp": 34.9, "feelsLike": 41.2, "aqi": 98, "aqiLabel": "Moderate", "humidity": 76, "windSpeed": 15.0, "zoneType": "Urban Growth"},
    "w-102": {"meanLst": 36.2, "canopy": 28.5, "airTemp": 33.8, "feelsLike": 39.1, "aqi": 72, "aqiLabel": "Good", "humidity": 78, "windSpeed": 16.5, "zoneType": "Residential"},
    "w-103": {"meanLst": 42.5, "canopy": 8.1, "airTemp": 37.2, "feelsLike": 45.1, "aqi": 154, "aqiLabel": "Unhealthy", "humidity": 79, "windSpeed": 10.8, "zoneType": "Commercial Core"},
    "w-105": {"meanLst": 37.1, "canopy": 24.3, "airTemp": 34.1, "feelsLike": 39.8, "aqi": 82, "aqiLabel": "Moderate", "humidity": 77, "windSpeed": 15.2, "zoneType": "Civic Center"},
    "w-106": {"meanLst": 38.6, "canopy": 19.8, "airTemp": 34.6, "feelsLike": 40.8, "aqi": 88, "aqiLabel": "Moderate", "humidity": 80, "windSpeed": 17.0, "zoneType": "Coastal Residential"},
    "w-107": {"meanLst": 40.7, "canopy": 14.1, "airTemp": 36.2, "feelsLike": 43.2, "aqi": 135, "aqiLabel": "Unhealthy Sensitive", "humidity": 75, "windSpeed": 12.0, "zoneType": "Transit Hub"},
    "w-108": {"meanLst": 38.2, "canopy": 22.0, "airTemp": 34.8, "feelsLike": 41.0, "aqi": 92, "aqiLabel": "Moderate", "humidity": 74, "windSpeed": 13.5, "zoneType": "Suburban Town"},
    "w-109": {"meanLst": 34.8, "canopy": 35.4, "airTemp": 32.4, "feelsLike": 37.0, "aqi": 45, "aqiLabel": "Good (Sea Breeze)", "humidity": 85, "windSpeed": 23.0, "zoneType": "North Coast"},
    "w-110": {"meanLst": 33.9, "canopy": 41.2, "airTemp": 32.1, "feelsLike": 36.5, "aqi": 42, "aqiLabel": "Good (Beach)", "humidity": 86, "windSpeed": 24.5, "zoneType": "Coastal Resort"},
    "w-111": {"meanLst": 41.2, "canopy": 9.8, "airTemp": 36.5, "feelsLike": 44.0, "aqi": 148, "aqiLabel": "Unhealthy Sensitive", "humidity": 78, "windSpeed": 11.5, "zoneType": "Commercial Core"},
    "w-112": {"meanLst": 40.1, "canopy": 11.5, "airTemp": 35.9, "feelsLike": 42.8, "aqi": 128, "aqiLabel": "Unhealthy Sensitive", "humidity": 77, "windSpeed": 12.8, "zoneType": "Dense Residential"},
    "w-113": {"meanLst": 39.8, "canopy": 15.3, "airTemp": 35.5, "feelsLike": 42.1, "aqi": 115, "aqiLabel": "Unhealthy Sensitive", "humidity": 76, "windSpeed": 13.2, "zoneType": "Railway Hub"},
    "w-114": {"meanLst": 42.1, "canopy": 10.2, "airTemp": 37.0, "feelsLike": 44.8, "aqi": 162, "aqiLabel": "Unhealthy", "humidity": 81, "windSpeed": 10.5, "zoneType": "Logistics Hub"},
    "w-115": {"meanLst": 42.9, "canopy": 7.5, "airTemp": 37.5, "feelsLike": 45.8, "aqi": 172, "aqiLabel": "Unhealthy", "humidity": 83, "windSpeed": 9.8, "zoneType": "Industrial Zone"},
    "w-116": {"meanLst": 37.5, "canopy": 31.0, "airTemp": 34.2, "feelsLike": 39.5, "aqi": 65, "aqiLabel": "Good", "humidity": 73, "windSpeed": 14.8, "zoneType": "Green Township"},
    "w-117": {"meanLst": 43.2, "canopy": 6.8, "airTemp": 37.8, "feelsLike": 46.5, "aqi": 185, "aqiLabel": "Unhealthy (Heavy Industry)", "humidity": 84, "windSpeed": 9.0, "zoneType": "Steel Plant Sector"},
    "w-118": {"meanLst": 33.2, "canopy": 48.5, "airTemp": 31.8, "feelsLike": 35.8, "aqi": 38, "aqiLabel": "Good (Forest)", "humidity": 71, "windSpeed": 17.5, "zoneType": "Reserve Forest"},
    "w-119": {"meanLst": 37.8, "canopy": 23.4, "airTemp": 34.4, "feelsLike": 40.2, "aqi": 85, "aqiLabel": "Moderate", "humidity": 74, "windSpeed": 14.0, "zoneType": "Suburban Residential"},
    "w-120": {"meanLst": 38.5, "canopy": 21.6, "airTemp": 34.9, "feelsLike": 41.2, "aqi": 95, "aqiLabel": "Moderate", "humidity": 75, "windSpeed": 13.8, "zoneType": "Suburban Junction"},
    "w-121": {"meanLst": 41.5, "canopy": 11.0, "airTemp": 36.6, "feelsLike": 44.1, "aqi": 158, "aqiLabel": "Unhealthy", "humidity": 82, "windSpeed": 11.0, "zoneType": "Coastal Industrial"},
    "w-122": {"meanLst": 40.9, "canopy": 13.2, "airTemp": 36.1, "feelsLike": 43.5, "aqi": 138, "aqiLabel": "Unhealthy Sensitive", "humidity": 81, "windSpeed": 12.5, "zoneType": "Navy Dockyard"},
    "w-123": {"meanLst": 36.8, "canopy": 26.7, "airTemp": 33.9, "feelsLike": 39.0, "aqi": 76, "aqiLabel": "Moderate", "humidity": 76, "windSpeed": 15.8, "zoneType": "Health City"},
    "w-124": {"meanLst": 35.2, "canopy": 32.1, "airTemp": 33.1, "feelsLike": 37.8, "aqi": 52, "aqiLabel": "Good", "humidity": 72, "windSpeed": 18.0, "zoneType": "Northern Valley"},
}

INITIAL_USERS = [
    {"user_id": "u-501", "full_name": "Ravi Kumar", "email": "ravi.kumar@gvmc.gov.in", "role": "FIELD_OFFICER", "ward_id": "w-104", "password": "Field@2026!"},
    {"user_id": "u-502", "full_name": "Priya Sharma", "email": "priya.sharma@gvmc.gov.in", "role": "ANALYST", "ward_id": None, "password": "Analyst@2026!"},
    {"user_id": "u-503", "full_name": "K. Satyanarayana", "email": "satyanarayana.k@gvmc.gov.in", "role": "SUPERVISOR", "ward_id": None, "password": "Super@2026!"},
    {"user_id": "u-504", "full_name": "Admin GVMC", "email": "admin@gvmc.gov.in", "role": "ADMIN", "ward_id": None, "password": "Admin@2026!"},
]

INITIAL_INTERVENTIONS = [
    {"intervention_id": "ci-77", "ward_id": "w-104", "intervention_type": "SHADE_TREES", "status": "IN_PROGRESS", "planned_units": 200, "completed_units": 80, "budget_allocated_inr": 450000, "start_date": "2026-06-01", "target_completion_date": "2026-09-30", "actual_completion_date": None, "completion_photo_url": None, "created_by": "u-502"},
    {"intervention_id": "ci-78", "ward_id": "w-103", "intervention_type": "COOL_ROOFS", "status": "PROPOSED", "planned_units": 150, "completed_units": 0, "budget_allocated_inr": 600000, "start_date": "2026-08-01", "target_completion_date": "2026-11-15", "actual_completion_date": None, "completion_photo_url": None, "created_by": "u-502"},
    {"intervention_id": "ci-79", "ward_id": "w-117", "intervention_type": "GREEN_CORRIDOR", "status": "IN_PROGRESS", "planned_units": 500, "completed_units": 320, "budget_allocated_inr": 1200000, "start_date": "2026-05-15", "target_completion_date": "2026-10-31", "actual_completion_date": None, "completion_photo_url": None, "created_by": "u-503"},
    {"intervention_id": "ci-80", "ward_id": "w-115", "intervention_type": "WATER_FEATURES", "status": "APPROVED", "planned_units": 4, "completed_units": 0, "budget_allocated_inr": 850000, "start_date": "2026-07-01", "target_completion_date": "2026-12-01", "actual_completion_date": None, "completion_photo_url": None, "created_by": "u-502"},
    {"intervention_id": "ci-81", "ward_id": "w-102", "intervention_type": "SHADE_TREES", "status": "COMPLETED", "planned_units": 300, "completed_units": 300, "budget_allocated_inr": 550000, "start_date": "2026-03-01", "target_completion_date": "2026-06-30", "actual_completion_date": "2026-06-25", "completion_photo_url": "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=800&q=80", "created_by": "u-502"},
]

INITIAL_ALERTS = [
    {"alert_id": "al-19", "ward_id": "w-104", "alert_type": "HIGH_HEAT_THRESHOLD", "severity": "HIGH", "message": "Mean LST reached 41.8°C, exceeding the critical 40°C threshold.", "status": "OPEN", "triggered_at": "2026-07-30T02:20:00Z", "acknowledged_by": None, "acknowledged_at": None, "resolved_at": None},
    {"alert_id": "al-20", "ward_id": "w-117", "alert_type": "HIGH_HEAT_THRESHOLD", "severity": "CRITICAL", "message": "Steel Plant Sector reached 43.2°C LST with only 6.8% tree canopy.", "status": "OPEN", "triggered_at": "2026-07-30T02:20:00Z", "acknowledged_by": None, "acknowledged_at": None, "resolved_at": None},
    {"alert_id": "al-21", "ward_id": "w-103", "alert_type": "LOW_CANOPY_COVERAGE", "severity": "HIGH", "message": "Jagadamba Junction canopy cover (8.1%) fell below 10% municipal floor.", "status": "OPEN", "triggered_at": "2026-07-28T11:10:00Z", "acknowledged_by": None, "acknowledged_at": None, "resolved_at": None},
]


def seed_database(db: Session):
    """Populate initial Visakhapatnam wards, users, readings, interventions, and alerts if empty."""
    if db.query(Ward).first() is not None:
        return

    geojson_path = Path(__file__).parent / "vizag_wards.json"
    with geojson_path.open("r", encoding="utf-8") as f:
        geojson_data = json.load(f)

    for u in INITIAL_USERS:
        user_data = {k: v for k, v in u.items() if k != "password"}
        db.add(User(**user_data, password_hash=hash_password(u["password"])))

    for feature in geojson_data["features"]:
        props = feature["properties"]
        w_id = props["wardId"]
        m = WARD_BASE_METRICS.get(w_id, {"meanLst": 38.0, "canopy": 20.0, "airTemp": 34.5, "feelsLike": 40.5, "aqi": 85, "aqiLabel": "Moderate", "humidity": 75, "windSpeed": 14.0, "zoneType": "Urban Zone"})

        ward = Ward(
            ward_id=w_id,
            ward_name=props["wardName"],
            ward_number=props["wardNumber"],
            population=props["population"],
            area_sq_km=props["areaSqKm"],
            is_pilot_zone=props.get("isPilotZone", True),
            boundary_geojson=feature["geometry"],
            latest_mean_lst_celsius=m["meanLst"],
            latest_canopy_cover_percentage=m["canopy"],
            air_temperature=m["airTemp"],
            feels_like=m["feelsLike"],
            aqi=m["aqi"],
            aqi_label=m["aqiLabel"],
            humidity=m["humidity"],
            wind_speed=m["windSpeed"],
            zone_type=m["zoneType"],
        )
        db.add(ward)
        db.flush()

        for idx, date in enumerate(CAPTURE_DATES):
            temp_var = (idx * 0.45) + (math.sin(idx) * 0.8)
            mean_lst = round(m["meanLst"] - 2.5 + temp_var, 2)
            db.add(HeatReading(
                heat_reading_id=f"hr-{w_id}-{idx}",
                ward_id=w_id,
                capture_date=date,
                mean_lst_celsius=mean_lst,
                max_lst_celsius=round(mean_lst + 3.4, 2),
                min_lst_celsius=round(mean_lst - 4.2, 2),
                heat_index_score=round(mean_lst * 1.05 + 1.2, 2),
                satellite_source="LANDSAT_8" if idx % 2 == 0 else "LANDSAT_9",
                created_at=f"{date}T02:15:00Z",
            ))

            canopy_val = max(2.0, min(60.0, round(m["canopy"] + (math.cos(idx) * 0.3), 2)))
            db.add(TreeCanopy(
                canopy_id=f"tc-{w_id}-{idx}",
                ward_id=w_id,
                capture_date=date,
                canopy_cover_percentage=canopy_val,
                canopy_area_sq_km=round((canopy_val / 100.0) * props["areaSqKm"], 3),
                data_source="LANDSAT_NDVI",
                created_at=f"{date}T02:15:00Z",
            ))

    for iv in INITIAL_INTERVENTIONS:
        db.add(Intervention(**iv))

    for al in INITIAL_ALERTS:
        db.add(Alert(**al))

    db.add(SystemMeta(key="last_ingestion_at", value="2026-07-30T02:15:00Z"))
    db.commit()

