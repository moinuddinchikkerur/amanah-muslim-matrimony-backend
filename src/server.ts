import { env } from "./config/env.js";
import { prisma } from "./db/prisma.js";
import { registerScheduledJobs } from "./jobs/scheduler.js";
import { whatsappService } from "./modules/whatsapp/whatsapp.service.js";
import { buildApp } from "./app.js";

const app = await buildApp();
registerScheduledJobs();

if (env.WHATSAPP_AUTO_CONNECT) {
  void whatsappService.connect();
}

try {
  await app.listen({ port: env.PORT, host: "0.0.0.0" });
} catch (error) {
  app.log.error({ err: error }, "server failed to start");
  await prisma.$disconnect();
  process.exit(1);
}

const shutdown = async (): Promise<void> => {
  await app.close();
  await prisma.$disconnect();
};

process.on("SIGTERM", () => {
  void shutdown();
});

process.on("SIGINT", () => {
  void shutdown();
});
