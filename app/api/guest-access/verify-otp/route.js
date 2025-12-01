// app/api/guest-access/verify-otp/route.js
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { visitInvitations } from '@/lib/schema';
import { eq, and } from 'drizzle-orm';

export async function POST(request) {
  try {
    const body = await request.json();
    const { invitation_code, otp } = body;

    if (!invitation_code || !otp) {
      return NextResponse.json(
        { error: 'Invitation code and OTP are required' },
        { status: 400 }
      );
    }

    // Get invitation by code
    const [invitation] = await db
      .select()
      .from(visitInvitations)
      .where(
        and(
          eq(visitInvitations.invitation_code, invitation_code.toUpperCase()),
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

    // Check if OTP exists
    if (!invitation.otp_code) {
      return NextResponse.json(
        { error: 'No OTP has been generated yet. Please ask security to generate one.' },
        { status: 400 }
      );
    }

    // Check OTP expiry (5 minutes)
    const otpAge = Date.now() - new Date(invitation.otp_generated_at).getTime();
    if (otpAge > 5 * 60 * 1000) {
      return NextResponse.json(
        { error: 'OTP has expired. Please ask security to generate a new one.' },
        { status: 400 }
      );
    }

    // Verify OTP
    if (invitation.otp_code !== otp) {
      return NextResponse.json(
        { error: 'Invalid OTP. Please check and try again.' },
        { status: 400 }
      );
    }

    // Check if already verified
    if (invitation.otp_verified) {
      return NextResponse.json({
        success: true,
        message: 'OTP already verified',
        already_verified: true,
      });
    }

    // Mark OTP as verified
    await db
      .update(visitInvitations)
      .set({
        otp_verified: true,
        otp_verified_at: new Date(),
        updated_at: new Date(),
      })
      .where(eq(visitInvitations.id, invitation.id));

    return NextResponse.json({
      success: true,
      message: 'OTP verified successfully',
      already_verified: false,
    });
  } catch (error) {
    console.error('Guest OTP verification error:', error);
    return NextResponse.json(
      { error: 'Failed to verify OTP' },
      { status: 500 }
    );
  }
}