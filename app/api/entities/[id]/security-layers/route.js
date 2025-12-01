// knockster-admin/app/api/entities/[id]/security-layers/route.js
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { db } from "@/lib/db";
import { entityLayers, entities } from "@/lib/schema";
import { eq, and, desc } from "drizzle-orm";

export async function GET(request, { params }) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth-token")?.value;

    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = await verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const { id } = await params;

    const layersData = await db
      .select()
      .from(entityLayers)
      .where(
        and(
          eq(entityLayers.entity_id, parseInt(id)),
          eq(entityLayers.is_deleted, false)
        )
      )
      .orderBy(entityLayers.security_layer);

    return NextResponse.json({ layers: layersData });
  } catch (error) {
    console.error("Get entity layers error:", error);
    return NextResponse.json(
      { error: "Failed to fetch security layers" },
      { status: 500 }
    );
  }
}

export async function POST(request, { params }) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth-token")?.value;

    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = await verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const {
      security_layer,
      layer_name,
      description,
      requires_aadhaar,
      requires_otp,
      max_daily_visitors,
    } = body;

    if (!security_layer || !layer_name) {
      return NextResponse.json(
        { error: "Required fields missing" },
        { status: 400 }
      );
    }

    // Check if entity exists
    const [entity] = await db
      .select()
      .from(entities)
      .where(eq(entities.id, parseInt(id)))
      .limit(1);

    if (!entity) {
      return NextResponse.json({ error: "Entity not found" }, { status: 404 });
    }

    // Check if layer already exists for this entity
    const [existingLayer] = await db
      .select()
      .from(entityLayers)
      .where(
        and(
          eq(entityLayers.entity_id, parseInt(id)),
          eq(entityLayers.security_layer, security_layer),
          eq(entityLayers.is_deleted, false)
        )
      )
      .limit(1);

    if (existingLayer) {
      return NextResponse.json(
        {
          error: `Security layer ${security_layer} already exists for this entity`,
        },
        { status: 400 }
      );
    }

    await db.insert(entityLayers).values({
      entity_id: parseInt(id),
      security_layer,
      layer_name,
      description,
      requires_aadhaar: requires_aadhaar || false,
      requires_otp: requires_otp || false,
      max_daily_visitors: max_daily_visitors || null,
    });

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error("Create entity layer error:", error);
    return NextResponse.json(
      { error: "Failed to create security layer" },
      { status: 500 }
    );
  }
}
