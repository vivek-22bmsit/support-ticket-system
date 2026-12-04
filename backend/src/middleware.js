const { ZodError } = require("zod");
const { Prisma } = require("@prisma/client");
const { HttpError } = require("./errors");

function notFound(req, res, next) {
  next(new HttpError(404, "NOT_FOUND", "The requested resource was not found"));
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error instanceof ZodError) {
    return res.status(400).json({
      message: "Request validation failed",
      errors: error.issues.map(({ path, message }) => ({ path: path.join("."), message })),
    });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return res.status(400).json({ message: "A record with that value already exists", errors: [] });
    }
    if (error.code === "P2025") {
      return res.status(404).json({ message: "The requested resource was not found", errors: [] });
    }
  }
  if (error instanceof HttpError) {
    return res.status(error.status).json({
      message: error.message,
      errors: error.details || [],
    });
  }
  if (error && error.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Request body must be valid JSON", errors: [] });
  }

  console.error("Unhandled request error", error && error.name);
  return res.status(500).json({ message: "An unexpected error occurred", errors: [] });
}

module.exports = { errorHandler, notFound };
