// app/api/mobile-api/visit/checkout/route.js
import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';
import { visitInvitations } from '@/lib/schema';
import { eq, and } from 'drizzle-orm';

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
    const { invitation_id } = body;

    if (!invitation_id) {
      return NextResponse.json(
        { error: 'Invitation ID is required' },
        { status: 400 }
      );
    }

    // Update visit to completed
    await db
      .update(visitInvitations)
      .set({
        visit_status: 'COMPLETED',
        actual_checkout_time: new Date(),
        updated_at: new Date(),
      })
      .where(
        and(
          eq(visitInvitations.id, invitation_id),
          eq(visitInvitations.entity_id, payload.entity_id)
        )
      );

    return NextResponse.json({
      success: true,
      message: 'Visitor checked out successfully',
    });
  } catch (error) {
    console.error('Checkout error:', error);
    return NextResponse.json(
      { error: 'Failed to checkout visitor' },
      { status: 500 }
    );
  }
}