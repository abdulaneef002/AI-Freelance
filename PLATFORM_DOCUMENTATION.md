# AI-Powered Freelancing Platform for India
## Complete Documentation

## 📁 Folder Structure

```
my-project/
├── prisma/
│   └── schema.prisma              # Database schema definition
├── db/
│   └── custom.db                  # SQLite database file
├── src/
│   ├── app/
│   │   ├── api/                   # API routes
│   │   │   ├── auth/
│   │   │   │   ├── signup/
│   │   │   │   │   └── route.ts   # POST - User signup
│   │   │   │   └── login/
│   │   │   │       └── route.ts   # POST - User login
│   │   │   ├── jobs/
│   │   │   │   ├── route.ts       # GET, POST - Job operations
│   │   │   │   └── [id]/
│   │   │   │       └── route.ts   # GET, DELETE - Job details
│   │   │   ├── freelancers/
│   │   │   │   └── route.ts       # GET, POST - Freelancer profiles
│   │   │   ├── resumes/
│   │   │   │   └── route.ts       # POST - Resume upload & AI parsing
│   │   │   ├── matches/
│   │   │   │   ├── route.ts       # GET - Get matches
│   │   │   │   └── [id]/
│   │   │   │       └── route.ts   # PATCH - Update match status
│   │   │   └── messages/
│   │   │       ├── route.ts       # GET, POST - Messages
│   │   │       └── [id]/
│   │   │           └── read/
│   │   │               └── route.ts # PATCH - Mark as read
│   │   ├── page.tsx                # Main frontend page
│   │   ├── layout.tsx              # Root layout
│   │   └── globals.css             # Global styles
│   ├── components/
│   │   └── ui/                     # shadcn/ui components
│   ├── hooks/
│   │   ├── use-mobile.ts           # Mobile detection hook
│   │   └── use-toast.ts            # Toast notifications
│   └── lib/
│       ├── db.ts                   # Prisma client
│       ├── auth.ts                 # JWT authentication
│       └── utils.ts                # Utility functions
├── public/
│   └── resumes/                   # Uploaded resumes
├── mini-services/                  # WebSocket services
├── prisma/schema.prisma            # Database schema
├── package.json
└── next.config.ts
```

---

## 🗄️ Database Schema

### Core Tables

#### User
```sql
- id (String, Primary Key)
- email (String, Unique)
- password (String, Hashed)
- name (String, Optional)
- role (Enum: EMPLOYER | FREELANCER)
- phone (String, Optional)
- location (String, Optional)
- createdAt (DateTime)
- updatedAt (DateTime)
```

#### Freelancer
```sql
- id (String, Primary Key)
- userId (String, Unique, FK → User)
- skills (String, JSON array)
- experienceYears (Int)
- education (String, JSON array, Optional)
- projects (String, JSON array, Optional)
- isFresher (Boolean)
- aiExtractedAt (DateTime, Optional)
- bio (String, Optional)
- resumeUrl (String, Optional)
- hourlyRate (Int, Optional)
- completedJobs (Int)
- totalEarnings (Int)
- createdAt (DateTime)
- updatedAt (DateTime)
```

#### Job
```sql
- id (String, Primary Key)
- title (String)
- description (String)
- skills (String, JSON array)
- location (String, Optional)
- budget (Int, INR)
- duration (String)
- jobType (Enum: FULL_TIME | PART_TIME | CONTRACT | PROJECT)
- aiSkills (String, JSON array, Optional)
- aiMinBudget (Int, Optional)
- aiMaxBudget (Int, Optional)
- employerId (String, FK → User)
- status (Enum: OPEN | IN_PROGRESS | COMPLETED | CANCELLED)
- createdAt (DateTime)
- updatedAt (DateTime)
```

#### Resume
```sql
- id (String, Primary Key)
- freelancerId (String, FK → Freelancer)
- fileName (String)
- fileUrl (String)
- fileSize (Int)
- fileType (String)
- rawText (String, Optional)
- skills (String, JSON array)
- experience (String, JSON array, Optional)
- education (String, JSON array, Optional)
- projects (String, JSON array, Optional)
- uploadedAt (DateTime)
```

