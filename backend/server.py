from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, File, UploadFile
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timedelta, timezone
import bcrypt
import jwt
from emergentintegrations.llm.chat import LlmChat, UserMessage
import socketio
import base64
import json

# Load environment variables
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'fallback_secret')
JWT_REFRESH_SECRET = os.environ.get('JWT_REFRESH_SECRET', 'fallback_refresh_secret')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_TIME = timedelta(hours=24)

# Create FastAPI app
app = FastAPI(title="CivicResolve API", description="Crowdsourced Civic Issue Reporting & Resolution")
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()

# Socket.IO integration
sio = socketio.AsyncServer(cors_allowed_origins="*", async_mode='asgi')
socket_app = socketio.ASGIApp(sio)

# Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: str
    role: str = "citizen"  # citizen, contractor, municipal_officer, admin
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    avatar_url: Optional[str] = None

class UserCreate(BaseModel):
    email: str
    name: str
    password: str
    role: str = "citizen"

class UserLogin(BaseModel):
    email: str
    password: str

class Location(BaseModel):
    lat: float
    lng: float
    address: str

class IssueLog(BaseModel):
    status: str
    by: Optional[str] = None
    at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    note: Optional[str] = None

class Issue(BaseModel):
    id: str = Field(default_factory=lambda: f"CIV-2025-{str(uuid.uuid4())[:8].upper()}")
    title: str
    description: str
    category: str
    priority: str = "Medium"  # Critical, High, Medium, Low
    status: str = "Reported"  # Reported, Assigned, In Progress, Resolved, Closed
    location: Location
    reporter: Optional[Dict[str, Optional[str]]] = None
    reported_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    assigned_to: Optional[str] = None
    department: Optional[str] = None
    estimated_resolution: Optional[str] = None
    votes: int = 0
    comments: int = 0
    images: List[str] = []
    tags: List[str] = []
    logs: List[IssueLog] = []

class IssueCreate(BaseModel):
    title: str
    description: str
    category: str
    location: Location
    priority: str = "Medium"
    images: List[str] = []
    tags: List[str] = []
    anonymous: bool = False

