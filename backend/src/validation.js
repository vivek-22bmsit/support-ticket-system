const { z } = require("zod");

const emailSchema = z.string().trim().email().max(254).transform((email) => email.toLowerCase());
const passwordSchema = z.string().min(6).max(128);
const nameSchema = z.string().trim().min(1).max(80);

const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
  role: z.any().optional(),
}).strict();

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
}).strict();

const ticketCreateSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(10000),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
}).strict();

const ticketUpdateSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().min(1).max(10000).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, {
  message: "At least one field must be provided",
});

const ticketStatusSchema = z.object({
  status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED"]),
}).strict();

const ticketFilterSchema = z.object({
  status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED"]).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
  search: z.string().trim().max(160).optional(),
}).strict();

module.exports = {
  loginSchema,
  registerSchema,
  ticketCreateSchema,
  ticketUpdateSchema,
  ticketStatusSchema,
  ticketFilterSchema,
};
