# API Testing Guide & Examples

## Testing with Postman/cURL

### Step-by-Step Complete Workflow Test

#### 1️⃣ Create Employer Account
```bash
POST http://localhost:3001/api/auth/signup

{
  "email": "employer@test.com",
  "password": "TestPassword123!",
  "name": "John Employer",
  "role": "EMPLOYER"
}

# Response:
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "emp_001",
    "email": "employer@test.com",
    "name": "John Employer",
    "role": "EMPLOYER"
  }
}

# Save: EMPLOYER_TOKEN = token
```

#### 2️⃣ Create Freelancer Account
```bash
POST http://localhost:3001/api/auth/signup

{
  "email": "freelancer@test.com",
  "password": "TestPassword123!",
  "name": "Jane Developer",
  "role": "FREELANCER"
}

# Save: FREELANCER_TOKEN = token
# Save: FREELANCER_ID = user.id
```

#### 3️⃣ Upload Resume (Freelancer)
```bash
POST http://localhost:3001/api/resumes

Authorization: Bearer {FREELANCER_TOKEN}
Content-Type: multipart/form-data

file: [select your resume.pdf/docx/txt]

# Response:
{
  "resume": {
    "id": "res_001",
    "skills": ["React", "Node.js", "TypeScript", "MongoDB"],
    "experienceYears": 4,
    "projects": [
      {
        "title": "E-commerce Platform",
        "description": "Full-stack marketplace",
        "technologies": ["React", "Node.js", "MongoDB"]
      }
    ]
  },
  "freelancer": {
    "id": "free_001",
    "skills": "[\"React\", \"Node.js\", \"TypeScript\", \"MongoDB\"]",
    "experienceYears": 4
  }
}

# Save: FREELANCER_PROFILE_ID = freelancer.id
```

#### 4️⃣ Post a Job (Employer)
```bash
POST http://localhost:3001/api/jobs

Authorization: Bearer {EMPLOYER_TOKEN}
Content-Type: application/json

{
  "title": "Build E-commerce Dashboard",
  "description": "Create a responsive admin dashboard for managing products, orders, and customer data.",
  "skills": ["React", "TypeScript", "Node.js"],
  "budget": 50000,
  "duration": "4 weeks",
  "jobType": "PROJECT",
  "location": "Remote"
}

# Response:
{
  "message": "Job created successfully",
  "job": {
    "id": "job_001",
    "title": "Build E-commerce Dashboard",
    "budget": 50000,
    "duration": "4 weeks",
    "employerId": "emp_001",
    "skills": ["React", "TypeScript", "Node.js"]
  }
}

# Save: JOB_ID = job.id
```

#### 5️⃣ View Matches (Freelancer)
```bash
GET http://localhost:3001/api/matches?status=PENDING&minScore=50

Authorization: Bearer {FREELANCER_TOKEN}

# Response:
{
  "matches": [
    {
      "id": "match_001",
      "jobId": "job_001",
      "freelancerId": "free_001",
      "job": {
        "title": "Build E-commerce Dashboard",
        "budget": 50000,
        "duration": "4 weeks"
      },
      "skillMatchScore": 92,
      "budgetMatchScore": 85,
      "overallScore": 89,
      "status": "PENDING"
    }
  ]
}

# Save: MATCH_ID = matches[0].id
```

#### 6️⃣ Accept Match (Freelancer)
```bash
PATCH http://localhost:3001/api/matches/{MATCH_ID}

Authorization: Bearer {FREELANCER_TOKEN}
Content-Type: application/json

{
  "status": "ACCEPTED_BY_FREELANCER"
}

# Response:
{
  "message": "Match updated successfully",
  "match": {
    "id": "match_001",
    "status": "ACCEPTED_BY_FREELANCER"
  }
}
```

#### 7️⃣ View Matches (Employer)
```bash
GET http://localhost:3001/api/matches

Authorization: Bearer {EMPLOYER_TOKEN}

# Response shows freelancer matches with same match details
```

#### 8️⃣ Accept Match (Employer)
```bash
PATCH http://localhost:3001/api/matches/{MATCH_ID}

Authorization: Bearer {EMPLOYER_TOKEN}
Content-Type: application/json

{
  "status": "ACCEPTED_BY_EMPLOYER"
}

# Now status will automatically become MUTUALLY_ACCEPTED
# If employer was first, status becomes ACCEPTED_BY_EMPLOYER
# When freelancer also accepts, it becomes MUTUALLY_ACCEPTED
```

