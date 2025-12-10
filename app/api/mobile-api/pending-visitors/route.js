// knockster-entity-portal/app/api/mobile-api/pending-visitors/route.js - FIXED
import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';
import {
  visitSecurityApprovals,
  visitInvitations,
} from '@/lib/schema';
import { eq, and, isNull, gte, sql, or } from 'drizzle-orm';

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

    // Get only NEW pending approvals (created in last 10 seconds and still pending)
    const tenSecondsAgo = new Date(Date.now() - 10000);

    const pendingApprovals = await db
      .select({
        approval_id: visitSecurityApprovals.id,
        visit_id: visitInvitations.id,
        guest_name: visitInvitations.guest_name,
        guest_phone: visitInvitations.guest_phone,
        guest_company: visitInvitations.guest_company,
        employee_name: visitInvitations.employee_name,
        purpose: visitInvitations.purpose_of_visit,
        otp_code: visitInvitations.otp_code,
        scan_timestamp: visitSecurityApprovals.scan_timestamp,
        approval_status: visitSecurityApprovals.approval_status,
      })
      .from(visitSecurityApprovals)
      .innerJoin(
        visitInvitations,
        eq(visitSecurityApprovals.visit_invitation_id, visitInvitations.id)
      )
      .where(
        and(
          eq(visitSecurityApprovals.checkpoint_id, payload.checkpoint_id),
          eq(visitSecurityApprovals.security_layer, 'L3'),
          gte(visitSecurityApprovals.scan_timestamp, tenSecondsAgo),
          // Only get approvals that haven't been acknowledged yet
          or(
            eq(visitSecurityApprovals.approval_status, 'PENDING'),
            and(
              eq(visitSecurityApprovals.approval_status, 'APPROVED'),
              isNull(visitSecurityApprovals.approval_timestamp) // Auto-approved but not acknowledged
            )
          )
        )
      )
      .orderBy(sql`${visitSecurityApprovals.scan_timestamp} DESC`)
      .limit(1); // Only get the latest one

    if (pendingApprovals.length === 0) {
      return NextResponse.json({
        success: true,
        pending: [],
      });
    }

    const approval = pendingApprovals[0];

    return NextResponse.json({
      success: true,
      pending: [{
        approval_id: approval.approval_id,
        visit_id: approval.visit_id,
        guest_name: approval.guest_name,
        guest_phone: approval.guest_phone,
        guest_company: approval.guest_company,
        employee_name: approval.employee_name,
        purpose: approval.purpose,
        requires_otp: approval.otp_code !== null,
        auto_approved: approval.approval_status === 'APPROVED',
        scan_timestamp: approval.scan_timestamp,
      }],
    });
  } catch (error) {
    console.error('Check pending visitors error:', error);
    return NextResponse.json(
      { error: 'Failed to check pending visitors' },
      { status: 500 }
    );
  }
}