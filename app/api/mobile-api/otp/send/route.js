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

    // Get invitation details and verify it belongs to the same entity
    const [invitation] = await db
      .select()
      .from(visitInvitations)
      .where(
        and(
          eq(visitInvitations.id, invitation_id),
          eq(visitInvitations.entity_id, payload.entity_id),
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

    // Check if invitation is cancelled
    if (invitation.is_cancelled) {
      return NextResponse.json(
        { error: 'Invitation has been cancelled' },
        { status: 400 }
      );
    }

    // Check if invitation is expired
    const now = new Date();
    if (new Date(invitation.expected_end_time) < now) {
      return NextResponse.json(
        { error: 'Invitation has expired' },
        { status: 400 }
      );
    }

    // Generate new OTP
    const otp = generateOTP();
    const otpGeneratedAt = new Date();

    // Update invitation with OTP
    await db
      .update(visitInvitations)
      .set({
        otp_code: otp,
        otp_generated_at: otpGeneratedAt,
        otp_verified: false, // Reset verification status when new OTP is generated
        otp_verified_at: null,
        updated_at: new Date(),
      })
      .where(eq(visitInvitations.id, invitation_id));

    // Use phone_number from request or fall back to invitation's guest_phone
    const targetPhone = phone_number || invitation.guest_phone;

    console.log(`[OTP GENERATED] Invitation: ${invitation.invitation_code}, OTP: ${otp}, Phone: ${targetPhone}, By: Personnel ID ${payload.personnel_id}`);

    // TODO: Integrate with SMS service (Twilio, AWS SNS, Firebase, etc.)
    // Example with Twilio:
    /*
    const twilio = require('twilio');
    const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
    
    await client.messages.create({
      body: `Your Knockster OTP is: ${otp}. Valid for 5 minutes. Do not share this code.`,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: targetPhone
    });
    */

    // TODO: Or integrate with Firebase Cloud Messaging
    /*
    const admin = require('firebase-admin');
    await admin.messaging().send({
      notification: {
        title: 'Knockster OTP',
        body: `Your OTP is: ${otp}. Valid for 5 minutes.`
      },
      token: deviceToken
    });
    */

    return NextResponse.json({
      success: true,
      message: 'OTP generated successfully. Share this with the guest.',
      // Return OTP in response for security personnel to show to guest
      otp: otp,
      expires_at: new Date(otpGeneratedAt.getTime() + 5 * 60 * 1000), // 5 minutes
      guest_name: invitation.guest_name,
      guest_phone: targetPhone,
      invitation_code: invitation.invitation_code,
      // Include metadata for mobile app to display
      metadata: {
        generated_by: payload.personnel_id,
        generated_at: otpGeneratedAt,
        checkpoint_id: payload.checkpoint_id,
      }
    });
  } catch (error) {
    console.error('Send OTP error:', error);
    return NextResponse.json(
      { error: 'Failed to send OTP' },
      { status: 500 }
    );
  }
}