#### 9️⃣ Send Message (Either Party)
```bash
POST http://localhost:3001/api/messages

Authorization: Bearer {FREELANCER_TOKEN}
Content-Type: application/json

{
  "matchId": "{MATCH_ID}",
  "receiverId": "emp_001",
  "content": "Hi! I'm excited about this project. When would you like me to start?"
}

# Response:
{
  "message": {
    "id": "msg_001",
    "content": "Hi! I'm excited about this project...",
    "senderId": "free_001",
    "receiverId": "emp_001",
    "matchId": "match_001",
    "createdAt": "2024-02-10T10:30:00Z"
  }
}
```

#### 🔟 Submit Project (Freelancer)
```bash
POST http://localhost:3001/api/submissions

Authorization: Bearer {FREELANCER_TOKEN}
Content-Type: multipart/form-data

matchId: {MATCH_ID}
description: "Complete dashboard with all requested features. Includes responsive design, user management, product catalog, and order tracking."
files: [select file1.zip, file2.pdf, etc]

# Response:
{
  "success": true,
  "submission": {
    "id": "sub_001",
    "matchId": "match_001",
    "status": "PENDING_REVIEW",
    "files": [
      {
        "name": "dashboard.zip",
        "url": "/submissions/match_001/1707556200000-dashboard.zip",
        "size": 5242880
      }
    ],
    "submittedAt": "2024-02-10T10:45:00Z"
  }
}

# Save: SUBMISSION_ID = submission.id
```

#### 1️⃣1️⃣ Review Submission (Employer)

**Option A: Approve**
```bash
PATCH http://localhost:3001/api/submissions/{SUBMISSION_ID}

Authorization: Bearer {EMPLOYER_TOKEN}
Content-Type: application/json

{
  "action": "approve"
}

# Response:
{
  "success": true,
  "submission": {
    "id": "sub_001",
    "status": "APPROVED",
    "validatedAt": "2024-02-10T11:00:00Z"
  },
  "paymentCreated": {
    "id": "pay_001",
    "amount": 50000,
    "status": "PENDING"
  }
}

# Save: PAYMENT_ID = paymentCreated.id
```

**Option B: Request Revision**
```bash
PATCH http://localhost:3001/api/submissions/{SUBMISSION_ID}

Authorization: Bearer {EMPLOYER_TOKEN}
Content-Type: application/json

{
  "action": "request_revision",
  "feedback": "Great work! Could you please adjust the color scheme to match our brand guidelines? Update the dashboard header color from blue to red (#DC143C)"
}

# Status becomes REVISION_REQUESTED
# Freelancer can see feedback and resubmit
```

**Option C: Reject**
```bash
PATCH http://localhost:3001/api/submissions/{SUBMISSION_ID}

Authorization: Bearer {EMPLOYER_TOKEN}
Content-Type: application/json

{
  "action": "reject",
  "feedback": "The dashboard doesn't meet the project requirements. Payment calculation module is missing."
}

# Status becomes REJECTED
# Freelancer needs to contact employer about next steps
```

#### 1️⃣2️⃣ View Payments (Freelancer)
```bash
GET http://localhost:3001/api/payments

Authorization: Bearer {FREELANCER_TOKEN}

# Response:
{
  "payments": [
    {
      "id": "pay_001",
      "amount": 50000,
      "status": "PENDING",
      "match": {
        "job": {
          "title": "Build E-commerce Dashboard"
        }
      },
      "createdAt": "2024-02-10T11:00:00Z"
    }
  ]
}
```

#### 1️⃣3️⃣ Process Payment (Employer)
```bash
POST http://localhost:3001/api/payments

Authorization: Bearer {EMPLOYER_TOKEN}
Content-Type: application/json

{
  "paymentId": "pay_001",
  "paymentMethod": "bank_transfer"
}

# Payment methods: "bank_transfer", "upi", "razorpay", "stripe"

# Response:
{
  "success": true,
  "payment": {
    "id": "pay_001",
    "status": "COMPLETED",
    "transactionId": "TXN-1707556800000-a7b9c2d4e1f3",
    "paidAt": "2024-02-10T11:15:00Z"
  }
}
```

