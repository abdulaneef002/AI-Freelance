# Quick Start Guide - Freelancer Matching Platform

## Setup Instructions

### 1. Database Setup
```bash
# Generate Prisma client
npm run db:generate

# Push the schema to your database
npm run db:push

# Optional: Reset database (CAUTION - deletes all data)
npm run db:reset
```

### 2. Environment Configuration
Create `.env.local`:
```env
# Database
DATABASE_URL="mysql://user:password@localhost:3306/freelancer"

# Authentication
NEXTAUTH_URL="http://localhost:3001"
NEXTAUTH_SECRET="your-random-secret-key-here"

# API Keys
ANTHROPIC_API_KEY="your-anthropic-api-key"

# Optional - Payment Methods
RAZORPAY_KEY_ID="your-razorpay-key"
STRIPE_SECRET_KEY="your-stripe-key"
```

### 3. Start Development Server
```bash
npm run dev
# Server runs on http://localhost:3001
```

## User Onboarding Workflow

### For Freelancers

**Step 1: Registration**
- Navigate to sign-up page
- Enter: Email, Password, Name
- Select Role: **FREELANCER**
- Click Sign Up

**Step 2: Upload Resume**
- Go to Profile → Upload Resume
- Supported formats: PDF, DOCX, TXT
- Max size: 5MB
- System automatically extracts:
  - Skills
  - Experience years
  - Education
  - Projects
  - Work history

**Step 3: View Extracted Profile**
- System shows extracted data from resume
- You can edit/add information manually
- Set hourly rate (optional - system can suggest)
- Verify all information is correct

**Step 4: Browse Matches**
- Go to Matches dashboard
- See all jobs you've been matched with
- View match scores:
  - Skill Match (% your skills match job needs)
  - Budget Match (% job budget covers your rate)
  - Overall Score (combined score)

**Step 5: Accept Match**
- Click on a job match you're interested in
- Review job details, budget, duration
- Click "Accept Match"
- Wait for employer to accept

**Step 6: Mutual Acceptance → Chat Opens**
- Once employer accepts, you can message
- Discuss project details, timeline, deliverables
- Ask clarifying questions

**Step 7: Submit Project**
- Click "Submit Project" button
- Upload project files (multiple files supported, max 50MB each)
- Add optional description
- Click "Submit Project"
- Status: PENDING_REVIEW

**Step 8: Await Approval**
- Wait for employer to review
- Possible outcomes:
  - **Approved** → Payment initiated
  - **Request Revision** → You receive feedback & resubmit
  - **Rejected** → Project not accepted

**Step 9: Payment**
- Once approved, payment is about to be processed
- You'll be notified when payment is received
- Payment added to your total earnings
- Can view payment history in Dashboard

### For Employers

**Step 1: Registration**
- Navigate to sign-up page
- Enter: Email, Password, Company Name
- Select Role: **EMPLOYER**
- Click Sign Up

**Step 2: Post a Job**
- Go to Jobs → Create New Job
- Fill in:
  - **Job Title**: e.g., "Build Next.js Dashboard"
  - **Description**: Project details, requirements, deliverables
  - **Required Skills**: e.g., React, TypeScript, Node.js
  - **Budget**: Total budget in INR
  - **Duration**: How long project should take
  - **Job Type**: Full-time, Part-time, Contract, or Project
- Click "Post Job"
- System automatically finds matching freelancers

**Step 3: Review Matches**
- Go to Matches dashboard
- See all freelancers matched to your job
- Match scores show:
  - Skill Match: How well their skills match your needs
  - Budget Match: Whether they fit your budget
  - Overall Score: Combined compatibility
- Matches ranked by Overall Score (highest first)

**Step 4: Accept/Reject Matches**
- Review freelancer's profile:
  - Name, email
  - Extracted skills & experience
  - Previous projects
  - Hourly rate
- Click "Accept Match" if interested
- Freelancer will be notified

**Step 5: Mutual Acceptance → Chat Opens**
- Once freelancer accepts your match, chat is enabled
- You can message them directly
- Discuss project specifics, timeline, modifications

