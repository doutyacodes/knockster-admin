// app/api/guest-access/otp-status/route.js
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { visitInvitations } from '@/lib/schema';
import { eq, and } from 'drizzle-orm';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');

    if (!code) {
      return NextResponse.json(
        { error: 'Invitation code is required' },
        { status: 400 }
      );
    }

    // Get invitation by code
    const [invitation] = await db
      .select({
        id: visitInvitations.id,
        otp_code: visitInvitations.otp_code,
        otp_generated_at: visitInvitations.otp_generated_at,
        otp_verified: visitInvitations.otp_verified,
        otp_verified_at: visitInvitations.otp_verified_at,
      })
      .from(visitInvitations)
      .where(
        and(
          eq(visitInvitations.invitation_code, code.toUpperCase()),
          eq(visitInvitations.is_deleted, false)
        )
      )
      .limit(1);

    if (!invitation) {
      return NextResponse.json(
        { error: 'Invitation not found' },
        { status: 404 }
      );
    }

    // Check if OTP is generated
    const otpGenerated = !!invitation.otp_code;
    
    // Check if OTP is still valid (5 minutes)
    let otpValid = false;
    if (otpGenerated && invitation.otp_generated_at) {
      const otpAge = Date.now() - new Date(invitation.otp_generated_at).getTime();
      otpValid = otpAge <= 5 * 60 * 1000; // 5 minutes
    }

    return NextResponse.json({
      otp_generated: otpGenerated,
      otp_code: otpGenerated && otpValid ? invitation.otp_code : null,
      otp_verified: invitation.otp_verified || false,
      otp_valid: otpValid,
      otp_generated_at: invitation.otp_generated_at,
      otp_verified_at: invitation.otp_verified_at,
    });
  } catch (error) {
    console.error('OTP status check error:', error);
    return NextResponse.json(
      { error: 'Failed to check OTP status' },
      { status: 500 }
    );
  }
}