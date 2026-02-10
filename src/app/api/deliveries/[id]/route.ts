import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { extractTokenFromHeader, verifyToken } from '@/lib/auth';

// PATCH /api/deliveries/[id] - Employer reviews delivery (approve/reject)
export async function PATCH(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const token = extractTokenFromHeader(request.headers.get('authorization'));
        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyToken(token);
        if (!payload) {
            return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
        }

        const body = await request.json();
        const { status, feedback } = body;

        // Validate status
        const validStatuses = ['APPROVED', 'REJECTED', 'REVISION_REQUESTED'];
        if (!status || !validStatuses.includes(status)) {
            return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
        }

        // Get the delivery
        const delivery = await db.projectDelivery.findUnique({
            where: { id: params.id },
            include: {
                job: true,
                freelancer: { include: { user: true } },
            },
        });

        if (!delivery) {
            return NextResponse.json({ error: 'Delivery not found' }, { status: 404 });
        }

        // Verify employer owns this job
        if (delivery.job.employerId !== payload.userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
        }

        // Update delivery status
        const updatedDelivery = await db.projectDelivery.update({
            where: { id: params.id },
            data: {
                status,
                feedback: feedback || null,
                reviewedAt: new Date(),
            },
        });

        // If approved, mark job as completed and create payment
        if (status === 'APPROVED') {
            await db.job.update({
                where: { id: delivery.jobId },
                data: { status: 'COMPLETED' },
            });

            // Create payment record
            const payment = await db.payment.create({
                data: {
                    jobId: delivery.jobId,
                    freelancerId: delivery.freelancerId,
                    employerId: payload.userId,
                    amount: delivery.job.budget,
                    status: 'PENDING',
                    deliveryId: delivery.id,
                },
            });

            // Create job history
            await db.jobHistory.create({
                data: {
                    jobId: delivery.jobId,
                    freelancerId: delivery.freelancerId,
                    actualRate: delivery.job.budget,
                },
            });

            // Update freelancer stats
            await db.freelancer.update({
                where: { id: delivery.freelancerId },
                data: {
                    completedJobs: { increment: 1 },
                    totalEarnings: { increment: delivery.job.budget },
                },
            });

            // Notify freelancer
            await db.notification.create({
                data: {
                    userId: delivery.freelancer.userId,
                    type: 'PAYMENT',
                    title: 'Project Approved! Payment Pending',
                    message: `Your delivery for "${delivery.job.title}" has been approved! Payment of ₹${delivery.job.budget.toLocaleString()} is pending.`,
                    relatedId: payment.id,
                },
            });
        } else {
            // Notify freelancer about rejection/revision
            await db.notification.create({
                data: {
                    userId: delivery.freelancer.userId,
                    type: 'DELIVERY',
                    title: status === 'REJECTED' ? 'Delivery Rejected' : 'Revision Requested',
                    message: `Your delivery for "${delivery.job.title}" was ${status === 'REJECTED' ? 'rejected' : 'sent back for revision'}.${feedback ? ` Feedback: ${feedback}` : ''}`,
                    relatedId: delivery.id,
                },
            });
        }

        return NextResponse.json({
            message: `Delivery ${status.toLowerCase()}`,
            delivery: updatedDelivery,
        });
    } catch (error) {
        console.error('Review delivery error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
