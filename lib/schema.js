// lib/schema.js
import { mysqlTable, varchar, int, boolean, datetime, text, mysqlEnum, serial, timestamp, index, uniqueIndex, bigint } from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";

// Enums
export const planTypeEnum = mysqlEnum('plan_type', ['BASE', 'INTERMEDIATE', 'PRO']);
export const superAdminRoleEnum = mysqlEnum('role', ['SUPERADMIN', 'ADMIN', 'SUPPORT']);
export const entityAdminRoleEnum = mysqlEnum('role', ['ADMIN', 'MANAGER', 'OPERATOR']);
export const checkpointTypeEnum = mysqlEnum('checkpoint_type', ['MAIN_GATE', 'FLOOR_GATE', 'WING_GATE', 'DEPARTMENT_GATE', 'TOWER_GATE', 'OTHER']);
export const securityLayerEnum = mysqlEnum('security_layer', ['L1', 'L2', 'L3']);
export const visitStatusEnum = mysqlEnum('visit_status', ['PENDING', 'ACTIVE', 'COMPLETED', 'CANCELLED']);
export const approvalStatusEnum = mysqlEnum('approval_status', ['PENDING', 'APPROVED', 'REJECTED']);
export const visitorTypeEnum = mysqlEnum('visitor_type', ['ONE_TIME', 'FREQUENT']);

