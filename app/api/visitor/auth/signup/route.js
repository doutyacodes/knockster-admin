// knockster-admin/app/api/visitor/auth/signup/route.js
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { visitorUsers } from '@/lib/schema';
import { eq, and } from 'drizzle-orm';
import bcrypt from 'bcryptjs';

export async function POST(request) {
  try {
    const body = await request.json();
    const { name, phone, email } = body;

    if (!name || !phone) {
      return NextResponse.json(
        { error: 'Name and phone are required' },
        { status: 400 }
      );
    }

    // Check if user already exists
    const [existingUser] = await db
      .select()
      .from(visitorUsers)
      .where(eq(visitorUsers.phone, phone))
      .limit(1);

    if (existingUser) {
      // Generate OTP for existing user
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const otpExpiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

      await db
        .update(visitorUsers)
        .set({
          otp_code: otp,
          otp_expiry: otpExpiry,
          updated_at: new Date(),
        })
        .where(eq(visitorUsers.id, existingUser.id));

      // TODO: Send OTP via SMS
      console.log(`OTP for ${phone}: ${otp}`);

      return NextResponse.json({
        success: true,
        message: 'OTP sent successfully',
        otp: process.env.NODE_ENV === 'development' ? otp : undefined,
      });
    }

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiry = new Date(Date.now() + 5 * 60 * 1000);

    // Create new user
    await db.insert(visitorUsers).values({
      name,
      phone,
      email: email || null,
      otp_code: otp,
      otp_expiry: otpExpiry,
    });

    // TODO: Send OTP via SMS
    console.log(`OTP for ${phone}: ${otp}`);

    return NextResponse.json({
      success: true,
      message: 'Account created. OTP sent successfully',
      otp: process.env.NODE_ENV === 'development' ? otp : undefined,
    });
  } catch (error) {
    console.error('Visitor signup error:', error);
    return NextResponse.json(
      { error: 'Failed to create account' },
      { status: 500 }
    );
  }
}