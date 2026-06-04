export function computeExtinguisherStatus(expiryDate, warningDays = 30) {
  const now = new Date();
  const expiry = new Date(expiryDate);
  if (expiry < now) return 'expired';
  const warningDate = new Date(now);
  warningDate.setDate(warningDate.getDate() + warningDays);
  if (expiry <= warningDate) return 'expiring_soon';
  return 'active';
}
