import { NextResponse } from "next/server";
import {
  verifySlackRequest,
  resolveSlackUser,
  isSlackAppConfigured,
  getSlackIntegrationByTeamId,
  createSlackClient,
  postSlackCommandResponse,
  slackLockedMessage,
} from "@/lib/slack";
import { reviewLeaveRequest } from "@/lib/leave-requests/review";
import { prisma } from "@/lib/prisma";
import { sendAskHr } from "@/lib/assistant/ask-hr";
import {
  SLACK_ASSISTANT_ACTIONS,
  answerTextFromBlocks,
  questionFromAskHrValue,
} from "@/lib/slack-assistant";
import { assistantBlockedReason } from "@/lib/assistant/access";
import { isAssistantReleased } from "@/lib/assistant/flag";

export async function POST(request: Request) {
  if (!isSlackAppConfigured()) {
    return new Response("Not configured", { status: 200 });
  }

  const rawBody = await request.text();
  const timestamp = request.headers.get("x-slack-request-timestamp") ?? "";
  const signature = request.headers.get("x-slack-signature") ?? "";

  if (!verifySlackRequest(rawBody, timestamp, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const params = new URLSearchParams(rawBody);
  const payloadStr = params.get("payload");

  if (!payloadStr) {
    return new Response("Missing payload", { status: 400 });
  }

  const payload = JSON.parse(payloadStr);

  if (payload.type === "block_actions") {
    return handleBlockAction(payload);
  }

  return new Response("OK", { status: 200 });
}

async function handleBlockAction(payload: {
  team: { id: string };
  user: { id: string };
  actions: { action_id: string; value: string }[];
  message: { ts: string; blocks?: unknown };
  channel: { id: string };
  response_url?: string;
}) {
  // Slack ignores the body of a reply to a button click, so anything the
  // person should read goes to the response_url instead.
  const tell = async (text: string) => {
    // A failed post is logged rather than turned into a 500, which Slack
    // would show as an error of its own (and the button's work may be done).
    if (payload.response_url) {
      try {
        await postSlackCommandResponse(payload.response_url, {
          response_type: "ephemeral",
          replace_original: false,
          text,
        });
      } catch (err) {
        console.error("[slack] could not post the reply to a button click:", err);
      }
    }
    return new Response("", { status: 200 });
  };

  const action = payload.actions[0];
  if (!action) return new Response("OK", { status: 200 });

  const { action_id, value: requestId } = action;

  if (action_id.startsWith(SLACK_ASSISTANT_ACTIONS.link)) {
    // URL buttons open in the browser; Slack still tells us about the click.
    return new Response("", { status: 200 });
  }
  if (
    action_id === SLACK_ASSISTANT_ACTIONS.askHr ||
    action_id === SLACK_ASSISTANT_ACTIONS.feedbackUp ||
    action_id === SLACK_ASSISTANT_ACTIONS.feedbackDown
  ) {
    return handleAssistantAction(payload, action, tell);
  }

  if (action_id !== "approve_leave" && action_id !== "reject_leave") {
    return new Response("OK", { status: 200 });
  }

  const integration = await getSlackIntegrationByTeamId(payload.team.id);
  if (!integration) {
    return tell("This Slack workspace is not connected to Coverboard.");
  }

  const locked = slackLockedMessage(integration);
  if (locked) {
    return tell(locked);
  }

  const slack = createSlackClient(integration.botToken);

  const reviewer = await resolveSlackUser(
    payload.user.id,
    slack,
    integration.organizationId
  );

  if (!reviewer) {
    return tell("Could not find your Coverboard account.");
  }

  const decision = action_id === "approve_leave" ? "APPROVED" : "REJECTED";

  // Shared core: same segregation-of-duties guard, notifications, audit, and
  // analytics as the web approval path.
  const result = await reviewLeaveRequest({
    requestId,
    decision,
    reviewer: {
      id: reviewer.id,
      name: reviewer.name,
      email: reviewer.email,
      role: reviewer.role,
    },
    organizationId: integration.organizationId,
    context: { userAgent: "slack" },
  });

  if (!result.ok) {
    return tell(result.message);
  }

  const statusEmoji = decision === "APPROVED" ? ":white_check_mark:" : ":x:";
  const statusText = decision === "APPROVED" ? "Approved" : "Rejected";

  try {
    await slack.chat.update({
      channel: payload.channel.id,
      ts: payload.message.ts,
      blocks: [
        {
          type: "section",
          text: {
            type: "mrkdwn",
            text: `${statusEmoji} *${result.request.userName}*'s leave request: *${statusText}* by ${reviewer.name}`,
          },
        },
        {
          type: "section",
          fields: [
            {
              type: "mrkdwn",
              text: `*Days:*\n${result.request.daysRequested}`,
            },
          ],
        },
      ],
      text: `${result.request.userName}'s leave request ${statusText.toLowerCase()} by ${reviewer.name}`,
    });
  } catch (err) {
    console.error("Failed to update Slack message:", err);
  }

  return new Response("", { status: 200 });
}

/** Ask Coverboard's Ask HR and thumbs buttons (src/lib/slack-assistant.ts). */
async function handleAssistantAction(
  payload: { team: { id: string }; user: { id: string }; message: { blocks?: unknown } },
  action: { action_id: string; value: string },
  tell: (text: string) => Promise<Response>
) {
  if (!isAssistantReleased()) return tell("Ask Coverboard isn't available at the moment.");
  const integration = await getSlackIntegrationByTeamId(payload.team.id);
  if (!integration) return tell("This Slack workspace is not connected to Coverboard.");
  const locked = slackLockedMessage(integration);
  if (locked) return tell(locked);
  const organizationId = integration.organizationId;
  const blocked = await assistantBlockedReason(organizationId);
  if (blocked) return tell(blocked);

  if (action.action_id === SLACK_ASSISTANT_ACTIONS.askHr) {
    const slack = createSlackClient(integration.botToken);
    const asker = await resolveSlackUser(payload.user.id, slack, organizationId);
    if (!asker) return tell("Could not find your Coverboard account.");
    const question = questionFromAskHrValue(action.value);
    if (!question) return tell("That question couldn't be read. Ask it again, then press Ask HR.");
    const result = await sendAskHr({
      organizationId,
      askerId: asker.id,
      question,
      answer: answerTextFromBlocks(payload.message.blocks),
    });
    return tell(result.ok ? "Sent to HR. They'll reply by email." : result.message);
  }

  const rating = action.action_id === SLACK_ASSISTANT_ACTIONS.feedbackUp ? "UP" : "DOWN";
  const messageId = action.value?.slice(0, 200);
  if (messageId) {
    await prisma.assistantFeedback.upsert({
      where: { organizationId_messageId: { organizationId, messageId } },
      create: { organizationId, messageId, rating },
      update: { rating },
    });
  }
  return tell("Thanks for the feedback.");
}
