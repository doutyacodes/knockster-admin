// app/api/mobile-api/otp/send/route.js
import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';
import { visitInvitations } from '@/lib/schema';
import { eq, and } from 'drizzle-orm';

// Generate 6-digit OTP
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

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
    const { invitation_id, phone_number } = body;

    if (!invitation_id) {
      return NextResponse.json(
        { error: 'Invitation ID is required' },
        { status: 400 }
      );
    }

    const otp = generateOTP();

    // Update invitation with OTP
    await db
      .update(visitInvitations)
      .set({
        otp_code: otp,
        otp_generated_at: new Date(),
        otp_verified: false,
        updated_at: new Date(),
      })
      .where(
        and(
          eq(visitInvitations.id, invitation_id),
          eq(visitInvitations.entity_id, payload.entity_id)
        )
      );

    // Here you would integrate with Firebase Cloud Messaging or SMS service
    // For now, we'll just return success
    console.log(`OTP ${otp} sent to ${phone_number}`);

    // TODO: Send OTP via Firebase Cloud Messaging
    // await sendFirebaseMessage(phone_number, `Your Knockster OTP is: ${otp}`);

    return NextResponse.json({
      success: true,
      message: 'OTP sent successfully',
      // In production, don't send OTP in response
      otp: process.env.NODE_ENV === 'development' ? otp : undefined,
    });
  } catch (error) {
    console.error('Send OTP error:', error);
    return NextResponse.json(
      { error: 'Failed to send OTP' },
      { status: 500 }
    );
  }
}