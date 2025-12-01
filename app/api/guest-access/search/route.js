// app/api/guest-access/search/route.js
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { visitInvitations } from '@/lib/schema';
import { eq, and } from 'drizzle-orm';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const phone = searchParams.get('phone');
    const code = searchParams.get('code');

    if (!phone && !code) {
      return NextResponse.json(
        { error: 'Phone number or invitation code is required' },
        { status: 400 }
      );
    }

    let invitation;

    if (phone) {
      // Search by phone
      [invitation] = await db
        .select()
        .from(visitInvitations)
        .where(
          and(
            eq(visitInvitations.guest_phone, phone),
            eq(visitInvitations.is_deleted, false)
          )
        )
        .orderBy(visitInvitations.created_at, 'desc')
        .limit(1);
    } else if (code) {
      // Search by invitation code
      [invitation] = await db
        .select()
        .from(visitInvitations)
        .where(
          and(
            eq(visitInvitations.invitation_code, code.toUpperCase()),
            eq(visitInvitations.is_deleted, false)
          )
        )
        .limit(1);
    }

    if (!invitation) {
      return NextResponse.json(
        { error: 'No invitation found' },
        { status: 404 }
      );
    }

    // Don't send sensitive data
    const sanitizedInvitation = {
      id: invitation.id,
      invitation_code: invitation.invitation_code,
      guest_name: invitation.guest_name,
      guest_phone: invitation.guest_phone,
      guest_email: invitation.guest_email,
      guest_company: invitation.guest_company,
      employee_name: invitation.employee_name,
      employee_phone: invitation.employee_phone,
      employee_department: invitation.employee_department,
      purpose_of_visit: invitation.purpose_of_visit,
      expected_start_time: invitation.expected_start_time,
      expected_end_time: invitation.expected_end_time,
      visit_status: invitation.visit_status,
      entity_id: invitation.entity_id,
      qr_code: invitation.qr_code,
    };

    return NextResponse.json({ invitation: sanitizedInvitation });
  } catch (error) {
    console.error('Guest access search error:', error);
    return NextResponse.json(
      { error: 'Failed to search invitation' },
      { status: 500 }
    );
  }
}