#### Match
```sql
- id (String, Primary Key)
- jobId (String, FK → Job)
- freelancerId (String, FK → Freelancer)
- employerId (String, FK → User)
- skillMatchScore (Float, 0-100)
- budgetMatchScore (Float, 0-100)
- overallScore (Float, 0-100)
- status (Enum: PENDING | ACCEPTED_BY_EMPLOYER | ACCEPTED_BY_FREELANCER | MUTUALLY_ACCEPTED | REJECTED)
- createdAt (DateTime)
- updatedAt (DateTime)
- Unique constraint: [jobId, freelancerId]
```

#### Message
```sql
- id (String, Primary Key)
- content (String)
- senderId (String, FK → User)
- receiverId (String, FK → User)
- matchId (String, FK → Match)
- read (Boolean)
- createdAt (DateTime)
```

---

## 🔌 API Endpoints

### Authentication

#### POST /api/auth/signup
Create a new user account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securePassword123",
  "name": "John Doe",
  "role": "FREELANCER" // or "EMPLOYER"
}
```

**Response:**
```json
{
  "message": "User created successfully",
  "user": {
    "id": "clxxx...",
    "email": "user@example.com",
    "name": "John Doe",
    "role": "FREELANCER"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

#### POST /api/auth/login
Authenticate user and get JWT token.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securePassword123"
}
```

**Response:**
```json
{
  "message": "Login successful",
  "user": {
    "id": "clxxx...",
    "email": "user@example.com",
    "name": "John Doe",
    "role": "FREELANCER"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

---

### Jobs

#### GET /api/jobs
List all jobs or filter by query parameters.

**Query Parameters:**
- `search` (string) - Search in title and description
- `location` (string) - Filter by location
- `limit` (number, default: 20) - Number of results

**Response:**
```json
{
  "jobs": [
    {
      "id": "clxxx...",
      "title": "React Developer for E-commerce",
      "description": "Looking for an experienced React developer...",
      "skills": ["React", "Next.js", "TypeScript"],
      "location": "Mumbai",
      "budget": 150000,
      "duration": "3 months",
      "jobType": "FULL_TIME",
      "aiMinBudget": 120000,
      "aiMaxBudget": 180000,
      "status": "OPEN",
      "employer": {
        "id": "clxxx...",
        "name": "Company Name",
        "email": "company@example.com"
      },
      "createdAt": "2024-01-15T10:00:00Z"
    }
  ]
}
```

#### POST /api/jobs
Create a new job posting.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "title": "React Developer for E-commerce",
  "description": "Looking for an experienced React developer to build an e-commerce platform...",
  "skills": "React, Next.js, TypeScript, Tailwind CSS",
  "location": "Mumbai",
  "budget": 150000,
  "duration": "3 months",
  "jobType": "FULL_TIME"
}
```

**Response:**
```json
{
  "message": "Job created successfully",
  "job": {
    "id": "clxxx...",
    "title": "React Developer for E-commerce",
    "description": "...",
    "skills": "[\"React\",\"Next.js\",\"TypeScript\"]",
    "aiSkills": "[\"React\",\"Next.js\",\"TypeScript\",\"JavaScript\"]",
    "location": "Mumbai",
    "budget": 150000,
    "aiMinBudget": 120000,
    "aiMaxBudget": 180000,
    "duration": "3 months",
    "jobType": "FULL_TIME",
    "employerId": "clxxx...",
    "status": "OPEN",
    "createdAt": "2024-01-15T10:00:00Z"
  }
}
```

#### GET /api/jobs/[id]
Get a specific job by ID with applications.

**Response:**
```json
{
  "job": {
    "id": "clxxx...",
    "title": "React Developer for E-commerce",
    "description": "...",
    "employer": {
      "id": "clxxx...",
      "name": "Company Name",
      "email": "company@example.com",
      "location": "Mumbai"
    },
    "applications": [
      {
        "id": "clxxx...",
        "coverLetter": "I am interested in this position...",
        "matchScore": 85,
        "status": "PENDING",
        "freelancer": {
          "id": "clxxx...",
          "user": {
            "name": "John Doe",
            "email": "john@example.com"
          }
        }
      }
    ]
  }
}
```

#### DELETE /api/jobs/[id]
Delete a job posting.

**Headers:**
```
Authorization: Bearer <token>
```

---

### Freelancers

#### GET /api/freelancers
Get all freelancers or specific freelancer profile.

**Query Parameters:**
- `userId` (string) - Get specific freelancer's profile

**Response:**
```json
{
  "freelancers": [
    {
      "id": "clxxx...",
      "userId": "clxxx...",
      "user": {
        "id": "clxxx...",
        "name": "John Doe",
        "email": "john@example.com",
        "location": "Mumbai"
      },
      "skills": "[\"React\",\"Next.js\",\"TypeScript\"]",
      "experienceYears": 5,
      "hourlyRate": 500,
      "completedJobs": 12,
      "totalEarnings": 850000
    }
  ]
}
```

#### POST /api/freelancers
Create or update freelancer profile.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "bio": "Experienced full-stack developer specializing in React and Node.js...",
  "skills": "React, Next.js, TypeScript, Node.js, MongoDB",
  "experienceYears": 5,
  "education": [
    {
      "degree": "B.Tech Computer Science",
      "institution": "IIT Bombay",
      "year": "2019"
    }
  ],
  "projects": [
    {
      "name": "E-commerce Platform",
      "description": "Built a full-stack e-commerce platform",
      "technologies": ["React", "Node.js", "MongoDB"]
    }
  ],
  "hourlyRate": 500
}
```

---

### Resumes

#### POST /api/resumes
Upload and parse resume with AI.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

**Request Body (FormData):**
```
file: <resume.pdf or resume.docx>
```

**Response:**
```json
{
  "message": "Resume uploaded and parsed successfully",
  "resume": {
    "id": "clxxx...",
    "freelancerId": "clxxx...",
    "fileName": "resume.pdf",
    "fileUrl": "/resumes/clxxx-1234567890-resume.pdf",
    "fileSize": 102400,
    "fileType": "application/pdf",
    "skills": "[\"React\",\"Next.js\",\"TypeScript\",\"Node.js\"]",
    "experience": "[{\"title\":\"Senior Developer\",\"company\":\"Tech Corp\",\"duration\":\"2 years\"}]",
    "education": "[{\"degree\":\"B.Tech\",\"institution\":\"IIT\",\"year\":\"2019\"}]",
    "projects": "[{\"name\":\"Project X\",\"description\":\"...\","technologies\":[\"React\",\"Node.js\"]}]",
    "uploadedAt": "2024-01-15T10:00:00Z"
  },
  "extractedData": {
    "skills": ["React", "Next.js", "TypeScript", "Node.js"],
    "experience": [
      {
        "title": "Senior Developer",
        "company": "Tech Corp",
        "duration": "2 years"
      }
    ],
    "education": [
      {
        "degree": "B.Tech",
        "institution": "IIT",
        "year": "2019"
      }
    ],
    "projects": [
      {
        "name": "Project X",
        "description": "...",
        "technologies": ["React", "Node.js"]
      }
    ],
    "isFresher": false,
    "experienceYears": 5
  }
}
```

---

### Matches

#### GET /api/matches
Get matches for current user.

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `status` (string) - Filter by status
- `minScore` (number, default: 0) - Minimum match score

**Response:**
```json
{
  "matches": [
    {
      "id": "clxxx...",
      "jobId": "clxxx...",
      "freelancerId": "clxxx...",
      "employerId": "clxxx...",
      "skillMatchScore": 85,
      "budgetMatchScore": 70,
      "overallScore": 79,
      "status": "PENDING",
      "job": {
        "id": "clxxx...",
        "title": "React Developer for E-commerce",
        "description": "...",
        "budget": 150000,
        "employer": {
          "name": "Company Name"
        }
      },
      "freelancer": {
        "id": "clxxx...",
        "user": {
          "name": "John Doe",
          "email": "john@example.com"
        },
        "hourlyRate": 500
      }
    }
  ]
}
```

#### PATCH /api/matches/[id]
Update match status.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "status": "ACCEPTED_BY_EMPLOYER"
}
```

**Valid Status Transitions:**
- Employer: `PENDING` → `ACCEPTED_BY_EMPLOYER` or `REJECTED`
- Employer: `ACCEPTED_BY_FREELANCER` → `MUTUALLY_ACCEPTED`
- Freelancer: `PENDING` → `ACCEPTED_BY_FREELANCER` or `REJECTED`
- Freelancer: `ACCEPTED_BY_EMPLOYER` → `MUTUALLY_ACCEPTED`

---

### Messages

#### GET /api/messages?matchId=xxx
Get messages for a specific match.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "messages": [
    {
      "id": "clxxx...",
      "content": "Hi, I'm interested in the job.",
      "senderId": "clxxx...",
      "receiverId": "clxxx...",
      "matchId": "clxxx...",
      "read": true,
      "sender": {
        "id": "clxxx...",
        "name": "John Doe",
        "email": "john@example.com"
      },
      "receiver": {
        "id": "clxxx...",
        "name": "Company",
        "email": "company@example.com"
      },
      "createdAt": "2024-01-15T10:00:00Z"
    }
  ]
}
```

#### POST /api/messages
Send a message.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "matchId": "clxxx...",
  "content": "Hi, I'm interested in the job.",
  "receiverId": "clxxx..."
}
```

**Response:**
```json
{
  "message": "Message sent successfully",
  "message": {
    "id": "clxxx...",
    "content": "Hi, I'm interested in the job.",
    "senderId": "clxxx...",
    "receiverId": "clxxx...",
    "matchId": "clxxx...",
    "read": false,
    "createdAt": "2024-01-15T10:00:00Z"
  }
}
```

#### PATCH /api/messages/[id]/read
Mark message as read.

**Headers:**
```
Authorization: Bearer <token>
```

---

## 🧠 AI Module Implementation

### Skill Matching Algorithm

The matching algorithm uses a two-factor scoring system:

1. **Skill Match Score (60% weight):** Compares required job skills with freelancer's skills
2. **Budget Match Score (40% weight):** Evaluates if freelancer's rate aligns with job budget

```typescript
// File: src/app/api/jobs/route.ts

