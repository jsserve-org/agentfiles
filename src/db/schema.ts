import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  bigint,
} from "drizzle-orm/pg-core";

// ---------------------------------------------------------------------------
// better-auth core tables
// ---------------------------------------------------------------------------

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified")
    .$defaultFn(() => false)
    .notNull(),
  image: text("image"),
  createdAt: timestamp("created_at")
    .$defaultFn(() => new Date())
    .notNull(),
  updatedAt: timestamp("updated_at")
    .$defaultFn(() => new Date())
    .notNull(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").$defaultFn(() => new Date()),
  updatedAt: timestamp("updated_at").$defaultFn(() => new Date()),
});

// ---------------------------------------------------------------------------
// agentfiles application tables
// ---------------------------------------------------------------------------

/**
 * An upload key is a secret an AI agent presents (via the X-Upload-Key header
 * or Bearer token) to upload files. Keys can be single-use or multi-use and
 * dictate how long the files they create live before expiring.
 */
export const uploadKey = pgTable("upload_key", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  // sha-256 hash of the secret token; the plaintext is shown only once.
  tokenHash: text("token_hash").notNull().unique(),
  // first chars of the token, kept for display ("ak_live_abcd…").
  tokenPrefix: text("token_prefix").notNull(),
  // how long an uploaded file lives, in seconds.
  fileExpirySeconds: integer("file_expiry_seconds").notNull(),
  // max number of successful uploads this key allows (1 = single use).
  maxUses: integer("max_uses").notNull().default(1),
  uses: integer("uses").notNull().default(0),
  // per-file size ceiling for this key, in bytes.
  maxFileSizeBytes: bigint("max_file_size_bytes", { mode: "number" }).notNull(),
  // optional expiry of the key itself (after which it can no longer be used).
  expiresAt: timestamp("expires_at"),
  revoked: boolean("revoked").notNull().default(false),
  createdAt: timestamp("created_at")
    .$defaultFn(() => new Date())
    .notNull(),
  lastUsedAt: timestamp("last_used_at"),
});

/**
 * A stored file uploaded by an agent through an upload key. Files self-expire
 * at `expiresAt`, after which they are purged from disk and the DB.
 */
export const file = pgTable("file", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  uploadKeyId: text("upload_key_id").references(() => uploadKey.id, {
    onDelete: "set null",
  }),
  originalName: text("original_name").notNull(),
  contentType: text("content_type").notNull(),
  sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
  // relative path of the blob under STORAGE_DIR.
  storageKey: text("storage_key").notNull(),
  // public, unguessable token used in the download URL.
  downloadToken: text("download_token").notNull().unique(),
  downloadCount: integer("download_count").notNull().default(0),
  createdAt: timestamp("created_at")
    .$defaultFn(() => new Date())
    .notNull(),
  expiresAt: timestamp("expires_at").notNull(),
});

export type UploadKey = typeof uploadKey.$inferSelect;
export type FileRecord = typeof file.$inferSelect;
