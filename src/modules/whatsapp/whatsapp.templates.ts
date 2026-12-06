export function profilePreviewTemplate(profileCode: string): string {
  return `Profile preview available for ${profileCode}. Select 1 Interested, 2 Reject, or 3 More Details.`;
}

export function followUpTemplate(profileCode: string): string {
  return `Gentle follow-up for ${profileCode}. Please share your response when convenient.`;
}

export function adminNotificationTemplate(matchId: string): string {
  return `Admin review requested for match ${matchId}.`;
}