function calculateMatchScore(
  jobSkills: string[],
  freelancerSkills: string[],
  jobBudget: number,
  freelancerRate: number
): {
  skillMatchScore: number;
  budgetMatchScore: number;
  overallScore: number;
} {
  // Normalize skills to lowercase for comparison
  const normalizedJobSkills = jobSkills.map(s => s.toLowerCase().trim());
  const normalizedFreelancerSkills = freelancerSkills.map(s => s.toLowerCase().trim());

  // Find matching skills (fuzzy matching)
  const matchingSkills = normalizedJobSkills.filter(skill =>
    normalizedFreelancerSkills.some(fSkill =>
      fSkill.includes(skill) || skill.includes(fSkill)
    )
  );

  // Calculate skill match score (0-100)
  const skillMatchScore = jobSkills.length > 0
    ? (matchingSkills.length / jobSkills.length) * 100
    : 0;

  // Calculate budget match score (0-100)
  let budgetMatchScore = 50; // Default neutral score

  if (freelancerRate > 0) {
    const estimatedHours = jobBudget / freelancerRate;

    // Evaluate if the budget allows reasonable working hours
    if (estimatedHours >= 50) {
      budgetMatchScore = 80;  // Budget is generous
    } else if (estimatedHours >= 20) {
      budgetMatchScore = 60;  // Budget is reasonable
    } else {
      budgetMatchScore = 30;  // Budget is tight
    }
  }

  // Calculate overall score (weighted average)
  const overallScore = (skillMatchScore * 0.6) + (budgetMatchScore * 0.4);

  return {
    skillMatchScore: Math.round(skillMatchScore),
    budgetMatchScore: Math.round(budgetMatchScore),
    overallScore: Math.round(overallScore)
  };
}
```

### Resume Parsing with AI

The system uses LLM to extract structured information from resumes:

```typescript
// File: src/app/api/resumes/route.ts

