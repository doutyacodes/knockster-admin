// knockster-entity-portal/app/api/mobile-api/qr/verify/route.js - UPDATE FOR L3
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  visitInvitations,
  visitSecurityApprovals,
  securityCheckpoints,
  entityLayers,
  blacklist,
} from "@/lib/schema";
import { eq, and, or } from "drizzle-orm";

export async function POST(request) {
  try {
    const headersList = await headers();
    const authorization = headersList.get("authorization");

    if (!authorization || !authorization.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const token = authorization.substring(7);
    const payload = await verifyToken(token);

    if (!payload || payload.type !== "security_personnel") {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const body = await request.json();
    const { qr_data } = body;

    if (!qr_data) {
      return NextResponse.json(
        { error: "QR code data is required" },
        { status: 400 }
      );
    }

    // Parse QR code
    let qrInfo;
    try {
      qrInfo = JSON.parse(qr_data);
    } catch {
      return NextResponse.json(
        { error: "Invalid QR code format" },
        { status: 400 }
      );
    }

    const invitationCode = qrInfo.invitation_code || qrInfo.code;

    if (!invitationCode) {
      return NextResponse.json(
        { error: "Invalid QR code - missing invitation code" },
        { status: 400 }
      );
    }

    // Find invitation
    const [invitation] = await db
      .select()
      .from(visitInvitations)
      .where(
        and(
          eq(visitInvitations.invitation_code, invitationCode),
          eq(visitInvitations.entity_id, payload.entity_id),
          eq(visitInvitations.is_deleted, false)
        )
      )
      .limit(1);

    if (!invitation) {
      return NextResponse.json(
        { error: "Invalid invitation code" },
        { status: 404 }
      );
    }

    // Check if guest is blacklisted
    const [blacklistEntry] = await db
      .select()
      .from(blacklist)
      .where(
        and(
          eq(blacklist.entity_id, payload.entity_id),
          eq(blacklist.is_active, true),
          or(
            eq(blacklist.phone, invitation.guest_phone),
            eq(blacklist.aadhaar_number, invitation.guest_aadhaar_number)
          )
        )
      )
      .limit(1);

    if (blacklistEntry) {
      return NextResponse.json(
        {
          success: false,
          error: "Guest is blacklisted",
          reason: blacklistEntry.reason,
          requires_action: "REJECT",
        },
        { status: 403 }
      );
    }

    // Check if cancelled
    if (invitation.is_cancelled) {
      return NextResponse.json(
        { 
          success: false,
          error: "Invitation has been cancelled", 
          requires_action: "REJECT" 
        },
        { status: 400 }
      );
    }

    // Check if expired
    const now = new Date();
    if (new Date(invitation.expected_end_time) < now) {
      return NextResponse.json(
        { 
          success: false,
          error: "Invitation has expired", 
          requires_action: "REJECT" 
        },
        { status: 400 }
      );
    }

    // Get checkpoint info with security layer
    const [checkpoint] = await db
      .select({
        id: securityCheckpoints.id,
        checkpoint_name: securityCheckpoints.checkpoint_name,
        entity_layer_id: securityCheckpoints.entity_layer_id,
        security_layer: entityLayers.security_layer,
        requires_otp: entityLayers.requires_otp,
        requires_aadhaar: entityLayers.requires_aadhaar,
      })
      .from(securityCheckpoints)
      .innerJoin(
        entityLayers,
        eq(securityCheckpoints.entity_layer_id, entityLayers.id)
      )
      .where(eq(securityCheckpoints.id, payload.checkpoint_id))
      .limit(1);

    if (!checkpoint) {
      return NextResponse.json(
        {
          error: "Invalid checkpoint",
        },
        { status: 403 }
      );
    }

    // Determine security requirements
    const securityLayer = checkpoint.security_layer;
    const requiresOTP = checkpoint.requires_otp;
    const requiresAadhaar = checkpoint.requires_aadhaar;

    // Check Aadhaar requirement
    if (requiresAadhaar && !invitation.is_aadhaar_verified) {
      return NextResponse.json(
        {
          success: false,
          error: "Aadhaar verification required for this checkpoint",
          requires_action: "AADHAAR_VERIFY",
        },
        { status: 400 }
      );
    }

    // Generate OTP and send to visitor's phone for L2
    if (requiresOTP && securityLayer !== 'L3') {
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const otpExpiry = new Date(Date.now() + 5 * 60 * 1000);

      await db
        .update(visitInvitations)
        .set({
          otp_code: otp,
          otp_generated_at: new Date(),
          updated_at: new Date(),
        })
        .where(eq(visitInvitations.id, invitation.id));

      // TODO: Send OTP to visitor via SMS
      console.log(`OTP for visitor ${invitation.guest_phone}: ${otp}`);
    }

    // Check if already approved at this checkpoint
    const [existingApproval] = await db
      .select()
      .from(visitSecurityApprovals)
      .where(
        and(
          eq(visitSecurityApprovals.visit_invitation_id, invitation.id),
          eq(visitSecurityApprovals.checkpoint_id, payload.checkpoint_id)
        )
      )
      .limit(1);

    return NextResponse.json({
      success: true,
      invitation: {
        id: invitation.id,
        invitation_code: invitation.invitation_code,
        guest_name: invitation.guest_name,
        guest_phone: invitation.guest_phone,
        guest_email: invitation.guest_email,
        guest_company: invitation.guest_company,
        employee_name: invitation.employee_name,
        employee_phone: invitation.employee_phone,
        employee_email: invitation.employee_email,
        employee_department: invitation.employee_department,
        purpose_of_visit: invitation.purpose_of_visit,
        expected_start_time: invitation.expected_start_time,
        expected_end_time: invitation.expected_end_time,
        visit_status: invitation.visit_status,
      },
      security_requirements: {
        layer: securityLayer,
        requires_otp: requiresOTP,
        requires_aadhaar: requiresAadhaar,
      },
      already_approved: !!existingApproval,
      requires_action: requiresOTP ? "SEND_OTP" : "APPROVE",
    });
  } catch (error) {
    console.error("QR verify error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}