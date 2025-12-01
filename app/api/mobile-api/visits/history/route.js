// app/api/mobile-api/visits/history/route.js
import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';
import {
  visitSecurityApprovals,
  visitInvitations,
  securityCheckpoints,
} from '@/lib/schema';
import { eq, and, desc } from 'drizzle-orm';

export async function GET(request) {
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

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = (page - 1) * limit;

    // Get visit history for this checkpoint
    const visits = await db
      .select({
        id: visitSecurityApprovals.id,
        visit_invitation_id: visitSecurityApprovals.visit_invitation_id,
        approval_status: visitSecurityApprovals.approval_status,
        approval_timestamp: visitSecurityApprovals.approval_timestamp,
        scan_timestamp: visitSecurityApprovals.scan_timestamp,
        rejection_reason: visitSecurityApprovals.rejection_reason,
        guest_name: visitInvitations.guest_name,
        guest_phone: visitInvitations.guest_phone,
        guest_company: visitInvitations.guest_company,
        employee_name: visitInvitations.employee_name,
        purpose_of_visit: visitInvitations.purpose_of_visit,
      })
      .from(visitSecurityApprovals)
      .innerJoin(
        visitInvitations,
        eq(visitSecurityApprovals.visit_invitation_id, visitInvitations.id)
      )
      .where(eq(visitSecurityApprovals.checkpoint_id, payload.checkpoint_id))
      .orderBy(desc(visitSecurityApprovals.scan_timestamp))
      .limit(limit)
      .offset(offset);

    return NextResponse.json({
      success: true,
      visits,
      page,
      limit,
      hasMore: visits.length === limit,
    });
  } catch (error) {
    console.error('Get visit history error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch visit history' },
      { status: 500 }
    );
  }
}