// app/api/entity-admins/[id]/route.js
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken, hashPassword } from "@/lib/auth";
import { db } from "@/lib/db";
import { entityAdmins } from "@/lib/schema";
import { eq } from "drizzle-orm";

export async function PUT(request, { params }) {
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

    const updateData = { ...body, updated_at: new Date() };

    // If password is provided, hash it
    if (body.password) {
      updateData.password_hash = await hashPassword(body.password);
      delete updateData.password;
    }

    await db
      .update(entityAdmins)
      .set(updateData)
      .where(eq(entityAdmins.id, parseInt(id)));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Update entity admin error:", error);
    return NextResponse.json(
      { error: "Failed to update entity admin" },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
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

    await db
      .update(entityAdmins)
      .set({
        is_deleted: true,
        updated_at: new Date(),
      })
      .where(eq(entityAdmins.id, parseInt(id)));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete entity admin error:", error);
    return NextResponse.json(
      { error: "Failed to delete entity admin" },
      { status: 500 }
    );
  }
}