class Comment(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    issue_id: str
    user_id: str
    user_name: str
    text: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CommentCreate(BaseModel):
    text: str

class Vote(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    issue_id: str
    user_id: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Assignment(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    issue_id: str
    assigned_to: str
    assigned_by: str
    estimated_resolution: str
    estimated_cost: Optional[float] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatMessage(BaseModel):
    message: str

# Helper functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + JWT_EXPIRATION_TIME
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)

def create_refresh_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=7)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_REFRESH_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid authentication")
        
        user = await db.users.find_one({"id": user_id})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        
        return User(**user)
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid authentication")

# Initialize LLM Chat for chatbot
def get_llm_chat():
    return LlmChat(
        api_key=os.environ.get('EMERGENT_LLM_KEY'),
        session_id="civic-resolve-chat",
        system_message="You are a helpful civic assistant that helps citizens with reporting civic issues, understanding the resolution process, and providing guidance on municipal services. Be friendly, informative, and supportive."
    ).with_model("openai", "gpt-5")

# Auth Routes
@api_router.post("/auth/register")
async def register(user_data: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create new user
    hashed_password = hash_password(user_data.password)
    user = User(
        email=user_data.email,
        name=user_data.name,
        role=user_data.role
    )
    
    user_dict = user.dict()
    user_dict["password_hash"] = hashed_password
    
    await db.users.insert_one(user_dict)
    
    # Create tokens
    access_token = create_access_token({"sub": user.id})
    refresh_token = create_refresh_token({"sub": user.id})
    
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "user": user
    }

@api_router.post("/auth/login")
async def login(login_data: UserLogin):
    user_doc = await db.users.find_one({"email": login_data.email})
    if not user_doc or not verify_password(login_data.password, user_doc["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    user = User(**user_doc)
    access_token = create_access_token({"sub": user.id})
    refresh_token = create_refresh_token({"sub": user.id})
    
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "user": user
    }

@api_router.get("/users/me")
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# Issue Routes
@api_router.get("/issues", response_model=List[Issue])
async def get_issues(
    status: Optional[str] = None,
    priority: Optional[str] = None,
    category: Optional[str] = None,
    limit: int = 50
):
    filter_query = {}
    if status:
        filter_query["status"] = status
    if priority:
        filter_query["priority"] = priority
    if category:
        filter_query["category"] = category
    
    issues = await db.issues.find(filter_query).limit(limit).to_list(limit)
    return [Issue(**issue) for issue in issues]

@api_router.get("/issues/{issue_id}", response_model=Issue)
async def get_issue(issue_id: str):
    issue = await db.issues.find_one({"id": issue_id})
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found")
    return Issue(**issue)

@api_router.post("/issues", response_model=Issue)
async def create_issue(
    issue_data: IssueCreate,
    current_user: Optional[User] = Depends(get_current_user)
):
    issue = Issue(
        title=issue_data.title,
        description=issue_data.description,
        category=issue_data.category,
        location=issue_data.location,
        priority=issue_data.priority,
        images=issue_data.images,
        tags=issue_data.tags
    )
    
    if current_user and not issue_data.anonymous:
        issue.reporter = {"id": current_user.id, "name": current_user.name}
    
    issue.logs = [IssueLog(status="Reported", by=current_user.id if current_user else "Anonymous")]
    
    issue_dict = issue.dict()
    await db.issues.insert_one(issue_dict)
    
    # Emit socket event
    await sio.emit('issue:created', issue_dict)
    
    return issue

@api_router.post("/issues/{issue_id}/vote")
async def toggle_vote(issue_id: str, current_user: User = Depends(get_current_user)):
    issue = await db.issues.find_one({"id": issue_id})
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found")
    
    # Check if user already voted
    existing_vote = await db.votes.find_one({"issue_id": issue_id, "user_id": current_user.id})
    
    if existing_vote:
        # Remove vote
        await db.votes.delete_one({"id": existing_vote["id"]})
        await db.issues.update_one({"id": issue_id}, {"$inc": {"votes": -1}})
        action = "removed"
    else:
        # Add vote
        vote = Vote(issue_id=issue_id, user_id=current_user.id)
        await db.votes.insert_one(vote.dict())
        await db.issues.update_one({"id": issue_id}, {"$inc": {"votes": 1}})
        action = "added"
    
    updated_issue = await db.issues.find_one({"id": issue_id})
    await sio.emit('issue:voted', {"issue_id": issue_id, "votes": updated_issue["votes"]})
    
    return {"message": f"Vote {action}", "votes": updated_issue["votes"]}

@api_router.post("/issues/{issue_id}/comment")
async def add_comment(
    issue_id: str, 
    comment_data: CommentCreate, 
    current_user: User = Depends(get_current_user)
):
    issue = await db.issues.find_one({"id": issue_id})
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found")
    
    comment = Comment(
        issue_id=issue_id,
        user_id=current_user.id,
        user_name=current_user.name,
        text=comment_data.text
    )
    
    await db.comments.insert_one(comment.dict())
    await db.issues.update_one({"id": issue_id}, {"$inc": {"comments": 1}})
    
    await sio.emit('issue:commented', {
        "issue_id": issue_id, 
        "comment": comment.dict(),
        "total_comments": issue["comments"] + 1
    })
    
    return comment

@api_router.get("/issues/{issue_id}/comments", response_model=List[Comment])
async def get_comments(issue_id: str):
    comments = await db.comments.find({"issue_id": issue_id}).to_list(100)
    return [Comment(**comment) for comment in comments]

@api_router.post("/issues/{issue_id}/assign")
async def assign_issue(
    issue_id: str,
    assignment_data: Assignment,
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in ["municipal_officer", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized to assign issues")
    
    issue = await db.issues.find_one({"id": issue_id})
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found")
    
    # Update issue
    await db.issues.update_one(
        {"id": issue_id},
        {
            "$set": {
                "status": "Assigned",
                "assigned_to": assignment_data.assigned_to,
                "estimated_resolution": assignment_data.estimated_resolution
            },
            "$push": {
                "logs": {
                    "status": "Assigned",
                    "by": current_user.id,
                    "at": datetime.now(timezone.utc),
                    "note": f"Assigned to {assignment_data.assigned_to}"
                }
            }
        }
    )
    
    # Create assignment record
    assignment = Assignment(
        issue_id=issue_id,
        assigned_to=assignment_data.assigned_to,
        assigned_by=current_user.id,
        estimated_resolution=assignment_data.estimated_resolution,
        estimated_cost=assignment_data.estimated_cost
    )
    
    await db.assignments.insert_one(assignment.dict())
    
    updated_issue = await db.issues.find_one({"id": issue_id})
    await sio.emit('issue:assigned', updated_issue)
    
    return {"message": "Issue assigned successfully"}

@api_router.put("/issues/{issue_id}/status")
async def update_issue_status(
    issue_id: str,
    status_data: dict,
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in ["contractor", "municipal_officer", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized to update status")
    
    new_status = status_data.get("status")
    note = status_data.get("note", "")
    
    valid_statuses = ["Reported", "Assigned", "In Progress", "Resolved", "Closed"]
    if new_status not in valid_statuses:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    await db.issues.update_one(
        {"id": issue_id},
        {
            "$set": {"status": new_status},
            "$push": {
                "logs": {
                    "status": new_status,
                    "by": current_user.id,
                    "at": datetime.now(timezone.utc),
                    "note": note
                }
            }
        }
    )
    
    updated_issue = await db.issues.find_one({"id": issue_id})
    await sio.emit('issue:updated', updated_issue)
    
    return {"message": "Status updated successfully"}

# Analytics Routes
@api_router.get("/analytics/overview")
async def get_analytics():
    total_issues = await db.issues.count_documents({})
    resolved_issues = await db.issues.count_documents({"status": "Resolved"})
    in_progress = await db.issues.count_documents({"status": "In Progress"})
    critical_issues = await db.issues.count_documents({"priority": "Critical"})
    
    resolution_rate = (resolved_issues / total_issues * 100) if total_issues > 0 else 0
    
    # Get category breakdown
    categories = await db.issues.aggregate([
        {"$group": {"_id": "$category", "count": {"$sum": 1}}}
    ]).to_list(None)
    
    return {
        "total_issues": total_issues,
        "resolved_issues": resolved_issues,
        "in_progress": in_progress,
        "critical_issues": critical_issues,
        "resolution_rate": round(resolution_rate, 2),
        "categories": categories
    }

# Chatbot Route
@api_router.post("/chat")
async def chat_with_bot(message: ChatMessage):
    try:
        chat = get_llm_chat()
        user_message = UserMessage(text=message.message)
        response = await chat.send_message(user_message)
        return {"response": response}
    except Exception as e:
        return {"response": "I'm sorry, I'm having trouble processing your request right now. Please try again later."}

# Image upload route
@api_router.post("/upload")
async def upload_image(file: UploadFile = File(...)):
    try:
        # Read file content
        content = await file.read()
        
        # Convert to base64 for simple storage (in production, use cloud storage)
        encoded_content = base64.b64encode(content).decode('utf-8')
        image_url = f"data:{file.content_type};base64,{encoded_content}"
        
        return {"image_url": image_url}
    except Exception as e:
        raise HTTPException(status_code=400, detail="Failed to upload image")

# Socket.IO events
@sio.event
async def connect(sid, environ):
    print(f"Client {sid} connected")

@sio.event
async def disconnect(sid):
    print(f"Client {sid} disconnected")

# Include router
app.include_router(api_router)

# Add CORS middleware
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

# Mount Socket.IO
app.mount("/socket.io", socket_app)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

# Seed data initialization
async def init_seed_data():
    # Check if data already exists
    existing_issues = await db.issues.count_documents({})
    existing_users = await db.users.count_documents({})
    
    # Create demo users if they don't exist
    if existing_users == 0:
        demo_users = [
            {
                "id": "demo-citizen-001",
                "email": "citizen@demo.com",
                "name": "Demo Citizen",
                "role": "citizen",
                "created_at": datetime.now(timezone.utc),
                "password_hash": hash_password("password123")
            },
            {
                "id": "demo-officer-001", 
                "email": "officer@demo.com",
                "name": "Demo Officer",
                "role": "municipal_officer",
                "created_at": datetime.now(timezone.utc),
                "password_hash": hash_password("password123")
            },
            {
                "id": "demo-admin-001",
                "email": "admin@demo.com", 
                "name": "Demo Admin",
                "role": "admin",
                "created_at": datetime.now(timezone.utc),
                "password_hash": hash_password("password123")
            },
            {
                "id": "demo-contractor-001",
                "email": "contractor@demo.com",
                "name": "Demo Contractor", 
                "role": "contractor",
                "created_at": datetime.now(timezone.utc),
                "password_hash": hash_password("password123")
            }
        ]
        await db.users.insert_many(demo_users)
        logger.info("Demo users created successfully")
    
    if existing_issues > 0:
        return
    
    # Sample issues
    sample_issues = [
        {
            "id": "CIV-2024-001",
            "title": "Broken street light on Main Street",
            "description": "Street light pole #ML-47 has been non-functional for 3 days; creating a safety hazard at night near the bus stop.",
            "category": "Street Lighting",
            "priority": "Critical",
            "status": "In Progress",
            "location": {"lat": 28.7041, "lng": 77.1025, "address": "Main Street near Bus Stop, Sector 12"},
            "reporter": {"id": "U-1001", "name": "Saksham Tayal"},
            "reported_date": datetime(2024, 12, 17, 10, 24, 00, tzinfo=timezone.utc),
            "assigned_to": "Contractor-01",
            "department": "Public Works",
            "estimated_resolution": "2-3 days",
            "votes": 23,
            "comments": 5,
            "images": ["https://via.placeholder.com/800x600.png?text=Street+Light"],
            "tags": ["lighting", "safety", "night"],
            "logs": [
                {"status": "Reported", "by": "U-1001", "at": datetime(2024, 12, 17, 10, 24, 00, tzinfo=timezone.utc)},
                {"status": "Assigned", "by": "Officer-21", "at": datetime(2024, 12, 17, 12, 0, 0, tzinfo=timezone.utc), "note": "Assigned to Contractor-01"},
                {"status": "In Progress", "by": "Contractor-01", "at": datetime(2024, 12, 18, 9, 0, 0, tzinfo=timezone.utc)}
            ]
        },
        {
            "id": "CIV-2024-002",
            "title": "Sewage overflow near Market Road",
            "description": "Raw sewage overflowing from the main drainage near Market Road causing health hazard and foul smell.",
            "category": "Sewage",
            "priority": "Critical",
            "status": "Assigned",
            "location": {"lat": 28.7061, "lng": 77.1089, "address": "Market Road Junction"},
            "reporter": {"id": "U-1002", "name": "Gitanjali"},
            "reported_date": datetime(2024, 12, 16, 8, 10, 0, tzinfo=timezone.utc),
            "assigned_to": "Contractor-05",
            "department": "Sanitation",
            "estimated_resolution": "Immediate - team dispatched",
            "votes": 48,
            "comments": 30,
            "images": ["https://via.placeholder.com/800x600.png?text=Sewage+Issue"],
            "tags": ["health", "sanitation", "urgent"],
            "logs": [
                {"status": "Reported", "by": "U-1002", "at": datetime(2024, 12, 16, 8, 10, 0, tzinfo=timezone.utc)},
                {"status": "Assigned", "by": "Officer-11", "at": datetime(2024, 12, 16, 9, 0, 0, tzinfo=timezone.utc)}
            ]
        },
        {
            "id": "CIV-2024-003",
            "title": "Illegal dumping on Riverside Park",
            "description": "People dumping construction waste behind the Riverside Park. Needs clearing and CCTV suggestion.",
            "category": "Waste Management",
            "priority": "High",
            "status": "Reported",
            "location": {"lat": 28.7100, "lng": 77.1000, "address": "Riverside Park, Sector 4"},
            "reporter": {"id": "U-1003", "name": None},
            "reported_date": datetime(2024, 12, 1, 14, 30, 0, tzinfo=timezone.utc),
            "assigned_to": None,
            "department": "Waste Management",
            "estimated_resolution": "7-10 days",
            "votes": 12,
            "comments": 2,
            "images": ["https://via.placeholder.com/800x600.png?text=Illegal+Dumping"],
            "tags": ["dumping", "park", "cctv"],
            "logs": [{"status": "Reported", "by": "Anonymous", "at": datetime(2024, 12, 1, 14, 30, 0, tzinfo=timezone.utc)}]
        },
        {
            "id": "CIV-2024-004",
            "title": "Potholes on NH-7 bridge approach",
            "description": "Multiple potholes forming on the approach to NH-7 bridge causing vehicle damage and traffic delays.",
            "category": "Roads",
            "priority": "High",
            "status": "In Progress",
            "location": {"lat": 28.7200, "lng": 77.1100, "address": "NH-7 Bridge Approach"},
            "reporter": {"id": "U-1004", "name": "Shivam"},
            "reported_date": datetime(2024, 11, 28, 9, 0, 0, tzinfo=timezone.utc),
            "assigned_to": "Contractor-02",
            "department": "Roads",
            "estimated_resolution": "3-5 days",
            "votes": 34,
            "comments": 8,
            "images": ["https://via.placeholder.com/800x600.png?text=Potholes"],
            "tags": ["roads", "safety", "traffic"],
            "logs": [
                {"status": "Reported", "by": "U-1004", "at": datetime(2024, 11, 28, 9, 0, 0, tzinfo=timezone.utc)},
                {"status": "Assigned", "by": "Officer-31", "at": datetime(2024, 11, 28, 10, 0, 0, tzinfo=timezone.utc)},
                {"status": "In Progress", "by": "Contractor-02", "at": datetime(2024, 11, 29, 8, 0, 0, tzinfo=timezone.utc)}
            ]
        },
        {
            "id": "CIV-2024-005",
            "title": "Blocked storm drain causing waterlogging",
            "description": "Storm drain clogged near the bakery causing waterlogging in monsoon and at heavy rain.",
            "category": "Drainage",
            "priority": "Medium",
            "status": "Reported",
            "location": {"lat": 28.7125, "lng": 77.1045, "address": "Near Sunrise Bakery, Lane 7"},
            "reporter": {"id": "U-1005", "name": "Satvik"},
            "reported_date": datetime(2024, 10, 21, 11, 45, 0, tzinfo=timezone.utc),
            "assigned_to": None,
            "department": "Drainage",
            "estimated_resolution": "5-7 days",
            "votes": 7,
            "comments": 1,
            "images": ["https://via.placeholder.com/800x600.png?text=Blocked+Drain"],
            "tags": ["drain", "waterlogging", "monsoon"],
            "logs": [{"status": "Reported", "by": "U-1005", "at": datetime(2024, 10, 21, 11, 45, 0, tzinfo=timezone.utc)}]
        },
        {
            "id": "CIV-2024-006",
            "title": "Public toilet maintenance required at Bus Stand",
            "description": "Public toilet at the central bus stand has no running water and accumulated garbage.",
            "category": "Public Health",
            "priority": "Medium",
            "status": "Resolved",
            "location": {"lat": 28.7075, "lng": 77.1010, "address": "Central Bus Stand"},
            "reporter": {"id": "U-1006", "name": "Ankit"},
            "reported_date": datetime(2024, 9, 15, 7, 20, 0, tzinfo=timezone.utc),
            "assigned_to": "Contractor-09",
            "department": "Public Health",
            "estimated_resolution": "Completed",
            "votes": 65,
            "comments": 15,
            "images": ["https://via.placeholder.com/800x600.png?text=Public+Toilet"],
            "tags": ["sanitation", "public-toilet"],
            "logs": [
                {"status": "Reported", "by": "U-1006", "at": datetime(2024, 9, 15, 7, 20, 0, tzinfo=timezone.utc)},
                {"status": "Assigned", "by": "Officer-42", "at": datetime(2024, 9, 15, 9, 0, 0, tzinfo=timezone.utc)},
                {"status": "Resolved", "by": "Contractor-09", "at": datetime(2024, 9, 18, 15, 0, 0, tzinfo=timezone.utc)}
            ]
        }
    ]
    
    await db.issues.insert_many(sample_issues)
    logger.info("Sample issues seeded successfully")

@app.on_event("startup")
async def startup_event():
    await init_seed_data()