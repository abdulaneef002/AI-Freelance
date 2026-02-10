import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { extractTokenFromHeader, verifyToken } from '@/lib/auth';
import { calculateOverallMatch } from '@/lib/matchingAlgorithm';
import { analyzePricing } from '@/lib/pricingAlgorithm';
import { notifyMatchFound } from '@/lib/notifications';

// GET /api/jobs - List all jobs or filter by query
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get('search');
    const location = searchParams.get('location');
    const status = searchParams.get('status');
    const limit = parseInt(searchParams.get('limit') || '20');

    let whereClause: any = { status: 'OPEN' };

    if (search) {
      whereClause.OR = [
        { title: { contains: search } },
        { description: { contains: search } }
      ];
    }

    if (location) {
      whereClause.location = { contains: location };
    }

    if (status) {
      whereClause.status = status;
    }

    const jobs = await db.job.findMany({
      where: whereClause,
      include: {
        employer: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: limit
    });

    const formattedJobs = jobs.map(job => ({
      ...job,
      skills: JSON.parse(job.skills)
    }));

    return NextResponse.json({ jobs: formattedJobs });
  } catch (error) {
    console.error('Get jobs error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST /api/jobs - Create a new job
export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const authHeader = request.headers.get('authorization');
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const payload = await verifyToken(token);

    if (!payload) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    // Only employers can post jobs
    const user = await db.user.findUnique({
      where: { id: payload.userId }
    });

    if (!user || user.role !== 'EMPLOYER') {
      return NextResponse.json(
        { error: 'Only employers can post jobs' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { title, description, skills, location, budget, duration, jobType } = body;

    // Validate input
    if (!title || !description || !skills || !budget || !duration) {
      return NextResponse.json(
        { error: 'Title, description, skills, budget, and duration are required' },
        { status: 400 }
      );
    }

    // Parse skills array
    const skillsArray = Array.isArray(skills) 
      ? skills 
      : skills.split(',').map((s: string) => s.trim());

    // Create job
    const job = await db.job.create({
      data: {
        title,
        description,
        skills: JSON.stringify(skillsArray),
        location: location || '',
        budget: parseInt(budget),
        duration,
        jobType: jobType || 'PROJECT',
        employerId: payload.userId,
        status: 'OPEN'
      }
    });

    // Create notification for job posting
    await db.notification.create({
      data: {
        userId: payload.userId,
        type: 'JOB_POSTED',
        title: 'Job Posted Successfully',
        message: `Your job "${title}" has been posted and matches are being found...`,
        relatedId: job.id
      }
    });

    // Find matching freelancers
    await matchFreelancersForJob(job.id, skillsArray, budget, duration, payload.userId, title);

    return NextResponse.json({
      message: 'Job created successfully',
      job: {
        ...job,
        skills: skillsArray
      }
    });
  } catch (error) {
    console.error('Create job error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Function to match freelancers with a new job
async function matchFreelancersForJob(
  jobId: string,
  jobSkills: string[],
  jobBudget: number,
  jobDuration: string,
  employerId: string,
  jobTitle: string
) {
  try {
    const freelancers = await db.freelancer.findMany({
      where: {
        user: {
          role: 'FREELANCER'
        }
      }
    });

    let matchCount = 0;

    for (const freelancer of freelancers) {
      const freelancerSkills = JSON.parse(freelancer.skills || '[]');
      
      const matchResult = calculateOverallMatch(
        freelancerSkills,
        freelancer.experienceYears,
        freelancer.hourlyRate,
        jobSkills,
        jobBudget,
        jobDuration
      );

      // Only create matches with decent scores (>= 25%)
      if (matchResult.overallScore >= 25) {
        // Check if match already exists
        const existingMatch = await db.match.findUnique({
          where: {
            jobId_freelancerId: {
              jobId,
              freelancerId: freelancer.id
            }
          }
        });

        if (!existingMatch) {
          await db.match.create({
            data: {
              jobId,
              freelancerId: freelancer.id,
              employerId,
              skillMatchScore: matchResult.skillMatchScore,
              budgetMatchScore: matchResult.budgetMatchScore,
              overallScore: matchResult.overallScore,
              status: 'PENDING'
            }
          });

          // Send notification to freelancer
          await notifyMatchFound(
            freelancer.id,
            jobId,
            jobTitle,
            matchResult.overallScore
          );

          matchCount++;
        }
      }
    }

    console.log(`Created ${matchCount} matches for job ${jobId}`);
  } catch (error) {
    console.error('Match freelancers error:', error);
  }
}
