const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { randomUUID } = require("node:crypto");
const prisma = require("./db");
const { HttpError } = require("./errors");

const JWT_ISSUER = "support-ticket-system";
const JWT_AUDIENCE = "support-ticket-api";

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32 || secret === "replace-with-a-long-random-secret") {
    throw new HttpError(500, "SERVER_CONFIGURATION_ERROR", "Server authentication is not configured");
  }
  return secret;
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function createToken(user) {
  return jwt.sign(
    { sub: String(user.id), role: user.role, tokenVersion: user.tokenVersion },
    getJwtSecret(),
    { algorithm: "HS256", expiresIn: "1h", issuer: JWT_ISSUER, audience: JWT_AUDIENCE, jwtid: randomUUID() },
  );
}

async function authenticate(req, res, next) {
  try {
    const header = req.get("authorization");
    const match = header && /^Bearer\s+([^\s]+)$/i.exec(header);
    if (!match) {
      throw new HttpError(401, "AUTHENTICATION_REQUIRED", "A valid bearer token is required");
    }

    const secret = getJwtSecret();
    let claims;
    try {
      claims = jwt.verify(match[1], secret, {
        algorithms: ["HS256"],
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      });
    } catch (error) {
      throw new HttpError(401, "INVALID_TOKEN", "The authentication token is invalid or expired");
    }

    const userId = claims && Number(claims.sub);
    if (!claims || !Number.isSafeInteger(userId) || userId < 1 || !Number.isInteger(claims.tokenVersion)) {
      throw new HttpError(401, "INVALID_TOKEN", "The authentication token is invalid or expired");
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || claims.tokenVersion !== user.tokenVersion) {
      throw new HttpError(401, "INVALID_TOKEN", "The authentication token is invalid or expired");
    }
    req.user = publicUser(user);
    next();
  } catch (error) {
    next(error);
  }
}

function requireAdmin(req, res, next) {
  if (req.user.role !== "ADMIN") {
    return next(new HttpError(403, "FORBIDDEN", "Administrator access is required"));
  }
  return next();
}

module.exports = { authenticate, createToken, getJwtSecret, publicUser, requireAdmin };
