import { eq, isNull } from "drizzle-orm";
import { uuidv7 } from "uuidv7";
import { auditOutbox } from "@/db/tenant/schema";
import type { TenantDb } from "@/server/db/tenant-db";
import { withTenantDb } from "@/server/db/tenant-db";
import { logger } from "@/lib/logging/logger";
import { recordAuditEvent } from "./record";
import type { AuditEventInput } from "./types";

function isValidAuditPayload(payload: unknown): payload is AuditEventInput {
  if (!payload || typeof payload !== "object") return false;
  const p = payload as Record<string, unknown>;
  return (
    typeof p.action === "string" &&
    p.action.length > 0 &&
    typeof p.entityType === "string" &&
    p.entityType.length > 0 &&
    typeof p.entityId === "string" &&
    p.entityId.length > 0
  );
}

/**
 * Lectures (ex. patient.open) : écriture outbox, flush asynchrone garanti.
 */
export async function enqueueAuditRead(
  tenantId: string,
  input: AuditEventInput,
  db?: TenantDb,
): Promise<string> {
  const id = uuidv7();
  if (!db) {
    await withTenantDb(tenantId, async (d) => {
      await d.insert(auditOutbox).values({ id, payload: input });
    });
    return id;
  }
  await db.insert(auditOutbox).values({
    id,
    payload: input,
  });
  return id;
}

/** Traite l'outbox → audit_event (même chaîne de hash). */
export async function flushAuditOutbox(tenantId: string, db?: TenantDb): Promise<number> {
  if (!db) {
    return withTenantDb(tenantId, (d) => flushAuditOutbox(tenantId, d));
  }

  const rows = await db
    .select()
    .from(auditOutbox)
    .where(isNull(auditOutbox.processedAt))
    .limit(100);

  let n = 0;
  for (const row of rows) {
    if (!isValidAuditPayload(row.payload)) {
      logger.warn(
        { tenantId, outboxId: row.id, event: "audit.outbox.invalid_payload" },
        "Entrée outbox audit invalide — marquée traitée",
      );
      await db
        .update(auditOutbox)
        .set({ processedAt: new Date() })
        .where(eq(auditOutbox.id, row.id));
      continue;
    }
    try {
      await recordAuditEvent(tenantId, row.payload, db);
      await db
        .update(auditOutbox)
        .set({ processedAt: new Date() })
        .where(eq(auditOutbox.id, row.id));
      n++;
    } catch (err) {
      logger.error(
        {
          tenantId,
          outboxId: row.id,
          event: "audit.outbox.flush_fail",
          err: err instanceof Error ? err.message : "x",
        },
        "Échec flush outbox audit",
      );
      throw err;
    }
  }
  return n;
}
