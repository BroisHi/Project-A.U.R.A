import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import fs from "fs";
import path from "path";

function logToFile(msg: string) {
  try {
    fs.appendFileSync(path.join(process.cwd(), "debug.log"), `${new Date().toISOString()} - ${msg}\n`);
  } catch (err) {
    console.error("Log to file failed:", err);
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: conversationId } = await params;
    logToFile(`[GET] conversationId: ${conversationId}`);
    const session = await auth();
    logToFile(`[GET] session: ${JSON.stringify(session)}`);

    if (!session?.user?.email) {
      logToFile(`[GET] Unauthorized: no session email`);
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Verify user owns this conversation
    const conversation = await db.conversation.findUnique({
      where: { id: conversationId },
      include: { user: true },
    });
    logToFile(`[GET] conversation found in DB: ${!!conversation}`);
    if (conversation) {
      logToFile(`[GET] conversation owner: ${conversation.user.email}, session user: ${session.user.email}`);
    }

    if (!conversation) {
      logToFile(`[GET] 404 - conversation not found in DB`);
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    if (conversation.user.email !== session.user.email) {
      logToFile(`[GET] 403 - unauthorized: owner is ${conversation.user.email}, session is ${session.user.email}`);
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 403 }
      );
    }

    const messages = await db.message.findMany({
      where: {
        conversationId,
      },
      orderBy: {
        createdAt: "asc",
      },
    });
    logToFile(`[GET] 200 - successfully loaded ${messages.length} messages`);

    return NextResponse.json(messages);
  } catch (error: any) {
    logToFile(`[GET] 500 - error: ${error.message || error.toString()}`);
    console.error("Failed to fetch messages:", error);
    return NextResponse.json(
      { error: "Failed to fetch messages" },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: conversationId } = await params;
    const session = await auth();

    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { role, content } = await request.json();

    if (!role || !content) {
      return NextResponse.json(
        { error: "Missing role or content" },
        { status: 400 }
      );
    }

    // Verify user owns this conversation
    const conversation = await db.conversation.findUnique({
      where: { id: conversationId },
      include: { user: true },
    });

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    if (conversation.user.email !== session.user.email) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 403 }
      );
    }

    // Auto-generate title from first user message if not set
    let title = conversation.title;
    if (conversation.title === "New Conversation" && role === "user") {
      title = content.substring(0, 50) + (content.length > 50 ? "..." : "");
    }

    const message = await db.message.create({
      data: {
        conversationId,
        role,
        content,
      },
    });

    // Update conversation title and timestamp
    await db.conversation.update({
      where: { id: conversationId },
      data: {
        title,
        updatedAt: new Date(),
      },
    });

    return NextResponse.json(message, { status: 201 });
  } catch (error) {
    console.error("Failed to save message:", error);
    return NextResponse.json(
      { error: "Failed to save message" },
      { status: 500 }
    );
  }
}
