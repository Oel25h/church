from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
from bson import ObjectId

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'church-management-secret-key-2024')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Create the main app
app = FastAPI(title="Church Management System API")
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ==================== MODELS ====================

class UserRole:
    ADMIN = "admin"
    FINANCE_ADMIN = "finance_admin"
    DEPARTMENT_HEAD = "department_head"
    GROUP_LEADER = "group_leader"
    USHER = "usher"
    MEMBER = "member"

class MembershipStatus:
    FIRST_TIME_VISITOR = "first_time_visitor"
    REGULAR_VISITOR = "regular_visitor"
    NEW_MEMBER = "new_member"
    ACTIVE_MEMBER = "active_member"
    INACTIVE_MEMBER = "inactive_member"

# Auth Models
class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str = UserRole.MEMBER

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    name: str
    role: str
    member_id: Optional[str] = None
    created_at: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

# Member Models
class MemberBase(BaseModel):
    first_name: str
    last_name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    phone_home: Optional[str] = None
    address: Optional[str] = None
    date_of_birth: Optional[str] = None
    gender: Optional[str] = None
    marital_status: Optional[str] = None
    occupation: Optional[str] = None
    photo_url: Optional[str] = None
    membership_status: str = MembershipStatus.FIRST_TIME_VISITOR
    date_first_visit: Optional[str] = None
    date_joined: Optional[str] = None
    baptism_date: Optional[str] = None
    baptized: bool = False
    how_heard: Optional[str] = None
    family_id: Optional[str] = None
    notes: Optional[str] = None

class MemberCreate(MemberBase):
    pass

class MemberUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    phone_home: Optional[str] = None
    address: Optional[str] = None
    date_of_birth: Optional[str] = None
    gender: Optional[str] = None
    marital_status: Optional[str] = None
    occupation: Optional[str] = None
    photo_url: Optional[str] = None
    membership_status: Optional[str] = None
    date_first_visit: Optional[str] = None
    date_joined: Optional[str] = None
    baptism_date: Optional[str] = None
    baptized: Optional[bool] = None
    how_heard: Optional[str] = None
    family_id: Optional[str] = None
    notes: Optional[str] = None

