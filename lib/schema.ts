import { boolean, date, integer, jsonb, numeric, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { BookingStatus, Feature, RequestStatus, SpaceStatus, SpaceType } from "./spaces.ts";
import type { FeedbackKind } from "./feedback.ts";

// Zrcadlí migrations/*.sql – tabulky se zakládají migracemi, ne Drizzlem.

export const profiles = pgTable("profiles", {
  userId: text("user_id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const spaces = pgTable("spaces", {
  id: uuid("id").primaryKey().defaultRandom(),
  ownerId: text("owner_id").notNull(),
  type: text("type").$type<SpaceType>().notNull(),
  areaM2: numeric("area_m2", { mode: "number" }).notNull(),
  city: text("city").notNull(),
  district: text("district").notNull().default(""),
  priceMonth: integer("price_month").notNull(),
  features: jsonb("features").$type<Feature[]>().notNull().default([]),
  forbiddenText: text("forbidden_text").notNull().default(""),
  description: text("description").notNull().default(""),
  availableFrom: date("available_from").notNull(),
  status: text("status").$type<SpaceStatus>().notNull().default("active"),
  exactAddress: text("exact_address").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const spacePhotos = pgTable("space_photos", {
  id: uuid("id").primaryKey().defaultRandom(),
  spaceId: uuid("space_id").notNull(),
  storageKey: text("storage_key").notNull(),
  position: integer("position").notNull().default(0),
});

export const bookingRequests = pgTable("booking_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  spaceId: uuid("space_id").notNull(),
  requesterId: text("requester_id").notNull(),
  whatText: text("what_text").notNull(),
  volumeText: text("volume_text").notNull().default(""),
  fromDate: date("from_date").notNull(),
  durationMonths: integer("duration_months"),
  message: text("message").notNull().default(""),
  status: text("status").$type<RequestStatus>().notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const bookings = pgTable("bookings", {
  id: uuid("id").primaryKey().defaultRandom(),
  spaceId: uuid("space_id").notNull(),
  requestId: uuid("request_id"),
  ownerId: text("owner_id").notNull(),
  renterId: text("renter_id").notNull(),
  priceMonth: integer("price_month").notNull(),
  status: text("status").$type<BookingStatus>().notNull().default("agreed"),
  startedAt: date("started_at").notNull(),
  endedAt: date("ended_at"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const reviews = pgTable("reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id").notNull(),
  authorId: text("author_id").notNull(),
  targetId: text("target_id").notNull(),
  thumbsUp: boolean("thumbs_up").notNull(),
  comment: text("comment").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const feedback = pgTable("feedback", {
  id: uuid("id").primaryKey().defaultRandom(),
  kind: text("kind").$type<FeedbackKind>().notNull(),
  message: text("message").notNull().default(""),
  question: text("question"),
  thumbsUp: boolean("thumbs_up"),
  author: text("author").notNull().default(""),
  ref: text("ref").notNull().default(""),
  pageUrl: text("page_url").notNull().default(""),
  appVersion: text("app_version").notNull().default(""),
  userId: text("user_id"),
  userEmail: text("user_email").notNull().default(""),
  userRole: text("user_role").notNull().default(""),
  userAgent: text("user_agent").notNull().default(""),
  viewport: text("viewport").notNull().default(""),
  consoleError: text("console_error").notNull().default(""),
  githubIssueUrl: text("github_issue_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const demands = pgTable("demands", {
  id: uuid("id").primaryKey().defaultRandom(),
  whatText: text("what_text").notNull(),
  city: text("city").notNull().default(""),
  district: text("district").notNull().default(""),
  type: text("type").$type<SpaceType>(),
  areaMin: numeric("area_min", { mode: "number" }),
  areaMax: numeric("area_max", { mode: "number" }),
  priceMax: integer("price_max"),
  userId: text("user_id"),
  ref: text("ref").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
