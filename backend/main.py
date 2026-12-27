import base64
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
import time
from typing import Optional
from fastapi import FastAPI, Depends, HTTPException, Query, Header, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from sqlalchemy import inspect, text
from sqlalchemy.orm import Session

from .auth_utils import hash_password, verify_password, create_access_token, decode_access_token
from .database import Base, engine, SessionLocal, get_db
from .models import User, Ward, HeatReading, TreeCanopy, Intervention, Alert, SystemMeta
from .seed import seed_database, INITIAL_USERS
from .gee_processor import compute_all_wards_lst_ndvi

UPLOAD_DIR = Path(__file__).resolve().parent / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


def _ensure_schema_migrations():
    """Add new columns to existing tables (PostgreSQL or SQLite) if created before this version."""
    inspector = inspect(engine)
    if "users" in inspector.get_table_names():
        cols = [c["name"] for c in inspector.get_columns("users")]
        if "password_hash" not in cols:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE users ADD COLUMN password_hash VARCHAR(256)"))


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    _ensure_schema_migrations()
    db = SessionLocal()
    try:
        seed_database(db)
        # Backfill/upgrade seeded accounts that have NULL or legacy default password123 hash
        role_pw_map = {u["email"]: u["password"] for u in INITIAL_USERS}
        seeded_users = db.query(User).filter(User.email.in_(list(role_pw_map.keys()))).all()
        updated = False
        for u in seeded_users:
            pw = role_pw_map.get(u.email)
            if pw and (u.password_hash is None or verify_password("password123", u.password_hash)):
                u.password_hash = hash_password(pw)
                updated = True
        if updated:
            db.commit()
        # Clean up any mojibake degree symbols in existing alerts
        bad_alerts = db.query(Alert).filter(Alert.message.contains("Â°C")).all()
        if bad_alerts:
            for a in bad_alerts:
                a.message = a.message.replace("Â°C", "°C")
            db.commit()
    finally:
        db.close()
    yield


