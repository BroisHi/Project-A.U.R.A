import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const conversationId = url.searchParams.get("id") || "cmq8p5s9j000040ufitimqcvu";

    console.log("Debug-db: Querying conversationId:", conversationId);

    // Run the exact same query as the messages route
    const conversation = await db.conversation.findUnique({
      where: { id: conversationId },
      include: { user: true },
    });

    return NextResponse.json({
      success: true,
      conversationId,
      found: !!conversation,
      conversationDetails: conversation ? {
        id: conversation.id,
        title: conversation.title,
        mode: conversation.mode,
        userEmail: conversation.user?.email,
      } : null
    });
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      error: error.message || error.toString(),
      stack: error.stack
    }, { status: 500 });
  }
}
