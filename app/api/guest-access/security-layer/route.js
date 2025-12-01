// app/api/guest-access/security-layer/route.js
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { entityLayers, entities } from '@/lib/schema';
import { eq, and } from 'drizzle-orm';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const entityId = searchParams.get('entity_id');

    if (!entityId) {
      return NextResponse.json(
        { error: 'Entity ID is required' },
        { status: 400 }
      );
    }

    // Get the primary/main security layer for this entity
    // You can modify this logic based on your requirements
    const [layer] = await db
      .select({
        security_layer: entityLayers.security_layer,
        requires_otp: entityLayers.requires_otp,
        requires_aadhaar: entityLayers.requires_aadhaar,
      })
      .from(entityLayers)
      .where(
        and(
          eq(entityLayers.entity_id, parseInt(entityId)),
          eq(entityLayers.is_active, true),
          eq(entityLayers.is_deleted, false)
        )
      )
      .orderBy(entityLayers.security_layer) // L1, L2, L3
      .limit(1);

    if (!layer) {
      return NextResponse.json(
        { error: 'No security layer found for this entity' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      layer: layer.security_layer,
      requires_otp: layer.requires_otp,
      requires_aadhaar: layer.requires_aadhaar,
    });
  } catch (error) {
    console.error('Security layer fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch security layer' },
      { status: 500 }
    );
  }
}