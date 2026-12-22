"use client"

import { useEffect, useState, useCallback } from "react"
import { useAppStore } from "@/lib/store"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Download, FileSpreadsheet, TrendingDown, TrendingUp, CreditCard, Calendar, PieChart } from "lucide-react"
import { formatBRL, formatDateBR, monthName } from "@/lib/format"
import { EmptyState, LoadingState, SectionTitle } from "@/components/common/States"

export function ReportsView() {
  const { month, year } = useAppStore()
  const [reportType, setReportType] = useState("summary")
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/reports?type=${reportType}&month=${month}&year=${year}`)
      const d = await res.json()
      setData(d)
    } catch {
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [reportType, month, year])

  useEffect(() => { load() }, [load])

  function handleExport(format: "csv" | "excel") {
    window.open(`/api/export?format=${format}&month=${month}&year=${year}`, "_blank")
  }

  return (
    <div className="space-y-4">
      <SectionTitle
        title="Relatórios"
        subtitle={`${monthName(month)} de ${year}`}
        action={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => handleExport("csv")}>
              <Download className="h-4 w-4 mr-2" /> CSV
            </Button>
            <Button variant="outline" onClick={() => handleExport("excel")}>
              <FileSpreadsheet className="h-4 w-4 mr-2" /> Excel
            </Button>
          </div>
        }
      />

      <Tabs value={reportType} onValueChange={setReportType}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="summary">Resumo</TabsTrigger>
          <TabsTrigger value="transactions">Lançamentos</TabsTrigger>
        </TabsList>

        {/* RESUMO */}
        <TabsContent value="summary" className="mt-4 space-y-4">
          {loading ? <LoadingState /> : !data || !data.totals ? (
            <EmptyState icon={PieChart} title="Sem dados no período" />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard title="Receitas" value={formatBRL(data.totals.income)} icon={TrendingUp} color="emerald" />
              <StatCard title="Despesas" value={formatBRL(data.totals.expense)} icon={TrendingDown} color="red" />
              <StatCard title="Saldo" value={formatBRL(data.totals.income - data.totals.expense)} icon={Calendar} color="blue" />
              <StatCard title="No cartão" value={formatBRL(data.totals.card)} icon={CreditCard} color="indigo" />
            </div>
          )}
        </TabsContent>

        {/* LANÇAMENTOS */}
        <TabsContent value="transactions" className="mt-4">
          <Card>
            <CardContent className="p-0">
              {loading ? <LoadingState /> : !data || !data.transactions || data.transactions.length === 0 ? (
                <EmptyState icon={Calendar} title="Sem lançamentos no período" />
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Data</TableHead>
                        <TableHead>Descrição</TableHead>
                        <TableHead>Tipo</TableHead>
                        <TableHead>Categoria</TableHead>
                        <TableHead>Pagamento</TableHead>
                        <TableHead className="text-right">Valor</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.transactions.map((t: any) => (
                        <TableRow key={t.id}>
                          <TableCell className="text-sm whitespace-nowrap">{formatDateBR(t.data)}</TableCell>
                          <TableCell className="text-sm font-medium">{t.descricao}</TableCell>
                          <TableCell>
                            <span className={`text-xs px-2 py-0.5 rounded-full ${t.tipo === "Receita" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                              {t.tipo}
                            </span>
                          </TableCell>
                          <TableCell className="text-sm">{t.categoria}</TableCell>
                          <TableCell className="text-sm">{t.pagamento}</TableCell>
                          <TableCell className={`text-sm font-medium text-right ${t.tipo === "Receita" ? "text-emerald-600" : ""}`}>
                            {t.tipo === "Receita" ? "+" : "−"} {formatBRL(t.valor)}
                          </TableCell>
                          <TableCell className="text-sm">{t.status}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function StatCard({ title, value, icon: Icon, color }: { title: string; value: string; icon: any; color: string }) {
  const colors: Record<string, string> = {
    emerald: "bg-emerald-50 text-emerald-600",
    red: "bg-red-50 text-red-600",
    blue: "bg-blue-50 text-blue-600",
    amber: "bg-amber-50 text-amber-600",
    indigo: "bg-indigo-50 text-indigo-600",
    purple: "bg-purple-50 text-purple-600",
  }
  return (
    <Card className="card-hover">
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${colors[color]}`}>
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs text-muted-foreground truncate">{title}</div>
            <div className="text-lg font-bold truncate">{value}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
