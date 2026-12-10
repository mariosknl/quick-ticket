"use server";
import {
  DATABASE_NOT_CONFIGURED_MESSAGE,
  isDatabaseConfigured,
  prisma,
} from "@/db/prisma";
import { revalidatePath } from "next/cache";
import { logEvent } from "@/utils/sentry";
import { getCurrentUser } from "@/lib/current-user";
import { isTicketOwner } from "@/lib/ticket-access";

export async function createTicket(
  prevState: { success: boolean; message: string },
  formData: FormData
): Promise<{ success: boolean; message: string }> {
  try {
    const user = await getCurrentUser();

    if (!user) {
      logEvent("Unauthorized ticket creation attempt", "ticket", {}, "warning");
      return {
        success: false,
        message: "You must be logged in to create a ticket",
      };
    }

    const subject = formData.get("subject") as string;
    const description = formData.get("description") as string;
    const priority = formData.get("priority") as string;

    if (!subject || !description || !priority) {
      logEvent(
        "Validation error: Missing Ticket Fields",
        "ticket",
        {},
        "warning"
      );
      return { success: false, message: "All fields are required" };
    }

    if (!isDatabaseConfigured()) {
      return { success: false, message: DATABASE_NOT_CONFIGURED_MESSAGE };
    }

    // Create the ticket
    const ticket = await prisma.ticket.create({
      data: {
        subject,
        description,
        priority,
        user: {
          connect: {
            id: user.id,
          },
        },
      },
    });

    logEvent(
      `Ticket created successfully: ${ticket.id}`,
      "ticket",
      { ticketId: ticket.id },
      "info"
    );

    revalidatePath("/tickets");

    return { success: true, message: "Ticket created successfully" };
  } catch (error) {
    logEvent(
      "An error occured while creating the ticket",
      "ticket",
      {
        formData: Object.fromEntries(formData.entries()),
      },
      "error",
      error
    );

    return {
      success: false,
      message: "An error occurred while creating the ticket",
    };
  }
}

export async function getTickets() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      logEvent("Unauthorized access to ticket list", "ticket", {}, "warning");
      return [];
    }

    const tickets = await prisma.ticket.findMany({
      where: {
        userId: user.id,
      },
      orderBy: { createdAt: "desc" },
    });
    logEvent(
      "Fetched ticket list",
      "ticket",
      {
        count: tickets.length,
      },
      "info"
    );

    return tickets;
  } catch (error) {
    logEvent("Error fetching ticket list", "ticket", {}, "error", error);
    return [];
  }
}

export async function getTicketById(id: string) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      logEvent(
        "Unauthorized access to ticket details",
        "ticket",
        { ticketId: id },
        "warning"
      );
      return null;
    }

    const ticketId = Number(id);

    if (!Number.isInteger(ticketId)) {
      logEvent("Invalid ticket ID", "ticket", { ticketId: id }, "warning");
      return null;
    }

    const ticket = await prisma.ticket.findFirst({
      where: {
        id: ticketId,
        userId: user.id,
      },
    });

    if (!ticket) {
      logEvent(
        "Ticket not found",
        "ticket",
        { ticketId: id, userId: user.id },
        "warning"
      );
    }

    return ticket;
  } catch (error) {
    logEvent(
      "Error fetching ticket details",
      "ticket",
      { ticketId: id },
      "error",
      error
    );
    return null;
  }
}

// Close ticket
export async function closeTicket(
  prevState: { success: boolean; message: string },
  formData: FormData
): Promise<{ success: boolean; message: string }> {
  const ticketId = Number(formData.get("ticketId"));

  if (!Number.isInteger(ticketId)) {
    logEvent("Missing ticket ID", "ticket", {}, "warning");
    return { success: false, message: "Ticket ID is required" };
  }

  const user = await getCurrentUser();

  if (!user) {
    logEvent("Missing user ID", "ticket", {}, "warning");
    return { success: false, message: "Unauthorized" };
  }

  if (!isDatabaseConfigured()) {
    return { success: false, message: DATABASE_NOT_CONFIGURED_MESSAGE };
  }

  try {
    const ticket = await prisma.ticket.findUnique({
      where: {
        id: ticketId,
      },
    });

    if (!isTicketOwner(ticket, user.id)) {
      logEvent(
        "Unauthorized ticket close attempt",
        "ticket",
        { ticketId, userId: user.id },
        "warning"
      );
      return { success: false, message: "Unauthorized" };
    }

    await prisma.ticket.update({
      where: { id: ticketId },
      data: {
        status: "Closed",
      },
    });

    revalidatePath("/tickets");
    revalidatePath(`/tickets/${ticketId}`);

    return { success: true, message: "Ticket closed successfully" };
  } catch (error) {
    logEvent(
      "An error occured while closing the ticket",
      "ticket",
      { ticketId },
      "error",
      error
    );

    return {
      success: false,
      message: "An error occurred while closing the ticket",
    };
  }
}
