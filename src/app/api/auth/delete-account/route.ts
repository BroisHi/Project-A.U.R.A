import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';

export async function DELETE() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await db.user.findUnique({
      where: { id: session.user.id as string },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    await db.user.delete({
      where: { id: session.user.id as string },
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Account deletion failed:', error);
    return NextResponse.json({ error: 'Unable to delete account' }, { status: 500 });
  }
}
