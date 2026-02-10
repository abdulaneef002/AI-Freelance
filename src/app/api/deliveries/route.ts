import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { extractTokenFromHeader, verifyToken } from '@/lib/auth';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';

// POST /api/deliveries - Freelancer uploads project delivery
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

        // Must be freelancer
        const freelancer = await db.freelancer.findUnique({
            where: { userId: payload.userId },
        });
        if (!freelancer) {
            return NextResponse.json({ error: 'Freelancer profile not found' }, { status: 404 });
        }

        const formData = await request.formData();
        const file = formData.get('file') as File;
        const matchId = formData.get('matchId') as string;
        const description = formData.get('description') as string;

        if (!file || !matchId) {
            return NextResponse.json({ error: 'File and matchId are required' }, { status: 400 });
        }

        // Verify match exists and is mutually accepted
        const match = await db.match.findUnique({
            where: { id: matchId },
            include: { job: true },
        });

        if (!match) {
            return NextResponse.json({ error: 'Match not found' }, { status: 404 });
        }

        if (match.status !== 'MUTUALLY_ACCEPTED') {
            return NextResponse.json({ error: 'Match must be mutually accepted' }, { status: 403 });
        }

        if (match.freelancerId !== freelancer.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
        }

        // Validate file size (max 50MB)
        if (file.size > 50 * 1024 * 1024) {
            return NextResponse.json({ error: 'File size must be less than 50MB' }, { status: 400 });
        }

        // Save file to disk
        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);
        const uploadDir = join(process.cwd(), 'public', 'deliveries');
        const fileName = `${freelancer.id}-${Date.now()}-${file.name}`;
        const filePath = join(uploadDir, fileName);

        await mkdir(uploadDir, { recursive: true });
        await writeFile(filePath, buffer);

        const fileUrl = `/deliveries/${fileName}`;

        // Save delivery to database
        const delivery = await db.projectDelivery.create({
            data: {
                jobId: match.jobId,
                freelancerId: freelancer.id,
                matchId,
                fileName: file.name,
                fileUrl,
                fileSize: file.size,
                description: description || null,
                status: 'SUBMITTED',
            },
        });

        // Update job status to IN_PROGRESS
        await db.job.update({
            where: { id: match.jobId },
            data: { status: 'IN_PROGRESS' },
        });

        // Create notification for employer
        await db.notification.create({
            data: {
                userId: match.employerId,
                type: 'DELIVERY',
                title: 'Project Delivered',
                message: `A freelancer has submitted a delivery for "${match.job.title}". Please review it.`,
                relatedId: delivery.id,
            },
        });

        return NextResponse.json({
            message: 'Project delivered successfully',
            delivery: {
                id: delivery.id,
                fileName: delivery.fileName,
                status: delivery.status,
                submittedAt: delivery.submittedAt,
            },
        });
    } catch (error) {
        console.error('Delivery error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// GET /api/deliveries - Get deliveries for a match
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

        const searchParams = request.nextUrl.searchParams;
        const matchId = searchParams.get('matchId');
        const jobId = searchParams.get('jobId');

        const whereClause: any = {};
        if (matchId) whereClause.matchId = matchId;
        if (jobId) whereClause.jobId = jobId;

        const deliveries = await db.projectDelivery.findMany({
            where: whereClause,
            include: {
                job: { select: { id: true, title: true } },
                freelancer: {
                    include: {
                        user: { select: { id: true, name: true } },
                    },
                },
            },
            orderBy: { submittedAt: 'desc' },
        });

        return NextResponse.json({ deliveries });
    } catch (error) {
        console.error('Get deliveries error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
