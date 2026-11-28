'use client'

import { useCallback, useEffect, useState } from 'react'
import { TX_SELECT } from '@/lib/api'
import { createClient } from '@/lib/supabase/client'
import type {
  BillReminder,
  Budget,
  Category,
  Profile,
  RecurringTransaction,
  SavingsGoal,
  TxJoined,
  Wallet,
} from '@/lib/types'
import { monthRange } from '@/lib/utils'

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const refetch = useCallback(async () => {
    setLoading(true)
    try {
      const sb = createClient()
      const { data } = await sb.from('profiles').select('*').maybeSingle()
      setProfile((data ?? null) as Profile | null)
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => {
    refetch()
  }, [refetch])
  return { profile, loading, refetch }
}

export function useWallets() {
  const [wallets, setWallets] = useState<Wallet[]>([])
  const [balances, setBalances] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const refetch = useCallback(async () => {
    setLoading(true)
    try {
      const sb = createClient()
      const [wRes, bRes] = await Promise.all([
        sb.from('wallets').select('*').order('position').order('created_at'),
        sb.from('wallet_balances').select('*'),
      ])
      if (!wRes.error) setWallets((wRes.data ?? []) as Wallet[])
      const map: Record<string, number> = {}
      if (!bRes.error) {
        for (const row of (bRes.data ?? []) as Array<{ wallet_id: string; balance: number }>) {
          map[row.wallet_id] = Number(row.balance)
        }
      }
      setBalances(map)
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => {
    refetch()
  }, [refetch])
  return { wallets, balances, loading, refetch }
}

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const refetch = useCallback(async () => {
    setLoading(true)
    try {
      const sb = createClient()
      const { data } = await sb.from('categories').select('*').order('kind').order('position')
      setCategories((data ?? []) as Category[])
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => {
    refetch()
  }, [refetch])
  return { categories, loading, refetch }
}

export function useTransactions(month: string) {
  const [transactions, setTransactions] = useState<TxJoined[]>([])
  const [loading, setLoading] = useState(true)
  const refetch = useCallback(async () => {
    setLoading(true)
    try {
      const { from, to } = monthRange(month)
      const sb = createClient()
      const { data } = await sb
        .from('transactions')
        .select(TX_SELECT)
        .gte('date', from)
        .lte('date', to)
        .order('date', { ascending: false })
        .order('created_at', { ascending: false })
      setTransactions((data ?? []) as TxJoined[])
    } finally {
      setLoading(false)
    }
  }, [month])
  useEffect(() => {
    refetch()
  }, [refetch])
  return { transactions, loading, refetch }
}

export function useTransactionsRange(from: string, to: string) {
  const [transactions, setTransactions] = useState<TxJoined[]>([])
  const [loading, setLoading] = useState(true)
  const refetch = useCallback(async () => {
    setLoading(true)
    try {
      const sb = createClient()
      const { data } = await sb
        .from('transactions')
        .select(TX_SELECT)
        .gte('date', from)
        .lte('date', to)
        .order('date', { ascending: false })
        .order('created_at', { ascending: false })
      setTransactions((data ?? []) as TxJoined[])
    } finally {
      setLoading(false)
    }
  }, [from, to])
  useEffect(() => {
    refetch()
  }, [refetch])
  return { transactions, loading, refetch }
}

export function useBudgets() {
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [loading, setLoading] = useState(true)
  const refetch = useCallback(async () => {
    setLoading(true)
    try {
      const sb = createClient()
      const { data } = await sb.from('budgets').select('*').order('created_at', { ascending: false })
      setBudgets((data ?? []) as Budget[])
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => {
    refetch()
  }, [refetch])
  return { budgets, loading, refetch }
}

export function useBills() {
  const [bills, setBills] = useState<BillReminder[]>([])
  const [loading, setLoading] = useState(true)
  const refetch = useCallback(async () => {
    setLoading(true)
    try {
      const sb = createClient()
      const { data } = await sb.from('bill_reminders').select('*').order('due_date')
      setBills((data ?? []) as BillReminder[])
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => {
    refetch()
  }, [refetch])
  return { bills, loading, refetch }
}

export interface GoalWithProgress extends SavingsGoal {
  contributed: number
}

export function useGoals() {
  const [goals, setGoals] = useState<GoalWithProgress[]>([])
  const [loading, setLoading] = useState(true)
  const refetch = useCallback(async () => {
    setLoading(true)
    try {
      const sb = createClient()
      const [gRes, cRes] = await Promise.all([
        sb.from('savings_goals').select('*').order('created_at', { ascending: false }),
        sb.from('savings_goal_contributions').select('goal_id,amount'),
      ])
      const sum: Record<string, number> = {}
      if (!cRes.error) {
        for (const row of (cRes.data ?? []) as Array<{ goal_id: string; amount: number }>) {
          sum[row.goal_id] = (sum[row.goal_id] ?? 0) + Number(row.amount)
        }
      }
      if (!gRes.error) {
        setGoals(((gRes.data ?? []) as SavingsGoal[]).map((g) => ({ ...g, contributed: sum[g.id] ?? 0 })))
      }
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => {
    refetch()
  }, [refetch])
  return { goals, loading, refetch }
}

export function useRecurring() {
  const [recurring, setRecurring] = useState<RecurringTransaction[]>([])
  const [loading, setLoading] = useState(true)
  const refetch = useCallback(async () => {
    setLoading(true)
    try {
      const sb = createClient()
      const { data } = await sb.from('recurring_transactions').select('*').order('next_due_date')
      setRecurring((data ?? []) as RecurringTransaction[])
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => {
    refetch()
  }, [refetch])
  return { recurring, loading, refetch }
}
