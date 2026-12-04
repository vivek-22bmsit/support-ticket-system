const request = require("supertest");
const bcrypt = require("bcryptjs");
const app = require("../src/app");
const prisma = require("../src/db");

let customer;
let otherCustomer;
let admin;
let customerToken;
let otherToken;
let adminToken;

async function createUser(name, email, role = "USER") {
  const passwordHash = await bcrypt.hash("Pass@123", 4);
  return prisma.user.create({ data: { name, email, passwordHash, role } });
}

async function login(email) {
  const result = await request(app).post("/api/auth/login").send({ email, password: "Pass@123" });
  return result.body.token;
}

async function createTicket(owner, data = {}) {
  return prisma.ticket.create({
    data: {
      title: "Test ticket",
      description: "Test ticket details",
      userId: owner.id,
      ...data,
    },
  });
}

function authenticated(method, path, token = customerToken) {
  return request(app)[method](path).set("Authorization", `Bearer ${token}`);
}

beforeEach(async () => {
  await prisma.ticket.deleteMany();
  await prisma.user.deleteMany();
  customer = await createUser("Customer One", "one@example.test");
  otherCustomer = await createUser("Customer Two", "two@example.test");
  admin = await createUser("Administrator", "admin@example.test", "ADMIN");
  [customerToken, otherToken, adminToken] = await Promise.all([
    login(customer.email),
    login(otherCustomer.email),
    login(admin.email),
  ]);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("authentication", () => {
  test("registers a USER with a six-character password and ignores a supplied role", async () => {
    const response = await request(app).post("/api/auth/register").send({
      name: "New Customer",
      email: "NEW@example.test",
      password: "123456",
      role: "ADMIN",
    });
    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({
      name: "New Customer",
      email: "new@example.test",
      role: "USER",
    });
    expect(response.body.user.passwordHash).toBeUndefined();
    expect(response.body.token).toEqual(expect.any(String));

    const rejected = await request(app).post("/api/auth/register").send({
      name: "Too Short",
      email: "short@example.test",
      password: "12345",
    });
    expect(rejected.status).toBe(400);
    expect(rejected.body).toMatchObject({ message: expect.any(String), errors: expect.any(Array) });
  });

  test("validates credentials, returns the current user, and confirms token revocation", async () => {
    const invalid = await request(app).post("/api/auth/login")
      .send({ email: customer.email, password: "incorrect" });
    expect(invalid.status).toBe(401);
    expect(invalid.body).toMatchObject({ message: expect.any(String), errors: [] });

    expect((await authenticated("get", "/api/auth/me")).body.user.email).toBe(customer.email);
    const logout = await authenticated("post", "/api/auth/logout");
    expect(logout.status).toBe(200);
    expect(logout.body).toMatchObject({ message: expect.any(String) });
    expect((await authenticated("get", "/api/auth/me")).status).toBe(401);
  });

  test("returns consistent errors for missing and malformed tokens", async () => {
    const missing = await request(app).get("/api/tickets");
    expect(missing.status).toBe(401);
    expect(missing.body).toMatchObject({ message: expect.any(String), errors: [] });
    const malformed = await request(app).get("/api/tickets").set("Authorization", "Bearer invalid");
    expect(malformed.status).toBe(401);
    expect(malformed.body).toMatchObject({ message: expect.any(String), errors: [] });
  });
});

describe("ticket access and lifecycle", () => {
  test("creates tickets without allowing client ownership injection", async () => {
    const injected = await authenticated("post", "/api/tickets")
      .send({ title: "Injected", description: "Details", userId: otherCustomer.id });
    expect(injected.status).toBe(400);
    expect(injected.body).toMatchObject({ message: expect.any(String), errors: expect.any(Array) });

    const created = await authenticated("post", "/api/tickets")
      .send({ title: "  Login issue  ", description: "Please help me log in.", priority: "HIGH" });
    expect(created.status).toBe(201);
    expect(created.body.ticket).toMatchObject({
      title: "Login issue",
      priority: "HIGH",
      status: "OPEN",
      userId: customer.id,
    });
  });

  test("returns 403 for foreign ticket get, edit, and delete", async () => {
    const ticket = await createTicket(customer);
    for (const response of [
      await authenticated("get", `/api/tickets/${ticket.id}`, otherToken),
      await authenticated("put", `/api/tickets/${ticket.id}`, otherToken)
        .send({ title: "Unauthorized edit" }),
      await authenticated("delete", `/api/tickets/${ticket.id}`, otherToken),
    ]) {
      expect(response.status).toBe(403);
      expect(response.body).toMatchObject({ message: expect.any(String), errors: [] });
    }
    expect(await prisma.ticket.findUnique({ where: { id: ticket.id } })).not.toBeNull();
  });

  test.each(["IN_PROGRESS", "RESOLVED"])(
    "returns 403 when owner edits or deletes a %s ticket",
    async (status) => {
      const ticket = await createTicket(customer, { status });
      const edit = await authenticated("put", `/api/tickets/${ticket.id}`)
        .send({ title: "Cannot edit" });
      const deletion = await authenticated("delete", `/api/tickets/${ticket.id}`);
      expect(edit.status).toBe(403);
      expect(deletion.status).toBe(403);
      expect(await prisma.ticket.findUnique({ where: { id: ticket.id } })).not.toBeNull();
    },
  );

  test("allows owners to edit and delete open tickets only through PUT", async () => {
    const ticket = await createTicket(customer);
    const updated = await authenticated("put", `/api/tickets/${ticket.id}`)
      .send({ title: "Updated" });
    expect(updated.status).toBe(200);
    expect(updated.body.ticket.title).toBe("Updated");

    const forbiddenStatusEdit = await authenticated("put", `/api/tickets/${ticket.id}`)
      .send({ status: "RESOLVED" });
    expect(forbiddenStatusEdit.status).toBe(400);
    expect((await authenticated("delete", `/api/tickets/${ticket.id}`)).status).toBe(204);
  });

  test("filters ticket lists for admins and keeps users scoped to their own tickets", async () => {
    await createTicket(customer, {
      title: "Password reset",
      description: "Cannot reset password",
      priority: "HIGH",
      status: "OPEN",
    });
    await createTicket(customer, {
      title: "Invoice question",
      description: "Question about invoice",
      priority: "LOW",
      status: "RESOLVED",
    });
    await createTicket(otherCustomer, {
      title: "Password issue",
      description: "Account password issue",
      priority: "HIGH",
      status: "IN_PROGRESS",
    });

    const filtered = await authenticated("get", "/api/tickets?priority=HIGH&search=password", adminToken);
    expect(filtered.status).toBe(200);
    expect(filtered.body.tickets).toHaveLength(2);
    expect(filtered.body.tickets.map((ticket) => ticket.userId).sort()).toEqual([customer.id, otherCustomer.id].sort());

    const descriptionOnlySearch = await authenticated("get", "/api/tickets?search=cannot", adminToken);
    expect(descriptionOnlySearch.body.tickets).toHaveLength(0);

    const statusFiltered = await authenticated("get", "/api/tickets?status=RESOLVED", adminToken);
    expect(statusFiltered.body.tickets).toHaveLength(1);
    expect(statusFiltered.body.tickets[0].title).toBe("Invoice question");

    const userResults = await authenticated("get", "/api/tickets?priority=HIGH", customerToken);
    expect(userResults.body.tickets).toHaveLength(1);
    expect(userResults.body.tickets[0].userId).toBe(customer.id);
  });

  test("allows only admins to set one of the supported statuses", async () => {
    const ticket = await createTicket(customer);
    const forbidden = await authenticated("patch", `/api/tickets/${ticket.id}/status`)
      .send({ status: "IN_PROGRESS" });
    expect(forbidden.status).toBe(403);
    expect(forbidden.body).toMatchObject({ message: expect.any(String), errors: [] });

    const inProgress = await authenticated("patch", `/api/tickets/${ticket.id}/status`, adminToken)
      .send({ status: "IN_PROGRESS" });
    expect(inProgress.status).toBe(200);
    const resolved = await authenticated("patch", `/api/tickets/${ticket.id}/status`, adminToken)
      .send({ status: "RESOLVED" });
    expect(resolved.status).toBe(200);
    const reopened = await authenticated("patch", `/api/tickets/${ticket.id}/status`, adminToken)
      .send({ status: "OPEN" });
    expect(reopened.status).toBe(200);

    const unsupported = await authenticated("patch", `/api/tickets/${ticket.id}/status`, adminToken)
      .send({ status: "CLOSED" });
    expect(unsupported.status).toBe(400);
    expect(unsupported.body).toMatchObject({ message: expect.any(String), errors: expect.any(Array) });
  });
});
