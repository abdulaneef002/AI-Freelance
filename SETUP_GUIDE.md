# Freelancer Matching Platform - Complete Setup & Documentation

## Overview

This is a comprehensive AI-powered freelancer matching platform built with Next.js, Prisma, and MySQL. It includes:

- **Resume Parsing**: AI-powered extraction of skills and experience from resumes
- **Intelligent Matching**: Algorithm that matches freelancers with jobs based on skills, experience, and budget
- **Pricing Analysis**: Market-based pricing recommendations for both freelancers and employers
- **Real-time Messaging**: Communication between matched employers and freelancers
- **MySQL Database**: All user data, resumes, matches, and conversations stored securely

## Prerequisites

- Node.js 18+ and npm/yarn
- MySQL 8.0+
- Google OAuth credentials (for Gmail login)
- Claude/OpenAI API key (for resume parsing)

## Installation & Setup

### 1. Environment Configuration

Create a `.env.local` file in the root directory with the following variables:

```env
# Database
DATABASE_URL="mysql://username:password@localhost:3306/freelancer_db"

# JWT
JWT_SECRET="your-super-secret-jwt-key-change-in-production"

# Google OAuth (get from Google Cloud Console)
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-nextauth-secret"

# Claude API (for resume parsing)
ANTHROPIC_API_KEY="your-claude-api-key"

# Optional: Email notifications (if implementing)
EMAIL_SERVICE="sendgrid" # or "nodemailer"
SENDGRID_API_KEY="your-sendgrid-key"
EMAIL_FROM="noreply@freelancerplatform.com"
```

### 2. Database Setup

#### Create MySQL Database

```sql
CREATE DATABASE freelancer_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

#### Initialize Prisma

```bash
# Install dependencies
npm install

# Push schema to database
npm run db:push

# Or use migrations (recommended for production)
npm run db:migrate
```

### 3. Install Dependencies

```bash
npm install

# Additional packages needed:
npm install pdf-parse mammoth @anthropic-ai/sdk

# For email notifications (optional):
npm install nodemailer
npm install --save-dev @types/nodemailer
```

### 4. Start Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:3000`.

## API Endpoints

### Authentication

**POST /api/auth/signup**
- Register new user (freelancer or employer)
- Body: `{ email, password, name, role }`

**POST /api/auth/login**
- Login with email/password
- Body: `{ email, password }`
- Returns: JWT token

**GET /api/auth/[...nextauth]**
- NextAuth OAuth endpoints (Gmail login)

### Resumes

**POST /api/resumes**
- Upload and parse resume
- Required: Bearer token
- Body: FormData with `file` (PDF, DOCX, or TXT)
- Returns: Parsed skills, experience, education, projects

**GET /api/resumes**
- Get user's uploaded resumes
- Required: Bearer token
- Returns: List of resumes with parsed data

### Jobs

**GET /api/jobs**
- List all jobs
- Query params: `search`, `location`, `status`, `limit`
- Returns: Job listings with details

**POST /api/jobs**
- Create new job (employers only)
- Required: Bearer token with EMPLOYER role
- Body:
  ```json
  {
    "title": "Senior React Developer",
    "description": "...",
    "skills": ["React", "TypeScript", "Node.js"],
    "budget": 150000,
    "duration": "3 months",
    "location": "Remote",
    "jobType": "PROJECT"
  }
  ```
- Creates automatic matches with suitable freelancers

### Matches

**GET /api/matches**
- Get matches for current user
- Required: Bearer token
- Query params: `status` (PENDING, ACCEPTED_BY_EMPLOYER, ACCEPTED_BY_FREELANCER, MUTUALLY_ACCEPTED, REJECTED), `minScore`
- Returns: Matching job/freelancer details with compatibility scores

**PATCH /api/matches/[id]**
- Accept or decline a match
- Required: Bearer token
- Body: `{ status: "ACCEPTED_BY_EMPLOYER" | "ACCEPTED_BY_FREELANCER" | "REJECTED" }`
- Triggers notifications when both accept

### Messages

**GET /api/messages?matchId=[id]**
- Get messages for a match
- Required: Bearer token
- Only works if match status is MUTUALLY_ACCEPTED
- Returns: Conversation history

