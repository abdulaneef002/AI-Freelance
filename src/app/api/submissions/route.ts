import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { extractTokenFromHeader, verifyToken } from '@/lib/auth';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';

// POST /api/submissions - Submit project files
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

    // Get match ID from request
    const body = await request.json();
    const { matchId, description } = body;

    if (!matchId) {
      return NextResponse.json(
        { error: 'matchId is required' },
        { status: 400 }
      );
    }

    // Verify match exists and user is freelancer
    const match = await db.match.findUnique({
      where: { id: matchId },
      include: {
        freelancer: true,
        job: true
      }
    });

    if (!match) {
      return NextResponse.json(
        { error: 'Match not found' },
        { status: 404 }
      );
    }

    // Verify user is the freelancer in the match
    const freelancer = await db.freelancer.findUnique({
      where: { userId: payload.userId }
    });

    if (!freelancer || freelancer.id !== match.freelancerId) {
      return NextResponse.json(
        { error: 'Only the assigned freelancer can submit projects' },
        { status: 403 }
      );
    }

    // Check if match is mutually accepted
    if (match.status !== 'MUTUALLY_ACCEPTED') {
      return NextResponse.json(
        { error: 'Project can only be submitted when match is mutually accepted' },
        { status: 400 }
      );
    }

    // Parse file uploads
    const formData = await request.formData();
    const files = formData.getAll('files') as File[];

    if (!files || files.length === 0) {
      return NextResponse.json(
        { error: 'At least one file must be provided' },
        { status: 400 }
      );
    }

    // Validate files
    const maxFileSize = 50 * 1024 * 1024; // 50MB
    const uploadedFiles: { name: string; url: string; size: number }[] = [];

    const uploadDir = join(process.cwd(), 'public', 'submissions', matchId);
    await mkdir(uploadDir, { recursive: true });

    for (const file of files) {
      if (file.size > maxFileSize) {
        return NextResponse.json(
          { error: `File ${file.name} exceeds 50MB limit` },
          { status: 400 }
        );
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const fileName = `${Date.now()}-${file.name}`;
      const filePath = join(uploadDir, fileName);

      await writeFile(filePath, buffer);

      uploadedFiles.push({
        name: file.name,
        url: `/submissions/${matchId}/${fileName}`,
        size: file.size
      });
    }

    // Create project submission
    const submission = await db.projectSubmission.create({
      data: {
        matchId,
        freelancerId: freelancer.id,
        description,
        files: JSON.stringify(uploadedFiles),
        status: 'PENDING_REVIEW'
      },
      include: {
        match: {
          include: {
            job: true,
            employer: true
          }
        },
        freelancer: {
          include: {
            user: true
          }
        }
      }
    });

    // Send notification to employer
    await db.notification.create({
      data: {
        userId: match.employerId,
        type: 'PROJECT_SUBMITTED',
        title: 'Project Submitted',
        message: `${freelancer.user.name} has submitted the project for "${match.job.title}"`,
        relatedId: submission.id
      }
    });

    return NextResponse.json({
      success: true,
      submission: {
        id: submission.id,
        status: submission.status,
        files: JSON.parse(submission.files),
        submittedAt: submission.submittedAt
      }
    });
  } catch (error) {
    console.error('Submit project error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET /api/submissions - Get submissions for current user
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

    // Get user role
    const user = await db.user.findUnique({
      where: { id: payload.userId }
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    let submissions;

    if (user.role === 'FREELANCER') {
      // Freelancer sees their submissions
      const freelancer = await db.freelancer.findUnique({
        where: { userId: payload.userId }
      });

      if (!freelancer) {
        return NextResponse.json(
          { error: 'Freelancer profile not found' },
          { status: 404 }
        );
      }

      let whereClause: any = { freelancerId: freelancer.id };
      if (status) whereClause.status = status;

      submissions = await db.projectSubmission.findMany({
        where: whereClause,
        include: {
          match: {
            include: {
              job: true,
              employer: true
            }
          }
        },
        orderBy: { submittedAt: 'desc' }
      });
    } else {
      // Employer sees submissions for their jobs
      let whereClause: any = {
        match: {
          job: {
            employerId: payload.userId
          }
        }
      };
      if (status) whereClause.status = status;

      submissions = await db.projectSubmission.findMany({
        where: whereClause,
        include: {
          match: {
            include: {
              job: true,
              freelancer: {
                include: {
                  user: true
                }
              }
            }
          }
        },
        orderBy: { submittedAt: 'desc' }
      });
    }

    const formattedSubmissions = submissions.map(sub => ({
      id: sub.id,
      status: sub.status,
      description: sub.description,
      files: JSON.parse(sub.files),
      submittedAt: sub.submittedAt,
      validatedAt: sub.validatedAt,
      feedback: sub.feedback,
      match: sub.match
    }));

    return NextResponse.json({ submissions: formattedSubmissions });
  } catch (error) {
    console.error('Get submissions error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
