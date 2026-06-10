import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import { getClientIp, rateLimit, validateEmail, validatePassword } from '@/lib/security'

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req)
    const rate = rateLimit(`register:${ip}`, 4, 15 * 60 * 1000)
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many registration attempts. Try again later.' },
        {
          status: 429,
          headers: { 'Retry-After': String(Math.ceil(rate.reset / 1000)) },
        }
      )
    }

    const body = await req.json()
    const name = body.name?.trim()
    const email = body.email?.trim().toLowerCase()
    const password = body.password

    if (!name || !email || !password) {
      return NextResponse.json({ error: 'All fields are required.' }, { status: 400 })
    }

    if (!validateEmail(email)) {
      return NextResponse.json({ error: 'Invalid email address.' }, { status: 400 })
    }

    if (!validatePassword(password)) {
      return NextResponse.json({ error: 'Password must be 16+ chars with one uppercase letter, one number, and one special character.' }, { status: 400 })
    }

    const sanitizedName = name.replace(/<[^>]*>/g, '')

    const existing = await db.user.findUnique({ where: { email } })
    if (existing) {
      return NextResponse.json({ error: 'Email already registered.' }, { status: 400 })
    }

    const hashed = await bcrypt.hash(password, 12)

    const user = await db.user.create({
      data: { name: sanitizedName, email, password: hashed }
    })

    await db.conversation.create({
      data: {
        title: "New Conversation",
        mode: "jarvis",
        userId: user.id,
      },
    })

    return NextResponse.json({ success: true }, { status: 201 })

  } catch {
    return NextResponse.json({ error: 'Server error. Please try again.' }, { status: 500 })
  }
}