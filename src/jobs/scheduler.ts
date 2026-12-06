import cron from "node-cron";
import { matchService } from "../modules/matches/match.service.js";

export function registerScheduledJobs(): void {
  cron.schedule("0 2 * * *", () => {
    void matchService.generateMatchesForNewProfiles();
  });

  cron.schedule("0 9 * * 0", () => {
    void matchService.sendWeeklyPreviews();
  });

  cron.schedule("0 */6 * * *", () => {
    void matchService.sendFollowUps();
  });
}
