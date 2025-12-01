// app/api/mobile-api/auth/login/route.js
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { securityPersonnel, securityCheckpoints, entities, entityLayers } from '@/lib/schema';
import { eq, and } from 'drizzle-orm';
import { verifyPassword, createToken } from '@/lib/auth';

export async function POST(request) {
  try {
    const body = await request.json();
    const { phone, password } = body;

    if (!phone || !password) {
      return NextResponse.json(
        { error: 'Phone and password are required' },
        { status: 400 }
      );
    }

    // Find security personnel with checkpoint and layer info
    const [personnel] = await db
      .select({
        id: securityPersonnel.id,
        personnel_name: securityPersonnel.personnel_name,
        personnel_code: securityPersonnel.personnel_code,
        phone: securityPersonnel.phone,
        email: securityPersonnel.email,
        password_hash: securityPersonnel.password_hash,
        checkpoint_id: securityPersonnel.checkpoint_id,
        is_active: securityPersonnel.is_active,
        is_deleted: securityPersonnel.is_deleted,
        checkpoint_name: securityCheckpoints.checkpoint_name,
        checkpoint_code: securityCheckpoints.checkpoint_code,
        entity_layer_id: securityCheckpoints.entity_layer_id,
        security_layer: entityLayers.security_layer,
        entity_id: securityCheckpoints.entity_id,
        entity_name: entities.entity_name,
      })
      .from(securityPersonnel)
      .innerJoin(
        securityCheckpoints,
        eq(securityPersonnel.checkpoint_id, securityCheckpoints.id)
      )
      .innerJoin(
        entityLayers,
        eq(securityCheckpoints.entity_layer_id, entityLayers.id)
      )
      .innerJoin(
        entities,
        eq(securityCheckpoints.entity_id, entities.id)
      )
      .where(
        and(
          eq(securityPersonnel.phone, phone),
          eq(securityPersonnel.is_active, true),
          eq(securityPersonnel.is_deleted, false),
          eq(securityCheckpoints.is_active, true),
          eq(securityCheckpoints.is_deleted, false)
        )
      )
      .limit(1);

    if (!personnel) {
      return NextResponse.json(
        { error: 'Invalid credentials or inactive account' },
        { status: 401 }
      );
    }

    // Verify password
    const isValidPassword = await verifyPassword(password, personnel.password_hash);

    if (!isValidPassword) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    // Create JWT token
    const token = await createToken({
      id: personnel.id,
      personnel_name: personnel.personnel_name,
      personnel_code: personnel.personnel_code,
      phone: personnel.phone,
      checkpoint_id: personnel.checkpoint_id,
      checkpoint_name: personnel.checkpoint_name,
      security_layer: personnel.security_layer,
      entity_id: personnel.entity_id,
      entity_name: personnel.entity_name,
      type: 'security_personnel',
    });

    // Update last login
    await db
      .update(securityPersonnel)
      .set({
        last_login_at: new Date(),
      })
      .where(eq(securityPersonnel.id, personnel.id));

    return NextResponse.json({
      success: true,
      token,
      user: {
        id: personnel.id,
        name: personnel.personnel_name,
        code: personnel.personnel_code,
        phone: personnel.phone,
        email: personnel.email,
        checkpoint_id: personnel.checkpoint_id,
        checkpoint_name: personnel.checkpoint_name,
        checkpoint_code: personnel.checkpoint_code,
        security_layer: personnel.security_layer,
        entity_id: personnel.entity_id,
        entity_name: personnel.entity_name,
      },
    });
  } catch (error) {
    console.error('Mobile login error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
