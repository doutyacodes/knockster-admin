// knockster-entity-portal/app/api/mobile-api/acknowledge-visit/route.js - NEW
import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';
import { visitSecurityApprovals } from '@/lib/schema';
import { eq } from 'drizzle-orm';

export async function POST(request) {
  try {
    const headersList = await headers();
    const authorization = headersList.get('authorization');

    if (!authorization || !authorization.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authorization.substring(7);
    const payload = await verifyToken(token);

    if (!payload || payload.type !== 'security_personnel') {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const body = await request.json();
    const { approval_id } = body;

    if (!approval_id) {
      return NextResponse.json(
        { error: 'Approval ID is required' },
        { status: 400 }
      );
    }

    // Update approval to set acknowledgement timestamp
    await db
      .update(visitSecurityApprovals)
      .set({
        approval_timestamp: new Date(),
      })
      .where(eq(visitSecurityApprovals.id, parseInt(approval_id)));

    return NextResponse.json({
      success: true,
      message: 'Visit acknowledged',
    });
  } catch (error) {
    console.error('Acknowledge visit error:', error);
    return NextResponse.json(
      { error: 'Failed to acknowledge visit' },
      { status: 500 }
    );
  }
}