const { Router } = require("express");
const bcrypt = require("bcryptjs");
const prisma = require("../db");
const { authenticate, createToken, publicUser } = require("../auth");
const { HttpError } = require("../errors");
const { loginSchema, registerSchema } = require("../validation");

const router = Router();

router.post("/register", async (req, res) => {
  const input = registerSchema.parse(req.body);
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await prisma.user.create({
    data: { name: input.name, email: input.email, passwordHash },
  });
  res.status(201).json({ user: publicUser(user), token: createToken(user) });
});

router.post("/login", async (req, res) => {
  const input = loginSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  const validPassword = user && await bcrypt.compare(input.password, user.passwordHash);
  if (!validPassword) {
    throw new HttpError(401, "INVALID_CREDENTIALS", "Email or password is incorrect");
  }
  res.json({ user: publicUser(user), token: createToken(user) });
});

router.get("/me", authenticate, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) throw new HttpError(401, "INVALID_TOKEN", "The authentication token is invalid or expired");
  res.json({ user: publicUser(user) });
});

router.post("/logout", authenticate, async (req, res) => {
  await prisma.user.update({
    where: { id: req.user.id },
    data: { tokenVersion: { increment: 1 } },
  });
  res.json({ message: "Logged out successfully" });
});

module.exports = router;