**Step 6: Receive Project Submission**
- Freelancer uploads completed project files
- Notification: "Project submitted for review"
- Go to Submissions dashboard
- Download and review all files

**Step 7: Review & Provide Feedback**
- View all submitted files
- Options:
  - **Approve** → Initiates payment, project complete
  - **Request Revision** → Add feedback, freelancer resubmits
  - **Reject** → Provide feedback, project not accepted

**Step 8: Process Payment**
- Approved projects automatically create payment record
- Go to Payments dashboard
- Click "Process Payment"
- Select payment method:
  - Bank Transfer
  - UPI
  - Razorpay
  - Stripe
- Confirm payment details
- Click "Process Payment"

**Step 9: Payment Complete**
- Both parties notified of successful payment
- Transaction ID provided
- Job marked as COMPLETED
- Can view in Job History

## Notification System

### Notification Types for Freelancers
- 🎯 **MATCH_FOUND**: "You matched with Next.js Project (85% compatibility)"
- ✅ **MATCH_ACCEPTED**: "Employer accepted your match! You can now message."
- 💬 **MESSAGE_RECEIVED**: "New message from John Employer"
- 📁 **PROJECT_SUBMITTED**: "Freelancer submitted project files"
- ✔️ **PROJECT_APPROVED**: "Your project was approved! Ready for payment."
- ❌ **PROJECT_REJECTED**: "Project needs revision - feedback provided"
- ⏳ **PAYMENT_PENDING**: "Payment of ₹25,000 is pending for Next.js Project"
- 💰 **PAYMENT_COMPLETED**: "You received ₹25,000 payment!"

### Notification Types for Employers
- 🎯 **MATCH_FOUND**: (Shows your matches with freelancers)
- ✅ **MATCH_ACCEPTED**: "Freelancer accepted your match!"
- 💬 **MESSAGE_RECEIVED**: "New message from Jane Freelancer"
- 📁 **PROJECT_SUBMITTED**: "Jane Freelancer submitted project"
- ✔️ **PROJECT_APPROVED**: (After you approve)
- ❌ **PROJECT_REJECTED**: (After you reject)
- ⏳ **PAYMENT_PENDING**: "Ready to process ₹25,000 payment"
- 💰 **PAYMENT_COMPLETED**: "Payment of ₹25,000 sent to freelancer"

## Dashboard Overview

### Freelancer Dashboard
- **Matches**: All job matches with scores and actions
- **Messages**: Active conversations with employers
- **Submissions**: Project submissions and their status
- **Payments**: Incoming payments and payment history
- **Earnings**: Total earnings, completed jobs count
- **Profile**: Resume-extracted info and personal details
- **Notifications**: All system notifications

### Employer Dashboard
- **Matches**: All freelancer matches and their profiles
- **Jobs Posted**: Your active and completed jobs
- **Messages**: Conversations with freelancers
- **Submissions**: Received project submissions for review
- **Payments**: Pending and completed payments
- **Job History**: Completed projects and freelancer reviews
- **Notifications**: All system notifications

## API Reference Quick Links

### Authentication
```
POST /api/auth/signup - Create account
POST /api/auth/login - Login
```

### Jobs
```
POST /api/jobs - Post new job
GET /api/jobs - Browse all jobs
GET /api/jobs/[id] - View job details
```

### Matches
```
GET /api/matches - View your matches
POST /api/matches - Trigger auto-matching for a job
PATCH /api/matches/[id] - Accept/reject match
```

### Messages
```
POST /api/messages - Send message
GET /api/messages - Get chat history
PATCH /api/messages/[id]/read - Mark as read
```

### Submissions
```
POST /api/submissions - Submit project
GET /api/submissions - View submissions
PATCH /api/submissions/[id] - Review submission (approve/reject/request-revision)
```

### Payments
```
POST /api/payments - Process payment
GET /api/payments - View payments
```

### Notifications
```
GET /api/notifications - Get notifications
PATCH /api/notifications/[id]/read - Mark notification as read
```

## Common Workflows

