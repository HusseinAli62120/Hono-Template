import { eq } from "drizzle-orm";
import { sign } from "hono/jwt";
import { createDb } from "../db/index.ts";
import { users } from "../db/schema.ts";
import { ConflictError, UnauthorizedError } from "../errors/app-error.ts";
import { factory } from "../lib/factory.ts";
import { hashPassword, verifyPassword } from "../lib/password.ts";
import { authMiddleware } from "../middleware/auth.ts";
import { authSchema } from "../schemas/auth.schema.ts";

const createTokens = async ({
  userId,
  secret,
}: {
  userId: string;
  secret: string;
}) => {
  const now = Math.floor(Date.now() / 1000);
  const accessToken = await sign(
    {
      sub: userId,
      iat: now,
      exp: now + 60 * 60 * 24, // 24 hours
    },
    secret,
    "HS256",
  );

  const refreshToken = await sign(
    {
      sub: userId,
      iat: now,
      exp: now + 60 * 60 * 24 * 7, // 7 days
    },
    secret,
    "HS256",
  );

  return { accessToken, refreshToken };
};

export const signup = factory.defineHandler({ json: authSchema })(async (
  c,
  { json },
) => {
  const db = createDb(c.env.DB);

  // Check if the user exists (.get() returns User | undefined instead of an array)
  const existingUser = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.userName, json.userName))
    .get();

  if (existingUser) {
    throw new ConflictError("User already exists");
  }

  // Hash the password using Web Crypto (PBKDF2)
  const hashedPassword = await hashPassword({ password: json.password });

  // Insert user
  const createdUser = await db
    .insert(users)
    .values({
      userName: json.userName,
      password: hashedPassword,
    })
    .returning({
      id: users.id,
      userName: users.userName,
      role: users.role,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    })
    .get();

  const { accessToken, refreshToken } = await createTokens({
    userId: createdUser.id,
    secret: c.env.JWT_SECRET,
  });

  return c.json(
    {
      ok: true,
      data: {
        user: createdUser,
        accessToken,
        refreshToken,
      },
    },
    201,
  );
});

export const login = factory.defineHandler({ json: authSchema })(async (
  c,
  { json },
) => {
  const db = createDb(c.env.DB);

  //   Check if the user exists
  const user = await db
    .select()
    .from(users)
    .where(eq(users.userName, json.userName))
    .get();

  if (!user) {
    throw new UnauthorizedError("Invalid username or password");
  }

  // Check if the password is correct
  const isPasswordValid = await verifyPassword({
    password: json.password,
    storedHash: user.password,
  });

  if (!isPasswordValid) {
    throw new UnauthorizedError("Invalid username or password");
  }

  // Create the tokens
  const { accessToken, refreshToken } = await createTokens({
    secret: c.env.JWT_SECRET,
    userId: user.id,
  });

  return c.json({
    ok: true,
    data: {
      user: {
        id: user.id,
        userName: user.userName,
        role: user.role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      accessToken: accessToken,
      refreshToken: refreshToken,
    },
  });
});

export const me = factory.defineHandler(authMiddleware, (c) => {
  const payload = c.get("jwtPayload");

  return c.json({
    ok: true,
    data: payload,
  });
});
