from sqlalchemy import Column, String, Integer, Float, Boolean, Text, ForeignKey, JSON
from .database import Base


class User(Base):
    __tablename__ = "users"

    user_id = Column(String(32), primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(160), unique=True, nullable=False, index=True)
    role = Column(String(32), nullable=False, default="FIELD_OFFICER")
    ward_id = Column(String(32), nullable=True)
    password_hash = Column(String(256), nullable=True)


class Ward(Base):
    __tablename__ = "wards"

    ward_id = Column(String(32), primary_key=True, index=True)
    ward_name = Column(String(160), nullable=False)
    ward_number = Column(Integer, nullable=False)
    population = Column(Integer, nullable=False, default=0)
    area_sq_km = Column(Float, nullable=False, default=1.0)
    is_pilot_zone = Column(Boolean, nullable=False, default=True)
    boundary_geojson = Column(JSON, nullable=False)
    latest_mean_lst_celsius = Column(Float, nullable=False)
    latest_canopy_cover_percentage = Column(Float, nullable=False)
    air_temperature = Column(Float, nullable=True)
    feels_like = Column(Float, nullable=True)
    aqi = Column(Integer, nullable=True)
    aqi_label = Column(String(64), nullable=True)
    humidity = Column(Integer, nullable=True)
    wind_speed = Column(Float, nullable=True)
    zone_type = Column(String(64), nullable=True)


class HeatReading(Base):
    __tablename__ = "heat_readings"

    heat_reading_id = Column(String(64), primary_key=True)
    ward_id = Column(String(32), ForeignKey("wards.ward_id", ondelete="CASCADE"), nullable=False, index=True)
    capture_date = Column(String(32), nullable=False)
    mean_lst_celsius = Column(Float, nullable=False)
    max_lst_celsius = Column(Float, nullable=False)
    min_lst_celsius = Column(Float, nullable=False)
    heat_index_score = Column(Float, nullable=False)
    satellite_source = Column(String(32), nullable=False)
    created_at = Column(String(64), nullable=False)


class TreeCanopy(Base):
    __tablename__ = "tree_canopy_data"

    canopy_id = Column(String(64), primary_key=True)
    ward_id = Column(String(32), ForeignKey("wards.ward_id", ondelete="CASCADE"), nullable=False, index=True)
    capture_date = Column(String(32), nullable=False)
    canopy_cover_percentage = Column(Float, nullable=False)
    canopy_area_sq_km = Column(Float, nullable=False)
    data_source = Column(String(32), nullable=False, default="LANDSAT_NDVI")
    created_at = Column(String(64), nullable=False)


class Intervention(Base):
    __tablename__ = "cooling_interventions"

    intervention_id = Column(String(64), primary_key=True)
    ward_id = Column(String(32), ForeignKey("wards.ward_id", ondelete="CASCADE"), nullable=False, index=True)
    intervention_type = Column(String(64), nullable=False)
    status = Column(String(32), nullable=False, default="PROPOSED")
    planned_units = Column(Integer, nullable=False)
    completed_units = Column(Integer, nullable=False, default=0)
    budget_allocated_inr = Column(Float, nullable=False)
    start_date = Column(String(32), nullable=False)
    target_completion_date = Column(String(32), nullable=False)
    actual_completion_date = Column(String(32), nullable=True)
    completion_photo_url = Column(Text, nullable=True)
    created_by = Column(String(32), nullable=True)


class Alert(Base):
    __tablename__ = "heat_alerts"

    alert_id = Column(String(64), primary_key=True)
    ward_id = Column(String(32), ForeignKey("wards.ward_id", ondelete="CASCADE"), nullable=False, index=True)
    alert_type = Column(String(64), nullable=False)
    severity = Column(String(32), nullable=False)
    message = Column(Text, nullable=False)
    status = Column(String(32), nullable=False, default="OPEN")
    triggered_at = Column(String(64), nullable=False)
    acknowledged_by = Column(String(32), nullable=True)
    acknowledged_at = Column(String(64), nullable=True)
    resolved_at = Column(String(64), nullable=True)


class SystemMeta(Base):
    __tablename__ = "system_meta"

    key = Column(String(64), primary_key=True)
    value = Column(Text, nullable=False)