import { LLM } from 'z-ai-web-dev-sdk';

const llm = new LLM({
  apiKey: process.env.AI_API_KEY || ''
});

async function parseResume(resumeText: string) {
  const aiPrompt = `Analyze this resume text and extract the following information in JSON format:
{
  "skills": ["skill1", "skill2", ...],
  "experience": [
    {
      "title": "Job Title",
      "company": "Company Name",
      "duration": "1 year"
    }
  ],
  "education": [
    {
      "degree": "Degree",
      "institution": "University",
      "year": "2020"
    }
  ],
  "projects": [
    {
      "name": "Project Name",
      "description": "Brief description",
      "technologies": ["tech1", "tech2"]
    }
  ],
  "isFresher": boolean,
  "experienceYears": number
}

Resume Text: ${resumeText}

Return ONLY the JSON, no other text.`;

  const aiResponse = await llm.chat({
    messages: [
      {
        role: 'system',
        content: 'You are an expert resume parser specializing in Indian job market. Extract accurate and structured information from resumes.'
      },
      {
        role: 'user',
        content: aiPrompt
      }
    ]
  });

  const aiContent = aiResponse.choices[0].message.content;
  return JSON.parse(aiContent.replace(/```json\n?|\n?```/g, ''));
}
```

### Fresher Detection

The system automatically detects freshers based on experience:

```typescript
function detectFresher(experienceYears: number, experienceArray: any[]): boolean {
  // Primary check: Experience years
  if (experienceYears < 1) {
    return true;
  }

  // Secondary check: Parse experience array
  if (experienceArray && experienceArray.length > 0) {
    const totalExperience = experienceArray.reduce((total: number, exp: any) => {
      // Parse duration strings like "2 years", "6 months"
      const match = exp.duration.match(/(\d+)\s*(years?|months?)/i);
      if (match) {
        const value = parseInt(match[1]);
        const unit = match[2].toLowerCase();
        if (unit.includes('year')) {
          return total + value;
        } else if (unit.includes('month')) {
          return total + (value / 12);
        }
      }
      return total;
    }, 0);

    return totalExperience < 1;
  }

  return false;
}
```

### AI-Based Price Validation

The system validates job budgets using AI:

```typescript
// File: src/app/api/jobs/route.ts

