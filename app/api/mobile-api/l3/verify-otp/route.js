// knockster-entity-portal/app/api/mobile-api/l3/verify-otp/route.js
import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';
import {
  visitInvitations,
  visitSecurityApprovals,
} from '@/lib/schema';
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
    const { otp } = body;

    if (!otp || otp.length !== 6) {
      return NextResponse.json(
        { error: 'Valid 6-digit OTP is required' },
        { status: 400 }
      );
    }

    // Find visit with this OTP
    const [invitation] = await db
      .select()
      .from(visitInvitations)
      .where(
        and(
          eq(visitInvitations.otp_code, otp),
          eq(visitInvitations.entity_id, payload.entity_id)
        )
      )
      .limit(1);

    if (!invitation) {
      return NextResponse.json(
        { error: 'Invalid OTP' },
        { status: 401 }
      );
    }

    // Check OTP expiry (5 minutes)
    const otpAge = Date.now() - new Date(invitation.otp_generated_at).getTime();
    if (otpAge > 5 * 60 * 1000) {
      return NextResponse.json(
        { error: 'OTP has expired' },
        { status: 401 }
      );
    }

    // Update OTP verification status
    await db
      .update(visitInvitations)
      .set({
        otp_verified: true,
        otp_verified_at: new Date(),
        updated_at: new Date(),
      })
      .where(eq(visitInvitations.id, invitation.id));

    // Update the pending approval record
    await db
      .update(visitSecurityApprovals)
      .set({
        approval_status: 'APPROVED',
        approval_timestamp: new Date(),
      })
      .where(
        and(
          eq(visitSecurityApprovals.visit_invitation_id, invitation.id),
          eq(visitSecurityApprovals.checkpoint_id, payload.checkpoint_id),
          eq(visitSecurityApprovals.approval_status, 'PENDING')
        )
      );

    // Update invitation status to active
    await db
      .update(visitInvitations)
      .set({
        visit_status: 'ACTIVE',
        actual_checkin_time: new Date(),
        updated_at: new Date(),
      })
      .where(eq(visitInvitations.id, invitation.id));

    return NextResponse.json({
      success: true,
      message: 'Visitor verified successfully',
      visitor: {
        id: invitation.id,
        name: invitation.guest_name,
        phone: invitation.guest_phone,
        company: invitation.guest_company,
        purpose: invitation.purpose_of_visit,
        employee_name: invitation.employee_name,
      },
    });
  } catch (error) {
    console.error('L3 OTP verify error:', error);
    return NextResponse.json(
      { error: 'Failed to verify OTP' },
      { status: 500 }
    );
  }
}