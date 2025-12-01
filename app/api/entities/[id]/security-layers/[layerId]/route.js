// knockster-admin/app/api/entities/[id]/security-layers/[layerId]/route.js
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';
import { entityLayers } from '@/lib/schema';
import { eq, and } from 'drizzle-orm';

export async function PUT(request, { params }) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth-token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = await verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const { id, layerId } = await params;
    const body = await request.json();

    // Verify layer belongs to entity
    const [layer] = await db
      .select()
      .from(entityLayers)
      .where(
        and(
          eq(entityLayers.id, parseInt(layerId)),
          eq(entityLayers.entity_id, parseInt(id))
        )
      )
      .limit(1);

    if (!layer) {
      return NextResponse.json({ error: 'Layer not found' }, { status: 404 });
    }

    const updateData = { ...body, updated_at: new Date() };
    
    // Don't allow changing security_layer type
    delete updateData.security_layer;

    await db
      .update(entityLayers)
      .set(updateData)
      .where(eq(entityLayers.id, parseInt(layerId)));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Update entity layer error:', error);
    return NextResponse.json(
      { error: 'Failed to update security layer' },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
     const cookieStore = await cookies();
    const token = cookieStore.get('auth-token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = await verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const { id, layerId } = await params;

    // Verify layer belongs to entity
    const [layer] = await db
      .select()
      .from(entityLayers)
      .where(
        and(
          eq(entityLayers.id, parseInt(layerId)),
          eq(entityLayers.entity_id, parseInt(id))
        )
      )
      .limit(1);

    if (!layer) {
      return NextResponse.json({ error: 'Layer not found' }, { status: 404 });
    }

    // Soft delete
    await db
      .update(entityLayers)
      .set({
        is_deleted: true,
        updated_at: new Date(),
      })
      .where(eq(entityLayers.id, parseInt(layerId)));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete entity layer error:', error);
    return NextResponse.json(
      { error: 'Failed to delete security layer' },
      { status: 500 }
    );
  }
}