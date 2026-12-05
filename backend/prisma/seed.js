require("dotenv").config({ quiet: true });

const bcrypt = require("bcryptjs");
const prisma = require("../src/db");

async function main() {
  const [adminPassword, userPassword] = await Promise.all([
    bcrypt.hash("Admin@123", 12),
    bcrypt.hash("User@123", 12),
  ]);
  const [admin, user1, user2] = await Promise.all([
    prisma.user.upsert({
      where: { email: "admin@example.com" },
      update: { name: "Arjun Sharma", passwordHash: adminPassword, role: "ADMIN" },
      create: { name: "Arjun Sharma", email: "admin@example.com", passwordHash: adminPassword, role: "ADMIN" },
    }),
    prisma.user.upsert({
      where: { email: "user1@example.com" },
      update: { name: "Aditi Patel", passwordHash: userPassword, role: "USER" },
      create: { name: "Aditi Patel", email: "user1@example.com", passwordHash: userPassword, role: "USER" },
    }),
    prisma.user.upsert({
      where: { email: "user2@example.com" },
      update: { name: "Rohan Kumar", passwordHash: userPassword, role: "USER" },
      create: { name: "Rohan Kumar", email: "user2@example.com", passwordHash: userPassword, role: "USER" },
    }),
  ]);

  const tickets = [
    { title: "Unable to reset account password", description: "The password reset email never arrives, even after checking spam.", priority: "HIGH", status: "OPEN", userId: user1.id },
    { title: "Invoice charged twice", description: "My card appears to have been charged twice for this month's subscription.", priority: "HIGH", status: "IN_PROGRESS", userId: user1.id },
    { title: "Update company billing address", description: "Please update the billing address on my account to the new office address.", priority: "MEDIUM", status: "RESOLVED", userId: user1.id },
    { title: "Export report takes a long time", description: "The monthly activity report is slow to download, but it does eventually finish.", priority: "LOW", status: "OPEN", userId: user1.id },
    { title: "Cannot attach files to a request", description: "The attachment upload stops at 80 percent when I submit a support request.", priority: "MEDIUM", status: "IN_PROGRESS", userId: user2.id },
    { title: "Two-factor code is not accepted", description: "The authenticator code is rejected despite matching the current time window.", priority: "HIGH", status: "OPEN", userId: user2.id },
    { title: "Request access for a teammate", description: "Please help me add a new teammate to our organization account.", priority: "LOW", status: "RESOLVED", userId: user2.id },
    { title: "Dashboard shows outdated activity", description: "Recent activity does not appear on the dashboard until I sign out and back in.", priority: "MEDIUM", status: "OPEN", userId: user2.id },
  ];

  for (const ticket of tickets) {
    const existing = await prisma.ticket.findFirst({
      where: { userId: ticket.userId, title: ticket.title },
    });
    if (existing) {
      await prisma.ticket.update({ where: { id: existing.id }, data: ticket });
    } else {
      await prisma.ticket.create({ data: ticket });
    }
  }

  console.log(`Seeded ${tickets.length} tickets for ${user1.email} and ${user2.email}.`);
}

main()
  .catch((error) => {
    console.error("Database seeding failed", error.name);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
