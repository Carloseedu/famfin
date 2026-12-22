import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { getSessionUser } from "@/lib/auth"
import { z } from "zod"

// GET /api/recurring — lista as contas fixas cadastradas (apenas registro, sem vínculo com lançamentos)
export async function GET() {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 })

  const recurring = await db.recurringBill.findMany({
    where: { familyId: user.family.id, isActive: true },
    include: {
      category: true,
      responsible: { select: { id: true, name: true, avatarColor: true } },
    },
    orderBy: { dueDay: "asc" },
  })

  return NextResponse.json({ recurring })
}

const createSchema = z.object({
  description: z.string().min(1, "Descrição obrigatória"),
  expectedAmount: z.number().positive("Valor deve ser positivo"),
  dueDay: z.number().int().min(1).max(28),
  categoryId: z.string().optional().nullable(),
  responsibleId: z.string().optional().nullable(),
})

// POST /api/recurring — cadastra uma conta fixa (apenas para acompanhamento)
export async function POST(req: NextRequest) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 })

  try {
    const body = await req.json()
    const parsed = createSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message },
        { status: 400 }
      )
    }

    const data = parsed.data

    // Se não veio categoria, tenta usar a categoria padrão "Conta Fixa"
    let categoryId = data.categoryId || null
    if (!categoryId) {
      const contaFixaCategory = await db.category.findFirst({
        where: { familyId: user.family.id, name: "Conta Fixa", type: "EXPENSE" },
      })
      categoryId = contaFixaCategory?.id || null
    }

    const bill = await db.recurringBill.create({
      data: {
        description: data.description,
        expectedAmount: data.expectedAmount,
        dueDay: data.dueDay,
        frequency: "MONTHLY",
        startDate: new Date(),
        categoryId,
        responsibleId: data.responsibleId || null,
        familyId: user.family.id,
      },
      include: {
        category: true,
        responsible: { select: { id: true, name: true, avatarColor: true } },
      },
    })

    return NextResponse.json({ bill })
  } catch (err: any) {
    console.error("Create recurring error:", err)
    return NextResponse.json({ error: "Erro ao criar conta fixa" }, { status: 500 })
  }
}
