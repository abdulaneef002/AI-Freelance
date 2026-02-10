import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { extractTokenFromHeader, verifyToken } from '@/lib/auth';

// GET /api/payments - Get payment history for current user
export async function GET(request: NextRequest) {
  try {
    const token = extractTokenFromHeader(request.headers.get('authorization'));
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = await verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    let whereClause: any = {};

    if (payload.role === 'EMPLOYER') {
      whereClause.employerId = payload.userId;
    } else {
      const freelancer = await db.freelancer.findUnique({
        where: { userId: payload.userId },
      });
      if (!freelancer) {
        return NextResponse.json({ error: 'Freelancer profile not found' }, { status: 404 });
      }
      whereClause.freelancerId = freelancer.id;
    }

    const payments = await db.payment.findMany({
      where: whereClause,
      include: {
        job: { select: { id: true, title: true, budget: true } },
        freelancer: {
          include: {
            user: { select: { id: true, name: true } },
          },
        },
        employer: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ payments });
  } catch (error) {
    console.error('Get payments error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/payments - Complete a payment (employer pays freelancer)
export async function POST(request: NextRequest) {
  try {
    const token = extractTokenFromHeader(request.headers.get('authorization'));
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = await verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    if (payload.role !== 'EMPLOYER') {
      return NextResponse.json({ error: 'Only employers can make payments' }, { status: 403 });
    }

    const body = await request.json();
    const { paymentId } = body;

    if (!paymentId) {
      return NextResponse.json({ error: 'paymentId is required' }, { status: 400 });
    }

    // Get payment
    const payment = await db.payment.findUnique({
      where: { id: paymentId },
      include: {
        job: true,
        freelancer: { include: { user: true } },
      },
    });

    if (!payment) {
      return NextResponse.json({ error: 'Payment not found' }, { status: 404 });
    }

    if (payment.employerId !== payload.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    if (payment.status === 'COMPLETED') {
      return NextResponse.json({ error: 'Payment already completed' }, { status: 400 });
    }

    // Mark payment as completed (simulated payment processing)
    const updatedPayment = await db.payment.update({
      where: { id: paymentId },
      data: {
        status: 'COMPLETED',
        paidAt: new Date(),
      },
    });

    // Notify freelancer
    await db.notification.create({
      data: {
        userId: payment.freelancer.userId,
        type: 'PAYMENT',
        title: 'Payment Received!',
        message: `You have received ₹${payment.amount.toLocaleString()} for "${payment.job.title}". Thank you for your work!`,
        relatedId: payment.id,
      },
    });

    return NextResponse.json({
      message: 'Payment completed successfully',
      payment: updatedPayment,
    });
  } catch (error) {
    console.error('Complete payment error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
