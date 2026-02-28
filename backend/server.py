from fastapi import FastAPI, APIRouter, HTTPException, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import random

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# ==================== MOCK DATA ====================
PATIENT_NAMES = [
    "John Smith", "Maria Garcia", "Robert Johnson", "Sarah Williams", "Michael Brown",
    "Emily Davis", "James Wilson", "Jennifer Martinez", "David Anderson", "Lisa Taylor",
    "UNKNOWN", "MEMBER", "Patricia Thomas", "Christopher Lee", "Amanda Harris"
]

INSURANCE_PAYERS = [
    "Aetna", "BCBS", "Medicare", "Medicaid", "UnitedHealthcare",
    "Cigna", "Humana", "Kaiser Permanente", "Anthem", "Molina Healthcare"
]

DENIAL_REASONS = [
    {"code": "CO-4", "description": "The procedure code is inconsistent with the modifier used"},
    {"code": "CO-16", "description": "Claim/service lacks information needed for adjudication"},
    {"code": "CO-18", "description": "Duplicate claim/service"},
    {"code": "CO-22", "description": "This care may be covered by another payer"},
    {"code": "CO-29", "description": "The time limit for filing has expired"},
    {"code": "CO-45", "description": "Charge exceeds fee schedule/maximum allowable"},
    {"code": "CO-50", "description": "These are non-covered services"},
    {"code": "CO-97", "description": "The benefit for this service is included in payment for another service"},
    {"code": "PR-1", "description": "Deductible amount"},
    {"code": "PR-2", "description": "Coinsurance amount"},
    {"code": "PR-3", "description": "Co-payment amount"},
    {"code": "OA-23", "description": "The impact of prior payer(s) adjudication including payments"}
]

LIFECYCLE_STATUSES = [
    "INITIAL_DENIAL", "REBILL_DENIED", "DENIED_REBILLED", "REBILL_PAID",
    "APPEALING", "RESOLVED", "MULTIPLE_DENIALS", "WRITTEN_OFF", "DUPLICATE", "FOLLOWING_UP"
]

PROVIDERS = [
    "Dr. Amanda Chen", "Dr. Robert Martinez", "Dr. Sarah Thompson",
    "Dr. Michael Lee", "Dr. Jennifer Adams", "Family Care Clinic",
    "Metro Health Center", "Primary Care Associates"
]

SERVICE_CODES = [
    "99213", "99214", "99215", "99203", "99204", "99205",
    "99211", "99212", "36415", "80053", "71046", "73030"
]


def generate_mock_denials(count: int = 50) -> List[Dict[str, Any]]:
    denials = []
    base_date = datetime.now(timezone.utc)
    
    for i in range(count):
        days_ago = random.randint(0, 120)
        denial_date = base_date - timedelta(days=days_ago)
        service_date = denial_date - timedelta(days=random.randint(30, 90))
        
        patient_name = random.choice(PATIENT_NAMES)
        billed_amount = round(random.uniform(150, 5000), 2)
        status = random.choice(LIFECYCLE_STATUSES)
        
        # Calculate recovered amount based on status
        recovered_amount = 0
        if status in ["REBILL_PAID", "RESOLVED"]:
            recovered_amount = billed_amount
        elif status == "DENIED_REBILLED":
            recovered_amount = round(billed_amount * random.uniform(0.3, 0.8), 2)
        
        denial_reason = random.choice(DENIAL_REASONS)
        
        denial = {
            "id": str(uuid.uuid4()),
            "patient_name": patient_name,
            "member_id": f"MEM{random.randint(100000, 999999)}",
            "claim_number": f"CLM{random.randint(100000000, 999999999)}",
            "service_date": service_date.isoformat(),
            "denial_date": denial_date.isoformat(),
            "billed_amount": billed_amount,
            "denied_amount": billed_amount,
            "recovered_amount": recovered_amount,
            "outstanding_amount": billed_amount - recovered_amount,
            "status": status,
            "denial_reason_code": denial_reason["code"],
            "denial_reason": denial_reason["description"],
            "payer": random.choice(INSURANCE_PAYERS),
            "provider": random.choice(PROVIDERS),
            "npi": f"{random.randint(1000000000, 9999999999)}",
            "service_code": random.choice(SERVICE_CODES),
            "units": random.randint(1, 5),
            "follow_up_initiated": random.choice([True, False]),
            "follow_up_notes": "",
            "notes": [],
            "is_urgent": days_ago > 75,
            "is_rebillable": status not in ["WRITTEN_OFF", "DUPLICATE", "RESOLVED", "REBILL_PAID"],
            "remittance_id": f"REM{random.randint(10000, 99999)}",
            "remittance_date": (denial_date - timedelta(days=random.randint(1, 14))).isoformat(),
            "lifecycle": generate_lifecycle(status, denial_date),
            "created_at": denial_date.isoformat(),
            "updated_at": base_date.isoformat()
        }
        denials.append(denial)
    
    return denials


