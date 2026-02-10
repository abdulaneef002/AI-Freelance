import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { extractTokenFromHeader, verifyToken } from '@/lib/auth';

// PATCH /api/matches/[id] - Update match status (accept/reject)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const authHeader = request.headers.get('authorization');
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const payload = await verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const body = await request.json();
    const { status } = body;

    if (!status) {
      return NextResponse.json({ error: 'Status is required' }, { status: 400 });
    }

    // Get the match with job and freelancer details (needed for notifications)
    const match = await db.match.findUnique({
      where: { id },
      include: {
        job: true,
        freelancer: { include: { user: true } },
      },
    });

    if (!match) {
      return NextResponse.json({ error: 'Match not found' }, { status: 404 });
    }

    // Check authorization
    if (payload.role === 'EMPLOYER') {
      if (match.employerId !== payload.userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
      }
    } else if (payload.role === 'FREELANCER') {
      const freelancerProfile = await db.freelancer.findUnique({
        where: { userId: payload.userId },
      });
      if (!freelancerProfile || match.freelancerId !== freelancerProfile.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
      }
    }

    // Determine final status with AUTO MUTUAL ACCEPTANCE
    let finalStatus = status;

    if (status === 'ACCEPTED_BY_EMPLOYER' && match.status === 'ACCEPTED_BY_FREELANCER') {
      // Freelancer already accepted → auto-upgrade to MUTUALLY_ACCEPTED
      finalStatus = 'MUTUALLY_ACCEPTED';
    } else if (status === 'ACCEPTED_BY_FREELANCER' && match.status === 'ACCEPTED_BY_EMPLOYER') {
      // Employer already accepted → auto-upgrade to MUTUALLY_ACCEPTED
      finalStatus = 'MUTUALLY_ACCEPTED';
    }

    // Update match status
    const updatedMatch = await db.match.update({
      where: { id },
      data: { status: finalStatus },
    });

    // Create notifications based on the outcome
    if (finalStatus === 'MUTUALLY_ACCEPTED') {
      // 🎉 Both accepted → notify both, chat is now enabled
      await db.notification.create({
        data: {
          userId: match.employerId,
          type: 'MATCH_ACCEPTED',
          title: '🎉 Mutual Match!',
          message: `Both parties accepted the match for "${match.job.title}". Chat is now enabled!`,
          relatedId: match.id,
        },
      });
      await db.notification.create({
        data: {
          userId: match.freelancer.userId,
          type: 'MATCH_ACCEPTED',
          title: '🎉 Mutual Match!',
          message: `Both parties accepted the match for "${match.job.title}". Chat is now enabled!`,
          relatedId: match.id,
        },
      });
    } else if (status === 'ACCEPTED_BY_EMPLOYER') {
      // Employer accepted → notify freelancer
      await db.notification.create({
        data: {
          userId: match.freelancer.userId,
          type: 'MATCH_ACCEPTED',
          title: 'Employer Interested!',
          message: `An employer accepted your match for "${match.job.title}". Accept to start chatting!`,
          relatedId: match.id,
        },
      });
    } else if (status === 'ACCEPTED_BY_FREELANCER') {
      // Freelancer accepted → notify employer
      await db.notification.create({
        data: {
          userId: match.employerId,
          type: 'MATCH_ACCEPTED',
          title: 'Freelancer Interested!',
          message: `${match.freelancer.user?.name || 'A freelancer'} accepted the match for "${match.job.title}". Accept to start chatting!`,
          relatedId: match.id,
        },
      });
    } else if (status === 'REJECTED') {
      // One party rejected → notify the other
      const notifyUserId =
        payload.role === 'EMPLOYER' ? match.freelancer.userId : match.employerId;
      await db.notification.create({
        data: {
          userId: notifyUserId,
          type: 'MATCH_ACCEPTED',
          title: 'Match Declined',
          message: `The match for "${match.job.title}" was declined.`,
          relatedId: match.id,
        },
      });
    }

    return NextResponse.json({
      success: true,
      message:
        finalStatus === 'MUTUALLY_ACCEPTED'
          ? '🎉 Mutual match! Chat is now enabled.'
          : 'Match updated successfully',
      match: updatedMatch,
    });
  } catch (error) {
    console.error('PATCH /api/matches/[id] error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: String(error) },
      { status: 500 }
    );
  }
}
