// knockster-admin/app/api/visitor/profile/route.js
import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';
import { visitorUsers, visitInvitations } from '@/lib/schema';
import { eq, and, count } from 'drizzle-orm';

export async function GET() {
  try {
    const headersList = await headers();
    const authorization = headersList.get('authorization');

    if (!authorization || !authorization.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authorization.substring(7);
    const payload = await verifyToken(token);

    if (!payload || payload.type !== 'visitor') {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    // Get user profile
    const [user] = await db
      .select()
      .from(visitorUsers)
      .where(eq(visitorUsers.id, payload.id))
      .limit(1);

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Get visit statistics
    const [totalVisits] = await db
      .select({ count: count() })
      .from(visitInvitations)
      .where(
        and(
          eq(visitInvitations.guest_phone, user.phone),
          eq(visitInvitations.is_deleted, false)
        )
      );

    const [completedVisits] = await db
      .select({ count: count() })
      .from(visitInvitations)
      .where(
        and(
          eq(visitInvitations.guest_phone, user.phone),
          eq(visitInvitations.visit_status, 'COMPLETED'),
          eq(visitInvitations.is_deleted, false)
        )
      );

    const [activeVisits] = await db
      .select({ count: count() })
      .from(visitInvitations)
      .where(
        and(
          eq(visitInvitations.guest_phone, user.phone),
          eq(visitInvitations.visit_status, 'ACTIVE'),
          eq(visitInvitations.is_deleted, false)
        )
      );

    const [upcomingVisits] = await db
      .select({ count: count() })
      .from(visitInvitations)
      .where(
        and(
          eq(visitInvitations.guest_phone, user.phone),
          eq(visitInvitations.visit_status, 'PENDING'),
          eq(visitInvitations.is_deleted, false)
        )
      );

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        created_at: user.created_at,
      },
      stats: {
        totalVisits: totalVisits.count,
        completedVisits: completedVisits.count,
        activeVisits: activeVisits.count,
        upcomingVisits: upcomingVisits.count,
      },
    });
  } catch (error) {
    console.error('Get profile error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch profile' },
      { status: 500 }
    );
  }
}