// app/api/entities/route.js
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { entities, organizations, organizationPlans } from "@/lib/schema";
import { eq, and, desc } from "drizzle-orm";

export async function GET() {
  try {
    const entitiesData = await db
      .select({
        id: entities.id,
        organization_id: entities.organization_id,
        organization_name: organizations.name,
        plan_id: entities.plan_id,
        plan_name: organizationPlans.plan_name,
        plan_type: organizationPlans.plan_type,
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
      })
      .from(entities)
      .leftJoin(organizations, eq(entities.organization_id, organizations.id))
      .leftJoin(organizationPlans, eq(entities.plan_id, organizationPlans.id))
      .where(eq(entities.is_deleted, false))
      .orderBy(desc(entities.created_at));

    return NextResponse.json({ entities: entitiesData });
  } catch (error) {
    console.error("Get entities error:", error);
    return NextResponse.json(
      { error: "Failed to fetch entities" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      organization_id,
      plan_id,
      entity_name,
      entity_code,
      entity_type,
      description,
      address,
      city,
      state,
      country,
      pincode,
      contact_person_name,
      contact_person_phone,
      contact_person_email,
      subscription_start_date,
      subscription_end_date,
    } = body;

    if (!entity_name || !entity_code || !plan_id) {
      return NextResponse.json(
        { error: "Entity name, code, and plan are required" },
        { status: 400 }
      );
    }

    // Check if entity code already exists
    const [existingEntity] = await db
      .select()
      .from(entities)
      .where(eq(entities.entity_code, entity_code))
      .limit(1);

    if (existingEntity) {
      return NextResponse.json(
        { error: "Entity code already exists" },
        { status: 400 }
      );
    }

    const [newEntity] = await db
      .insert(entities)
      .values({
        organization_id: organization_id || null,
        plan_id: parseInt(plan_id),
        entity_name,
        entity_code,
        entity_type,
        description,
        address,
        city,
        state,
        country: country || "India",
        pincode,
        contact_person_name,
        contact_person_phone,
        contact_person_email,
        subscription_start_date: subscription_start_date
          ? new Date(subscription_start_date)
          : null,
        subscription_end_date: subscription_end_date
          ? new Date(subscription_end_date)
          : null,
      })
      .$returningId();

    return NextResponse.json(
      { success: true, id: newEntity.id },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create entity error:", error);
    return NextResponse.json(
      { error: "Failed to create entity" },
      { status: 500 }
    );
  }
}
