// knockster-admin/app/api/visitor/auth/verify-otp/route.js
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { visitorUsers } from '@/lib/schema';
import { eq, and } from 'drizzle-orm';
import { createToken } from '@/lib/auth';

export async function POST(request) {
  try {
    const body = await request.json();
    const { phone, otp } = body;

    if (!phone || !otp) {
      return NextResponse.json(
        { error: 'Phone and OTP are required' },
        { status: 400 }
      );
    }

    // Find user with OTP
    const [user] = await db
      .select()
      .from(visitorUsers)
      .where(
        and(
          eq(visitorUsers.phone, phone),
          eq(visitorUsers.otp_code, otp)
        )
      )
      .limit(1);

    if (!user) {
      return NextResponse.json(
        { error: 'Invalid OTP' },
        { status: 401 }
      );
    }

    // Check OTP expiry
    if (new Date() > new Date(user.otp_expiry)) {
      return NextResponse.json(
        { error: 'OTP has expired. Please request a new one.' },
        { status: 401 }
      );
    }

    // Clear OTP and update last login
    await db
      .update(visitorUsers)
      .set({
        otp_code: null,
        otp_expiry: null,
        last_login_at: new Date(),
        updated_at: new Date(),
      })
      .where(eq(visitorUsers.id, user.id));

    // Create JWT token
    const token = await createToken({
      id: user.id,
      phone: user.phone,
      name: user.name,
      type: 'visitor',
    });

    return NextResponse.json({
      success: true,
      token,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        created_at: user.created_at,
      },
    });
  } catch (error) {
    console.error('OTP verification error:', error);
    return NextResponse.json(
      { error: 'Failed to verify OTP' },
      { status: 500 }
    );
  }
}