async function validateJobBudget(jobData: {
  title: string;
  description: string;
  skills: string[];
  budget: number;
  duration: string;
}): Promise<{
  isValid: boolean;
  minBudget: number;
  maxBudget: number;
  suggestions: string[];
}> {
  const aiPrompt = `Analyze this job posting and provide budget estimation for the Indian market:

Job Title: ${jobData.title}
Description: ${jobData.description}
Required Skills: ${jobData.skills.join(', ')}
Duration: ${jobData.duration}
Proposed Budget: ₹${jobData.budget}

Provide your analysis in JSON format:
{
  "minBudget": number,
  "maxBudget": number,
  "marketRate": "low" | "medium" | "high",
  "reasoning": "Brief explanation",
  "suggestions": ["suggestion1", "suggestion2"]
}

Return ONLY the JSON, no other text.`;

  const aiResponse = await llm.chat({
    messages: [
      {
        role: 'system',
        content: 'You are an expert in Indian job market salary estimation. Consider factors like experience level, location, skill demand, and project complexity.'
      },
      {
        role: 'user',
        content: aiPrompt
      }
    ]
  });

  const aiContent = aiResponse.choices[0].message.content;
  const aiData = JSON.parse(aiContent.replace(/```json\n?|\n?```/g, ''));

  return {
    isValid: jobData.budget >= aiData.minBudget && jobData.budget <= aiData.maxBudget,
    minBudget: aiData.minBudget,
    maxBudget: aiData.maxBudget,
    suggestions: aiData.suggestions
  };
}
```

---

## 🎨 Frontend Features

### Page Views

#### 1. Jobs Tab
- Post new jobs with detailed form
- Search and filter jobs
- View job details with required skills, location, budget, and duration
- AI-estimated budget ranges displayed

#### 2. Matches Tab
- View matched freelancers with match scores
- Accept/reject matches
- Detailed skill matching breakdown
- Profile previews

#### 3. Messages Tab
- Real-time messaging interface
- Conversation list with unread indicators
- Chat with matched freelancers/employers
- Only enabled after mutual acceptance

#### 4. Profile Tab
- Resume upload with AI parsing
- Edit profile information
- Add skills, experience, projects
- View job history and earnings
- Rating display

### UI Components Used
- Card, CardHeader, CardContent
- Button, Input, Textarea
- Tabs, TabsList, TabsTrigger, TabsContent
- Dialog, DialogContent
- Select, SelectTrigger, SelectValue
- Badge
- ScrollArea
- Avatar

---

## 🔐 Security Features

1. **JWT Authentication**: Secure token-based authentication
2. **Password Hashing**: Using bcrypt with salt rounds of 12
3. **Role-Based Access**: Different permissions for employers and freelancers
4. **Authorization Checks**: Every API endpoint validates user permissions
5. **Messaging Restrictions**: Only enabled after mutual acceptance
6. **File Upload Validation**: Type and size restrictions for resumes

---

## 📊 AI Capabilities

### 1. Resume Parsing
- Extract skills, experience, education, projects
- Detect fresher status
- Calculate experience years
- Parse Indian resume formats

### 2. Skill Matching
- Fuzzy skill matching algorithm
- Weighted scoring system
- Budget alignment evaluation
- Real-time match calculation

### 3. Price Validation
- AI-powered budget estimation
- Market rate analysis
- Indian salary benchmarks
- Suggestions for budget adjustments

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
bun install
```

