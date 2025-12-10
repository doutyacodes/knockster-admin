// knockster-admin/app/api/visitor/verify-visit-otp/route.js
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

    if (!payload || payload.type !== 'visitor') {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const body = await request.json();
    const { visit_id, otp } = body;

    if (!visit_id || !otp) {
      return NextResponse.json(
        { error: 'Visit ID and OTP are required' },
        { status: 400 }
      );
    }

    // Find visit with OTP
    const [visit] = await db
      .select()
      .from(visitInvitations)
      .where(
        and(
          eq(visitInvitations.id, parseInt(visit_id)),
          eq(visitInvitations.otp_code, otp)
        )
      )
      .limit(1);

    if (!visit) {
      return NextResponse.json(
        { error: 'Invalid OTP' },
        { status: 401 }
      );
    }

    // Check OTP expiry (5 minutes)
    const otpAge = Date.now() - new Date(visit.otp_generated_at).getTime();
    if (otpAge > 5 * 60 * 1000) {
      return NextResponse.json(
        { error: 'OTP has expired' },
        { status: 401 }
      );
    }

    // Update visit status
    await db
      .update(visitInvitations)
      .set({
        otp_verified: true,
        otp_verified_at: new Date(),
        visit_status: 'ACTIVE',
        actual_checkin_time: new Date(),
        updated_at: new Date(),
      })
      .where(eq(visitInvitations.id, visit.id));

    return NextResponse.json({
      success: true,
      message: 'Visit verified successfully',
      visit: {
        id: visit.id,
        status: 'ACTIVE',
        checkin_time: new Date(),
      },
    });
  } catch (error) {
    console.error('Verify visit OTP error:', error);
    return NextResponse.json(
      { error: 'Failed to verify OTP' },
      { status: 500 }
    );
  }
}