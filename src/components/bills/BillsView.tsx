"use client"

import { useEffect, useState, useCallback } from "react"
import { useAppStore } from "@/lib/store"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Receipt, Plus, Pencil, Trash2, CalendarClock, TrendingUp } from "lucide-react"
import { formatBRL } from "@/lib/format"
import { EmptyState, LoadingState, SectionTitle } from "@/components/common/States"
import { toast } from "sonner"

interface Category { id: string; name: string; color: string; type: string }
interface Member { id: string; name: string; avatarColor: string }
interface RecurringBill {
  id: string
  description: string
  expectedAmount: number
  dueDay: number
  frequency: string
  isActive: boolean
  categoryId: string | null
  responsibleId: string | null
  category?: Category | null
  responsible?: Member | null
}

export function BillsView() {
  const { month, year } = useAppStore()
  const [bills, setBills] = useState<RecurringBill[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<RecurringBill | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [recRes, catRes, memRes] = await Promise.all([
        fetch("/api/recurring"),
        fetch("/api/categories"),
        fetch("/api/members"),
      ])
      const recData = await recRes.json()
      const catData = await catRes.json()
      const memData = await memRes.json()
      setBills(recData.recurring || [])
      setCategories((catData.categories || []).filter((c: Category) => c.type === "EXPENSE"))
      setMembers(memData.members || [])
    } catch {
      toast.error("Erro ao carregar contas fixas")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  async function handleSave(values: any) {
    setSaving(true)
    try {
      const url = editing ? `/api/recurring/${editing.id}` : "/api/recurring"
      const method = editing ? "PATCH" : "POST"
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        toast.error(data?.error || "Erro ao salvar")
        return
      }
      toast.success(editing ? "Conta fixa atualizada!" : "Conta fixa cadastrada!")
      setDialogOpen(false)
      setEditing(null)
      load()
    } catch {
      toast.error("Erro de conexão")
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!deleteId) return
    try {
      const res = await fetch(`/api/recurring/${deleteId}`, { method: "DELETE" })
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        toast.error(data?.error || "Erro ao excluir")
        return
      }
      toast.success("Conta fixa excluída")
      setDeleteId(null)
      load()
    } catch {
      toast.error("Erro de conexão")
    }
  }

  // Resumos
  const totalFixed = bills.reduce((s, b) => s + b.expectedAmount, 0)
  const averageFixed = bills.length > 0 ? totalFixed / bills.length : 0

  return (
    <div className="space-y-4">
      <SectionTitle
        title="Contas fixas"
        subtitle="Registro dos seus gastos mensais fixos para acompanhamento"
        action={
          <Button onClick={() => { setEditing(null); setDialogOpen(true) }}>
            <Plus className="h-4 w-4 mr-2" /> Nova conta fixa
          </Button>
        }
      />

      {/* Cards de resumo */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="card-hover">
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">Total de contas fixas (mensal)</div>
            <div className="text-xl font-bold text-blue-600">{formatBRL(totalFixed)}</div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">Quantidade de contas</div>
            <div className="text-xl font-bold text-emerald-600">{bills.length}</div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">Média por conta</div>
            <div className="text-xl font-bold text-amber-600">{formatBRL(averageFixed)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Lista de contas fixas */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <LoadingState />
          ) : bills.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title="Nenhuma conta fixa cadastrada"
              description="Cadastre seus gastos mensais fixos (aluguel, internet, escola, financiamento etc.) para acompanhar o total."
              action={
                <Button onClick={() => { setEditing(null); setDialogOpen(true) }}>
                  <Plus className="h-4 w-4 mr-2" /> Cadastrar primeira conta
                </Button>
              }
              className="py-8"
            />
          ) : (
            <div className="divide-y divide-border">
              {bills.map((b) => (
                <div key={b.id} className="flex items-center gap-3 p-4">
                  <div
                    className="h-10 w-10 rounded-full flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${b.category?.color || "#475569"}22` }}
                  >
                    <Receipt className="h-4 w-4" style={{ color: b.category?.color || "#475569" }} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium truncate">{b.description}</div>
                    <div className="text-xs text-muted-foreground flex items-center gap-1.5 flex-wrap mt-0.5">
                      <span className="flex items-center gap-1">
                        <CalendarClock className="h-3 w-3" />
                        Vence todo dia {b.dueDay}
                      </span>
                      <span>·</span>
                      <span style={{ color: b.category?.color }}>{b.category?.name || "Conta Fixa"}</span>
                      {b.responsible && (
                        <>
                          <span>·</span>
                          <span>{b.responsible.name}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-semibold">{formatBRL(b.expectedAmount)}</div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => { setEditing(b); setDialogOpen(true) }}
                      title="Editar"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                      onClick={() => setDeleteId(b.id)}
                      title="Excluir"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Formulário */}
      <RecurringForm
        open={dialogOpen}
        onOpenChange={(v) => { setDialogOpen(v); if (!v) setEditing(null) }}
        editing={editing}
        categories={categories}
        members={members}
        onSave={handleSave}
        saving={saving}
      />

      <AlertDialog open={!!deleteId} onOpenChange={(v) => !v && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir conta fixa?</AlertDialogTitle>
            <AlertDialogDescription>
              A conta fixa será removida do seu acompanhamento. Os lançamentos já registrados
              no módulo de Lançamentos NÃO serão afetados.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700 text-white">
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function RecurringForm({
  open,
  onOpenChange,
  editing,
  categories,
  members,
  onSave,
  saving,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  editing: RecurringBill | null
  categories: Category[]
  members: Member[]
  onSave: (v: any) => void
  saving: boolean
}) {
  const [description, setDescription] = useState("")
  const [expectedAmount, setExpectedAmount] = useState("")
  const [dueDay, setDueDay] = useState("10")
  const [categoryId, setCategoryId] = useState("")
  const [responsibleId, setResponsibleId] = useState("")

  // Encontra a categoria padrão "Conta Fixa" para pré-selecionar
  const contaFixaCategory = categories.find((c) => c.name === "Conta Fixa")

  useEffect(() => {
    if (editing) {
      setDescription(editing.description)
      setExpectedAmount(String(editing.expectedAmount))
      setDueDay(String(editing.dueDay))
      setCategoryId(editing.categoryId || "")
      setResponsibleId(editing.responsibleId || "")
    } else {
      setDescription("")
      setExpectedAmount("")
      setDueDay("10")
      setCategoryId(contaFixaCategory?.id || "")
      setResponsibleId("")
    }
  }, [editing, open, contaFixaCategory])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const amt = parseFloat(expectedAmount.replace(",", "."))
    if (!description.trim() || isNaN(amt) || amt <= 0) {
      toast.error("Preencha descrição e valor")
      return
    }
    onSave({
      description: description.trim(),
      expectedAmount: amt,
      dueDay: parseInt(dueDay, 10),
      categoryId: categoryId || null,
      responsibleId: responsibleId || null,
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? "Editar conta fixa" : "Nova conta fixa"}</DialogTitle>
          <DialogDescription>
            Registre um gasto mensal fixo para acompanhamento. Isso não cria lançamentos.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="desc">Descrição *</Label>
            <Input
              id="desc"
              placeholder="Ex: Aluguel, Internet, Escola..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="amt">Valor mensal (R$) *</Label>
              <Input
                id="amt"
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={expectedAmount}
                onChange={(e) => setExpectedAmount(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dueDay">Dia do vencimento *</Label>
              <Input
                id="dueDay"
                type="number"
                min={1}
                max={28}
                value={dueDay}
                onChange={(e) => setDueDay(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Categoria</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Responsável</Label>
              <Select value={responsibleId} onValueChange={setResponsibleId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  {members.map((m) => (
                    <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Salvando..." : editing ? "Salvar alterações" : "Cadastrar conta fixa"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
