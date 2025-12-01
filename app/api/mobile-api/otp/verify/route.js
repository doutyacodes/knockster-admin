// app/api/mobile-api/otp/verify/route.js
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
    const { invitation_id, otp } = body;

    if (!invitation_id || !otp) {
      return NextResponse.json(
        { error: 'Invitation ID and OTP are required' },
        { status: 400 }
      );
    }

    // Get invitation
    const [invitation] = await db
      .select()
      .from(visitInvitations)
      .where(
        and(
          eq(visitInvitations.id, invitation_id),
          eq(visitInvitations.entity_id, payload.entity_id)
        )
      )
      .limit(1);

    if (!invitation) {
      return NextResponse.json(
        { error: 'Invitation not found' },
        { status: 404 }
      );
    }

    // Check OTP expiry (5 minutes)
    const otpAge = Date.now() - new Date(invitation.otp_generated_at).getTime();
    if (otpAge > 5 * 60 * 1000) {
      return NextResponse.json(
        { error: 'OTP has expired' },
        { status: 400 }
      );
    }

    // Verify OTP
    if (invitation.otp_code !== otp) {
      return NextResponse.json(
        { error: 'Invalid OTP' },
        { status: 400 }
      );
    }

    // Mark OTP as verified
    await db
      .update(visitInvitations)
      .set({
        otp_verified: true,
        otp_verified_at: new Date(),
        updated_at: new Date(),
      })
      .where(eq(visitInvitations.id, invitation_id));

    return NextResponse.json({
      success: true,
      message: 'OTP verified successfully',
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    return NextResponse.json(
      { error: 'Failed to verify OTP' },
      { status: 500 }
    );
  }
}