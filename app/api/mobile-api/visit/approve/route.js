// knockster-entity-portal/app/api/mobile-api/visit/approve/route.js - UPDATE
import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';
import {
  visitSecurityApprovals,
  visitInvitations,
} from '@/lib/schema';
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
    const {
      invitation_id,
      approval_status,
      rejection_reason,
      photo_url,
    } = body;

    if (!invitation_id || !approval_status) {
      return NextResponse.json(
        { error: 'Invitation ID and approval status are required' },
        { status: 400 }
      );
    }

    // Get invitation details
    const [invitation] = await db
      .select()
      .from(visitInvitations)
      .where(eq(visitInvitations.id, parseInt(invitation_id)))
      .limit(1);

    if (!invitation) {
      return NextResponse.json(
        { error: 'Invitation not found' },
        { status: 404 }
      );
    }

    // Create security approval record
    const [approval] = await db
      .insert(visitSecurityApprovals)
      .values({
        visit_invitation_id: parseInt(invitation_id),
        checkpoint_id: payload.checkpoint_id,
        approved_by_personnel_id: payload.id,
        security_layer: payload.security_layer,
        approval_status: approval_status,
        rejection_reason: rejection_reason || null,
        photo_url: photo_url || null,
        scan_timestamp: new Date(),
        approval_timestamp: approval_status !== 'PENDING' ? new Date() : null,
      });

    // Update invitation status
    if (approval_status === 'APPROVED') {
      await db
        .update(visitInvitations)
        .set({
          visit_status: 'ACTIVE',
          actual_checkin_time: new Date(),
          updated_at: new Date(),
        })
        .where(eq(visitInvitations.id, parseInt(invitation_id)));

      // TODO: Send Firebase notification to employee
      console.log(
        `Notification: ${invitation.guest_name} has arrived at ${payload.checkpoint_name}`
      );
    } else if (approval_status === 'REJECTED') {
      await db
        .update(visitInvitations)
        .set({
          visit_status: 'CANCELLED',
          is_cancelled: true,
          cancellation_reason: rejection_reason,
          cancelled_at: new Date(),
          updated_at: new Date(),
        })
        .where(eq(visitInvitations.id, parseInt(invitation_id)));
    }

    return NextResponse.json({
      success: true,
      approval_id: approval.insertId,
      message:
        approval_status === 'APPROVED'
          ? 'Visitor approved successfully'
          : 'Visitor rejected',
    });
  } catch (error) {
    console.error('Visit approval error:', error);
    return NextResponse.json(
      { error: 'Failed to process approval' },
      { status: 500 }
    );
  }
}