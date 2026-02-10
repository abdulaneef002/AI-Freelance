import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { extractTokenFromHeader, verifyToken } from '@/lib/auth';

// GET /api/freelancers - List all freelancers or get current user's profile
export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    const token = extractTokenFromHeader(authHeader);
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get('userId');

    // If userId is provided, get specific freelancer
    if (userId) {
      const freelancer = await db.freelancer.findFirst({
        where: { userId },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              location: true,
              phone: true
            }
          },
          resumes: true
        }
      });

      if (!freelancer) {
        return NextResponse.json(
          { error: 'Freelancer profile not found' },
          { status: 404 }
        );
      }

      return NextResponse.json({ freelancer });
    }

    // If no userId, return all freelancers (for job matching)
    const freelancers = await db.freelancer.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            location: true
          }
        }
      },
      orderBy: {
        totalEarnings: 'desc'
      }
    });

    return NextResponse.json({ freelancers });
  } catch (error) {
    console.error('Get freelancers error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST /api/freelancers - Create or update freelancer profile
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
    const { name, bio, skills, experienceYears, education, projects, hourlyRate } = body;

    // Update user name if provided
    if (name) {
      await db.user.update({
        where: { id: payload.userId },
        data: { name }
      });
    }

    // Check if freelancer profile exists
    let freelancer = await db.freelancer.findUnique({
      where: { userId: payload.userId }
    });

    if (freelancer) {
      // Update existing profile
      freelancer = await db.freelancer.update({
        where: { userId: payload.userId },
        data: {
          bio,
          skills: JSON.stringify(Array.isArray(skills) ? skills : skills?.split(',').map((s: string) => s.trim()) || []),
          experienceYears: experienceYears || 0,
          education: education ? JSON.stringify(education) : null,
          projects: projects ? JSON.stringify(projects) : null,
          hourlyRate,
          aiExtractedAt: new Date()
        }
      });
    } else {
      // Create new profile
      freelancer = await db.freelancer.create({
        data: {
          userId: payload.userId,
          bio,
          skills: JSON.stringify(Array.isArray(skills) ? skills : skills?.split(',').map((s: string) => s.trim()) || []),
          experienceYears: experienceYears || 0,
          education: education ? JSON.stringify(education) : null,
          projects: projects ? JSON.stringify(projects) : null,
          hourlyRate,
          isFresher: (experienceYears || 0) < 1,
          completedJobs: 0,
          totalEarnings: 0,
          aiExtractedAt: new Date()
        }
      });
    }

    return NextResponse.json({
      message: 'Profile updated successfully',
      freelancer
    });
  } catch (error) {
    console.error('Update freelancer error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