### 2. Set Up Database
```bash
bun run db:push
```

### 3. Configure Environment Variables
Create a `.env` file:
```
DATABASE_URL="file:./db/custom.db"
JWT_SECRET="your-secret-key-change-in-production"
AI_API_KEY="your-ai-api-key"
```

### 4. Run Development Server
```bash
bun run dev
```

### 5. Access the Application
Open your browser and navigate to the Preview Panel.

---

## 📝 Usage Examples

### Creating a Job as Employer

```typescript
// POST /api/auth/signup
const signupResponse = await fetch('/api/auth/signup', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'employer@company.com',
    password: 'securePassword123',
    name: 'Company Name',
    role: 'EMPLOYER'
  })
});

const { token } = await signupResponse.json();

// POST /api/jobs
const jobResponse = await fetch('/api/jobs', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    title: 'React Developer for E-commerce',
    description: 'Looking for an experienced React developer...',
    skills: 'React, Next.js, TypeScript',
    location: 'Mumbai',
    budget: 150000,
    duration: '3 months',
    jobType: 'FULL_TIME'
  })
});
```

### Applying as Freelancer

```typescript
// Sign up as freelancer
const signupResponse = await fetch('/api/auth/signup', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'freelancer@example.com',
    password: 'securePassword123',
    name: 'John Doe',
    role: 'FREELANCER'
  })
});

const { token } = await signupResponse.json();

// Upload resume
const formData = new FormData();
formData.append('file', resumeFile);

const uploadResponse = await fetch('/api/resumes', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`
  },
  body: formData
});

// Update profile
const profileResponse = await fetch('/api/freelancers', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    bio: 'Experienced full-stack developer...',
    skills: 'React, Next.js, TypeScript',
    experienceYears: 5,
    hourlyRate: 500
  })
});
```

### Viewing Matches and Messaging

```typescript
// Get matches
const matchesResponse = await fetch('/api/matches?minScore=50', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

const { matches } = await matchesResponse.json();

// Accept a match
await fetch(`/api/matches/${matches[0].id}`, {
  method: 'PATCH',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({ status: 'ACCEPTED_BY_FREELANCER' })
});

// Send message (after mutual acceptance)
await fetch('/api/messages', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    matchId: matches[0].id,
    content: 'Hi, I\'m interested in the job.',
    receiverId: matches[0].employerId
  })
});
```

---

## 🎯 Key Features Summary

1. **AI-Powered Matching**: Intelligent skill matching with fuzzy algorithms
2. **Resume Parsing**: Automatic extraction of skills, experience, and projects
3. **Price Validation**: AI-based budget estimation for Indian market
4. **Fresher Detection**: Automatic identification of entry-level candidates
5. **Role-Based Access**: Separate flows for employers and freelancers
6. **Secure Messaging**: Messaging enabled only after mutual acceptance
7. **Responsive Design**: Mobile-first design inspired by Indeed
8. **Real-time Updates**: Instant match calculation and notification

---

## 📈 Future Enhancements

1. WebSocket integration for real-time messaging
2. Email notifications for new matches and messages
3. Advanced analytics dashboard
4. Video interview integration
5. Payment gateway integration
6. Escrow system for secure payments
7. Multi-language support for Indian languages
8. Location-based job recommendations
9. Skill assessment tests
10. Badge and certification system

---

## 🤝 Contributing

This platform is built using:
- **Next.js 16** - React framework with App Router
- **TypeScript 5** - Type-safe development
- **Prisma** - Modern ORM for database
- **SQLite** - Lightweight database (can be upgraded to PostgreSQL)
- **shadcn/ui** - Beautiful UI components
- **Tailwind CSS 4** - Utility-first styling
- **z-ai-web-dev-sdk** - AI capabilities
- **Jose** - JWT authentication
- **Bcryptjs** - Password hashing

---

## 📄 License

This project is built as a demonstration of AI-powered freelancing platform capabilities.
