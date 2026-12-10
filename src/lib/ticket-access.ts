export function isTicketOwner(
  ticket: { userId: string } | null | undefined,
  userId: string | null | undefined
): boolean {
  if (!ticket || !userId) {
    return false;
  }

  return ticket.userId === userId;
}
