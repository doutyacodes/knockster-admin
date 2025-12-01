// app/api/auth/login/route.js
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { superAdmins } from '@/lib/schema';
import { eq, and } from 'drizzle-orm';
import { verifyPassword, createToken } from '@/lib/auth';

export async function POST(request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    // Find admin by email
    const [admin] = await db
      .select()
      .from(superAdmins)
      .where(
        and(
          eq(superAdmins.email, email),
          eq(superAdmins.is_active, true),
          eq(superAdmins.is_deleted, false)
        )
      )
      .limit(1);

    if (!admin) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    // Verify password
    const isValidPassword = await verifyPassword(password, admin.password_hash);

    if (!isValidPassword) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    // Create JWT token
    const token = await createToken({
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
    });

    // Update last login
    await db
      .update(superAdmins)
      .set({
        last_login_at: new Date(),
        last_login_ip: request.headers.get('x-forwarded-for') || 'unknown',
      })
      .where(eq(superAdmins.id, admin.id));

    // Set cookie and return response
    const response = NextResponse.json({
      success: true,
      user: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });

    response.cookies.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}