**POST /api/messages**
- Send message to matched party
- Required: Bearer token
- Body:
  ```json
  {
    "matchId": "...",
    "content": "...",
    "receiverId": "..."
  }
  ```

### Dashboard

**GET /api/dashboard**
- Get complete dashboard data for current user
- Required: Bearer token
- Returns:
  - For Employers: Jobs, matches, statistics, conversations
  - For Freelancers: Profile, skills, earnings, matches, job history

### Pricing

**GET /api/pricing?type=freelancer**
- Get pricing analysis for freelancer
- Required: Bearer token
- Returns: Suggested hourly rate based on skills and experience

**GET /api/pricing?type=job&jobId=[id]**
- Get budget analysis for a job
- Returns: Estimated budget range based on required skills

**POST /api/pricing/suggest**
- Get pricing suggestions
- Body:
  ```json
  {
    "type": "freelancer" | "job",
    "skills": ["React", "Node.js"],
    "experienceYears": 5,
    "durationDays": 30
  }
  ```

### Data Viewing

**GET /api/data/[resource]**
- View stored data in MySQL database
- Resources: `users`, `freelancers`, `jobs`, `resumes`, `matches`, `messages`, `job-history`
- Required: Bearer token
- Query params: `limit`, `offset`
- Returns: Paginated data with full details

Examples:
- `GET /api/data/users` - View your profile
- `GET /api/data/freelancers` - View your freelancer profile (freelancers only)
- `GET /api/data/jobs` - View jobs you posted (employers) or available jobs (freelancers)
- `GET /api/data/resumes` - View your uploaded resumes (freelancers only)
- `GET /api/data/matches` - View your matches
- `GET /api/data/messages` - View your messages
- `GET /api/data/job-history` - View completed jobs and earnings (freelancers only)

## Key Features

### 1. AI-Powered Resume Parsing

- Upload PDF, DOCX, or TXT resumes
- Automatically extract:
  - Technical skills
  - Years of experience
  - Education details
  - Project history
- Uses Claude 3.5 Sonnet for intelligent parsing

### 2. Intelligent Job Matching

Algorithm considers:
- **Skill Match (50% weight)**: Compares freelancer skills with job requirements
- **Budget Match (30% weight)**: Evaluates if freelancer's rate aligns with job budget
- **Experience Match (20% weight)**: Checks if freelancer has required experience level

Match scores:
- 0-25%: Poor fit
- 25-50%: Possible fit
- 50-75%: Good fit
- 75-100%: Excellent fit

### 3. Market-Based Pricing

Analyzes hourly rates based on:
- **Skill demand**: High-demand skills (Kubernetes, ML, etc.) command premium rates
- **Experience level**: Senior engineers (10+ years) earn 1.8x base rate
- **Market data**: Real market rates for Indian tech professionals

Examples:
- React Developer (3 years exp): ₹550-1000/hour
- Kubernetes specialist (7 years exp): ₹950-1875/hour
- ML Engineer (5 years exp): ₹1080-1800/hour

### 4. Notifications System

Automatic notifications for:
- New job matches found
- Match accepted by employer/freelancer
- Mutual acceptance
- New messages
- (Email notifications require email service setup)

### 5. Secure Authentication

- Email/password registration and login
- Gmail OAuth integration
- JWT-based authentication
- Role-based access control (EMPLOYER vs FREELANCER)

## Database Schema

### Key Tables

**users**
- Authentication and basic profile
- Roles: EMPLOYER or FREELANCER

**freelancers**
- Freelancer-specific profile
- Skills, experience, education, projects
- Hourly rate, bio, resume URL

**resumes**
- Uploaded resume files
- AI-extracted text and structured data
- Multiple resumes per freelancer

**jobs**
- Job postings by employers
- Required skills, budget, duration
- All jobs stored and searchable

**matches**
- Automatic AI-generated matches
- Compatibility scores
- Status tracking (pending, accepted, etc.)

**messages**
- Messages between matched parties
- Only available after mutual acceptance
- Read status tracking

**job_history**
- Completed jobs record
- Actual rates, duration, ratings, reviews

## Usage Examples

### 1. Freelancer Workflow

