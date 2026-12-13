"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { activities, employees, supportTickets, ticketMessages } from "@/db/schema";
import { assertHr, getCurrentUser } from "@/lib/auth";
import { statusLabel } from "@/lib/utils";
import {
  isTicketPriority,
  isTicketStatus,
  SUPPORT_CATEGORY_VALUES,
} from "@/components/support/support-constants";

export type TicketFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
};

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function redirectWith(path: string, key: string, value: string): never {
  const url = new URL(path, "http://freelancersbix.local");
  url.searchParams.set(key, value);
  redirect(`${url.pathname}${url.search}`);
}

function revalidateSupportRoutes(ticketId?: number) {
  revalidatePath("/support");
  revalidatePath("/support/tickets");
  revalidatePath("/me/support");
  revalidatePath("/me/support/tickets");
  revalidatePath("/dashboard");
  revalidatePath("/me/dashboard");
  if (ticketId) {
    revalidatePath(`/support/tickets/${ticketId}`);
    revalidatePath(`/me/support/tickets/${ticketId}`);
  }
}

export async function createTicketAction(
  _state: TicketFormState,
  formData: FormData,
): Promise<TicketFormState> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not authorised");

  const subject = text(formData, "subject");
  const category = text(formData, "category");
  const priority = text(formData, "priority") || "medium";
  const description = text(formData, "description");
  const returnTo = text(formData, "returnTo") === "hr" ? "hr" : "me";

  const fieldErrors: Record<string, string> = {};
  if (!subject) fieldErrors.subject = "Add a short subject for the ticket.";
  if (subject.length > 160) {
    fieldErrors.subject = "Keep the subject under 160 characters.";
  }
  if (!SUPPORT_CATEGORY_VALUES.includes(category)) {
    fieldErrors.category = "Choose the closest support category.";
  }
  if (!isTicketPriority(priority)) {
    fieldErrors.priority = "Choose a priority.";
  }
  if (!description) {
    fieldErrors.description = "Describe what you need help with.";
  } else if (description.length > 4000) {
    fieldErrors.description = "Keep the description under 4,000 characters.";
  }

  if (Object.keys(fieldErrors).length) {
    return { error: "Please check the highlighted fields.", fieldErrors };
  }

  const [inserted] = await db
    .insert(supportTickets)
    .values({
      employeeId: user.employeeId,
      subject,
      category,
      priority: priority as "low" | "medium" | "high" | "urgent",
      status: "open",
      description,
    })
    .returning({ id: supportTickets.id });

  await db.insert(activities).values({
    employeeId: user.employeeId,
    type: "ticket",
    message: `${user.name} opened an HR helpdesk ticket: ${subject}`,
  });

  revalidateSupportRoutes(inserted.id);

  redirect(
    returnTo === "hr"
      ? `/support/tickets/${inserted.id}?created=1`
      : `/me/support/tickets/${inserted.id}?created=1`,
  );
}

export async function replyTicketAction(
  _state: TicketFormState,
  formData: FormData,
): Promise<TicketFormState> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not authorised");

  const ticketId = Number(formData.get("ticketId"));
  const body = text(formData, "body");
  const rawReturnTo = text(formData, "returnTo");

  if (!Number.isInteger(ticketId) || ticketId <= 0) {
    return { error: "That ticket could not be found." };
  }
  if (!body) {
    return { error: "Write a reply before sending.", fieldErrors: { body: "Reply cannot be empty." } };
  }
  if (body.length > 4000) {
    return {
      error: "Please keep replies under 4,000 characters.",
      fieldErrors: { body: "That reply is too long." },
    };
  }

  const rows = await db
    .select({
      id: supportTickets.id,
      employeeId: supportTickets.employeeId,
      subject: supportTickets.subject,
      status: supportTickets.status,
    })
    .from(supportTickets)
    .where(eq(supportTickets.id, ticketId))
    .limit(1);

  const ticket = rows[0];
  if (!ticket) return { error: "That ticket could not be found." };
  if (user.role !== "hr_admin" && ticket.employeeId !== user.employeeId) {
    throw new Error("Not authorised");
  }
  if (ticket.status === "closed") {
    return { error: "This ticket is closed. Reopen it before replying." };
  }

  await db.insert(ticketMessages).values({
    ticketId,
    senderId: user.employeeId,
    body,
  });

  await db
    .update(supportTickets)
    .set({ updatedAt: new Date() })
    .where(eq(supportTickets.id, ticketId));

  await db.insert(activities).values({
    employeeId: ticket.employeeId,
    type: "ticket",
    message: `${user.name} replied to support ticket #${ticketId}`,
  });

  revalidateSupportRoutes(ticketId);

  const allowedReturn = [
    `/support/tickets/${ticketId}`,
    `/me/support/tickets/${ticketId}`,
  ];
  const fallback =
    user.role === "hr_admin"
      ? `/support/tickets/${ticketId}`
      : `/me/support/tickets/${ticketId}`;
  redirectWith(allowedReturn.includes(rawReturnTo) ? rawReturnTo : fallback, "success", "reply");
}