// Super Admins
export const superAdmins = mysqlTable('super_admins', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  phone: varchar('phone', { length: 20 }),
  password_hash: varchar('password_hash', { length: 255 }).notNull(),
  role: superAdminRoleEnum.default('ADMIN').notNull(),
  is_active: boolean('is_active').default(true).notNull(),
  is_deleted: boolean('is_deleted').default(false).notNull(),
  last_login_at: timestamp('last_login_at'),
  last_login_ip: varchar('last_login_ip', { length: 45 }),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Organizations
export const organizations = mysqlTable('organizations', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  address: text('address'),
  city: varchar('city', { length: 100 }),
  state: varchar('state', { length: 100 }),
  country: varchar('country', { length: 100 }).default('India'),
  pincode: varchar('pincode', { length: 20 }),
  phone: varchar('phone', { length: 20 }),
  email: varchar('email', { length: 255 }),
  is_active: boolean('is_active').default(true).notNull(),
  is_deleted: boolean('is_deleted').default(false).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Organization Plans
export const organizationPlans = mysqlTable('organization_plans', {
  id: serial('id').primaryKey(),
  plan_name: varchar('plan_name', { length: 100 }).notNull(),
  plan_type: planTypeEnum.notNull(),
  description: text('description'),
  max_checkpoints: int('max_checkpoints').default(1).notNull(),
  max_security_personnel: int('max_security_personnel').default(5).notNull(),
  allowed_layers: text('allowed_layers').notNull(),
  max_monthly_visitors: int('max_monthly_visitors').default(1000).notNull(),
  price_monthly: int('price_monthly').default(0).notNull(),
  price_yearly: int('price_yearly').default(0).notNull(),
  features: text('features'),
  is_active: boolean('is_active').default(true).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Entities
export const entities = mysqlTable('entities', {
  id: serial('id').primaryKey(),
  organization_id: int('organization_id'),
  plan_id: int('plan_id').notNull(),
  entity_name: varchar('entity_name', { length: 255 }).notNull(),
  entity_code: varchar('entity_code', { length: 50 }).notNull(),
  entity_type: varchar('entity_type', { length: 100 }),
  description: text('description'),
  address: text('address'),
  city: varchar('city', { length: 100 }),
  state: varchar('state', { length: 100 }),
  country: varchar('country', { length: 100 }).default('India'),
  pincode: varchar('pincode', { length: 20 }),
  contact_person_name: varchar('contact_person_name', { length: 255 }),
  contact_person_phone: varchar('contact_person_phone', { length: 20 }),
  contact_person_email: varchar('contact_person_email', { length: 255 }),
  subscription_start_date: datetime('subscription_start_date'),
  subscription_end_date: datetime('subscription_end_date'),
  is_subscription_active: boolean('is_subscription_active').default(true).notNull(),
  is_active: boolean('is_active').default(true).notNull(),
  is_deleted: boolean('is_deleted').default(false).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Entity Admins
export const entityAdmins = mysqlTable('entity_admins', {
  id: serial('id').primaryKey(),
  entity_id: int('entity_id').notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  phone: varchar('phone', { length: 20 }),
  password_hash: varchar('password_hash', { length: 255 }).notNull(),
  role: entityAdminRoleEnum.default('MANAGER').notNull(),
  permissions: text('permissions'),
  is_active: boolean('is_active').default(true).notNull(),
  is_deleted: boolean('is_deleted').default(false).notNull(),
  last_login_at: timestamp('last_login_at'),
  last_login_ip: varchar('last_login_ip', { length: 45 }),
  created_by_superadmin_id: int('created_by_superadmin_id'),
  created_by_entity_admin_id: int('created_by_entity_admin_id'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Entity Layers (Security Levels)
export const entityLayers = mysqlTable('entity_layers', {
  id: serial('id').primaryKey(),
  entity_id: int('entity_id').notNull(),
  security_layer: securityLayerEnum.notNull(),
  layer_name: varchar('layer_name', { length: 100 }).notNull(),
  description: text('description'),
  requires_aadhaar: boolean('requires_aadhaar').default(false).notNull(),
  requires_otp: boolean('requires_otp').default(false).notNull(),
  max_daily_visitors: int('max_daily_visitors'),
  is_active: boolean('is_active').default(true).notNull(),
  is_deleted: boolean('is_deleted').default(false).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Security Checkpoints
export const securityCheckpoints = mysqlTable('security_checkpoints', {
  id: serial('id').primaryKey(),
  entity_id: int('entity_id').notNull(),
  entity_layer_id: int('entity_layer_id').notNull(),
  checkpoint_name: varchar('checkpoint_name', { length: 255 }).notNull(),
  checkpoint_code: varchar('checkpoint_code', { length: 50 }).notNull(),
  checkpoint_type: checkpointTypeEnum.default('MAIN_GATE').notNull(),
  location_description: text('location_description'),
  is_active: boolean('is_active').default(true).notNull(),
  is_deleted: boolean('is_deleted').default(false).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Security Personnel
export const securityPersonnel = mysqlTable('security_personnel', {
  id: serial('id').primaryKey(),
  entity_id: int('entity_id').notNull(),
  checkpoint_id: int('checkpoint_id').notNull(),
  personnel_name: varchar('personnel_name', { length: 255 }).notNull(),
  personnel_code: varchar('personnel_code', { length: 50 }).notNull(),
  phone: varchar('phone', { length: 20 }).notNull(),
  email: varchar('email', { length: 255 }),
  password_hash: varchar('password_hash', { length: 255 }).notNull(),
  aadhaar_number: varchar('aadhaar_number', { length: 12 }),
  photo_url: text('photo_url'),
  address: text('address'),
  emergency_contact_name: varchar('emergency_contact_name', { length: 255 }),
  emergency_contact_phone: varchar('emergency_contact_phone', { length: 20 }),
  is_active: boolean('is_active').default(true).notNull(),
  is_deleted: boolean('is_deleted').default(false).notNull(),
  last_login_at: timestamp('last_login_at'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

export const guestUsers = mysqlTable('guest_users', {
  id: serial('id').primaryKey(),
  guest_name: varchar('guest_name', { length: 255 }).notNull(),
  guest_phone: varchar('guest_phone', { length: 20 }).notNull(),
  guest_email: varchar('guest_email', { length: 255 }),
  aadhaar_number: varchar('aadhaar_number', { length: 12 }),
  aadhaar_verified: boolean('aadhaar_verified').default(false).notNull(),
  aadhaar_verified_at: timestamp('aadhaar_verified_at'),
  visitor_type: visitorTypeEnum.default('ONE_TIME').notNull(),
  profile_photo_url: varchar('profile_photo_url', { length: 500 }),
  company_name: varchar('company_name', { length: 255 }),
  address: text('address'),
  is_blacklisted: boolean('is_blacklisted').default(false).notNull(),
  blacklist_reason: text('blacklist_reason'),
  is_deleted: boolean('is_deleted').default(false).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});
// Visit Invitations
export const visitInvitations = mysqlTable('visit_invitations', {
  id: serial('id').primaryKey(),
  entity_id: int('entity_id').notNull(),
  invitation_code: varchar('invitation_code', { length: 50 }).notNull(),
  employee_name: varchar('employee_name', { length: 255 }).notNull(),
  employee_phone: varchar('employee_phone', { length: 20 }).notNull(),
  employee_email: varchar('employee_email', { length: 255 }),
  employee_department: varchar('employee_department', { length: 100 }),
  guest_name: varchar('guest_name', { length: 255 }).notNull(),
  guest_phone: varchar('guest_phone', { length: 20 }).notNull(),
  guest_email: varchar('guest_email', { length: 255 }),
  guest_company: varchar('guest_company', { length: 255 }),
  guest_aadhaar_number: varchar('guest_aadhaar_number', { length: 12 }),
  is_aadhaar_verified: boolean('is_aadhaar_verified').default(false).notNull(),
  purpose_of_visit: text('purpose_of_visit'),
  expected_start_time: datetime('expected_start_time').notNull(),
  expected_end_time: datetime('expected_end_time').notNull(),
  actual_checkin_time: datetime('actual_checkin_time'),
  actual_checkout_time: datetime('actual_checkout_time'),
  visit_status: visitStatusEnum.default('PENDING').notNull(),
  qr_code: text('qr_code'),
  otp_code: varchar('otp_code', { length: 10 }),
  otp_generated_at: timestamp('otp_generated_at'),
  otp_verified: boolean('otp_verified').default(false).notNull(),
  otp_verified_at: timestamp('otp_verified_at'),
  is_blacklisted: boolean('is_blacklisted').default(false).notNull(),
  blacklist_reason: text('blacklist_reason'),
  is_cancelled: boolean('is_cancelled').default(false).notNull(),
  cancellation_reason: text('cancellation_reason'),
  cancelled_at: timestamp('cancelled_at'),
  is_deleted: boolean('is_deleted').default(false).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Visit Security Approvals
export const visitSecurityApprovals = mysqlTable('visit_security_approvals', {
  id: serial('id').primaryKey(),
  visit_invitation_id: int('visit_invitation_id').notNull(),
  checkpoint_id: int('checkpoint_id').notNull(),
  approved_by_personnel_id: int('approved_by_personnel_id').notNull(),
  security_layer: securityLayerEnum.notNull(),
  approval_status: approvalStatusEnum.default('PENDING').notNull(),
  rejection_reason: text('rejection_reason'),
  // photo_url: text('photo_url'),
  scan_timestamp: timestamp('scan_timestamp').defaultNow().notNull(),
  approval_timestamp: timestamp('approval_timestamp'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Blacklist
export const blacklist = mysqlTable('blacklist', {
  id: serial('id').primaryKey(),
  entity_id: int('entity_id').notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  phone: varchar('phone', { length: 20 }),
  aadhaar_number: varchar('aadhaar_number', { length: 12 }),
  reason: text('reason').notNull(),
  blacklisted_by_admin_id: int('blacklisted_by_admin_id'),
  blacklisted_at: timestamp('blacklisted_at').defaultNow().notNull(),
  is_active: boolean('is_active').default(true).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});
export const visitorUsers = mysqlTable('visitor_users', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  phone: varchar('phone', { length: 20 }).notNull(),
  email: varchar('email', { length: 255 }),
  otp_code: varchar('otp_code', { length: 6 }),
  otp_expiry: timestamp('otp_expiry'),
  last_login_at: timestamp('last_login_at'),
  is_active: boolean('is_active').default(true).notNull(),
  is_deleted: boolean('is_deleted').default(false).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Relations (Optional but useful for Drizzle ORM queries)
export const organizationsRelations = relations(organizations, ({ many }) => ({
  entities: many(entities),
}));

export const entitiesRelations = relations(entities, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [entities.organization_id],
    references: [organizations.id],
  }),
  plan: one(organizationPlans, {
    fields: [entities.plan_id],
    references: [organizationPlans.id],
  }),
  entityAdmins: many(entityAdmins),
  entityLayers: many(entityLayers),
  securityCheckpoints: many(securityCheckpoints),
  securityPersonnel: many(securityPersonnel),
  visitInvitations: many(visitInvitations),
  blacklist: many(blacklist),
}));

export const entityLayersRelations = relations(entityLayers, ({ one, many }) => ({
  entity: one(entities, {
    fields: [entityLayers.entity_id],
    references: [entities.id],
  }),
  checkpoints: many(securityCheckpoints),
}));

export const securityCheckpointsRelations = relations(securityCheckpoints, ({ one, many }) => ({
  entity: one(entities, {
    fields: [securityCheckpoints.entity_id],
    references: [entities.id],
  }),
  entityLayer: one(entityLayers, {
    fields: [securityCheckpoints.entity_layer_id],
    references: [entityLayers.id],
  }),
  securityPersonnel: many(securityPersonnel),
  visitSecurityApprovals: many(visitSecurityApprovals),
}));

export const securityPersonnelRelations = relations(securityPersonnel, ({ one, many }) => ({
  entity: one(entities, {
    fields: [securityPersonnel.entity_id],
    references: [entities.id],
  }),
  checkpoint: one(securityCheckpoints, {
    fields: [securityPersonnel.checkpoint_id],
    references: [securityCheckpoints.id],
  }),
  visitSecurityApprovals: many(visitSecurityApprovals),
}));

export const visitInvitationsRelations = relations(visitInvitations, ({ one, many }) => ({
  entity: one(entities, {
    fields: [visitInvitations.entity_id],
    references: [entities.id],
  }),
  visitSecurityApprovals: many(visitSecurityApprovals),
}));

export const visitSecurityApprovalsRelations = relations(visitSecurityApprovals, ({ one }) => ({
  visitInvitation: one(visitInvitations, {
    fields: [visitSecurityApprovals.visit_invitation_id],
    references: [visitInvitations.id],
  }),
  checkpoint: one(securityCheckpoints, {
    fields: [visitSecurityApprovals.checkpoint_id],
    references: [securityCheckpoints.id],
  }),
  approvedBy: one(securityPersonnel, {
    fields: [visitSecurityApprovals.approved_by_personnel_id],
    references: [securityPersonnel.id],
  }),
}));