class MemberResponse(MemberBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    created_at: str
    updated_at: str
    departments: List[Dict[str, Any]] = []
    groups: List[Dict[str, Any]] = []

# Family Models
class FamilyCreate(BaseModel):
    family_name: str

class FamilyResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    family_name: str
    members: List[Dict[str, Any]] = []
    created_at: str

# Department Models
class DepartmentCreate(BaseModel):
    name: str
    description: Optional[str] = None
    head_member_id: Optional[str] = None

class DepartmentUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    head_member_id: Optional[str] = None

class DepartmentResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    description: Optional[str] = None
    head_member_id: Optional[str] = None
    head_member: Optional[Dict[str, Any]] = None
    member_count: int = 0
    created_at: str

class DepartmentMemberAdd(BaseModel):
    member_id: str
    role: str = "member"

# Group Models
class GroupCreate(BaseModel):
    name: str
    description: Optional[str] = None
    category: Optional[str] = None
    meeting_day: Optional[str] = None
    meeting_time: Optional[str] = None
    location: Optional[str] = None
    leader_member_id: Optional[str] = None

class GroupUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    meeting_day: Optional[str] = None
    meeting_time: Optional[str] = None
    location: Optional[str] = None
    leader_member_id: Optional[str] = None

class GroupResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    description: Optional[str] = None
    category: Optional[str] = None
    meeting_day: Optional[str] = None
    meeting_time: Optional[str] = None
    location: Optional[str] = None
    leader_member_id: Optional[str] = None
    leader_member: Optional[Dict[str, Any]] = None
    member_count: int = 0
    created_at: str

class GroupMemberAdd(BaseModel):
    member_id: str

# Service Attendance Models
class ServiceAttendanceCreate(BaseModel):
    service_date: str
    service_type: str
    adult_count: int
    child_count: int
    visitor_count: int
    notes: Optional[str] = None

class ServiceAttendanceResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    service_date: str
    service_type: str
    adult_count: int
    child_count: int
    visitor_count: int
    total_count: int
    notes: Optional[str] = None
    submitted_by: str
    submitted_by_name: Optional[str] = None
    created_at: str

# Department/Group Attendance Models
class AttendanceRecord(BaseModel):
    member_id: str
    present: bool

class DepartmentAttendanceCreate(BaseModel):
    department_id: str
    meeting_date: str
    attendance: List[AttendanceRecord]
    notes: Optional[str] = None

class GroupAttendanceCreate(BaseModel):
    group_id: str
    meeting_date: str
    attendance: List[AttendanceRecord]
    notes: Optional[str] = None

# Contribution Models
class ContributionCreate(BaseModel):
    member_id: Optional[str] = None
    amount: float
    category: str  # tithe, offering, donation, pledge
    fund_designation: Optional[str] = None
    payment_method: str
    contribution_date: str
    notes: Optional[str] = None

class ContributionResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    member_id: Optional[str] = None
    member_name: Optional[str] = None
    amount: float
    category: str
    fund_designation: Optional[str] = None
    payment_method: str
    contribution_date: str
    notes: Optional[str] = None
    recorded_by: str
    created_at: str

# Expense Models
class ExpenseCreate(BaseModel):
    amount: float
    category: str
    vendor: str
    description: str
    expense_date: str
    department_id: Optional[str] = None
    receipt_url: Optional[str] = None
    approved_by: Optional[str] = None

class ExpenseResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    amount: float
    category: str
    vendor: str
    description: str
    expense_date: str
    department_id: Optional[str] = None
    receipt_url: Optional[str] = None
    approved_by: Optional[str] = None
    recorded_by: str
    created_at: str

# Notification Models
class NotificationCreate(BaseModel):
    user_id: str
    type: str
    title: str
    message: str

class NotificationResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    type: str
    title: str
    message: str
    read: bool
    created_at: str

# Settings Models
class ChurchSettings(BaseModel):
    church_name: str = "Grace Community Church"
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    logo_url: Optional[str] = None
    service_times: List[Dict[str, str]] = []
    fiscal_year_start: int = 1

# ==================== HELPERS ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())

def create_token(user_id: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def check_roles(allowed_roles: List[str]):
    async def role_checker(user: dict = Depends(get_current_user)):
        if user["role"] not in allowed_roles:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return user
    return role_checker

def get_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(data: UserCreate):
    existing = await db.users.find_one({"email": data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    now = get_now_iso()
    user_doc = {
        "id": user_id,
        "email": data.email,
        "password": hash_password(data.password),
        "name": data.name,
        "role": data.role,
        "member_id": None,
        "created_at": now
    }
    await db.users.insert_one(user_doc)
    
    token = create_token(user_id, data.role)
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user_id, email=data.email, name=data.name,
            role=data.role, member_id=None, created_at=now
        )
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(data: UserLogin):
    user = await db.users.find_one({"email": data.email}, {"_id": 0})
    if not user or not verify_password(data.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user["id"], user["role"])
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user["id"], email=user["email"], name=user["name"],
            role=user["role"], member_id=user.get("member_id"), created_at=user["created_at"]
        )
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(user: dict = Depends(get_current_user)):
    return UserResponse(
        id=user["id"], email=user["email"], name=user["name"],
        role=user["role"], member_id=user.get("member_id"), created_at=user["created_at"]
    )

# ==================== MEMBER ROUTES ====================

@api_router.get("/members", response_model=List[MemberResponse])
async def get_members(
    search: Optional[str] = None,
    status: Optional[str] = None,
    department_id: Optional[str] = None,
    group_id: Optional[str] = None,
    user: dict = Depends(get_current_user)
):
    query = {}
    if search:
        query["$or"] = [
            {"first_name": {"$regex": search, "$options": "i"}},
            {"last_name": {"$regex": search, "$options": "i"}},
            {"email": {"$regex": search, "$options": "i"}}
        ]
    if status:
        query["membership_status"] = status
    
    members = await db.members.find(query, {"_id": 0}).to_list(500)
    
    # Filter by department or group if specified
    if department_id:
        dept_members = await db.department_members.find({"department_id": department_id}, {"_id": 0}).to_list(500)
        member_ids = {dm["member_id"] for dm in dept_members}
        members = [m for m in members if m["id"] in member_ids]
    
    if group_id:
        grp_members = await db.group_members.find({"group_id": group_id}, {"_id": 0}).to_list(500)
        member_ids = {gm["member_id"] for gm in grp_members}
        members = [m for m in members if m["id"] in member_ids]
    
    # Add departments and groups to each member
    for member in members:
        dept_memberships = await db.department_members.find({"member_id": member["id"]}, {"_id": 0}).to_list(50)
        member["departments"] = []
        for dm in dept_memberships:
            dept = await db.departments.find_one({"id": dm["department_id"]}, {"_id": 0})
            if dept:
                member["departments"].append({"id": dept["id"], "name": dept["name"], "role": dm.get("role", "member")})
        
        grp_memberships = await db.group_members.find({"member_id": member["id"]}, {"_id": 0}).to_list(50)
        member["groups"] = []
        for gm in grp_memberships:
            grp = await db.groups.find_one({"id": gm["group_id"]}, {"_id": 0})
            if grp:
                member["groups"].append({"id": grp["id"], "name": grp["name"]})
    
    return members

@api_router.get("/members/{member_id}", response_model=MemberResponse)
async def get_member(member_id: str, user: dict = Depends(get_current_user)):
    member = await db.members.find_one({"id": member_id}, {"_id": 0})
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    
    # Add departments and groups
    dept_memberships = await db.department_members.find({"member_id": member_id}, {"_id": 0}).to_list(50)
    member["departments"] = []
    for dm in dept_memberships:
        dept = await db.departments.find_one({"id": dm["department_id"]}, {"_id": 0})
        if dept:
            member["departments"].append({"id": dept["id"], "name": dept["name"], "role": dm.get("role", "member")})
    
    grp_memberships = await db.group_members.find({"member_id": member_id}, {"_id": 0}).to_list(50)
    member["groups"] = []
    for gm in grp_memberships:
        grp = await db.groups.find_one({"id": gm["group_id"]}, {"_id": 0})
        if grp:
            member["groups"].append({"id": grp["id"], "name": grp["name"]})
    
    return member

@api_router.post("/members", response_model=MemberResponse)
async def create_member(data: MemberCreate, user: dict = Depends(check_roles([UserRole.ADMIN]))):
    member_id = str(uuid.uuid4())
    now = get_now_iso()
    member_doc = {
        "id": member_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    await db.members.insert_one(member_doc)
    member_doc["departments"] = []
    member_doc["groups"] = []
    return member_doc

@api_router.put("/members/{member_id}", response_model=MemberResponse)
async def update_member(member_id: str, data: MemberUpdate, user: dict = Depends(get_current_user)):
    # Members can update their own profile, admins can update any
    if user["role"] == UserRole.MEMBER and user.get("member_id") != member_id:
        raise HTTPException(status_code=403, detail="Cannot update other members")
    
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    update_data["updated_at"] = get_now_iso()
    
    result = await db.members.update_one({"id": member_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Member not found")
    
    return await get_member(member_id, user)

@api_router.delete("/members/{member_id}")
async def delete_member(member_id: str, user: dict = Depends(check_roles([UserRole.ADMIN]))):
    result = await db.members.delete_one({"id": member_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Member not found")
    
    # Clean up related records
    await db.department_members.delete_many({"member_id": member_id})
    await db.group_members.delete_many({"member_id": member_id})
    
    return {"message": "Member deleted"}

# ==================== FAMILY ROUTES ====================

@api_router.get("/families", response_model=List[FamilyResponse])
async def get_families(user: dict = Depends(get_current_user)):
    families = await db.families.find({}, {"_id": 0}).to_list(200)
    for family in families:
        members = await db.members.find({"family_id": family["id"]}, {"_id": 0, "id": 1, "first_name": 1, "last_name": 1}).to_list(20)
        family["members"] = members
    return families

@api_router.post("/families", response_model=FamilyResponse)
async def create_family(data: FamilyCreate, user: dict = Depends(check_roles([UserRole.ADMIN]))):
    family_id = str(uuid.uuid4())
    now = get_now_iso()
    family_doc = {"id": family_id, "family_name": data.family_name, "created_at": now}
    await db.families.insert_one(family_doc)
    family_doc["members"] = []
    return family_doc

@api_router.post("/families/{family_id}/members/{member_id}")
async def add_member_to_family(family_id: str, member_id: str, user: dict = Depends(check_roles([UserRole.ADMIN]))):
    await db.members.update_one({"id": member_id}, {"$set": {"family_id": family_id, "updated_at": get_now_iso()}})
    return {"message": "Member added to family"}

# ==================== DEPARTMENT ROUTES ====================

@api_router.get("/departments", response_model=List[DepartmentResponse])
async def get_departments(user: dict = Depends(get_current_user)):
    departments = await db.departments.find({}, {"_id": 0}).to_list(100)
    for dept in departments:
        count = await db.department_members.count_documents({"department_id": dept["id"]})
        dept["member_count"] = count
        if dept.get("head_member_id"):
            head = await db.members.find_one({"id": dept["head_member_id"]}, {"_id": 0, "id": 1, "first_name": 1, "last_name": 1, "phone": 1, "email": 1})
            dept["head_member"] = head
        else:
            dept["head_member"] = None
    return departments

@api_router.get("/departments/{dept_id}", response_model=DepartmentResponse)
async def get_department(dept_id: str, user: dict = Depends(get_current_user)):
    dept = await db.departments.find_one({"id": dept_id}, {"_id": 0})
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")
    
    count = await db.department_members.count_documents({"department_id": dept_id})
    dept["member_count"] = count
    if dept.get("head_member_id"):
        head = await db.members.find_one({"id": dept["head_member_id"]}, {"_id": 0, "id": 1, "first_name": 1, "last_name": 1, "phone": 1, "email": 1})
        dept["head_member"] = head
    else:
        dept["head_member"] = None
    return dept

@api_router.post("/departments", response_model=DepartmentResponse)
async def create_department(data: DepartmentCreate, user: dict = Depends(check_roles([UserRole.ADMIN]))):
    dept_id = str(uuid.uuid4())
    now = get_now_iso()
    dept_doc = {"id": dept_id, **data.model_dump(), "created_at": now}
    await db.departments.insert_one(dept_doc)
    dept_doc["member_count"] = 0
    dept_doc["head_member"] = None
    return dept_doc

@api_router.put("/departments/{dept_id}", response_model=DepartmentResponse)
async def update_department(dept_id: str, data: DepartmentUpdate, user: dict = Depends(check_roles([UserRole.ADMIN]))):
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    result = await db.departments.update_one({"id": dept_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Department not found")
    return await get_department(dept_id, user)

@api_router.delete("/departments/{dept_id}")
async def delete_department(dept_id: str, user: dict = Depends(check_roles([UserRole.ADMIN]))):
    result = await db.departments.delete_one({"id": dept_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Department not found")
    await db.department_members.delete_many({"department_id": dept_id})
    return {"message": "Department deleted"}

@api_router.get("/departments/{dept_id}/members")
async def get_department_members(dept_id: str, user: dict = Depends(get_current_user)):
    dept_members = await db.department_members.find({"department_id": dept_id}, {"_id": 0}).to_list(200)
    result = []
    for dm in dept_members:
        member = await db.members.find_one({"id": dm["member_id"]}, {"_id": 0})
        if member:
            member["department_role"] = dm.get("role", "member")
            member["date_joined_department"] = dm.get("date_joined")
            result.append(member)
    return result

@api_router.post("/departments/{dept_id}/members")
async def add_department_member(dept_id: str, data: DepartmentMemberAdd, user: dict = Depends(check_roles([UserRole.ADMIN, UserRole.DEPARTMENT_HEAD]))):
    existing = await db.department_members.find_one({"department_id": dept_id, "member_id": data.member_id})
    if existing:
        raise HTTPException(status_code=400, detail="Member already in department")
    
    doc = {
        "department_id": dept_id,
        "member_id": data.member_id,
        "role": data.role,
        "date_joined": get_now_iso()
    }
    await db.department_members.insert_one(doc)
    return {"message": "Member added to department"}

@api_router.delete("/departments/{dept_id}/members/{member_id}")
async def remove_department_member(dept_id: str, member_id: str, user: dict = Depends(check_roles([UserRole.ADMIN, UserRole.DEPARTMENT_HEAD]))):
    result = await db.department_members.delete_one({"department_id": dept_id, "member_id": member_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Member not in department")
    return {"message": "Member removed from department"}

# ==================== GROUP ROUTES ====================

@api_router.get("/groups", response_model=List[GroupResponse])
async def get_groups(category: Optional[str] = None, user: dict = Depends(get_current_user)):
    query = {}
    if category:
        query["category"] = category
    
    groups = await db.groups.find(query, {"_id": 0}).to_list(100)
    for grp in groups:
        count = await db.group_members.count_documents({"group_id": grp["id"]})
        grp["member_count"] = count
        if grp.get("leader_member_id"):
            leader = await db.members.find_one({"id": grp["leader_member_id"]}, {"_id": 0, "id": 1, "first_name": 1, "last_name": 1, "phone": 1, "email": 1})
            grp["leader_member"] = leader
        else:
            grp["leader_member"] = None
    return groups

@api_router.get("/groups/{group_id}", response_model=GroupResponse)
async def get_group(group_id: str, user: dict = Depends(get_current_user)):
    grp = await db.groups.find_one({"id": group_id}, {"_id": 0})
    if not grp:
        raise HTTPException(status_code=404, detail="Group not found")
    
    count = await db.group_members.count_documents({"group_id": group_id})
    grp["member_count"] = count
    if grp.get("leader_member_id"):
        leader = await db.members.find_one({"id": grp["leader_member_id"]}, {"_id": 0, "id": 1, "first_name": 1, "last_name": 1, "phone": 1, "email": 1})
        grp["leader_member"] = leader
    else:
        grp["leader_member"] = None
    return grp

@api_router.post("/groups", response_model=GroupResponse)
async def create_group(data: GroupCreate, user: dict = Depends(check_roles([UserRole.ADMIN]))):
    group_id = str(uuid.uuid4())
    now = get_now_iso()
    group_doc = {"id": group_id, **data.model_dump(), "created_at": now}
    await db.groups.insert_one(group_doc)
    group_doc["member_count"] = 0
    group_doc["leader_member"] = None
    return group_doc

@api_router.put("/groups/{group_id}", response_model=GroupResponse)
async def update_group(group_id: str, data: GroupUpdate, user: dict = Depends(check_roles([UserRole.ADMIN]))):
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    result = await db.groups.update_one({"id": group_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Group not found")
    return await get_group(group_id, user)

@api_router.delete("/groups/{group_id}")
async def delete_group(group_id: str, user: dict = Depends(check_roles([UserRole.ADMIN]))):
    result = await db.groups.delete_one({"id": group_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Group not found")
    await db.group_members.delete_many({"group_id": group_id})
    return {"message": "Group deleted"}

@api_router.get("/groups/{group_id}/members")
async def get_group_members(group_id: str, user: dict = Depends(get_current_user)):
    grp_members = await db.group_members.find({"group_id": group_id}, {"_id": 0}).to_list(200)
    result = []
    for gm in grp_members:
        member = await db.members.find_one({"id": gm["member_id"]}, {"_id": 0})
        if member:
            member["date_joined_group"] = gm.get("date_joined")
            result.append(member)
    return result

@api_router.post("/groups/{group_id}/members")
async def add_group_member(group_id: str, data: GroupMemberAdd, user: dict = Depends(check_roles([UserRole.ADMIN, UserRole.GROUP_LEADER]))):
    existing = await db.group_members.find_one({"group_id": group_id, "member_id": data.member_id})
    if existing:
        raise HTTPException(status_code=400, detail="Member already in group")
    
    doc = {"group_id": group_id, "member_id": data.member_id, "date_joined": get_now_iso()}
    await db.group_members.insert_one(doc)
    return {"message": "Member added to group"}

@api_router.delete("/groups/{group_id}/members/{member_id}")
async def remove_group_member(group_id: str, member_id: str, user: dict = Depends(check_roles([UserRole.ADMIN, UserRole.GROUP_LEADER]))):
    result = await db.group_members.delete_one({"group_id": group_id, "member_id": member_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Member not in group")
    return {"message": "Member removed from group"}

# ==================== SERVICE ATTENDANCE ROUTES ====================

@api_router.get("/service-attendance", response_model=List[ServiceAttendanceResponse])
async def get_service_attendance(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    user: dict = Depends(get_current_user)
):
    query = {}
    if start_date:
        query["service_date"] = {"$gte": start_date}
    if end_date:
        query.setdefault("service_date", {})["$lte"] = end_date
    
    records = await db.service_attendance.find(query, {"_id": 0}).sort("service_date", -1).to_list(500)
    
    for record in records:
        submitter = await db.users.find_one({"id": record["submitted_by"]}, {"_id": 0, "name": 1})
        record["submitted_by_name"] = submitter["name"] if submitter else "Unknown"
    
    return records

@api_router.post("/service-attendance", response_model=ServiceAttendanceResponse)
async def create_service_attendance(data: ServiceAttendanceCreate, user: dict = Depends(check_roles([UserRole.ADMIN, UserRole.USHER]))):
    record_id = str(uuid.uuid4())
    now = get_now_iso()
    total = data.adult_count + data.child_count + data.visitor_count
    
    record_doc = {
        "id": record_id,
        **data.model_dump(),
        "total_count": total,
        "submitted_by": user["id"],
        "created_at": now
    }
    await db.service_attendance.insert_one(record_doc)
    record_doc["submitted_by_name"] = user["name"]
    return record_doc

# ==================== DEPARTMENT/GROUP ATTENDANCE ====================

@api_router.post("/department-attendance")
async def record_department_attendance(data: DepartmentAttendanceCreate, user: dict = Depends(check_roles([UserRole.ADMIN, UserRole.DEPARTMENT_HEAD]))):
    for record in data.attendance:
        doc = {
            "id": str(uuid.uuid4()),
            "department_id": data.department_id,
            "meeting_date": data.meeting_date,
            "member_id": record.member_id,
            "present": record.present,
            "notes": data.notes,
            "recorded_by": user["id"],
            "created_at": get_now_iso()
        }
        await db.department_attendance.insert_one(doc)
    return {"message": "Attendance recorded"}

@api_router.get("/department-attendance/{dept_id}")
async def get_department_attendance(dept_id: str, user: dict = Depends(get_current_user)):
    records = await db.department_attendance.find({"department_id": dept_id}, {"_id": 0}).sort("meeting_date", -1).to_list(500)
    return records

@api_router.post("/group-attendance")
async def record_group_attendance(data: GroupAttendanceCreate, user: dict = Depends(check_roles([UserRole.ADMIN, UserRole.GROUP_LEADER]))):
    for record in data.attendance:
        doc = {
            "id": str(uuid.uuid4()),
            "group_id": data.group_id,
            "meeting_date": data.meeting_date,
            "member_id": record.member_id,
            "present": record.present,
            "notes": data.notes,
            "recorded_by": user["id"],
            "created_at": get_now_iso()
        }
        await db.group_attendance.insert_one(doc)
    return {"message": "Attendance recorded"}

@api_router.get("/group-attendance/{group_id}")
async def get_group_attendance(group_id: str, user: dict = Depends(get_current_user)):
    records = await db.group_attendance.find({"group_id": group_id}, {"_id": 0}).sort("meeting_date", -1).to_list(500)
    return records

# ==================== CONTRIBUTION ROUTES ====================

@api_router.get("/contributions", response_model=List[ContributionResponse])
async def get_contributions(
    member_id: Optional[str] = None,
    category: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    user: dict = Depends(check_roles([UserRole.ADMIN, UserRole.FINANCE_ADMIN]))
):
    query = {}
    if member_id:
        query["member_id"] = member_id
    if category:
        query["category"] = category
    if start_date:
        query["contribution_date"] = {"$gte": start_date}
    if end_date:
        query.setdefault("contribution_date", {})["$lte"] = end_date
    
    contributions = await db.contributions.find(query, {"_id": 0}).sort("contribution_date", -1).to_list(1000)
    
    for contrib in contributions:
        if contrib.get("member_id"):
            member = await db.members.find_one({"id": contrib["member_id"]}, {"_id": 0, "first_name": 1, "last_name": 1})
            contrib["member_name"] = f"{member['first_name']} {member['last_name']}" if member else "Unknown"
        else:
            contrib["member_name"] = "Anonymous"
    
    return contributions

@api_router.get("/contributions/member/{member_id}", response_model=List[ContributionResponse])
async def get_member_contributions(member_id: str, user: dict = Depends(get_current_user)):
    # Members can see their own, finance/admin can see all
    if user["role"] == UserRole.MEMBER and user.get("member_id") != member_id:
        raise HTTPException(status_code=403, detail="Cannot view other members' contributions")
    
    contributions = await db.contributions.find({"member_id": member_id}, {"_id": 0}).sort("contribution_date", -1).to_list(500)
    member = await db.members.find_one({"id": member_id}, {"_id": 0, "first_name": 1, "last_name": 1})
    member_name = f"{member['first_name']} {member['last_name']}" if member else "Unknown"
    
    for contrib in contributions:
        contrib["member_name"] = member_name
    
    return contributions

@api_router.post("/contributions", response_model=ContributionResponse)
async def create_contribution(data: ContributionCreate, user: dict = Depends(check_roles([UserRole.ADMIN, UserRole.FINANCE_ADMIN]))):
    contrib_id = str(uuid.uuid4())
    now = get_now_iso()
    
    contrib_doc = {
        "id": contrib_id,
        **data.model_dump(),
        "recorded_by": user["id"],
        "created_at": now
    }
    await db.contributions.insert_one(contrib_doc)
    
    if data.member_id:
        member = await db.members.find_one({"id": data.member_id}, {"_id": 0, "first_name": 1, "last_name": 1})
        contrib_doc["member_name"] = f"{member['first_name']} {member['last_name']}" if member else "Unknown"
    else:
        contrib_doc["member_name"] = "Anonymous"
    
    return contrib_doc

@api_router.post("/contributions/batch")
async def create_contributions_batch(contributions: List[ContributionCreate], user: dict = Depends(check_roles([UserRole.ADMIN, UserRole.FINANCE_ADMIN]))):
    now = get_now_iso()
    docs = []
    for data in contributions:
        contrib_id = str(uuid.uuid4())
        doc = {
            "id": contrib_id,
            **data.model_dump(),
            "recorded_by": user["id"],
            "created_at": now
        }
        docs.append(doc)
    
    if docs:
        await db.contributions.insert_many(docs)
    
    return {"message": f"{len(docs)} contributions recorded"}

# ==================== EXPENSE ROUTES ====================

@api_router.get("/expenses", response_model=List[ExpenseResponse])
async def get_expenses(
    category: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    user: dict = Depends(check_roles([UserRole.ADMIN, UserRole.FINANCE_ADMIN]))
):
    query = {}
    if category:
        query["category"] = category
    if start_date:
        query["expense_date"] = {"$gte": start_date}
    if end_date:
        query.setdefault("expense_date", {})["$lte"] = end_date
    
    expenses = await db.expenses.find(query, {"_id": 0}).sort("expense_date", -1).to_list(1000)
    return expenses

@api_router.post("/expenses", response_model=ExpenseResponse)
async def create_expense(data: ExpenseCreate, user: dict = Depends(check_roles([UserRole.ADMIN, UserRole.FINANCE_ADMIN]))):
    expense_id = str(uuid.uuid4())
    now = get_now_iso()
    
    expense_doc = {
        "id": expense_id,
        **data.model_dump(),
        "recorded_by": user["id"],
        "created_at": now
    }
    await db.expenses.insert_one(expense_doc)
    return expense_doc

# ==================== NOTIFICATION ROUTES ====================

@api_router.get("/notifications", response_model=List[NotificationResponse])
async def get_notifications(user: dict = Depends(get_current_user)):
    notifications = await db.notifications.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return notifications

@api_router.put("/notifications/{notif_id}/read")
async def mark_notification_read(notif_id: str, user: dict = Depends(get_current_user)):
    await db.notifications.update_one({"id": notif_id, "user_id": user["id"]}, {"$set": {"read": True}})
    return {"message": "Notification marked as read"}

@api_router.put("/notifications/read-all")
async def mark_all_notifications_read(user: dict = Depends(get_current_user)):
    await db.notifications.update_many({"user_id": user["id"]}, {"$set": {"read": True}})
    return {"message": "All notifications marked as read"}

@api_router.delete("/notifications/{notif_id}")
async def delete_notification(notif_id: str, user: dict = Depends(get_current_user)):
    await db.notifications.delete_one({"id": notif_id, "user_id": user["id"]})
    return {"message": "Notification deleted"}

# ==================== DASHBOARD ROUTES ====================

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(user: dict = Depends(get_current_user)):
    # Total members
    total_members = await db.members.count_documents({})
    active_members = await db.members.count_documents({"membership_status": MembershipStatus.ACTIVE_MEMBER})
    
    # Recent visitors (this month)
    first_of_month = datetime.now(timezone.utc).replace(day=1).strftime("%Y-%m-%d")
    visitors_this_month = await db.members.count_documents({
        "membership_status": {"$in": [MembershipStatus.FIRST_TIME_VISITOR, MembershipStatus.REGULAR_VISITOR]},
        "date_first_visit": {"$gte": first_of_month}
    })
    
    # Last Sunday attendance
    today = datetime.now(timezone.utc)
    days_since_sunday = (today.weekday() + 1) % 7
    last_sunday = (today - timedelta(days=days_since_sunday)).strftime("%Y-%m-%d")
    
    last_sunday_attendance = await db.service_attendance.find({"service_date": last_sunday}, {"_id": 0}).to_list(10)
    total_last_sunday = sum(r.get("total_count", 0) for r in last_sunday_attendance)
    
    # Previous Sunday for comparison
    prev_sunday = (today - timedelta(days=days_since_sunday + 7)).strftime("%Y-%m-%d")
    prev_sunday_attendance = await db.service_attendance.find({"service_date": prev_sunday}, {"_id": 0}).to_list(10)
    total_prev_sunday = sum(r.get("total_count", 0) for r in prev_sunday_attendance)
    
    # Monthly giving
    start_of_month = first_of_month
    end_of_month = (datetime.now(timezone.utc).replace(day=28) + timedelta(days=4)).replace(day=1) - timedelta(days=1)
    end_of_month_str = end_of_month.strftime("%Y-%m-%d")
    
    monthly_contributions = await db.contributions.find({
        "contribution_date": {"$gte": start_of_month, "$lte": end_of_month_str}
    }, {"_id": 0, "amount": 1}).to_list(1000)
    monthly_giving = sum(c["amount"] for c in monthly_contributions)
    
    # Previous month giving for comparison
    first_of_prev_month = (datetime.now(timezone.utc).replace(day=1) - timedelta(days=1)).replace(day=1).strftime("%Y-%m-%d")
    last_of_prev_month = (datetime.now(timezone.utc).replace(day=1) - timedelta(days=1)).strftime("%Y-%m-%d")
    
    prev_month_contributions = await db.contributions.find({
        "contribution_date": {"$gte": first_of_prev_month, "$lte": last_of_prev_month}
    }, {"_id": 0, "amount": 1}).to_list(1000)
    prev_month_giving = sum(c["amount"] for c in prev_month_contributions)
    
    return {
        "total_members": total_members,
        "active_members": active_members,
        "visitors_this_month": visitors_this_month,
        "last_sunday_attendance": total_last_sunday,
        "prev_sunday_attendance": total_prev_sunday,
        "monthly_giving": monthly_giving,
        "prev_month_giving": prev_month_giving
    }

@api_router.get("/dashboard/birthdays")
async def get_upcoming_birthdays(user: dict = Depends(get_current_user)):
    today = datetime.now(timezone.utc)
    members = await db.members.find({"date_of_birth": {"$ne": None}}, {"_id": 0}).to_list(500)
    
    upcoming = []
    for member in members:
        if not member.get("date_of_birth"):
            continue
        try:
            dob = datetime.strptime(member["date_of_birth"], "%Y-%m-%d")
            this_year_bday = dob.replace(year=today.year)
            if this_year_bday < today:
                this_year_bday = dob.replace(year=today.year + 1)
            
            days_until = (this_year_bday - today).days
            if 0 <= days_until <= 7:
                age = today.year - dob.year
                upcoming.append({
                    "id": member["id"],
                    "name": f"{member['first_name']} {member['last_name']}",
                    "date": member["date_of_birth"],
                    "days_until": days_until,
                    "age": age
                })
        except:
            pass
    
    upcoming.sort(key=lambda x: x["days_until"])
    return upcoming

@api_router.get("/dashboard/attendance-trend")
async def get_attendance_trend(user: dict = Depends(get_current_user)):
    # Get last 8 weeks of attendance
    today = datetime.now(timezone.utc)
    eight_weeks_ago = (today - timedelta(weeks=8)).strftime("%Y-%m-%d")
    
    records = await db.service_attendance.find(
        {"service_date": {"$gte": eight_weeks_ago}},
        {"_id": 0, "service_date": 1, "total_count": 1}
    ).to_list(100)
    
    # Group by week
    weekly_data = {}
    for record in records:
        date = datetime.strptime(record["service_date"], "%Y-%m-%d")
        week_start = (date - timedelta(days=date.weekday())).strftime("%Y-%m-%d")
        weekly_data[week_start] = weekly_data.get(week_start, 0) + record["total_count"]
    
    trend = [{"week": k, "attendance": v} for k, v in sorted(weekly_data.items())]
    return trend

@api_router.get("/dashboard/giving-trend")
async def get_giving_trend(user: dict = Depends(check_roles([UserRole.ADMIN, UserRole.FINANCE_ADMIN]))):
    # Get last 6 months of giving
    today = datetime.now(timezone.utc)
    six_months_ago = (today - timedelta(days=180)).strftime("%Y-%m-%d")
    
    contributions = await db.contributions.find(
        {"contribution_date": {"$gte": six_months_ago}},
        {"_id": 0, "contribution_date": 1, "amount": 1}
    ).to_list(2000)
    
    # Group by month
    monthly_data = {}
    for contrib in contributions:
        month = contrib["contribution_date"][:7]  # YYYY-MM
        monthly_data[month] = monthly_data.get(month, 0) + contrib["amount"]
    
    trend = [{"month": k, "amount": v} for k, v in sorted(monthly_data.items())]
    return trend

@api_router.get("/dashboard/recent-activity")
async def get_recent_activity(user: dict = Depends(get_current_user)):
    activities = []
    
    # Recent members
    recent_members = await db.members.find({}, {"_id": 0, "id": 1, "first_name": 1, "last_name": 1, "created_at": 1}).sort("created_at", -1).to_list(5)
    for m in recent_members:
        activities.append({
            "type": "new_member",
            "title": f"New member: {m['first_name']} {m['last_name']}",
            "timestamp": m["created_at"]
        })
    
    # Recent attendance reports
    recent_attendance = await db.service_attendance.find({}, {"_id": 0, "service_date": 1, "total_count": 1, "created_at": 1}).sort("created_at", -1).to_list(5)
    for a in recent_attendance:
        activities.append({
            "type": "attendance",
            "title": f"Attendance report: {a['total_count']} on {a['service_date']}",
            "timestamp": a["created_at"]
        })
    
    # Recent contributions (only for finance/admin)
    if user["role"] in [UserRole.ADMIN, UserRole.FINANCE_ADMIN]:
        recent_contrib = await db.contributions.find({}, {"_id": 0, "amount": 1, "category": 1, "created_at": 1}).sort("created_at", -1).to_list(5)
        for c in recent_contrib:
            activities.append({
                "type": "contribution",
                "title": f"${c['amount']:.2f} {c['category']} recorded",
                "timestamp": c["created_at"]
            })
    
    activities.sort(key=lambda x: x["timestamp"], reverse=True)
    return activities[:10]

# ==================== REPORTS ====================

@api_router.get("/reports/financial-summary")
async def get_financial_summary(
    start_date: str,
    end_date: str,
    user: dict = Depends(check_roles([UserRole.ADMIN, UserRole.FINANCE_ADMIN]))
):
    # Income by category
    contributions = await db.contributions.find({
        "contribution_date": {"$gte": start_date, "$lte": end_date}
    }, {"_id": 0}).to_list(2000)
    
    income_by_category = {}
    for c in contributions:
        cat = c["category"]
        income_by_category[cat] = income_by_category.get(cat, 0) + c["amount"]
    
    total_income = sum(income_by_category.values())
    
    # Expenses by category
    expenses = await db.expenses.find({
        "expense_date": {"$gte": start_date, "$lte": end_date}
    }, {"_id": 0}).to_list(1000)
    
    expense_by_category = {}
    for e in expenses:
        cat = e["category"]
        expense_by_category[cat] = expense_by_category.get(cat, 0) + e["amount"]
    
    total_expenses = sum(expense_by_category.values())
    
    return {
        "period": {"start": start_date, "end": end_date},
        "income": {"total": total_income, "by_category": income_by_category},
        "expenses": {"total": total_expenses, "by_category": expense_by_category},
        "net": total_income - total_expenses
    }

@api_router.get("/reports/giving-statement/{member_id}")
async def get_giving_statement(
    member_id: str,
    start_date: str,
    end_date: str,
    user: dict = Depends(get_current_user)
):
    # Members can view their own, finance/admin can view all
    if user["role"] == UserRole.MEMBER and user.get("member_id") != member_id:
        raise HTTPException(status_code=403, detail="Cannot view other members' statements")
    
    member = await db.members.find_one({"id": member_id}, {"_id": 0})
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    
    contributions = await db.contributions.find({
        "member_id": member_id,
        "contribution_date": {"$gte": start_date, "$lte": end_date}
    }, {"_id": 0}).sort("contribution_date", 1).to_list(500)
    
    total = sum(c["amount"] for c in contributions)
    by_category = {}
    for c in contributions:
        cat = c["category"]
        by_category[cat] = by_category.get(cat, 0) + c["amount"]
    
    return {
        "member": {
            "id": member["id"],
            "name": f"{member['first_name']} {member['last_name']}",
            "address": member.get("address", "")
        },
        "period": {"start": start_date, "end": end_date},
        "contributions": contributions,
        "total": total,
        "by_category": by_category
    }

# ==================== SETTINGS ====================

@api_router.get("/settings/church")
async def get_church_settings(user: dict = Depends(get_current_user)):
    settings = await db.settings.find_one({"type": "church"}, {"_id": 0})
    if not settings:
        return ChurchSettings().model_dump()
    return settings

@api_router.put("/settings/church")
async def update_church_settings(data: ChurchSettings, user: dict = Depends(check_roles([UserRole.ADMIN]))):
    settings_doc = {"type": "church", **data.model_dump()}
    await db.settings.update_one({"type": "church"}, {"$set": settings_doc}, upsert=True)
    return settings_doc

@api_router.get("/settings/categories")
async def get_categories(user: dict = Depends(get_current_user)):
    categories = await db.settings.find_one({"type": "categories"}, {"_id": 0})
    if not categories:
        return {
            "income_categories": ["tithe", "offering", "donation", "pledge"],
            "expense_categories": ["utilities", "salaries", "maintenance", "ministry_supplies", "events", "missions", "other"],
            "fund_designations": ["general", "building_fund", "missions", "benevolence", "youth"]
        }
    return categories

@api_router.put("/settings/categories")
async def update_categories(data: dict, user: dict = Depends(check_roles([UserRole.ADMIN]))):
    categories_doc = {"type": "categories", **data}
    await db.settings.update_one({"type": "categories"}, {"$set": categories_doc}, upsert=True)
    return categories_doc

# ==================== USERS MANAGEMENT ====================

@api_router.get("/users")
async def get_users(user: dict = Depends(check_roles([UserRole.ADMIN]))):
    users = await db.users.find({}, {"_id": 0, "password": 0}).to_list(100)
    return users

@api_router.put("/users/{user_id}/role")
async def update_user_role(user_id: str, role: str, user: dict = Depends(check_roles([UserRole.ADMIN]))):
    valid_roles = [UserRole.ADMIN, UserRole.FINANCE_ADMIN, UserRole.DEPARTMENT_HEAD, UserRole.GROUP_LEADER, UserRole.USHER, UserRole.MEMBER]
    if role not in valid_roles:
        raise HTTPException(status_code=400, detail="Invalid role")
    
    await db.users.update_one({"id": user_id}, {"$set": {"role": role}})
    return {"message": "Role updated"}

@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str, user: dict = Depends(check_roles([UserRole.ADMIN]))):
    if user_id == user["id"]:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
    
    result = await db.users.delete_one({"id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User deleted"}

# ==================== SEED DATA ====================

@api_router.post("/seed-demo-data")
async def seed_demo_data(user: dict = Depends(check_roles([UserRole.ADMIN]))):
    """Seed demo data for testing"""
    now = get_now_iso()
    
    # Check if already seeded
    existing = await db.members.count_documents({})
    if existing > 0:
        return {"message": "Demo data already exists"}
    
    # Create demo members
    demo_members = [
        {"first_name": "John", "last_name": "Smith", "email": "john.smith@email.com", "phone": "555-0101", "membership_status": "active_member", "date_of_birth": "1980-03-15", "gender": "male", "marital_status": "married", "date_joined": "2020-01-15"},
        {"first_name": "Mary", "last_name": "Smith", "email": "mary.smith@email.com", "phone": "555-0102", "membership_status": "active_member", "date_of_birth": "1982-07-22", "gender": "female", "marital_status": "married", "date_joined": "2020-01-15"},
        {"first_name": "David", "last_name": "Johnson", "email": "david.j@email.com", "phone": "555-0103", "membership_status": "active_member", "date_of_birth": "1975-11-08", "gender": "male", "marital_status": "married", "date_joined": "2018-06-20"},
        {"first_name": "Sarah", "last_name": "Williams", "email": "sarah.w@email.com", "phone": "555-0104", "membership_status": "active_member", "date_of_birth": "1990-01-30", "gender": "female", "marital_status": "single", "date_joined": "2021-03-10"},
        {"first_name": "Michael", "last_name": "Brown", "email": "m.brown@email.com", "phone": "555-0105", "membership_status": "active_member", "date_of_birth": "1985-09-12", "gender": "male", "marital_status": "married", "date_joined": "2019-08-05"},
        {"first_name": "Emily", "last_name": "Davis", "email": "emily.d@email.com", "phone": "555-0106", "membership_status": "new_member", "date_of_birth": "1995-04-18", "gender": "female", "marital_status": "single", "date_joined": "2024-11-01"},
        {"first_name": "James", "last_name": "Wilson", "email": "james.w@email.com", "phone": "555-0107", "membership_status": "active_member", "date_of_birth": "1970-12-25", "gender": "male", "marital_status": "married", "date_joined": "2015-02-14"},
        {"first_name": "Jennifer", "last_name": "Taylor", "email": "jen.t@email.com", "phone": "555-0108", "membership_status": "regular_visitor", "date_of_birth": "1988-06-05", "gender": "female", "marital_status": "single", "date_first_visit": "2024-10-15"},
        {"first_name": "Robert", "last_name": "Anderson", "email": "rob.a@email.com", "phone": "555-0109", "membership_status": "active_member", "date_of_birth": "1978-08-20", "gender": "male", "marital_status": "married", "date_joined": "2017-04-30"},
        {"first_name": "Lisa", "last_name": "Thomas", "email": "lisa.t@email.com", "phone": "555-0110", "membership_status": "first_time_visitor", "date_of_birth": "1992-02-14", "gender": "female", "marital_status": "single", "date_first_visit": "2024-12-01"},
    ]
    
    member_ids = []
    for m in demo_members:
        member_id = str(uuid.uuid4())
        member_ids.append(member_id)
        m["id"] = member_id
        m["created_at"] = now
        m["updated_at"] = now
        await db.members.insert_one(m)
    
    # Create departments
    demo_departments = [
        {"name": "Music Ministry", "description": "Leads worship through music and song"},
        {"name": "Ushering", "description": "Welcomes and assists members during services"},
        {"name": "Children's Ministry", "description": "Nurtures faith in children ages 0-12"},
        {"name": "Prayer Team", "description": "Intercedes for the church and community"},
        {"name": "Media & Tech", "description": "Manages audio, video, and live streaming"},
    ]
    
    dept_ids = []
    for d in demo_departments:
        dept_id = str(uuid.uuid4())
        dept_ids.append(dept_id)
        d["id"] = dept_id
        d["head_member_id"] = member_ids[demo_departments.index(d) % len(member_ids)]
        d["created_at"] = now
        await db.departments.insert_one(d)
    
    # Add members to departments
    for i, member_id in enumerate(member_ids[:8]):
        await db.department_members.insert_one({
            "department_id": dept_ids[i % len(dept_ids)],
            "member_id": member_id,
            "role": "head" if i < 5 else "member",
            "date_joined": now
        })
    
    # Create groups
    demo_groups = [
        {"name": "Sunday School Adults", "description": "Adult Bible study class", "category": "Sunday School", "meeting_day": "Sunday", "meeting_time": "9:00 AM", "location": "Room 101"},
        {"name": "Women's Fellowship", "description": "Women's ministry and support group", "category": "Fellowship", "meeting_day": "Tuesday", "meeting_time": "7:00 PM", "location": "Fellowship Hall"},
        {"name": "Men's Bible Study", "description": "In-depth Bible study for men", "category": "Bible Study", "meeting_day": "Thursday", "meeting_time": "6:30 AM", "location": "Conference Room"},
        {"name": "Youth Group", "description": "Ministry for teens ages 13-18", "category": "Youth", "meeting_day": "Friday", "meeting_time": "7:00 PM", "location": "Youth Center"},
    ]
    
    group_ids = []
    for g in demo_groups:
        group_id = str(uuid.uuid4())
        group_ids.append(group_id)
        g["id"] = group_id
        g["leader_member_id"] = member_ids[demo_groups.index(g) % len(member_ids)]
        g["created_at"] = now
        await db.groups.insert_one(g)
    
    # Add members to groups
    for i, member_id in enumerate(member_ids[:8]):
        await db.group_members.insert_one({
            "group_id": group_ids[i % len(group_ids)],
            "member_id": member_id,
            "date_joined": now
        })
    
    # Create sample contributions
    categories = ["tithe", "offering", "donation"]
    payment_methods = ["cash", "check", "bank_transfer"]
    
    for i in range(20):
        date = (datetime.now(timezone.utc) - timedelta(days=i * 7)).strftime("%Y-%m-%d")
        await db.contributions.insert_one({
            "id": str(uuid.uuid4()),
            "member_id": member_ids[i % len(member_ids)],
            "amount": round(50 + (i * 25.5), 2),
            "category": categories[i % len(categories)],
            "payment_method": payment_methods[i % len(payment_methods)],
            "contribution_date": date,
            "recorded_by": user["id"],
            "created_at": now
        })
    
    # Create sample service attendance
    for i in range(8):
        date = (datetime.now(timezone.utc) - timedelta(days=i * 7)).strftime("%Y-%m-%d")
        await db.service_attendance.insert_one({
            "id": str(uuid.uuid4()),
            "service_date": date,
            "service_type": "first_service",
            "adult_count": 80 + (i * 5),
            "child_count": 25 + i,
            "visitor_count": 3 + (i % 5),
            "total_count": 108 + (i * 6),
            "submitted_by": user["id"],
            "created_at": now
        })
    
    return {"message": "Demo data seeded successfully"}

# ==================== ROOT ====================

@api_router.get("/")
async def root():
    return {"message": "Church Management System API", "version": "1.0.0"}

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
