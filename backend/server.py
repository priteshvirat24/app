from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import io
import csv

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_DAYS = 30

class UserCreate(BaseModel):
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    created_at: str

class TokenResponse(BaseModel):
    token: str
    user: User

class AthleteCreate(BaseModel):
    name: str
    group: Optional[str] = None

class Athlete(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    group: Optional[str] = None
    user_id: str
    created_at: str

class KPICreate(BaseModel):
    name: str
    unit: str
    frequency: str = "weekly"

class KPI(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    unit: str
    frequency: str
    user_id: str
    created_at: str

class EntryCreate(BaseModel):
    athlete_id: str
    kpi_id: str
    value: str
    date: Optional[str] = None

class Entry(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    athlete_id: str
    kpi_id: str
    value: str
    date: str
    user_id: str
    created_at: str

class DashboardStats(BaseModel):
    total_athletes: int
    total_kpis: int
    total_entries: int
    entries_this_week: int
    missing_data_count: int

def create_token(user_id: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(days=ACCESS_TOKEN_EXPIRE_DAYS)
    payload = {"sub": user_id, "exp": expire}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> str:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        return user_id
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    hashed_password = pwd_context.hash(user_data.password)
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "password_hash": hashed_password,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    
    token = create_token(user_id)
    user = User(id=user_id, email=user_data.email, created_at=user_doc["created_at"])
    return TokenResponse(token=token, user=user)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(user_data: UserLogin):
    user_doc = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if not user_doc or not pwd_context.verify(user_data.password, user_doc["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    token = create_token(user_doc["id"])
    user = User(id=user_doc["id"], email=user_doc["email"], created_at=user_doc["created_at"])
    return TokenResponse(token=token, user=user)

@api_router.get("/athletes", response_model=List[Athlete])
async def get_athletes(user_id: str = Depends(get_current_user)):
    athletes = await db.athletes.find({"user_id": user_id}, {"_id": 0}).to_list(1000)
    return athletes

@api_router.post("/athletes", response_model=Athlete)
async def create_athlete(athlete_data: AthleteCreate, user_id: str = Depends(get_current_user)):
    athlete_id = str(uuid.uuid4())
    athlete_doc = {
        "id": athlete_id,
        "name": athlete_data.name,
        "group": athlete_data.group,
        "user_id": user_id,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.athletes.insert_one(athlete_doc)
    return Athlete(**athlete_doc)

@api_router.put("/athletes/{athlete_id}", response_model=Athlete)
async def update_athlete(athlete_id: str, athlete_data: AthleteCreate, user_id: str = Depends(get_current_user)):
    result = await db.athletes.find_one_and_update(
        {"id": athlete_id, "user_id": user_id},
        {"$set": {"name": athlete_data.name, "group": athlete_data.group}},
        return_document=True,
        projection={"_id": 0}
    )
    if not result:
        raise HTTPException(status_code=404, detail="Athlete not found")
    return Athlete(**result)

@api_router.delete("/athletes/{athlete_id}")
async def delete_athlete(athlete_id: str, user_id: str = Depends(get_current_user)):
    result = await db.athletes.delete_one({"id": athlete_id, "user_id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Athlete not found")
    await db.entries.delete_many({"athlete_id": athlete_id, "user_id": user_id})
    return {"message": "Athlete deleted"}

@api_router.get("/kpis", response_model=List[KPI])
async def get_kpis(user_id: str = Depends(get_current_user)):
    kpis = await db.kpis.find({"user_id": user_id}, {"_id": 0}).to_list(1000)
    return kpis

@api_router.post("/kpis", response_model=KPI)
async def create_kpi(kpi_data: KPICreate, user_id: str = Depends(get_current_user)):
    kpi_id = str(uuid.uuid4())
    kpi_doc = {
        "id": kpi_id,
        "name": kpi_data.name,
        "unit": kpi_data.unit,
        "frequency": kpi_data.frequency,
        "user_id": user_id,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.kpis.insert_one(kpi_doc)
    return KPI(**kpi_doc)

@api_router.put("/kpis/{kpi_id}", response_model=KPI)
async def update_kpi(kpi_id: str, kpi_data: KPICreate, user_id: str = Depends(get_current_user)):
    result = await db.kpis.find_one_and_update(
        {"id": kpi_id, "user_id": user_id},
        {"$set": {"name": kpi_data.name, "unit": kpi_data.unit, "frequency": kpi_data.frequency}},
        return_document=True,
        projection={"_id": 0}
    )
    if not result:
        raise HTTPException(status_code=404, detail="KPI not found")
    return KPI(**result)

@api_router.delete("/kpis/{kpi_id}")
async def delete_kpi(kpi_id: str, user_id: str = Depends(get_current_user)):
    result = await db.kpis.delete_one({"id": kpi_id, "user_id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="KPI not found")
    await db.entries.delete_many({"kpi_id": kpi_id, "user_id": user_id})
    return {"message": "KPI deleted"}

@api_router.post("/entries", response_model=Entry)
async def create_entry(entry_data: EntryCreate, user_id: str = Depends(get_current_user)):
    athlete = await db.athletes.find_one({"id": entry_data.athlete_id, "user_id": user_id}, {"_id": 0})
    if not athlete:
        raise HTTPException(status_code=404, detail="Athlete not found")
    
    kpi = await db.kpis.find_one({"id": entry_data.kpi_id, "user_id": user_id}, {"_id": 0})
    if not kpi:
        raise HTTPException(status_code=404, detail="KPI not found")
    
    entry_id = str(uuid.uuid4())
    entry_date = entry_data.date or datetime.now(timezone.utc).date().isoformat()
    entry_doc = {
        "id": entry_id,
        "athlete_id": entry_data.athlete_id,
        "kpi_id": entry_data.kpi_id,
        "value": entry_data.value,
        "date": entry_date,
        "user_id": user_id,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.entries.insert_one(entry_doc)
    return Entry(**entry_doc)

@api_router.get("/entries", response_model=List[Entry])
async def get_entries(date: Optional[str] = None, user_id: str = Depends(get_current_user)):
    query = {"user_id": user_id}
    if date:
        query["date"] = date
    entries = await db.entries.find(query, {"_id": 0}).to_list(10000)
    return entries

@api_router.get("/entries/weekly-summary")
async def get_weekly_summary(week_start: Optional[str] = None, user_id: str = Depends(get_current_user)):
    if not week_start:
        today = datetime.now(timezone.utc).date()
        week_start_date = today - timedelta(days=today.weekday())
        week_start = week_start_date.isoformat()
    
    week_start_dt = datetime.fromisoformat(week_start).date()
    week_end = (week_start_dt + timedelta(days=6)).isoformat()
    
    athletes = await db.athletes.find({"user_id": user_id}, {"_id": 0}).sort("name", 1).to_list(1000)
    kpis = await db.kpis.find({"user_id": user_id}, {"_id": 0}).sort("name", 1).to_list(1000)
    entries = await db.entries.find({
        "user_id": user_id,
        "date": {"$gte": week_start, "$lte": week_end}
    }, {"_id": 0}).to_list(10000)
    
    entry_map = {}
    for entry in entries:
        key = f"{entry['athlete_id']}_{entry['kpi_id']}"
        entry_map[key] = entry['value']
    
    summary = []
    for athlete in athletes:
        row = {
            "athlete_id": athlete["id"],
            "athlete_name": athlete["name"],
            "athlete_group": athlete.get("group"),
            "kpis": {}
        }
        for kpi in kpis:
            key = f"{athlete['id']}_{kpi['id']}"
            row["kpis"][kpi["id"]] = {
                "kpi_name": kpi["name"],
                "kpi_unit": kpi["unit"],
                "value": entry_map.get(key)
            }
        summary.append(row)
    
    return {
        "week_start": week_start,
        "week_end": week_end,
        "kpis": kpis,
        "summary": summary
    }

@api_router.get("/entries/export")
async def export_entries(week_start: Optional[str] = None, user_id: str = Depends(get_current_user)):
    summary_data = await get_weekly_summary(week_start, user_id)
    
    output = io.StringIO()
    writer = csv.writer(output)
    
    headers = ["Athlete", "Group"]
    for kpi in summary_data["kpis"]:
        headers.append(f"{kpi['name']} ({kpi['unit']})")
    writer.writerow(headers)
    
    for row in summary_data["summary"]:
        csv_row = [row["athlete_name"], row.get("athlete_group", "")]
        for kpi in summary_data["kpis"]:
            kpi_data = row["kpis"].get(kpi["id"], {})
            csv_row.append(kpi_data.get("value", ""))
        writer.writerow(csv_row)
    
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=kpi_data_{summary_data['week_start']}.csv"}
    )

@api_router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats(user_id: str = Depends(get_current_user)):
    total_athletes = await db.athletes.count_documents({"user_id": user_id})
    total_kpis = await db.kpis.count_documents({"user_id": user_id})
    total_entries = await db.entries.count_documents({"user_id": user_id})
    
    today = datetime.now(timezone.utc).date()
    week_start = (today - timedelta(days=today.weekday())).isoformat()
    week_end = (today + timedelta(days=6 - today.weekday())).isoformat()
    
    entries_this_week = await db.entries.count_documents({
        "user_id": user_id,
        "date": {"$gte": week_start, "$lte": week_end}
    })
    
    expected_entries = total_athletes * total_kpis
    missing_data_count = max(0, expected_entries - entries_this_week)
    
    return DashboardStats(
        total_athletes=total_athletes,
        total_kpis=total_kpis,
        total_entries=total_entries,
        entries_this_week=entries_this_week,
        missing_data_count=missing_data_count
    )

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()