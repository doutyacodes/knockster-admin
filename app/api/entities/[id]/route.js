// app/api/entities/[id]/route.js
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { db } from "@/lib/db";
import { entities, organizations, organizationPlans } from "@/lib/schema";
import { eq } from "drizzle-orm";

export async function GET(request, { params }) {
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

    const { id } = await params;

    const [entity] = await db
      .select({
        id: entities.id,
        organization_id: entities.organization_id,
        organization_name: organizations.name,
        plan_id: entities.plan_id,
        plan_name: organizationPlans.plan_name,
        entity_name: entities.entity_name,
        entity_code: entities.entity_code,
        entity_type: entities.entity_type,
        description: entities.description,
        address: entities.address,
        city: entities.city,
        state: entities.state,
        country: entities.country,
        pincode: entities.pincode,
        contact_person_name: entities.contact_person_name,
        contact_person_phone: entities.contact_person_phone,
        contact_person_email: entities.contact_person_email,
        subscription_start_date: entities.subscription_start_date,
        subscription_end_date: entities.subscription_end_date,
        is_subscription_active: entities.is_subscription_active,
        is_active: entities.is_active,
        created_at: entities.created_at,
        updated_at: entities.updated_at,
      })
      .from(entities)
      .leftJoin(organizations, eq(entities.organization_id, organizations.id))
      .leftJoin(organizationPlans, eq(entities.plan_id, organizationPlans.id))
      .where(eq(entities.id, parseInt(id)))
      .limit(1);

    if (!entity) {
      return NextResponse.json({ error: 'Entity not found' }, { status: 404 });
    }

    return NextResponse.json({ entity });
  } catch (error) {
    console.error("Get entity error:", error);
    return NextResponse.json(
      { error: "Failed to fetch entity" },
      { status: 500 }
    );
  }
}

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

    const { id } = await params;
    const body = await request.json();

    // Remove fields that shouldn't be updated directly
    const updateData = { ...body };
    delete updateData.id;
    delete updateData.created_at;

    await db
      .update(entities)
      .set({
        ...updateData,
        organization_id: updateData.organization_id || null,
        subscription_start_date: updateData.subscription_start_date
          ? new Date(updateData.subscription_start_date)
          : null,
        subscription_end_date: updateData.subscription_end_date
          ? new Date(updateData.subscription_end_date)
          : null,
        updated_at: new Date(),
      })
      .where(eq(entities.id, parseInt(id)));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Update entity error:", error);
    return NextResponse.json(
      { error: "Failed to update entity" },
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

    const { id } = await params;

    await db
      .update(entities)
      .set({
        is_deleted: true,
        updated_at: new Date(),
      })
      .where(eq(entities.id, parseInt(id)));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete entity error:", error);
    return NextResponse.json(
      { error: "Failed to delete entity" },
      { status: 500 }
    );
  }
}