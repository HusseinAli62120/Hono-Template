import { sign } from "hono/jwt";

const createTokens = async ({
  userId,
  accessTokenSecret,
  refreshTokenSecret,
}: {
  userId: string;
  accessTokenSecret: string;
  refreshTokenSecret: string;
}) => {
  const now = Math.floor(Date.now() / 1000);
  const accessToken = await sign(
    {
      sub: userId,
      iat: now,
      exp: now + 60 * 60 * 24, // 24 hours
    },
    accessTokenSecret,
    "HS256",
  );

  const refreshToken = await sign(
    {
      sub: userId,
      iat: now,
      exp: now + 60 * 60 * 24 * 7, // 7 days
    },
    refreshTokenSecret,
    "HS256",
  );

  return { accessToken, refreshToken };
};

export default createTokens;
