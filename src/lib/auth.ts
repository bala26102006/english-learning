import type { NextAuthOptions } from "next-auth";
import type { OAuthConfig } from "next-auth/providers/oauth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

interface FirefoxProfile {
  uid?: string;
  id?: string;
  email?: string;
  displayName?: string;
  avatar?: string;
}

const isFirefoxConfigured =
  Boolean(process.env.FIREFOX_CLIENT_ID?.trim()) &&
  Boolean(process.env.FIREFOX_CLIENT_SECRET?.trim());

/**
 * Custom Firefox Accounts OAuth 2.0 Provider for NextAuth.js
 * Callback route: /api/auth/callback/firefox
 */
const FirefoxAccountsProvider: OAuthConfig<FirefoxProfile> = {
  id: "firefox",
  name: "Firefox Accounts",
  type: "oauth",
  version: "2.0",
  authorization: {
    url: "https://oauth.accounts.firefox.com/v1/authorization",
    params: {
      scope: "profile:email profile:uid",
    },
  },
  token: "https://oauth.accounts.firefox.com/v1/token",
  userinfo: "https://profile.accounts.firefox.com/v1",
  clientId: process.env.FIREFOX_CLIENT_ID || "mock-firefox-client-id",
  clientSecret: process.env.FIREFOX_CLIENT_SECRET || "mock-firefox-client-secret",
  profile(profile) {
    const id = profile.uid ?? profile.id ?? "firefox-user";
    return {
      id,
      name: profile.displayName ?? profile.email?.split("@")[0] ?? "Firefox Learner",
      email: profile.email ?? `${id}@firefox.local`,
      image: profile.avatar ?? null,
    };
  },
};

export function hasFirefoxOAuthKeys() {
  return isFirefoxConfigured;
}

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/auth/signin",
  },
  providers: [
    FirefoxAccountsProvider,
    CredentialsProvider({
      name: "Email & Password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        const email = credentials.email.toLowerCase().trim();
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !user.passwordHash) return null;

        const isValid = await bcrypt.compare(
          credentials.password,
          user.passwordHash
        );
        if (!isValid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name ?? "Learner",
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      // Ensure OAuth (Firefox) users exist in our SQLite/Postgres User + Account tables
      if (account && account.provider === "firefox" && user.email) {
        try {
          const existingUser = await prisma.user.upsert({
            where: { email: user.email.toLowerCase() },
            update: {
              name: user.name ?? undefined,
              image: user.image ?? undefined,
            },
            create: {
              email: user.email.toLowerCase(),
              name: user.name ?? "Firefox Learner",
              image: user.image ?? null,
              nativeLanguage: "Tamil",
              currentLevel: "BEGINNER",
              streak: 1,
              lastActiveDate: new Date().toISOString().slice(0, 10),
            },
          });

          await prisma.account.upsert({
            where: {
              provider_providerAccountId: {
                provider: account.provider,
                providerAccountId: account.providerAccountId,
              },
            },
            update: {
              access_token: account.access_token ?? null,
              refresh_token: account.refresh_token ?? null,
              expires_at: account.expires_at ?? null,
              token_type: account.token_type ?? null,
              scope: account.scope ?? null,
              id_token: account.id_token ?? null,
            },
            create: {
              userId: existingUser.id,
              type: account.type,
              provider: account.provider,
              providerAccountId: account.providerAccountId,
              access_token: account.access_token ?? null,
              refresh_token: account.refresh_token ?? null,
              expires_at: account.expires_at ?? null,
              token_type: account.token_type ?? null,
              scope: account.scope ?? null,
              id_token: account.id_token ?? null,
            },
          });

          user.id = existingUser.id;
        } catch (err) {
          console.error("Firefox OAuth user sync failed:", err);
        }
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        (session.user as { id?: string }).id = token.id as string;
      }
      return session;
    },
  },
  secret:
    process.env.NEXTAUTH_SECRET ||
    "pesalam-dev-fallback-secret-replace-in-prod",
};
