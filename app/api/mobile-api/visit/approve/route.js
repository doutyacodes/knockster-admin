// app/api/mobile-api/visit/approve/route.js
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
    const { invitation_id, approval_status, rejection_reason, photo_url } = body;

    if (!invitation_id || !approval_status) {
      return NextResponse.json(
        { error: 'Invitation ID and approval status are required' },
        { status: 400 }
      );
    }

    // Create approval record
    const [approval] = await db
      .insert(visitSecurityApprovals)
      .values({
        visit_invitation_id: invitation_id,
        checkpoint_id: payload.checkpoint_id,
        security_layer: payload.security_layer,
        approval_status,
        approved_by_personnel_id: payload.id,
        approval_method: 'MOBILE_APP',
        rejection_reason: approval_status === 'REJECTED' ? rejection_reason : null,
        scan_timestamp: new Date(),
        approval_timestamp: new Date(),
        photo_captured_url: photo_url,
      })
      .$returningId();

    // Update visit status
    if (approval_status === 'APPROVED') {
      await db
        .update(visitInvitations)
        .set({
          visit_status: 'ACTIVE',
          actual_checkin_time: new Date(),
          security_layer_used: payload.security_layer,
          updated_at: new Date(),
        })
        .where(eq(visitInvitations.id, invitation_id));

      // TODO: Send Firebase notification to employee
      const [invitation] = await db
        .select()
        .from(visitInvitations)
        .where(eq(visitInvitations.id, invitation_id))
        .limit(1);

      if (invitation && invitation.employee_phone) {
        // await sendFirebaseMessage(
        //   invitation.employee_phone,
        //   `${invitation.guest_name} has arrived and checked in at ${payload.checkpoint_name}`
        // );
        console.log(`Notification sent to ${invitation.employee_phone}`);
      }
    }

    return NextResponse.json({
      success: true,
      approval_id: approval.id,
      message: approval_status === 'APPROVED' 
        ? 'Visit approved successfully' 
        : 'Visit rejected',
    });
  } catch (error) {
    console.error('Approve visit error:', error);
    return NextResponse.json(
      { error: 'Failed to process approval' },
      { status: 500 }
    );
  }
}