```bash
# 1. Sign up as freelancer
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "freelancer@example.com",
    "password": "secure_password",
    "name": "John Developer",
    "role": "FREELANCER"
  }'

# Response includes JWT token

# 2. Upload resume
curl -X POST http://localhost:3000/api/resumes \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@resume.pdf"

# 3. View profile and matches
curl http://localhost:3000/api/dashboard \
  -H "Authorization: Bearer YOUR_TOKEN"

# 4. View available jobs
curl "http://localhost:3000/api/jobs?search=react" \
  -H "Authorization: Bearer YOUR_TOKEN"

# 5. Accept a match
curl -X PATCH http://localhost:3000/api/matches/MATCH_ID \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status": "ACCEPTED_BY_FREELANCER"}'

# 6. Start messaging (after mutual acceptance)
curl -X POST http://localhost:3000/api/messages \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "matchId": "MATCH_ID",
    "receiverId": "EMPLOYER_ID",
    "content": "Hello, I am interested in this project!"
  }'
```

### 2. Employer Workflow

```bash
# 1. Sign up as employer
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "employer@company.com",
    "password": "secure_password",
    "name": "Company Name",
    "role": "EMPLOYER"
  }'

# 2. Create a job
curl -X POST http://localhost:3000/api/jobs \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Build React Dashboard",
    "description": "Need a responsive dashboard with real-time data",
    "skills": ["React", "TypeScript", "Tailwind CSS"],
    "budget": 200000,
    "duration": "2 months",
    "location": "Remote",
    "jobType": "PROJECT"
  }'

# Automatically generates matches with suitable freelancers

# 3. View matches
curl "http://localhost:3000/api/matches" \
  -H "Authorization: Bearer YOUR_TOKEN"

# 4. Accept a match
curl -X PATCH http://localhost:3000/api/matches/MATCH_ID \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status": "ACCEPTED_BY_EMPLOYER"}'

# 5. View dashboard with all stats
curl http://localhost:3000/api/dashboard \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Deployment

### Production Checklist

- [ ] Change `JWT_SECRET` to a strong random key
- [ ] Generate `NEXTAUTH_SECRET` for production
- [ ] Setup MySQL on production server
- [ ] Configure Google OAuth for production domain
- [ ] Setup email service for notifications
- [ ] Enable HTTPS
- [ ] Setup monitoring and logging
- [ ] Regular database backups
- [ ] Update dependencies regularly

### Docker Deployment (Optional)

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## Troubleshooting

### Resume Parsing Issues

- Ensure ANTHROPIC_API_KEY is set correctly
- Check that resume file is readable (PDF, DOCX, or TXT)
- Try with a simpler resume if complex formatting causes issues

### Email Notifications Not Working

- Email service is currently stubbed - implement with your email provider
- Available options: SendGrid, Nodemailer, AWS SES, etc.

### Database Connection Errors

- Verify MySQL is running
- Check DATABASE_URL is correct
- Run `npm run db:push` to sync schema
- Check database user permissions

## Architecture

```
Frontend
  ├─ Auth pages (login, signup)
  ├─ Dashboard (stats, matches)
  ├─ Resume upload
  ├─ Job listing
  ├─ Messaging interface
  └─ Profile management

API Routes
  ├─ /api/auth/* (authentication)
  ├─ /api/resumes/* (resume management)
  ├─ /api/jobs/* (job management)
  ├─ /api/matches/* (matching system)
  ├─ /api/messages/* (messaging)
  ├─ /api/dashboard/* (user dashboard)
  ├─ /api/pricing/* (pricing analysis)
  └─ /api/data/* (data viewing)

Core Services
  ├─ lib/auth.ts (JWT, password hashing)
  ├─ lib/resumeParser.ts (AI resume parsing)
  ├─ lib/matchingAlgorithm.ts (skill matching)
  ├─ lib/pricingAlgorithm.ts (price analysis)
  ├─ lib/notifications.ts (notification system)
  └─ lib/db.ts (Prisma client)

Database
  └─ MySQL (all data)
```

## Support

For issues or questions, refer to:
- [Prisma Documentation](https://www.prisma.io/docs/)
- [Next.js Documentation](https://nextjs.org/docs)
- [Claude API Documentation](https://docs.anthropic.com)

## License

This project is part of a freelancing platform. All rights reserved.
