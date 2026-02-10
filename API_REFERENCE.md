# API Reference - Freelancer Matching Platform

## Base URL
```
http://localhost:3000/api
Production: https://freelancer-platform.com/api
```

## Authentication

All endpoints (except /auth/signup and /auth/login) require JWT token in Authorization header:

```headers
Authorization: Bearer YOUR_JWT_TOKEN
```

---

## Authentication Endpoints

### 1. Sign Up
**POST /auth/signup**

Create a new user account.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "secure_password_123",
  "name": "John Developer",
  "role": "FREELANCER"  // or "EMPLOYER"
}
```

**Response:**
```json
{
  "message": "User created successfully",
  "user": {
    "id": "cuid123",
    "email": "user@example.com",
    "name": "John Developer",
    "role": "FREELANCER"
  },
  "token": "eyJhbGciOiJIUzI1NiIs..."
}
```

---

### 2. Login
**POST /auth/login**

Login with email and password.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "secure_password_123"
}
```

**Response:**
```json
{
  "message": "Login successful",
  "user": {
    "id": "cuid123",
    "email": "user@example.com",
    "name": "John Developer",
    "role": "FREELANCER"
  },
  "token": "eyJhbGciOiJIUzI1NiIs..."
}
```

---

## Resume Endpoints

### 3. Upload Resume
**POST /resumes**

Upload and parse a resume (AI-powered extraction).

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
Content-Type: multipart/form-data
```

**Request:**
```
file: (binary) - PDF, DOCX, or TXT file (max 5MB)
```

**Response:**
```json
{
  "message": "Resume uploaded and parsed successfully",
  "resume": {
    "id": "resume123",
    "fileName": "resume.pdf",
    "uploadedAt": "2026-02-09T10:30:00Z"
  },
  "extractedData": {
    "skills": ["React", "TypeScript", "Node.js", "Docker"],
    "experienceYears": 5,
    "experience": [
      {
        "title": "Senior Frontend Developer",
        "company": "Tech Company",
        "duration": "2021-2024",
        "description": "Led frontend team..."
      }
    ],
    "education": [
      {
        "degree": "Bachelor's",
        "field": "Computer Science",
        "institution": "University Name"
      }
    ],
    "projects": [
      {
        "title": "E-Commerce Platform",
        "description": "Built scalable e-commerce...",
        "technologies": ["React", "Node.js", "PostgreSQL"]
      }
    ]
  }
}
```

---

### 4. Get Resumes
**GET /resumes**

Get all resumes uploaded by the current user.

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
```

**Response:**
```json
{
  "resumes": [
    {
      "id": "resume123",
      "fileName": "resume.pdf",
      "uploadedAt": "2026-02-09T10:30:00Z",
      "skills": ["React", "TypeScript", "Node.js"],
      "experience": [...]
    }
  ]
}
```

---

## Job Endpoints

### 5. List Jobs
**GET /jobs**

