// app/api/plans/[id]/route.js
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { organizationPlans } from '@/lib/schema';
import { eq } from 'drizzle-orm';

export async function PUT(request, { params }) {
  try {
    const { id } = params;
    const body = await request.json();

    await db
      .update(organizationPlans)
      .set({
        ...body,
        updated_at: new Date(),
      })
      .where(eq(organizationPlans.id, parseInt(id)));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Update plan error:', error);
    return NextResponse.json(
      { error: 'Failed to update plan' },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = params;

    await db
      .update(organizationPlans)
      .set({
        is_active: false,
        updated_at: new Date(),
      })
      .where(eq(organizationPlans.id, parseInt(id)));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete plan error:', error);
    return NextResponse.json(
      { error: 'Failed to delete plan' },
      { status: 500 }
    );
  }
}