#### 1️⃣4️⃣ Check Notifications
```bash
GET http://localhost:3001/api/notifications?unreadOnly=true

Authorization: Bearer {FREELANCER_TOKEN}

# Response:
{
  "notifications": [
    {
      "id": "notif_001",
      "type": "MATCH_FOUND",
      "title": "New Job Match Found!",
      "message": "You matched with 'Build E-commerce Dashboard' with a 89% compatibility score!",
      "read": false,
      "createdAt": "2024-02-10T10:00:00Z"
    },
    {
      "id": "notif_002",
      "type": "MUTUAL_ACCEPTANCE",
      "title": "Match Accepted!",
      "message": "Employer has accepted your match! You can now start messaging.",
      "read": false,
      "createdAt": "2024-02-10T10:15:00Z"
    },
    {
      "id": "notif_008",
      "type": "PAYMENT_COMPLETED",
      "title": "Payment Received",
      "message": "You received ₹50,000 payment for 'Build E-commerce Dashboard'",
      "read": false,
      "createdAt": "2024-02-10T11:15:00Z"
    }
  ]
}
```

#### 1️⃣5️⃣ Mark Notification as Read
```bash
PATCH http://localhost:3001/api/notifications/{notif_001}/read

Authorization: Bearer {FREELANCER_TOKEN}

# Response:
{
  "success": true,
  "notification": {
    "id": "notif_001",
    "read": true
  }
}
```

---

## Common Error Responses

### 401 Unauthorized
```json
{
  "error": "Authentication required"
}
```
**Fix**: Add `Authorization: Bearer {token}` header

### 403 Forbidden
```json
{
  "error": "Only employers can post jobs"
}
```
**Fix**: Use correct user role (EMPLOYER for jobs, FREELANCER for resumes)

### 400 Bad Request
```json
{
  "error": "Title, description, skills, budget, and duration are required"
}
```
**Fix**: Check all required fields in request body

### 404 Not Found
```json
{
  "error": "Job not found"
}
```
**Fix**: Verify resource ID exists

---

## Performance Tips

1. **Pagination**: Add `?limit=10` to list endpoints
2. **Filtering**: Use status filters like `?status=PENDING`
3. **Token Caching**: Store token locally to avoid re-auth
4. **Batch Operations**: Create multiple jobs at once to trigger matching

---

## Webhook Events (For Future Integration)

When implementing external integrations, track these events:

```javascript
// Match Created
{
  event: 'match.created',
  matchId: 'match_001',
  freelancerId: 'free_001',
  jobId: 'job_001',
  score: 89
}

// Payment Completed
{
  event: 'payment.completed',
  paymentId: 'pay_001',
  amount: 50000,
  transactionId: 'TXN-...'
}

// Submission Approved
{
  event: 'submission.approved',
  submissionId: 'sub_001',
  matchId: 'match_001'
}
```

---

## Rate Limiting (Configure in Production)

Recommended limits:
- Auth endpoints: 10 requests/minute per IP
- Job creation: 20 requests/hour per user
- File uploads: 1 upload/minute per user
- Messaging: 100 messages/hour per user

---

## Security Headers (Add to Next.js)

```typescript
// next.config.ts
const securityHeaders = [
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff'
  },
  {
    key: 'X-Frame-Options',
    value: 'DENY'
  },
  {
    key: 'X-XSS-Protection',
    value: '1; mode=block'
  }
]
```

---

## Database Query Examples

View data directly in your database:

```sql
-- See all matches
SELECT * FROM Match WHERE status = 'MUTUALLY_ACCEPTED';

-- See freelancer earnings
SELECT m.userId, SUM(p.amount) as total_earned
FROM Freelancer f
JOIN Payment p ON p.freelancerId = f.id
GROUP BY f.userId;

-- See job completion rate
SELECT COUNT(*) as total_jobs, 
       SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) as completed
FROM Job;
```

---

## Frontend Integration Example

```typescript
// React Hook for API calls
const useApi = (token: string) => {
  const submitProject = async (matchId: string, files: File[], description: string) => {
    const formData = new FormData();
    formData.append('matchId', matchId);
    formData.append('description', description);
    files.forEach(file => formData.append('files', file));

    const response = await fetch('/api/submissions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: formData
    });
    return response.json();
  };

  return { submitProject };
};
```

---

This guide provides everything needed to test and interact with the complete freelancer platform API!