export async function updateTicketAction(formData: FormData) {
  const user = await assertHr();

  const ticketId = Number(formData.get("ticketId"));
  const status = text(formData, "status");
  const priority = text(formData, "priority");
  const assigneeRaw = text(formData, "assignedToId");
  const assignedToId = assigneeRaw ? Number(assigneeRaw) : null;

  if (!Number.isInteger(ticketId) || ticketId <= 0) {
    redirectWith("/support/tickets", "error", "invalid");
  }
  if (!isTicketStatus(status) || !isTicketPriority(priority)) {
    redirectWith(`/support/tickets/${ticketId}`, "error", "invalid");
  }
  if (assignedToId !== null && (!Number.isInteger(assignedToId) || assignedToId <= 0)) {
    redirectWith(`/support/tickets/${ticketId}`, "error", "invalid");
  }

  const rows = await db
    .select({
      id: supportTickets.id,
      employeeId: supportTickets.employeeId,
      subject: supportTickets.subject,
    })
    .from(supportTickets)
    .where(eq(supportTickets.id, ticketId))
    .limit(1);

  const ticket = rows[0];
  if (!ticket) redirectWith("/support/tickets", "error", "notfound");

  let assigneeName: string | null = null;
  if (assignedToId) {
    const assignee = await db
      .select({ firstName: employees.firstName, lastName: employees.lastName })
      .from(employees)
      .where(eq(employees.id, assignedToId))
      .limit(1);
    if (!assignee[0]) redirectWith(`/support/tickets/${ticketId}`, "error", "assignee");
    assigneeName = `${assignee[0].firstName} ${assignee[0].lastName}`;
  }

  await db
    .update(supportTickets)
    .set({ status, priority, assignedToId, updatedAt: new Date() })
    .where(eq(supportTickets.id, ticketId));

  await db.insert(activities).values({
    employeeId: ticket.employeeId,
    type: "ticket",
    message: `${user.name} updated ticket #${ticketId} to ${statusLabel(status)}${
      assigneeName ? `, assigned to ${assigneeName}` : ", unassigned"
    }`,
  });

  revalidateSupportRoutes(ticketId);
  redirectWith(`/support/tickets/${ticketId}`, "success", "updated");
}

export async function closeTicketAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not authorised");

  const ticketId = Number(formData.get("ticketId"));
  if (!Number.isInteger(ticketId) || ticketId <= 0) {
    redirectWith("/me/support/tickets", "error", "invalid");
  }

  const rows = await db
    .select({
      id: supportTickets.id,
      employeeId: supportTickets.employeeId,
      status: supportTickets.status,
    })
    .from(supportTickets)
    .where(eq(supportTickets.id, ticketId))
    .limit(1);

  const ticket = rows[0];
  if (!ticket) redirectWith("/me/support/tickets", "error", "notfound");
  if (ticket.employeeId !== user.employeeId) {
    redirectWith("/me/support/tickets", "error", "notowner");
  }

  if (ticket.status !== "closed") {
    await db
      .update(supportTickets)
      .set({ status: "closed", updatedAt: new Date() })
      .where(eq(supportTickets.id, ticketId));

    await db.insert(activities).values({
      employeeId: ticket.employeeId,
      type: "ticket",
      message: `${user.name} closed support ticket #${ticketId}`,
    });
  }

  revalidateSupportRoutes(ticketId);
  redirectWith(`/me/support/tickets/${ticketId}`, "success", "closed");
}
