import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { extractTokenFromHeader, verifyToken } from '@/lib/auth';

// PATCH /api/submissions/[id] - Validate/approve/reject submission
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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
    const { action, feedback } = body; // action: 'approve' | 'reject' | 'request_revision'

    // Get submission
    const submission = await db.projectSubmission.findUnique({
      where: { id: params.id },
      include: {
        match: {
          include: {
            job: true,
            employer: true,
            freelancer: {
              include: {
                user: true
              }
            }
          }
        }
      }
    });

    if (!submission) {
      return NextResponse.json(
        { error: 'Submission not found' },
        { status: 404 }
      );
    }

    // Verify user is the employer
    if (submission.match.employerId !== payload.userId) {
      return NextResponse.json(
        { error: 'Only the employer can validate submissions' },
        { status: 403 }
      );
    }

    let newStatus: 'APPROVED' | 'REJECTED' | 'REVISION_REQUESTED';
    let notificationType: string;
    let notificationMessage: string;

    if (action === 'approve') {
      newStatus = 'APPROVED';
      notificationType = 'PROJECT_APPROVED';
      notificationMessage = `Your project submission for "${submission.match.job.title}" has been approved!`;
    } else if (action === 'reject') {
      newStatus = 'REJECTED';
      notificationType = 'PROJECT_REJECTED';
      notificationMessage = `Your project submission for "${submission.match.job.title}" was rejected.`;
    } else if (action === 'request_revision') {
      newStatus = 'REVISION_REQUESTED';
      notificationType = 'PROJECT_REJECTED';
      notificationMessage = `Revision requested on your project submission for "${submission.match.job.title}"`;
    } else {
      return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 }
      );
    }

    // Update submission
    const updatedSubmission = await db.projectSubmission.update({
      where: { id: params.id },
      data: {
        status: newStatus,
        validatedAt: new Date(),
        feedback
      },
      include: {
        match: true,
        freelancer: {
          include: {
            user: true
          }
        }
      }
    });

    // Send notification to freelancer
    await db.notification.create({
      data: {
        userId: updatedSubmission.freelancer.userId,
        type: notificationType as any,
        title: action === 'approve' ? 'Project Approved' : 'Project Review',
        message: notificationMessage,
        relatedId: updatedSubmission.id
      }
    });

    // If approved, create payment record
    if (newStatus === 'APPROVED') {
      const payment = await db.payment.create({
        data: {
          matchId: submission.matchId,
          submissionId: submission.id,
          freelancerId: submission.freelancerId,
          employerId: submission.match.employerId,
          amount: submission.match.job.budget,
          status: 'PENDING'
        }
      });

      // Notify both parties about payment
      await db.notification.create({
        data: {
          userId: submission.freelancer.userId,
          type: 'PAYMENT_PENDING',
          title: 'Payment Initiated',
          message: `Payment of ₹${submission.match.job.budget} is pending for "${submission.match.job.title}"`,
          relatedId: payment.id
        }
      });

      await db.notification.create({
        data: {
          userId: submission.match.employerId,
          type: 'PAYMENT_PENDING',
          title: 'Complete Payment',
          message: `Please complete payment of ₹${submission.match.job.budget} to ${updatedSubmission.freelancer.user.name}`,
          relatedId: payment.id
        }
      });
    }

    return NextResponse.json({
      success: true,
      submission: {
        id: updatedSubmission.id,
        status: updatedSubmission.status,
        validatedAt: updatedSubmission.validatedAt,
        feedback: updatedSubmission.feedback
      }
    });
  } catch (error) {
    console.error('Validate submission error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET /api/submissions/[id] - Get specific submission
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const submission = await db.projectSubmission.findUnique({
      where: { id: params.id },
      include: {
        match: {
          include: {
            job: true,
            employer: true,
            freelancer: {
              include: {
                user: true
              }
            }
          }
        }
      }
    });

    if (!submission) {
      return NextResponse.json(
        { error: 'Submission not found' },
        { status: 404 }
      );
    }

    // Verify authorization
    const isFreelancer = submission.match.freelancer.userId === payload.userId;
    const isEmployer = submission.match.employerId === payload.userId;

    if (!isFreelancer && !isEmployer) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      submission: {
        id: submission.id,
        status: submission.status,
        description: submission.description,
        files: JSON.parse(submission.files),
        feedback: submission.feedback,
        submittedAt: submission.submittedAt,
        validatedAt: submission.validatedAt,
        match: submission.match
      }
    });
  } catch (error) {
    console.error('Get submission error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