app = FastAPI(
    title="CoolSpot Vizag API",
    description="Urban Heat Island Mapping & Cool Spot Identification Backend (FastAPI + PostGIS/SQLite + Google Earth Engine)",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")


# --- SERIALIZERS (camelCase matching frontend ApiClient) ---
def serialize_user(u: User) -> dict:
    return {
        "userId": u.user_id,
        "fullName": u.full_name,
        "email": u.email,
        "role": u.role,
        "wardId": u.ward_id,
    }


def serialize_ward(w: Ward, include_geo: bool = True) -> dict:
    data = {
        "wardId": w.ward_id,
        "wardName": w.ward_name,
        "wardNumber": w.ward_number,
        "population": w.population,
        "areaSqKm": w.area_sq_km,
        "latestMeanLstCelsius": w.latest_mean_lst_celsius,
        "latestCanopyCoverPercentage": w.latest_canopy_cover_percentage,
        "airTemperature": w.air_temperature,
        "feelsLike": w.feels_like,
        "aqi": w.aqi,
        "aqiLabel": w.aqi_label,
        "humidity": w.humidity,
        "windSpeed": w.wind_speed,
        "zoneType": w.zone_type,
    }
    if include_geo:
        data["boundaryGeojson"] = w.boundary_geojson
    return data


def serialize_intervention(i: Intervention) -> dict:
    return {
        "interventionId": i.intervention_id,
        "wardId": i.ward_id,
        "interventionType": i.intervention_type,
        "status": i.status,
        "plannedUnits": i.planned_units,
        "completedUnits": i.completed_units,
        "budgetAllocatedInr": i.budget_allocated_inr,
        "startDate": i.start_date,
        "targetCompletionDate": i.target_completion_date,
        "actualCompletionDate": i.actual_completion_date,
        "completionPhotoUrl": i.completion_photo_url,
        "createdBy": i.created_by,
    }


def serialize_alert(a: Alert) -> dict:
    return {
        "alertId": a.alert_id,
        "wardId": a.ward_id,
        "alertType": a.alert_type,
        "severity": a.severity,
        "message": a.message,
        "status": a.status,
        "triggeredAt": a.triggered_at,
        "acknowledgedBy": a.acknowledged_by,
        "acknowledgedAt": a.acknowledged_at,
        "resolvedAt": a.resolved_at,
    }


# --- REQUEST SCHEMAS ---
class LoginRequest(BaseModel):
    email: str
    password: str


class RegisterRequest(BaseModel):
    fullName: str
    email: str
    role: str = "FIELD_OFFICER"
    wardId: Optional[str] = None
    password: str


class UploadPayload(BaseModel):
    filename: str
    contentBase64: str


class InterventionCreate(BaseModel):
    wardId: str
    interventionType: str
    plannedUnits: int
    budgetAllocatedInr: float
    startDate: str
    targetCompletionDate: str
    createdBy: Optional[str] = "u-502"


class InterventionUpdate(BaseModel):
    status: Optional[str] = None
    completedUnits: Optional[int] = None
    completionPhotoUrl: Optional[str] = None


class AlertAction(BaseModel):
    userId: Optional[str] = "u-501"


class ThresholdSettings(BaseModel):
    criticalThreshold: float = 41.5
    canopyFloor: float = 15.0


# --- ROUTES ---
@app.get("/api/health")
def health():
    return {"status": "ok", "service": "CoolSpot Vizag FastAPI"}


@app.post("/api/auth/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email.ilike(payload.email)).first()
    if not user or not verify_password(payload.password or "", user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    token = create_access_token(user.user_id, user.role, user.email)
    return {"user": serialize_user(user), "token": token}


@app.get("/api/auth/me")
def get_me(authorization: Optional[str] = Header(None), db: Session = Depends(get_db)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid authorization header.")
    token = authorization.split(" ", 1)[1].strip()
    claims = decode_access_token(token)
    if not claims or not claims.get("sub"):
        raise HTTPException(status_code=401, detail="Invalid or expired token.")
    user = db.query(User).filter(User.user_id == claims["sub"]).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found.")
    return {"user": serialize_user(user)}


@app.post("/api/auth/register")
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    if not payload.password or len(payload.password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters long.")
    existing = db.query(User).filter(User.email.ilike(payload.email)).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email is already registered.")
    user = User(
        user_id=f"u-{str(int(time.time() * 1000))[-4:]}",
        full_name=payload.fullName,
        email=payload.email,
        role=payload.role,
        ward_id=payload.wardId,
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"user": serialize_user(user)}


@app.post("/api/uploads")
def upload_file(payload: UploadPayload, request: Request):
    raw_b64 = payload.contentBase64
    if "," in raw_b64 and raw_b64.startswith("data:"):
        raw_b64 = raw_b64.split(",", 1)[1]
    try:
        file_bytes = base64.b64decode(raw_b64)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid base64 file content.")
    safe_name = Path(payload.filename).name.replace(" ", "_") or "upload.bin"
    stored_name = f"{int(time.time() * 1000)}_{safe_name}"
    dest = UPLOAD_DIR / stored_name
    dest.write_bytes(file_bytes)
    base_url = str(request.base_url).rstrip("/")
    return {"fileUrl": f"{base_url}/uploads/{stored_name}", "relativeUrl": f"/uploads/{stored_name}"}


@app.get("/api/users")
def get_users(db: Session = Depends(get_db)):
    users = db.query(User).all()
    items = [serialize_user(u) for u in users]
    return {"users": items, "total": len(items)}


def _get_thresholds(db: Session) -> dict:
    crit_meta = db.query(SystemMeta).filter(SystemMeta.key == "critical_lst_threshold").first()
    canopy_meta = db.query(SystemMeta).filter(SystemMeta.key == "min_canopy_floor").first()
    return {
        "criticalThreshold": float(crit_meta.value) if crit_meta else 41.5,
        "canopyFloor": float(canopy_meta.value) if canopy_meta else 15.0,
    }


@app.get("/api/settings/thresholds")
def get_thresholds(db: Session = Depends(get_db)):
    return {"thresholds": _get_thresholds(db)}


@app.put("/api/settings/thresholds")
def update_thresholds(payload: ThresholdSettings, db: Session = Depends(get_db)):
    for key, val in [
        ("critical_lst_threshold", str(payload.criticalThreshold)),
        ("min_canopy_floor", str(payload.canopyFloor)),
    ]:
        meta = db.query(SystemMeta).filter(SystemMeta.key == key).first()
        if meta:
            meta.value = val
        else:
            db.add(SystemMeta(key=key, value=val))
    db.commit()
    return {"thresholds": _get_thresholds(db)}


@app.get("/api/wards")
def get_wards(pilotZoneOnly: bool = True, db: Session = Depends(get_db)):
    q = db.query(Ward)
    if pilotZoneOnly:
        q = q.filter(Ward.is_pilot_zone.is_(True))
    wards = q.all()
    items = [serialize_ward(w, include_geo=True) for w in wards]
    return {"wards": items, "page": 1, "pageSize": len(items), "total": len(items)}


@app.get("/api/wards/top-heat")
def get_top_heat_wards(limit: int = 10, db: Session = Depends(get_db)):
    wards = db.query(Ward).order_by(Ward.latest_mean_lst_celsius.desc()).limit(limit).all()
    items = [serialize_ward(w, include_geo=True) for w in wards]
    return {"wards": items, "page": 1, "pageSize": len(items), "total": len(items)}


@app.get("/api/wards/{ward_id}")
def get_ward_by_id(ward_id: str, db: Session = Depends(get_db)):
    ward = db.query(Ward).filter(Ward.ward_id == ward_id).first()
    if not ward:
        raise HTTPException(status_code=404, detail="Ward not found.")
    return {"ward": serialize_ward(ward, include_geo=False)}


@app.get("/api/wards/{ward_id}/heat-readings")
def get_ward_heat_readings(
    ward_id: str,
    from_date: Optional[str] = Query(None, alias="from"),
    to_date: Optional[str] = Query(None, alias="to"),
    db: Session = Depends(get_db),
):
    ward = db.query(Ward).filter(Ward.ward_id == ward_id).first()
    if not ward:
        raise HTTPException(status_code=404, detail="Ward not found.")
    q = db.query(HeatReading).filter(HeatReading.ward_id == ward_id)
    if from_date:
        q = q.filter(HeatReading.capture_date >= from_date)
    if to_date:
        q = q.filter(HeatReading.capture_date <= to_date)
    readings = q.order_by(HeatReading.capture_date.asc()).all()
    items = [
        {
            "heatReadingId": r.heat_reading_id,
            "wardId": r.ward_id,
            "captureDate": r.capture_date,
            "meanLstCelsius": r.mean_lst_celsius,
            "maxLstCelsius": r.max_lst_celsius,
            "minLstCelsius": r.min_lst_celsius,
            "heatIndexScore": r.heat_index_score,
            "satelliteSource": r.satellite_source,
            "createdAt": r.created_at,
        }
        for r in readings
    ]
    return {"heatReadings": items, "page": 1, "pageSize": len(items), "total": len(items)}


@app.get("/api/wards/{ward_id}/tree-canopy")
def get_ward_tree_canopy(ward_id: str, db: Session = Depends(get_db)):
    ward = db.query(Ward).filter(Ward.ward_id == ward_id).first()
    if not ward:
        raise HTTPException(status_code=404, detail="Ward not found.")
    rows = db.query(TreeCanopy).filter(TreeCanopy.ward_id == ward_id).order_by(TreeCanopy.capture_date.asc()).all()
    items = [
        {
            "canopyId": c.canopy_id,
            "wardId": c.ward_id,
            "captureDate": c.capture_date,
            "canopyCoverPercentage": c.canopy_cover_percentage,
            "canopyAreaSqKm": c.canopy_area_sq_km,
            "dataSource": c.data_source,
            "createdAt": c.created_at,
        }
        for c in rows
    ]
    return {"treeCanopyData": items, "page": 1, "pageSize": len(items), "total": len(items)}


@app.get("/api/dashboard/summary")
def get_dashboard_summary(db: Session = Depends(get_db)):
    wards = db.query(Ward).filter(Ward.is_pilot_zone.is_(True)).all()
    open_alerts = db.query(Alert).filter(Alert.status == "OPEN").count()
    active_interventions = db.query(Intervention).filter(Intervention.status.in_(["IN_PROGRESS", "APPROVED", "PROPOSED"])).count()
    avg_lst = round(sum(w.latest_mean_lst_celsius for w in wards) / len(wards), 1) if wards else 0.0
    meta = db.query(SystemMeta).filter(SystemMeta.key == "last_ingestion_at").first()
    return {
        "summary": {
            "totalWardsMonitored": len(wards),
            "activeAlertsCount": open_alerts,
            "averagePilotZoneLst": avg_lst,
            "activeInterventionsCount": active_interventions,
            "lastIngestionAt": meta.value if meta else datetime.now(timezone.utc).isoformat(),
        }
    }


@app.get("/api/interventions")
def get_interventions(
    wardId: Optional[str] = None,
    status: Optional[str] = None,
    interventionType: Optional[str] = None,
    db: Session = Depends(get_db),
):
    q = db.query(Intervention)
    if wardId:
        q = q.filter(Intervention.ward_id == wardId)
    if status:
        q = q.filter(Intervention.status == status)
    if interventionType:
        q = q.filter(Intervention.intervention_type == interventionType)
    items = [serialize_intervention(i) for i in q.all()]
    return {"interventions": items, "page": 1, "pageSize": len(items), "total": len(items)}


@app.post("/api/interventions")
def create_intervention(payload: InterventionCreate, db: Session = Depends(get_db)):
    record = Intervention(
        intervention_id=f"ci-{str(int(time.time() * 1000))[-4:]}",
        ward_id=payload.wardId,
        intervention_type=payload.interventionType,
        status="PROPOSED",
        planned_units=payload.plannedUnits,
        completed_units=0,
        budget_allocated_inr=payload.budgetAllocatedInr,
        start_date=payload.startDate,
        target_completion_date=payload.targetCompletionDate,
        created_by=payload.createdBy,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return {"intervention": serialize_intervention(record)}


@app.patch("/api/interventions/{intervention_id}")
def update_intervention(intervention_id: str, payload: InterventionUpdate, db: Session = Depends(get_db)):
    record = db.query(Intervention).filter(Intervention.intervention_id == intervention_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Intervention not found.")
    if payload.status:
        record.status = payload.status
    if payload.completedUnits is not None:
        record.completed_units = payload.completedUnits
    if payload.completionPhotoUrl:
        record.completion_photo_url = payload.completionPhotoUrl
    if record.status == "COMPLETED" and not record.actual_completion_date:
        record.actual_completion_date = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    db.commit()
    db.refresh(record)
    return {"intervention": serialize_intervention(record)}


@app.get("/api/alerts")
def get_alerts(
    status: Optional[str] = None,
    severity: Optional[str] = None,
    wardId: Optional[str] = None,
    userRole: Optional[str] = None,
    userWardId: Optional[str] = None,
    db: Session = Depends(get_db),
):
    q = db.query(Alert)
    if userRole == "FIELD_OFFICER" and userWardId:
        q = q.filter(Alert.ward_id == userWardId)
    elif wardId:
        q = q.filter(Alert.ward_id == wardId)
    if status:
        q = q.filter(Alert.status == status)
    if severity:
        q = q.filter(Alert.severity == severity)
    items = [serialize_alert(a) for a in q.all()]
    return {"alerts": items, "page": 1, "pageSize": len(items), "total": len(items)}


@app.patch("/api/alerts/{alert_id}/acknowledge")
def acknowledge_alert(alert_id: str, payload: AlertAction, db: Session = Depends(get_db)):
    alert = db.query(Alert).filter(Alert.alert_id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found.")
    if alert.status == "ACKNOWLEDGED":
        raise HTTPException(status_code=409, detail="Alert has already been acknowledged.")
    if alert.status == "RESOLVED":
        raise HTTPException(status_code=400, detail="Alert is already resolved.")
    alert.status = "ACKNOWLEDGED"
    alert.acknowledged_by = payload.userId
    alert.acknowledged_at = datetime.now(timezone.utc).isoformat()
    db.commit()
    db.refresh(alert)
    return {"alert": serialize_alert(alert)}


@app.patch("/api/alerts/{alert_id}/resolve")
def resolve_alert(alert_id: str, db: Session = Depends(get_db)):
    alert = db.query(Alert).filter(Alert.alert_id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found.")
    if alert.status != "ACKNOWLEDGED":
        raise HTTPException(status_code=400, detail="Alert must be acknowledged before it can be resolved.")
    alert.status = "RESOLVED"
    alert.resolved_at = datetime.now(timezone.utc).isoformat()
    db.commit()
    db.refresh(alert)
    return {"alert": serialize_alert(alert)}


@app.post("/api/satellite/ingest")
def trigger_satellite_ingestion(db: Session = Depends(get_db)):
    now_iso = datetime.now(timezone.utc).isoformat()
    today_date = now_iso.split("T")[0]
    new_alerts_count = 0
    mode_used = "SIMULATED_GEE"
    thresholds = _get_thresholds(db)
    crit_lst = thresholds["criticalThreshold"]
    canopy_floor = thresholds["canopyFloor"]

    wards = db.query(Ward).all()
    batch_results = compute_all_wards_lst_ndvi(wards)
    for idx, ward in enumerate(wards):
        result = batch_results[ward.ward_id]
        new_lst = result["mean_lst"]
        mode_used = result["mode"]
        ward.latest_mean_lst_celsius = new_lst
        if "air_temperature" in result:
            ward.air_temperature = result["air_temperature"]
        if "feels_like" in result:
            ward.feels_like = result["feels_like"]
        if "humidity" in result:
            ward.humidity = result["humidity"]
        if "wind_speed" in result:
            ward.wind_speed = result["wind_speed"]

        db.add(HeatReading(
            heat_reading_id=f"hr-{ward.ward_id}-{int(time.time() * 1000)}-{idx}",
            ward_id=ward.ward_id,
            capture_date=today_date,
            mean_lst_celsius=new_lst,
            max_lst_celsius=round(new_lst + 3.2, 2),
            min_lst_celsius=round(new_lst - 3.8, 2),
            heat_index_score=round(new_lst * 1.05 + 1.2, 2),
            satellite_source="LANDSAT_9",
            created_at=now_iso,
        ))

        if new_lst >= crit_lst:
            existing = db.query(Alert).filter(
                Alert.ward_id == ward.ward_id,
                Alert.alert_type == "HIGH_HEAT_THRESHOLD",
                Alert.status == "OPEN",
            ).first()
            if not existing:
                db.add(Alert(
                    alert_id=f"al-{str(int(time.time() * 1000))[-4:]}-{idx}",
                    ward_id=ward.ward_id,
                    alert_type="HIGH_HEAT_THRESHOLD",
                    severity="CRITICAL" if new_lst >= (crit_lst + 1.5) else "HIGH",
                    message=f"Mean LST surged to {new_lst}°C in {ward.ward_name} (above {crit_lst}°C threshold).",
                    status="OPEN",
                    triggered_at=now_iso,
                ))
                new_alerts_count += 1

        if ward.latest_canopy_cover_percentage < canopy_floor:
            existing_canopy = db.query(Alert).filter(
                Alert.ward_id == ward.ward_id,
                Alert.alert_type == "LOW_CANOPY_COVERAGE",
                Alert.status == "OPEN",
            ).first()
            if not existing_canopy:
                db.add(Alert(
                    alert_id=f"al-can-{str(int(time.time() * 1000))[-4:]}-{idx}",
                    ward_id=ward.ward_id,
                    alert_type="LOW_CANOPY_COVERAGE",
                    severity="MEDIUM",
                    message=f"Tree canopy ({ward.latest_canopy_cover_percentage}%) in {ward.ward_name} is below {canopy_floor}% floor.",
                    status="OPEN",
                    triggered_at=now_iso,
                ))
                new_alerts_count += 1

    meta = db.query(SystemMeta).filter(SystemMeta.key == "last_ingestion_at").first()
    if meta:
        meta.value = now_iso
    else:
        db.add(SystemMeta(key="last_ingestion_at", value=now_iso))

    db.commit()
    return {
        "message": f"Google Earth Engine ({mode_used}) Landsat 8/9 ingestion completed. Updated {len(wards)} wards, generated {new_alerts_count} new heat alerts.",
        "lastIngestionAt": now_iso,
        "mode": mode_used,
    }
