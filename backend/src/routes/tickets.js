const { Router } = require("express");
const prisma = require("../db");
const { authenticate } = require("../auth");
const { HttpError } = require("../errors");
const {
  ticketCreateSchema,
  ticketFilterSchema,
  ticketStatusSchema,
  ticketUpdateSchema,
} = require("../validation");

const router = Router();
const ticketSelect = {
  id: true,
  title: true,
  description: true,
  status: true,
  priority: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
  user: { select: { id: true, name: true, email: true } },
};

function getTicketId(rawId) {
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new HttpError(400, "VALIDATION_ERROR", "Ticket id must be a positive integer");
  }
  return id;
}

async function findTicketOr404(id) {
  const ticket = await prisma.ticket.findUnique({ where: { id } });
  if (!ticket) throw new HttpError(404, "NOT_FOUND", "The requested ticket was not found");
  return ticket;
}

function requireOwner(ticket, user) {
  if (ticket.userId !== user.id) {
    throw new HttpError(403, "FORBIDDEN", "You do not have permission to access this ticket");
  }
}

function requireEditable(ticket, user) {
  requireOwner(ticket, user);
  if (user.role !== "USER" || ticket.status !== "OPEN") {
    throw new HttpError(403, "FORBIDDEN", "Only the owner can edit an open ticket");
  }
}

router.use(authenticate);

router.get("/", async (req, res) => {
  const filters = ticketFilterSchema.parse(req.query);
  const where = {
    ...(req.user.role === "ADMIN" ? {} : { userId: req.user.id }),
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.priority ? { priority: filters.priority } : {}),
    ...(filters.search ? {
      title: { contains: filters.search },
    } : {}),
  };
  const tickets = await prisma.ticket.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: ticketSelect,
  });
  res.json({ tickets });
});

router.post("/", async (req, res) => {
  const input = ticketCreateSchema.parse(req.body);
  const ticket = await prisma.ticket.create({
    data: {
      title: input.title,
      description: input.description,
      priority: input.priority || "MEDIUM",
      userId: req.user.id,
    },
    select: ticketSelect,
  });
  res.status(201).json({ ticket });
});

router.get("/:id", async (req, res) => {
  const ticket = await prisma.ticket.findUnique({
    where: { id: getTicketId(req.params.id) },
    select: ticketSelect,
  });
  if (!ticket) throw new HttpError(404, "NOT_FOUND", "The requested ticket was not found");
  if (req.user.role !== "ADMIN") requireOwner(ticket, req.user);
  res.json({ ticket });
});

router.put("/:id", async (req, res) => {
  const input = ticketUpdateSchema.parse(req.body);
  const existing = await findTicketOr404(getTicketId(req.params.id));
  requireEditable(existing, req.user);

  const ticket = await prisma.ticket.update({
    where: { id: existing.id },
    data: input,
    select: ticketSelect,
  });
  res.json({ ticket });
});

router.patch("/:id/status", async (req, res, next) => {
  if (req.user.role !== "ADMIN") {
    return next(new HttpError(403, "FORBIDDEN", "Administrator access is required"));
  }
  const input = ticketStatusSchema.parse(req.body);
  const ticket = await prisma.ticket.update({
    where: { id: getTicketId(req.params.id) },
    data: { status: input.status },
    select: ticketSelect,
  });
  res.json({ ticket });
});

router.delete("/:id", async (req, res) => {
  const existing = await findTicketOr404(getTicketId(req.params.id));
  requireEditable(existing, req.user);
  await prisma.ticket.delete({ where: { id: existing.id } });
  res.status(204).end();
});

module.exports = router;
