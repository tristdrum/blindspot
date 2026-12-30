import {
  encryptedTable,
  Encryption,
  types,
} from "@cipherstash/stack/wasm-inline";

type Row = { id: string; user_id: string; content: string };
const feedback = encryptedTable("feedback", { content: types.Text("content") });
const prefix = "cs:v1:";

function required(name: string) {
  const value = Deno.env.get(name);
  if (!value) throw new Error("Missing encryption configuration");
  return value;
}

function connect() {
  return Encryption({
    schemas: [feedback],
    config: {
      workspaceCrn: required("CS_WORKSPACE_CRN"),
      clientId: required("CS_CLIENT_ID"),
      clientKey: required("CS_CLIENT_KEY"),
      accessKey: required("CS_CLIENT_ACCESS_KEY"),
    },
  });
}

// Reuse the machine client only within this isolate. No user sessions, messages
// or decrypted rows are cached. Allow a new connection after a transient error.
let pending: ReturnType<typeof connect> | undefined;
async function client() {
  const initial = pending ??= connect();
  try {
    return await initial;
  } catch {
    if (pending === initial) pending = undefined;
    throw new Error("Encryption unavailable");
  }
}

type Codec = {
  encrypt: (value: string) => Promise<unknown>;
  decrypt: (value: unknown) => Promise<unknown>;
};

const cipherstash: Codec = {
  async encrypt(value) {
    const sdk = await client();
    const result = await sdk.encrypt(value, {
      table: feedback,
      column: feedback.content,
    });
    if (result.failure || !sdk.isEncrypted(result.data)) {
      throw new Error("Encryption unavailable");
    }
    return result.data;
  },
  async decrypt(value) {
    const sdk = await client();
    if (!sdk.isEncrypted(value)) throw new Error("Invalid protected content");
    const result = await sdk.decrypt(
      value as Parameters<typeof sdk.decrypt>[0],
    );
    if (result.failure) throw new Error("Decryption unavailable");
    return result.data;
  },
};

export async function sealFeedbackContent(row: Row, codec = cipherstash) {
  // The authenticated plaintext includes both row and owner so ciphertext
  // cannot be moved to a different record and still pass validation.
  const sealed = await codec.encrypt(
    JSON.stringify([row.id, row.user_id, row.content]),
  );
  if (!sealed || typeof sealed !== "object") {
    throw new Error("Encryption unavailable");
  }
  return prefix + JSON.stringify(sealed);
}

export async function readFeedbackContent(row: Row, codec = cipherstash) {
  if (!row.content.startsWith(prefix)) {
    // Explicitly time-limited by the deployment sequence. All writes seal.
    if (
      !row.content.startsWith("cs:") &&
      Deno.env.get("FEEDBACK_BACKFILL_READS") === "true"
    ) {
      return row.content;
    }
    throw new Error("Expected protected content");
  }
  try {
    const sealed = JSON.parse(row.content.slice(prefix.length));
    const plaintext = await codec.decrypt(sealed);
    if (typeof plaintext === "string") {
      const tuple = JSON.parse(plaintext);
      if (
        Array.isArray(tuple) && tuple.length === 3 && tuple[0] === row.id &&
        tuple[1] === row.user_id && typeof tuple[2] === "string"
      ) {
        return tuple[2];
      }
    }
  } catch {
    // Never return provider errors, ciphertext or malformed plaintext to callers.
  }
  throw new Error("Feedback unavailable");
}
