// knockster-admin/app/api/visitor/auth/login/route.js
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { visitorUsers } from '@/lib/schema';
import { eq } from 'drizzle-orm';

export async function POST(request) {
  try {
    const body = await request.json();
    const { phone } = body;

    if (!phone) {
      return NextResponse.json(
        { error: 'Phone number is required' },
        { status: 400 }
      );
    }

    // Find user
    const [user] = await db
      .select()
      .from(visitorUsers)
      .where(eq(visitorUsers.phone, phone))
      .limit(1);

    if (!user) {
      return NextResponse.json(
        { error: 'Account not found. Please sign up first.' },
        { status: 404 }
      );
    }

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiry = new Date(Date.now() + 5 * 60 * 1000);

    await db
      .update(visitorUsers)
      .set({
        otp_code: otp,
        otp_expiry: otpExpiry,
        updated_at: new Date(),
      })
      .where(eq(visitorUsers.id, user.id));

    // TODO: Send OTP via SMS
    console.log(`OTP for ${phone}: ${otp}`);

    return NextResponse.json({
      success: true,
      message: 'OTP sent successfully',
      otp: process.env.NODE_ENV === 'development' ? otp : undefined,
    });
  } catch (error) {
    console.error('Visitor login error:', error);
    return NextResponse.json(
      { error: 'Failed to send OTP' },
      { status: 500 }
    );
  }
}