def generate_lifecycle(status: str, denial_date: datetime) -> List[Dict[str, Any]]:
    lifecycle = [
        {
            "stage": "Initial Denial",
            "date": denial_date.isoformat(),
            "status": "completed",
            "remittance_id": f"REM{random.randint(10000, 99999)}"
        }
    ]
    
    if status in ["DENIED_REBILLED", "REBILL_PAID", "REBILL_DENIED", "MULTIPLE_DENIALS"]:
        lifecycle.append({
            "stage": "Rebilled",
            "date": (denial_date + timedelta(days=random.randint(5, 15))).isoformat(),
            "status": "completed",
            "remittance_id": f"REM{random.randint(10000, 99999)}"
        })
    
    if status == "REBILL_PAID":
        lifecycle.append({
            "stage": "Rebill Paid",
            "date": (denial_date + timedelta(days=random.randint(20, 45))).isoformat(),
            "status": "completed",
            "remittance_id": f"REM{random.randint(10000, 99999)}"
        })
    elif status == "REBILL_DENIED":
        lifecycle.append({
            "stage": "Rebill Denied",
            "date": (denial_date + timedelta(days=random.randint(20, 45))).isoformat(),
            "status": "completed",
            "remittance_id": f"REM{random.randint(10000, 99999)}"
        })
    
    if status == "APPEALING":
        lifecycle.append({
            "stage": "Appealing",
            "date": (denial_date + timedelta(days=random.randint(10, 30))).isoformat(),
            "status": "active",
            "remittance_id": None
        })
    
    return lifecycle


# Generate mock data on startup
MOCK_DENIALS = generate_mock_denials(80)
ASYNC_UPDATE_STATUS = {"status": "idle", "progress": 0, "message": ""}


def generate_mock_remittances() -> List[Dict[str, Any]]:
    remittances = []
    unique_remittances = set()
    
    for denial in MOCK_DENIALS:
        rem_id = denial["remittance_id"]
        if rem_id not in unique_remittances:
            unique_remittances.add(rem_id)
            remittances.append({
                "id": rem_id,
                "payment_number": f"PAY{random.randint(100000, 999999)}",
                "payment_date": denial["remittance_date"],
                "total_paid": round(random.uniform(1000, 50000), 2),
                "denied_amount": round(random.uniform(500, 10000), 2),
                "payer": denial["payer"]
            })
    
    return remittances


MOCK_REMITTANCES = generate_mock_remittances()


