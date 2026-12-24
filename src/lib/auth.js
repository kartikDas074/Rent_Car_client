import { betterAuth } from "better-auth";
import { jwt } from "better-auth/plugins";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { getOAuthState } from "better-auth/api";

const mongoUri = (process.env.MONGODB_URI || "").trim();
const dbName = (process.env.DATABASE || "").trim();
const authBaseUrl = (
  process.env.BETTER_AUTH_URL ||
  process.env.NEXT_PUBLIC_BETTER_AUTH_URL ||
  ""
)
  .trim()
  .replace(/\/+$/, "");

// Reuse a single MongoClient across serverless invocations and dev hot reloads.
const globalForMongo = globalThis;
const client =
  globalForMongo.__rideNestMongoClient ||
  new MongoClient(mongoUri, { maxPoolSize: 10 });

if (!globalForMongo.__rideNestMongoClient) {
  globalForMongo.__rideNestMongoClient = client;
}

const db = client.db(dbName);

function normalizeOrigin(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    return new URL(trimmed).origin;
  } catch {
    return null;
  }
}

function getTrustedOrigins() {
  const origins = new Set();
  const candidates = [
    authBaseUrl,
    process.env.NEXT_PUBLIC_BETTER_AUTH_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "",
    process.env.VERCEL_BRANCH_URL
      ? `https://${process.env.VERCEL_BRANCH_URL}`
      : "",
    ...(process.env.BETTER_AUTH_TRUSTED_ORIGINS || "").split(","),
  ];

  for (const candidate of candidates) {
    const origin = normalizeOrigin(candidate);
    if (origin) origins.add(origin);
  }

  if (process.env.NODE_ENV !== "production") {
    origins.add("http://localhost:3000");
    origins.add("http://127.0.0.1:3000");
  }

  return Array.from(origins);
}

export const auth = betterAuth({
  baseURL: authBaseUrl || undefined,
  secret: (process.env.BETTER_AUTH_SECRET || "").trim() || undefined,
  trustedOrigins: getTrustedOrigins(),
  emailAndPassword: {
    enabled: true,
  },
  socialProviders: {
    google: {
      clientId: (process.env.CLIENT_ID || "").trim(),
      clientSecret: (process.env.CLIENT_SECRET || "").trim(),
    },
  },
  session: {
    cookieCache: {
      enabled: true,
      strategy: "jwt",
      maxAge: 7 * 24 * 60 * 60,
    },
  },
  plugins: [jwt()],
  database: mongodbAdapter(db, {
    client,
  }),
  user: {
    additionalFields: {
      role: {
        defaultValue: "customer",
        type: "string",
        required: false,
        input: true,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const oauthState = await getOAuthState();
          const oauthRole = oauthState?.role;
          const submittedRole =
            typeof oauthRole === "string" ? oauthRole : user.role;
          const role =
            submittedRole === "owner" || submittedRole === "customer"
              ? submittedRole
              : "customer";

          return {
            data: {
              ...user,
              role,
            },
          };
        },
      },
    },
  },
});
