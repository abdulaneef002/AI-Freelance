import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { extractTokenFromHeader, verifyToken } from '@/lib/auth';

// GET /api/messages - Get messages for a specific match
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
    const matchId = searchParams.get('matchId');

    if (!matchId) {
      return NextResponse.json(
        { error: 'matchId is required' },
        { status: 400 }
      );
    }

    // Check if user is part of the match
    const match = await db.match.findUnique({
      where: { id: matchId }
    });

    if (!match) {
      return NextResponse.json(
        { error: 'Match not found' },
        { status: 404 }
      );
    }

    // Check if messaging is enabled (mutual acceptance)
    if (match.status !== 'MUTUALLY_ACCEPTED') {
      return NextResponse.json(
        { error: 'Messaging is only enabled after mutual acceptance' },
        { status: 403 }
      );
    }

    // Check if user is part of the match
    if (
      match.employerId !== payload.userId &&
      !(await db.freelancer.findUnique({
        where: { id: match.freelancerId, userId: payload.userId }
      }))
    ) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }

    // Get messages
    const messages = await db.message.findMany({
      where: { matchId },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        receiver: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'asc'
      }
    });

    return NextResponse.json({ messages });
  } catch (error) {
    console.error('Get messages error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST /api/messages - Send a message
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
    const { matchId, content, receiverId } = body;

    if (!matchId || !content || !receiverId) {
      return NextResponse.json(
        { error: 'matchId, content, and receiverId are required' },
        { status: 400 }
      );
    }

    // Check if match exists and messaging is enabled
    const match = await db.match.findUnique({
      where: { id: matchId }
    });

    if (!match) {
      return NextResponse.json(
        { error: 'Match not found' },
        { status: 404 }
      );
    }

    if (match.status !== 'MUTUALLY_ACCEPTED') {
      return NextResponse.json(
        { error: 'Messaging is only enabled after mutual acceptance' },
        { status: 403 }
      );
    }

    // Validate sender is part of the match
    const isEmployer = match.employerId === payload.userId;
    const freelancer = await db.freelancer.findUnique({
      where: { id: match.freelancerId }
    });

    const isFreelancer = freelancer?.userId === payload.userId;

    if (!isEmployer && !isFreelancer) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }

    // Validate receiver
    if (receiverId === payload.userId) {
      return NextResponse.json(
        { error: 'Cannot send message to yourself' },
        { status: 400 }
      );
    }

    const isReceiverEmployer = match.employerId === receiverId;
    const isReceiverFreelancer = freelancer?.userId === receiverId;

    if (!isReceiverEmployer && !isReceiverFreelancer) {
      return NextResponse.json(
        { error: 'Invalid receiver' },
        { status: 400 }
      );
    }

    // Create message
    const message = await db.message.create({
      data: {
        content,
        senderId: payload.userId,
        receiverId,
        matchId,
        read: false
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        receiver: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    return NextResponse.json({
      message: 'Message sent successfully',
      message
    });
  } catch (error) {
    console.error('Send message error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
