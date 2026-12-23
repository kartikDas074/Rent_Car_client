import { betterAuth } from "better-auth";
import { jwt } from "better-auth/plugins";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { getOAuthState } from "better-auth/api";

const client = new MongoClient(process.env.MONGODB_URI);
const db = client.db(process.env.DATABASE);

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  emailAndPassword: {
    enabled: true,
  },
  socialProviders: {
    google: {
      clientId: process.env.CLIENT_ID,
      clientSecret: process.env.CLIENT_SECRET,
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