"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { symmetricDecrypt, verifyPassword } from "better-auth/crypto";
import { account, twoFactor, user } from "@/db/control/auth-schema";
import { env } from "@/env";
import { logger } from "@/lib/logging/logger";
import { getControlDb } from "@/server/db/control-db";

const GENERIC =
  "Impossible d’afficher le QR. Vérifiez le mot de passe ou contactez l’administrateur du cabinet.";

const schema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(12).max(128),
});

/**
 * Réaffiche l’URI TOTP (QR) pendant le challenge MFA, après vérification du mot de passe.
 * Aucune session complète n’est créée. Messages d’erreur identiques (anti-énumération).
 */
export async function revealTotpQrAction(raw: unknown) {
  try {
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      return { ok: false as const, error: GENERIC };
    }

    const email = parsed.data.email.trim().toLowerCase();
    const control = getControlDb();

    const [row] = await control
      .select({
        userId: user.id,
        email: user.email,
        twoFactorEnabled: user.twoFactorEnabled,
        passwordHash: account.password,
        secret: twoFactor.secret,
      })
      .from(user)
      .innerJoin(account, eq(account.userId, user.id))
      .leftJoin(twoFactor, eq(twoFactor.userId, user.id))
      .where(and(eq(user.email, email), eq(account.providerId, "credential")))
      .limit(1);

    if (!row?.passwordHash || !row.twoFactorEnabled || !row.secret) {
      logger.info(
        { event: "auth.totp_qr_reveal_denied", reason: "missing" },
        "Révélation QR TOTP refusée",
      );
      return { ok: false as const, error: GENERIC };
    }

    const valid = await verifyPassword({
      hash: row.passwordHash,
      password: parsed.data.password,
    });
    if (!valid) {
      logger.info(
        { event: "auth.totp_qr_reveal_denied", reason: "password", userId: row.userId },
        "Révélation QR TOTP refusée",
      );
      return { ok: false as const, error: GENERIC };
    }

    const secret = await decryptTotpSecret(row.secret);
    const totpURI = buildTotpUri(secret, row.email);

    logger.info(
      { event: "auth.totp_qr_revealed", userId: row.userId },
      "QR TOTP réaffiché après mot de passe",
    );

    return { ok: true as const, totpURI };
  } catch (err) {
    logger.error(
      {
        event: "auth.totp_qr_reveal_error",
        err: err instanceof Error ? err.message : "x",
      },
      "Échec révélation QR TOTP",
    );
    return { ok: false as const, error: GENERIC };
  }
}

async function decryptTotpSecret(encrypted: string): Promise<string> {
  const raw = await symmetricDecrypt({
    key: env.APP_SECRET,
    data: encrypted,
  });
  // Secrets importés éventuels : préfixe `base32:` (Better Auth) — l’URI attend du Base32.
  if (raw.startsWith("base32:")) {
    return raw.slice("base32:".length);
  }
  return raw;
}

function buildTotpUri(secret: string, email: string): string {
  const label = encodeURIComponent(`Cardio Soin:${email}`);
  const issuer = encodeURIComponent("Cardio Soin");
  const sec = encodeURIComponent(secret.replace(/\s+/g, "").toUpperCase());
  return `otpauth://totp/${label}?secret=${sec}&issuer=${issuer}&digits=6&period=30`;
}
