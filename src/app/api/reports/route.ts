import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { getSessionUser } from "@/lib/auth"

// GET /api/reports?type=summary|transactions&month=11&year=2026
export async function GET(req: NextRequest) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 })

  const url = new URL(req.url)
  const reportType = url.searchParams.get("type") || "summary"
  const now = new Date()
  const month = parseInt(url.searchParams.get("month") || String(now.getMonth() + 1), 10)
  const year = parseInt(url.searchParams.get("year") || String(now.getFullYear()), 10)

  const start = new Date(year, month - 1, 1)
  const end = new Date(year, month, 1)

  // Filtra por competenciaDate (se preenchido) OU transactionDate (se competenciaDate é null)
  // — mesmo critério usado no dashboard e na lista de lançamentos
  const transactions = await db.transaction.findMany({
    where: {
      familyId: user.family.id,
      OR: [
        { competenciaDate: { gte: start, lt: end } },
        { competenciaDate: null, transactionDate: { gte: start, lt: end } },
      ],
    },
    include: {
      category: true,
    },
    orderBy: { transactionDate: "desc" },
  })

  if (reportType === "summary") {
    // Resumo geral do mês
    const income = transactions.filter((t) => t.type === "INCOME")
    const expense = transactions.filter((t) => t.type === "EXPENSE")

    return NextResponse.json({
      reportType,
      month,
      year,
      totals: {
        income: income.reduce((s, t) => s + t.amount, 0),
        expense: expense.reduce((s, t) => s + t.amount, 0),
        card: expense.filter((t) => t.cardId).reduce((s, t) => s + t.amount, 0),
      },
      count: transactions.length,
    })
  }

  if (reportType === "transactions") {
    return NextResponse.json({
      reportType,
      month,
      year,
      transactions: transactions.map((t) => ({
        id: t.id,
        data: t.transactionDate,
        descricao: t.description,
        tipo: t.type === "INCOME" ? "Receita" : "Despesa",
        categoria: t.category?.name || "—",
        pagamento: t.paymentMethod || "—",
        valor: t.amount,
        status: t.status === "PAID" ? "Pago" : t.status === "OVERDUE" ? "Vencido" : "Pendente",
      })),
    })
  }

  return NextResponse.json({ error: "Tipo de relatório inválido" }, { status: 400 })
}
