// app/api/entity-admins/route.js
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken, hashPassword } from '@/lib/auth';
import { db } from '@/lib/db';
import { entityAdmins, entities } from '@/lib/schema';
import { eq, and, desc } from 'drizzle-orm';

export async function GET() {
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

    // Get entity admins with entity details
    const entityAdminsData = await db
      .select({
        id: entityAdmins.id,
        entity_id: entityAdmins.entity_id,
        entity_name: entities.entity_name,
        entity_code: entities.entity_code,
        name: entityAdmins.name,
        email: entityAdmins.email,
        phone: entityAdmins.phone,
        role: entityAdmins.role,
        permissions: entityAdmins.permissions,
        is_active: entityAdmins.is_active,
        last_login_at: entityAdmins.last_login_at,
        created_at: entityAdmins.created_at,
      })
      .from(entityAdmins)
      .innerJoin(entities, eq(entityAdmins.entity_id, entities.id))
      .where(eq(entityAdmins.is_deleted, false))
      .orderBy(desc(entityAdmins.created_at));

    return NextResponse.json({ entityAdmins: entityAdminsData });
  } catch (error) {
    console.error('Get entity admins error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch entity admins' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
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

    const body = await request.json();
    const { entity_id, name, email, phone, password, role, permissions } = body;

    if (!entity_id || !name || !email || !password || !role) {
      return NextResponse.json(
        { error: 'Required fields missing' },
        { status: 400 }
      );
    }

    // Check if email already exists
    const [existingAdmin] = await db
      .select()
      .from(entityAdmins)
      .where(eq(entityAdmins.email, email))
      .limit(1);

    if (existingAdmin) {
      return NextResponse.json(
        { error: 'Email already exists' },
        { status: 400 }
      );
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create entity admin
    const [newAdmin] = await db
      .insert(entityAdmins)
      .values({
        entity_id: parseInt(entity_id),
        name,
        email,
        phone,
        password_hash: hashedPassword,
        role,
        permissions,
        created_by_superadmin_id: payload.id,
      })
      .$returningId();

    return NextResponse.json(
      { success: true, id: newAdmin.id },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create entity admin error:', error);
    return NextResponse.json(
      { error: 'Failed to create entity admin' },
      { status: 500 }
    );
  }
}