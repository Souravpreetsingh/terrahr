import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { cn, formatDateTime } from "@/lib/utils";

export type ThreadPerson = {
  firstName: string;
  lastName: string;
  avatarColor: string | null;
};

export type ThreadMessage = ThreadPerson & {
  id: number;
  body: string;
  createdAt: Date;
  role: string;
};

function MessageBubble({
  author,
  body,
  createdAt,
  role,
  label,
}: {
  author: ThreadPerson;
  body: string;
  createdAt: Date;
  role: string;
  label?: string;
}) {
  const isHr = role === "hr_admin";

  return (
    <div className={cn("flex items-start gap-3", isHr && "flex-row-reverse")}>
      <Avatar
        firstName={author.firstName}
        lastName={author.lastName}
        color={author.avatarColor}
        size="sm"
      />
      <div
        className={cn(
          "max-w-[85%] rounded-2xl border px-4 py-3",
          isHr
            ? "border-primary/20 bg-primary-fixed/25"
            : "border-outline-variant/20 bg-surface-container-low",
        )}
      >
        <div
          className={cn(
            "flex flex-wrap items-center gap-x-2 gap-y-1",
            isHr && "justify-end text-right",
          )}
        >
          <span className="text-xs font-bold text-on-surface">
            {author.firstName} {author.lastName}
          </span>
          <Badge tone={isHr ? "success" : "neutral"}>
            {label ?? (isHr ? "People & Operations" : "Employee")}
          </Badge>
          <span className="text-[10px] text-on-surface-variant">
            {formatDateTime(createdAt)}
          </span>
        </div>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-on-surface">
          {body}
        </p>
      </div>
    </div>
  );
}

export function TicketThread({
  description,
  createdAt,
  requester,
  messages,
}: {
  description: string;
  createdAt: Date;
  requester: ThreadPerson;
  messages: ThreadMessage[];
}) {
  return (
    <Card>
      <CardHeader
        title="Conversation"
        subtitle="The full thread, from the first description to the latest reply."
        action={<Badge tone="neutral">{messages.length + 1} messages</Badge>}
      />
      <div className="space-y-5 p-6">
        <MessageBubble
          author={requester}
          body={description}
          createdAt={createdAt}
          role="employee"
          label="Ticket description"
        />

        {messages.length === 0 ? (
          <div className="flex items-center gap-3 rounded-[12px] border border-dashed border-outline-variant/50 px-4 py-5 text-sm text-on-surface-variant">
            <Icon name="chat_bubble_outline" className="text-primary" />
            No replies yet. The conversation will appear here.
          </div>
        ) : (
          messages.map((message) => (
            <MessageBubble
              key={message.id}
              author={message}
              body={message.body}
              createdAt={message.createdAt}
              role={message.role}
            />
          ))
        )}
      </div>
    </Card>
  );
}
