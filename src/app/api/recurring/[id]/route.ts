import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { getSessionUser } from "@/lib/auth"
import { z } from "zod"

const updateSchema = z.object({
  description: z.string().min(1).optional(),
  expectedAmount: z.number().positive().optional(),
  dueDay: z.number().int().min(1).max(28).optional(),
  categoryId: z.string().optional().nullable(),
  responsibleId: z.string().optional().nullable(),
})

// PATCH /api/recurring/[id] — edita uma conta fixa
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 })

  const { id } = await params

  const existing = await db.recurringBill.findFirst({
    where: { id, familyId: user.family.id },
  })
  if (!existing) {
    return NextResponse.json({ error: "Conta fixa não encontrada" }, { status: 404 })
  }

  try {
    const body = await req.json()
    const parsed = updateSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message },
        { status: 400 }
      )
    }
    const data = parsed.data

    const updated = await db.recurringBill.update({
      where: { id },
      data: {
        ...(data.description && { description: data.description }),
        ...(data.expectedAmount !== undefined && { expectedAmount: data.expectedAmount }),
        ...(data.dueDay !== undefined && { dueDay: data.dueDay }),
        ...(data.categoryId !== undefined && { categoryId: data.categoryId || null }),
        ...(data.responsibleId !== undefined && { responsibleId: data.responsibleId || null }),
      },
      include: {
        category: true,
        responsible: { select: { id: true, name: true, avatarColor: true } },
      },
    })

    return NextResponse.json({ bill: updated })
  } catch (err: any) {
    console.error("Update recurring error:", err)
    return NextResponse.json({ error: "Erro ao atualizar conta fixa" }, { status: 500 })
  }
}

// DELETE /api/recurring/[id] — exclui uma conta fixa (não afeta lançamentos)
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 })

  const { id } = await params

  const existing = await db.recurringBill.findFirst({
    where: { id, familyId: user.family.id },
  })
  if (!existing) {
    return NextResponse.json({ error: "Conta fixa não encontrada" }, { status: 404 })
  }

  await db.recurringBill.delete({ where: { id } })

  return NextResponse.json({ ok: true })
}
