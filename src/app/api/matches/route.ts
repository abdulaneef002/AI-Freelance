import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { extractTokenFromHeader, verifyToken } from '@/lib/auth';
import { calculateOverallMatch } from '@/lib/matchingAlgorithm';
import { notifyMatchFound } from '@/lib/notifications';

// GET /api/matches - Get matches for current user
export async function GET(request: NextRequest) {
  try {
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

    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get('status');
    const minScore = parseInt(searchParams.get('minScore') || '0');

    let whereClause: any = {};

    if (payload.role === 'EMPLOYER') {
      whereClause.employerId = payload.userId;
    } else {
      // For freelancers, we need to get their freelancer id first
      const freelancer = await db.freelancer.findUnique({
        where: { userId: payload.userId }
      });

      if (!freelancer) {
        return NextResponse.json(
          { error: 'Freelancer profile not found' },
          { status: 404 }
        );
      }

      whereClause.freelancerId = freelancer.id;
    }

    if (status) {
      whereClause.status = status;
    }

    whereClause.overallScore = {
      gte: minScore
    };

    const matches = await db.match.findMany({
      where: whereClause,
      include: {
        job: {
          include: {
            employer: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          }
        },
        freelancer: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                location: true,
                phone: true
              }
            }
          }
        }
      },
      orderBy: {
        overallScore: 'desc'
      }
    });

    // Map matches to include parsed freelancer data
    const enrichedMatches = matches.map((match) => ({
      ...match,
      freelancer: match.freelancer ? {
        ...match.freelancer,
        skillsArray: match.freelancer.skills ? JSON.parse(match.freelancer.skills) : [],
        projectsArray: match.freelancer.projects ? JSON.parse(match.freelancer.projects) : [],
        educationArray: match.freelancer.education ? JSON.parse(match.freelancer.education) : []
      } : null
    }));

    return NextResponse.json({ matches: enrichedMatches });
  } catch (error) {
    console.error('Get matches error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST /api/matches/auto - Automatically find and create matches for a job
export async function POST(request: NextRequest) {
  try {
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

    const body = await request.json();
    const { jobId, autoMatch = true } = body;

    if (!jobId) {
      return NextResponse.json(
        { error: 'jobId is required' },
        { status: 400 }
      );
    }

    // Get job
    const job = await db.job.findUnique({
      where: { id: jobId }
    });

    if (!job) {
      return NextResponse.json(
        { error: 'Job not found' },
        { status: 404 }
      );
    }

    // Verify user is the employer
    if (job.employerId !== payload.userId) {
      return NextResponse.json(
        { error: 'Only the job poster can trigger matches' },
        { status: 403 }
      );
    }

    const requiredSkills = JSON.parse(job.skills);

    // Get all freelancers
    const freelancers = await db.freelancer.findMany({
      include: {
        user: true
      }
    });

    const createdMatches = [];

    for (const freelancer of freelancers) {
      // Skip if already has a match for this job
      const existingMatch = await db.match.findUnique({
        where: {
          jobId_freelancerId: {
            jobId: job.id,
            freelancerId: freelancer.id
          }
        }
      });

      if (existingMatch) continue;

      // Parse freelancer skills
      const freelancerSkills = JSON.parse(freelancer.skills || '[]');
      const experienceYears = freelancer.experienceYears;
      const hourlyRate = freelancer.hourlyRate;

      // Calculate match score
      const matchResult = calculateOverallMatch(
        freelancerSkills,
        experienceYears,
        hourlyRate,
        requiredSkills,
        job.budget,
        job.duration
      );

      // Only create match if score is above threshold (60%)
      if (matchResult.overallScore >= 60) {
        const match = await db.match.create({
          data: {
            jobId: job.id,
            freelancerId: freelancer.id,
            employerId: job.employerId,
            skillMatchScore: matchResult.skillMatchScore,
            budgetMatchScore: matchResult.budgetMatchScore,
            overallScore: matchResult.overallScore,
            status: 'PENDING'
          }
        });

        createdMatches.push(match);

        // Send notification to freelancer
        await notifyMatchFound(
          freelancer.id,
          job.id,
          job.title,
          matchResult.overallScore
        );
      }
    }

    return NextResponse.json({
      success: true,
      matchesCreated: createdMatches.length,
      matches: createdMatches
    });
  } catch (error) {
    console.error('Auto-match error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