### Publishing a Job (Employer)
1. `POST /api/jobs` → Job created
2. System auto-initiates `/api/matches` on job creation
3. Matches found & freelancers notified
4. Freelancers see it in their matches dashboard

### Getting Matched to a Job (Freelancer)
1. Employer posts job
2. System calculates match score
3. If score ≥ 25%, Match created
4. You receive MATCH_FOUND notification
5. Match appears in your Matches dashboard

### Accepting a Job (Freelancer)
1. See match in Matches dashboard
2. Review job details & match scores
3. Click "Accept Match"
4. Status: ACCEPTED_BY_FREELANCER
5. Wait for employer acceptance

### Accepting a Freelancer (Employer)
1. See freelancer in Matches dashboard
2. Review their profile (skills, experience, projects)
3. Click "Accept Match"
4. Status: ACCEPTED_BY_EMPLOYER
5. Wait for freelancer acceptance

### Starting Work (Both)
1. Both accept match
2. Status: MUTUALLY_ACCEPTED
3. Messaging enabled
4. Can discuss project details
5. Freelancer begins work

### Submitting Project (Freelancer)
1. Complete work
2. Go to Submissions
3. Upload project files
4. Add description
5. Click "Submit Project"
6. Status: PENDING_REVIEW

### Approving Project (Employer)
1. Receive PROJECT_SUBMITTED notification
2. Go to Submissions
3. Download and review files
4. Click "Approve" (or request revision/reject)
5. If approved:
   - Payment record auto-created
   - Status changes to APPROVED
   - Payment notification sent

### Processing Payment (Employer)
1. See approved project in Submissions
2. Go to Payments dashboard
3. See PENDING payment
4. Select payment method
5. Click "Process Payment"
6. Payment processed
7. Both parties receive PAYMENT_COMPLETED

## Troubleshooting

### Issue: Resume not parsing correctly
- **Solution**: Ensure resume is DOCX or TXT format (PDF support limited)
- **Check**: File size < 5MB
- **Try**: Manually edit extracted skills in profile

### Issue: No matches appearing
- **Solution**: Check if you've uploaded resume (freelancers) or job has required fields
- **Check**: Skills must overlap with job requirements
- **Note**: Matches only created if score ≥ 25%

### Issue: Can't message employer/freelancer
- **Solution**: Match must be MUTUALLY_ACCEPTED first
- **Check**: Both parties must have accepted the match
- **Try**: Check match status in Matches dashboard

### Issue: Payment not processing
- **Solution**: Project must be APPROVED first
- **Check**: Payment method selected
- **Try**: Contact support if payment gateway error

### Issue: File upload failing
- **Solution**: Check file size (max 50MB for projects, 5MB for resumes)
- **Check**: File format supported (resumes: PDF/DOCX/TXT, projects: any)
- **Try**: Try uploading smaller file

## Support & Next Steps

If you encounter any issues:
1. Check the [Full Implementation Guide](./FULL_IMPLEMENTATION_GUIDE.md)
2. Review [API Reference](./API_REFERENCE.md)
3. Check error messages in browser console
4. Review server logs at terminal
5. Verify environment variables are set

## Features Summary

✅ **Resume Parsing**: AI extracts skills, experience, education, projects  
✅ **Smart Matching**: Calculates skill, budget, and experience compatibility  
✅ **Auto-Notifications**: System alerts about matches, messages, payments  
✅ **Direct Messaging**: Secure communication after mutual acceptance  
✅ **File Management**: Upload, store, download project files securely  
✅ **Payment Tracking**: Monitor pending, processing, and completed payments  
✅ **Rating System**: Employers can review freelancer work  
✅ **Earnings History**: Freelancers see all completed projects and earnings  

## Next Development Steps

1. **Payment Gateway Integration**: Razorpay/Stripe webhook setup
2. **Email Notifications**: SendGrid integration for email alerts
3. **Video Calling**: Twilio integration for video calls
4. **Advanced Analytics**: Dashboard for performance metrics
5. **Mobile App**: React Native mobile application
6. **AI Enhancements**: More sophisticated skill matching
7. **Portfolio Builder**: Freelancer portfolio showcase
8. **Review System**: Rating and review functionality