# ==================== MODELS ====================
class StatusCheck(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class StatusCheckCreate(BaseModel):
    client_name: str


class StatusUpdate(BaseModel):
    status: str


class NoteCreate(BaseModel):
    note: str


class FollowUpUpdate(BaseModel):
    followUpInitiated: bool
    followUpNotes: Optional[str] = ""


class PatientNameUpdate(BaseModel):
    patient_name: str


# ==================== ROUTES ====================

@api_router.get("/")
async def root():
    return {"message": "Hello World"}


@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_dict = input.model_dump()
    status_obj = StatusCheck(**status_dict)
    doc = status_obj.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    _ = await db.status_checks.insert_one(doc)
    return status_obj


@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    status_checks = await db.status_checks.find({}, {"_id": 0}).to_list(1000)
    for check in status_checks:
        if isinstance(check['timestamp'], str):
            check['timestamp'] = datetime.fromisoformat(check['timestamp'])
    return status_checks


# ==================== DENIAL MANAGEMENT ROUTES ====================

@api_router.get("/denial-cases/all")
async def get_all_denial_cases(includeResolved: bool = Query(default=True)):
    denials = MOCK_DENIALS
    if not includeResolved:
        denials = [d for d in denials if d["status"] not in ["RESOLVED", "REBILL_PAID", "WRITTEN_OFF"]]
    return denials


@api_router.put("/denial-cases/{denial_id}/status")
async def update_denial_status(denial_id: str, update: StatusUpdate):
    for denial in MOCK_DENIALS:
        if denial["id"] == denial_id:
            denial["status"] = update.status
            denial["updated_at"] = datetime.now(timezone.utc).isoformat()
            return {"success": True, "denial": denial}
    raise HTTPException(status_code=404, detail="Denial case not found")


@api_router.post("/denial-cases/{denial_id}/notes")
async def add_denial_note(denial_id: str, note_data: NoteCreate):
    for denial in MOCK_DENIALS:
        if denial["id"] == denial_id:
            new_note = {
                "id": str(uuid.uuid4()),
                "text": note_data.note,
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            denial["notes"].append(new_note)
            return {"success": True, "note": new_note}
    raise HTTPException(status_code=404, detail="Denial case not found")


@api_router.get("/fast-denials/all")
async def get_fast_denials():
    # Return unique patient names
    patient_names = list(set(d["patient_name"] for d in MOCK_DENIALS))
    return {"patient_names": patient_names}


@api_router.get("/fast-denials/stats")
async def get_fast_denial_stats():
    total_denials = len(MOCK_DENIALS)
    total_at_risk = sum(d["outstanding_amount"] for d in MOCK_DENIALS)
    total_recovered = sum(d["recovered_amount"] for d in MOCK_DENIALS)
    urgent_count = sum(1 for d in MOCK_DENIALS if d["is_urgent"])
    rebillable_count = sum(1 for d in MOCK_DENIALS if d["is_rebillable"])
    
    in_appeal = [d for d in MOCK_DENIALS if d["status"] == "APPEALING"]
    following_up = [d for d in MOCK_DENIALS if d["follow_up_initiated"]]
    
    return {
        "total_denials": total_denials,
        "total_at_risk": round(total_at_risk, 2),
        "total_recovered": round(total_recovered, 2),
        "urgent_count": urgent_count,
        "rebillable_count": rebillable_count,
        "in_appeal": {
            "count": len(in_appeal),
            "amount": round(sum(d["outstanding_amount"] for d in in_appeal), 2)
        },
        "following_up": {
            "count": len(following_up),
            "amount": round(sum(d["outstanding_amount"] for d in following_up), 2)
        }
    }


@api_router.put("/fast-denials/{denial_id}/follow-up")
async def update_follow_up(denial_id: str, update: FollowUpUpdate):
    for denial in MOCK_DENIALS:
        if denial["id"] == denial_id:
            denial["follow_up_initiated"] = update.followUpInitiated
            denial["follow_up_notes"] = update.followUpNotes
            denial["updated_at"] = datetime.now(timezone.utc).isoformat()
            return {"success": True, "denial": denial}
    raise HTTPException(status_code=404, detail="Denial case not found")


@api_router.put("/fast-denials/{denial_id}/patient-name")
async def update_patient_name(denial_id: str, update: PatientNameUpdate):
    for denial in MOCK_DENIALS:
        if denial["id"] == denial_id:
            denial["patient_name"] = update.patient_name
            denial["updated_at"] = datetime.now(timezone.utc).isoformat()
            return {"success": True, "denial": denial}
    raise HTTPException(status_code=404, detail="Denial case not found")


@api_router.put("/fast-denials/{denial_id}/status")
async def update_fast_denial_status(denial_id: str, update: StatusUpdate):
    for denial in MOCK_DENIALS:
        if denial["id"] == denial_id:
            denial["status"] = update.status
            denial["updated_at"] = datetime.now(timezone.utc).isoformat()
            return {"success": True, "denial": denial}
    raise HTTPException(status_code=404, detail="Denial case not found")


@api_router.get("/financial-metrics/latest")
async def get_financial_metrics():
    total_billed = sum(d["billed_amount"] for d in MOCK_DENIALS)
    total_collected = sum(d["recovered_amount"] for d in MOCK_DENIALS)
    total_outstanding = sum(d["outstanding_amount"] for d in MOCK_DENIALS)
    
    active_denials = [d for d in MOCK_DENIALS if d["status"] not in ["RESOLVED", "REBILL_PAID", "WRITTEN_OFF"]]
    recovered_denials = [d for d in MOCK_DENIALS if d["status"] in ["RESOLVED", "REBILL_PAID"]]
    written_off = [d for d in MOCK_DENIALS if d["status"] == "WRITTEN_OFF"]
    in_appeal = [d for d in MOCK_DENIALS if d["status"] == "APPEALING"]
    following_up = [d for d in MOCK_DENIALS if d["follow_up_initiated"]]
    
    denial_rate = len(MOCK_DENIALS) / max(len(MOCK_DENIALS) * 5, 1) * 100
    recovery_rate = len(recovered_denials) / max(len(MOCK_DENIALS), 1) * 100
    collection_rate = total_collected / max(total_billed, 1) * 100
    
    return {
        "claims": {
            "submitted": len(MOCK_DENIALS) * 5,
            "collected": round(total_collected, 2),
            "outstanding": round(total_outstanding, 2)
        },
        "denials": {
            "active": {
                "count": len(active_denials),
                "amount": round(sum(d["outstanding_amount"] for d in active_denials), 2)
            },
            "recovered": {
                "count": len(recovered_denials),
                "amount": round(sum(d["recovered_amount"] for d in recovered_denials), 2)
            },
            "written_off": {
                "count": len(written_off),
                "amount": round(sum(d["billed_amount"] for d in written_off), 2)
            },
            "in_appeal": {
                "count": len(in_appeal),
                "amount": round(sum(d["outstanding_amount"] for d in in_appeal), 2)
            },
            "following_up": {
                "count": len(following_up),
                "amount": round(sum(d["outstanding_amount"] for d in following_up), 2)
            }
        },
        "performance": {
            "denial_rate": round(denial_rate, 1),
            "recovery_rate": round(recovery_rate, 1),
            "collection_rate": round(collection_rate, 1),
            "avg_days_to_resolution": random.randint(25, 45)
        }
    }


@api_router.get("/financial-metrics/remittances")
async def get_remittance_metrics():
    return MOCK_REMITTANCES


@api_router.post("/async-status-update/trigger")
async def trigger_async_update():
    global ASYNC_UPDATE_STATUS
    ASYNC_UPDATE_STATUS = {"status": "in_progress", "progress": 0, "message": "Starting sync..."}
    return {"success": True, "message": "Async update triggered"}


@api_router.get("/async-status-update/status")
async def get_async_update_status():
    global ASYNC_UPDATE_STATUS
    if ASYNC_UPDATE_STATUS["status"] == "in_progress":
        ASYNC_UPDATE_STATUS["progress"] = min(ASYNC_UPDATE_STATUS["progress"] + 25, 100)
        if ASYNC_UPDATE_STATUS["progress"] >= 100:
            ASYNC_UPDATE_STATUS["status"] = "completed"
            ASYNC_UPDATE_STATUS["message"] = "Sync completed successfully"
    return ASYNC_UPDATE_STATUS


@api_router.get("/payments/view/all")
async def get_all_payments():
    return MOCK_REMITTANCES


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
