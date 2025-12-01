// app/api/organizations/[id]/route.js
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { organizations } from '@/lib/schema';
import { eq } from 'drizzle-orm';

export async function PUT(request, { params }) {
  try {
    const { id } = await params;
    const body = await request.json();

    await db
      .update(organizations)
      .set({
        ...body,
        updated_at: new Date(),
      })
      .where(eq(organizations.id, parseInt(id)));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Update organization error:', error);
    return NextResponse.json(
      { error: 'Failed to update organization' },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params;

    await db
      .update(organizations)
      .set({
        is_deleted: true,
        updated_at: new Date(),
      })
      .where(eq(organizations.id, parseInt(id)));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete organization error:', error);
    return NextResponse.json(
      { error: 'Failed to delete organization' },
      { status: 500 }
    );
  }
}