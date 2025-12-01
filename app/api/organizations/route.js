// app/api/organizations/route.js
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { organizations } from '@/lib/schema';
import { eq, and, desc } from 'drizzle-orm';

export async function GET() {
  try {
    const orgs = await db
      .select()
      .from(organizations)
      .where(eq(organizations.is_deleted, false))
      .orderBy(desc(organizations.created_at));

    return NextResponse.json({ organizations: orgs });
  } catch (error) {
    console.error('Get organizations error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch organizations' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      name,
      description,
      address,
      city,
      state,
      country,
      pincode,
      phone,
      email,
    } = body;

    if (!name) {
      return NextResponse.json(
        { error: 'Organization name is required' },
        { status: 400 }
      );
    }

    const [newOrg] = await db
      .insert(organizations)
      .values({
        name,
        description,
        address,
        city,
        state,
        country: country || 'India',
        pincode,
        phone,
        email,
      })
      .$returningId();

    return NextResponse.json(
      { success: true, id: newOrg.id },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create organization error:', error);
    return NextResponse.json(
      { error: 'Failed to create organization' },
      { status: 500 }
    );
  }
}