List available jobs (open or matching user's criteria).

**Query Parameters:**
```
search=react        // Search in title and description
location=remote     // Filter by location
status=OPEN         // OPEN, IN_PROGRESS, COMPLETED, CANCELLED
limit=20           // Number of results (default: 20)
offset=0           // Pagination offset
```

**Example:**
```
GET /jobs?search=react&location=remote&limit=10
```

**Response:**
```json
{
  "jobs": [
    {
      "id": "job123",
      "title": "Senior React Developer",
      "description": "Looking for experienced React developer...",
      "skills": ["React", "TypeScript", "Tailwind CSS"],
      "budget": 150000,
      "duration": "3 months",
      "jobType": "PROJECT",
      "location": "Remote",
      "status": "OPEN",
      "employer": {
        "id": "emp123",
        "name": "Tech Company",
        "email": "company@example.com"
      },
      "createdAt": "2026-02-09T10:00:00Z"
    }
  ]
}
```

---

### 6. Create Job
**POST /jobs**

Create a new job posting (employers only).

**Headers:**
```
Authorization: Bearer YOUR_TOKEN (employer)
Content-Type: application/json
```

**Request:**
```json
{
  "title": "Build React Dashboard",
  "description": "Need a responsive dashboard with real-time data updates...",
  "skills": ["React", "TypeScript", "Tailwind CSS"],
  "budget": 200000,
  "duration": "2 months",
  "location": "Remote",
  "jobType": "PROJECT"
}
```

**Response:**
```json
{
  "message": "Job created successfully",
  "job": {
    "id": "job123",
    "title": "Build React Dashboard",
    "budget": 200000,
    "duration": "2 months",
    "status": "OPEN",
    "skills": ["React", "TypeScript", "Tailwind CSS"],
    "createdAt": "2026-02-09T10:00:00Z"
  }
}
```

**Note:** Creating a job automatically triggers matching algorithm to find suitable freelancers.

---

## Match Endpoints

### 7. Get Matches
**GET /matches**

Get match recommendations for the current user.

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
```

**Query Parameters:**
```
status=PENDING               // Filter by status
minScore=50                  // Minimum match score (0-100)
```

**Response:**
```json
{
  "matches": [
    {
      "id": "match123",
      "jobTitle": "Build React Dashboard",
      "jobBudget": 200000,
      "freelancerName": "John Developer",
      "skillMatchScore": 92,
      "budgetMatchScore": 85,
      "overallScore": 89,
      "status": "PENDING",
      "job": {
        "title": "Build React Dashboard",
        "budget": 200000
      },
      "freelancer": {
        "user": {
          "name": "John Developer",
          "email": "john@example.com"
        }
      },
      "createdAt": "2026-02-09T10:30:00Z"
    }
  ]
}
```

---

### 8. Respond to Match
**PATCH /matches/[matchId]**

Accept or decline a match.

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json
```

**Request:**
```json
{
  "status": "ACCEPTED_BY_FREELANCER"
}
```

**Possible Status Values:**
- `ACCEPTED_BY_EMPLOYER` - Employer accepts
- `ACCEPTED_BY_FREELANCER` - Freelancer accepts
- `MUTUALLY_ACCEPTED` - Both accept (automatic)
- `REJECTED` - Decline the match

**Response:**
```json
{
  "message": "Match updated successfully",
  "match": {
    "id": "match123",
    "status": "ACCEPTED_BY_FREELANCER",
    "updatedAt": "2026-02-09T11:00:00Z"
  }
}
```

---

## Message Endpoints

### 9. Get Messages
**GET /messages**

Get conversation for a match (only available after mutual acceptance).

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
```

**Query Parameters:**
```
matchId=match123  // Required - match ID
```

**Response:**
```json
{
  "messages": [
    {
      "id": "msg123",
      "content": "Hi! I'm interested in this project.",
      "sender": {
        "id": "user123",
        "name": "John Developer",
        "email": "john@example.com"
      },
      "receiver": {
        "id": "emp123",
        "name": "Company Name",
        "email": "company@example.com"
      },
      "read": true,
      "createdAt": "2026-02-09T11:30:00Z"
    }
  ]
}
```

---

### 10. Send Message
**POST /messages**

Send a message to matched party.

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json
```

**Request:**
```json
{
  "matchId": "match123",
  "receiverId": "emp123",
  "content": "I can start immediately. What are the project requirements?"
}
```

**Response:**
```json
{
  "message": "Message sent successfully",
  "data": {
    "id": "msg124",
    "content": "I can start immediately. What are the project requirements?",
    "createdAt": "2026-02-09T11:45:00Z"
  }
}
```

---

## Dashboard Endpoint

### 11. Get Dashboard
**GET /dashboard**

Get comprehensive dashboard data for current user.

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
```

**Response (Freelancer):**
```json
{
  "user": {
    "name": "John Developer",
    "email": "john@example.com",
    "role": "FREELANCER"
  },
  "profile": {
    "skills": ["React", "TypeScript", "Node.js"],
    "experienceYears": 5,
    "hourlyRate": 750,
    "resumesUploaded": 1,
    "lastResumeUpdate": "2026-02-09T10:30:00Z"
  },
  "stats": {
    "totalMatches": 12,
    "acceptedMatches": 3,
    "completedJobs": 15,
    "totalEarnings": 450000,
    "avgRating": 4.8
  },
  "matches": [
    {
      "id": "match123",
      "jobTitle": "Build React Dashboard",
      "jobBudget": 200000,
      "status": "MUTUALLY_ACCEPTED",
      "matchScore": 89
    }
  ],
  "activeConversations": 3,
  "conversations": [...]
}
```

**Response (Employer):**
```json
{
  "user": {
    "name": "Tech Company",
    "email": "company@example.com",
    "role": "EMPLOYER"
  },
  "stats": {
    "totalJobs": 8,
    "openJobs": 3,
    "completedJobs": 5,
    "totalMatches": 42,
    "mutualMatches": 5,
    "totalBudget": 1200000
  },
  "jobs": [
    {
      "id": "job123",
      "title": "Build React Dashboard",
      "status": "IN_PROGRESS",
      "budget": 200000,
      "matchCount": 8
    }
  ],
  "recentMatches": [...],
  "activeConversations": 5
}
```

---

## Pricing Endpoints

### 12. Get Pricing Analysis (Freelancer)
**GET /pricing?type=freelancer**

Get pricing analysis and recommendations for freelancer.

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
```

**Response:**
```json
{
  "type": "freelancer",
  "skills": ["React", "TypeScript", "Node.js"],
  "experienceYears": 5,
  "currentRate": 750,
  "suggestedMin": 650,
  "suggestedMax": 1300,
  "marketAverage": 975,
  "rationale": "Based on 3 skill(s) and 5 years of experience (mid level). Your React, TypeScript skill(s) are in high demand. Your current rate is competitive."
}
```

---

### 13. Get Job Budget Analysis
**GET /pricing?type=job&jobId=[jobId]**

Get budget analysis for a job posting.

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
```

**Response:**
```json
{
  "type": "job",
  "jobId": "job123",
  "jobTitle": "Build React Dashboard",
  "requiredSkills": ["React", "TypeScript"],
  "currentBudget": 200000,
  "durationDays": 60,
  "estimatedBudget": 240000,
  "budgetRange": {
    "min": 192000,
    "max": 288000
  },
  "rationale": "For 60 days with 2 required skill(s), estimated 480 hours of work. Budget should accommodate freelancer rates of approximately 500/hour."
}
```

---

### 14. Get Pricing Suggestions
**POST /pricing/suggest**

Get custom pricing suggestions.

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json
```

**Request (Freelancer):**
```json
{
  "type": "freelancer",
  "skills": ["React", "Node.js", "Docker"],
  "experienceYears": 5
}
```

**Request (Job):**
```json
{
  "type": "job",
  "skills": ["React", "Node.js", "Docker"],
  "durationDays": 60
}
```

**Response:**
```json
{
  "type": "freelancer",
  "suggestedMin": 700,
  "suggestedMax": 1400,
  "marketAverage": 1050,
  "rationale": "..."
}
```

---

## Data Viewing Endpoints

### 15. View Stored Data
**GET /data/[resource]**

View all data stored in MySQL database for current user.

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
```

**Available Resources:**
- `/data/users` - Your user profile
- `/data/freelancers` - Your freelancer profile (freelancers only)
- `/data/jobs` - Your jobs or available jobs
- `/data/resumes` - Your uploaded resumes
- `/data/matches` - Your matches
- `/data/messages` - Your messages
- `/data/job-history` - Completed jobs (freelancers only)

**Query Parameters:**
```
limit=20   // Results per page
offset=0   // Pagination offset
```

**Example Response:**
```json
{
  "resource": "resumes",
  "data": [
    {
      "id": "resume123",
      "fileName": "resume.pdf",
      "fileSize": 245000,
      "fileType": "application/pdf",
      "skills": ["React", "TypeScript", "Node.js"],
      "experience": [...],
      "uploadedAt": "2026-02-09T10:30:00Z"
    }
  ],
  "total": 5,
  "limit": 20,
  "offset": 0
}
```

---

## Error Responses

All endpoints return consistent error format:

**400 Bad Request:**
```json
{
  "error": "Invalid input or missing required fields"
}
```

**401 Unauthorized:**
```json
{
  "error": "Authentication required" 
            or 
       "Invalid token"
}
```

**403 Forbidden:**
```json
{
  "error": "Insufficient permissions"
}
```

**404 Not Found:**
```json
{
  "error": "Resource not found"
}
```

**500 Internal Server Error:**
```json
{
  "error": "Internal server error"
}
```

---

## Rate Limiting

- **Authentication endpoints**: 10 requests per minute
- **Other endpoints**: 100 requests per minute
- **Resume upload**: 5 uploads per day per user

(Implement rate limiting middleware as needed for production)

---

## Webhooks (Optional)

You can implement webhooks for:
- New match found
- Match accepted
- Message received
- Job completed

Configure webhook URLs in user settings.

---

## SDK Examples

### JavaScript/Node.js

```javascript
const axios = require('axios');

const api = axios.create({
  baseURL: 'http://localhost:3000/api',
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

// Upload resume
const formData = new FormData();
formData.append('file', resumeFile);
const response = await api.post('/resumes', formData);

// Get matches
const matches = await api.get('/matches?minScore=50');

// Accept match
await api.patch(`/matches/${matchId}`, {
  status: 'ACCEPTED_BY_FREELANCER'
});
```

### Python

```python
import requests

API_URL = 'http://localhost:3000/api'
headers = {'Authorization': f'Bearer {token}'}

# Get jobs
response = requests.get(f'{API_URL}/jobs?search=react', headers=headers)
jobs = response.json()

# Create job (employer)
job_data = {
    'title': 'Build Dashboard',
    'description': '...',
    'skills': ['React', 'Node.js'],
    'budget': 150000,
    'duration': '2 months'
}
response = requests.post(f'{API_URL}/jobs', json=job_data, headers=headers)
```

---

Last Updated: February 9, 2026
API Version: 1.0
