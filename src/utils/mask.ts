export function maskPhone(phone: string): string {
  const trimmed = phone.trim();
  const lastFour = trimmed.replace(/\D/g, "").slice(-4).padStart(4, "X");
  const prefix = trimmed.startsWith("+91") ? "+91" : "";
  return `${prefix}XXXXXX${lastFour}`;
}

export function maskEmail(email: string): string {
  const [name = "", domain = ""] = email.split("@");
  const visible = name.slice(0, 2);
  return `${visible}${"*".repeat(Math.max(name.length - 2, 2))}@${domain}`;
}
