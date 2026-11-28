'use client'

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatCompact, formatIDR } from '@/lib/utils'

const AXIS = { fontSize: 11, fill: 'currentColor' } as const

const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: '1px solid rgba(128,128,128,0.3)',
  fontSize: 12,
  background: 'rgba(255,255,255,0.96)',
  color: '#171A17',
} as const

export function MonthlyTrend({ data }: { data: { name: string; income: number; expense: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(128,128,128,0.25)" />
        <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={false} />
        <YAxis
          tick={AXIS}
          tickLine={false}
          axisLine={false}
          width={44}
          tickFormatter={(v: number) => formatCompact(v)}
        />
        <Tooltip
          formatter={(value: number, name: string) => [formatIDR(value), name === 'income' ? 'Masuk' : 'Keluar']}
          contentStyle={TOOLTIP_STYLE}
        />
        <Legend formatter={(v: string) => (v === 'income' ? 'Masuk' : 'Keluar')} />
        <Bar dataKey="income" fill="#25A56A" radius={[6, 6, 0, 0]} />
        <Bar dataKey="expense" fill="#EF5350" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function CategoryDonut({
  data,
  total,
}: {
  data: { name: string; value: number; color: string }[]
  total: number
}) {
  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius="62%"
            outerRadius="85%"
            paddingAngle={2}
            strokeWidth={0}
          >
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: number, name: string) => [
              `${formatIDR(value)} (${total ? Math.round((value / total) * 100) : 0}%)`,
              name,
            ]}
            contentStyle={TOOLTIP_STYLE}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-[11px] text-muted-foreground">Total</p>
        <p className="font-display text-sm font-bold">{formatIDR(total)}</p>
      </div>
    </div>
  )
}

export function DailyLine({ data }: { data: { name: string; amount: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(128,128,128,0.25)" />
        <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={false} interval="preserveStartEnd" />
        <YAxis
          tick={AXIS}
          tickLine={false}
          axisLine={false}
          width={44}
          tickFormatter={(v: number) => formatCompact(v)}
        />
        <Tooltip
          formatter={(value: number) => [formatIDR(value), 'Pengeluaran']}
          labelFormatter={(l: string) => `Tanggal ${l}`}
          contentStyle={TOOLTIP_STYLE}
        />
        <Line type="monotone" dataKey="amount" stroke="#EF5350" strokeWidth={2.5} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function WalletBars({ data }: { data: { name: string; value: number; color: string }[] }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(160, data.length * 44)}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, left: 0, bottom: 4 }}>
        <XAxis type="number" hide tickFormatter={(v: number) => formatCompact(v)} />
        <YAxis type="category" dataKey="name" tick={AXIS} tickLine={false} axisLine={false} width={90} />
        <Tooltip
          formatter={(value: number) => [formatIDR(value), 'Saldo']}
          contentStyle={TOOLTIP_STYLE}
        />
        <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={18}>
          {data.map((d) => (
            <Cell key={d.name} fill={d.color} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
