import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CashFlowPoint, SpendingBreakdownItem } from '../../types/dashboard';
import { formatCurrency } from '../../utils/formatters';

export function CashFlowChart({
  data,
  currency,
}: {
  data: CashFlowPoint[];
  currency: string;
}) {
  return (
    <div style={{ width: '100%', height: 270 }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -8, bottom: 0 }}>
          <defs>
            <linearGradient id="nbIncomeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#102B52" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#102B52" stopOpacity={0.01} />
            </linearGradient>
            <linearGradient id="nbExpenseFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#C9A24B" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#C9A24B" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#E6ECF2" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: '#5D6F86', fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis
            tick={{ fill: '#5D6F86', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) =>
              new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency,
                notation: 'compact',
                maximumFractionDigits: 0,
              }).format(v)
            }
          />
          <Tooltip
            formatter={(value: number | string) => formatCurrency(value, currency)}
            contentStyle={{
              backgroundColor: '#FFFFFF',
              borderColor: '#DCE3EC',
              borderRadius: 10,
              boxShadow: '0 8px 24px rgba(16,43,82,0.08)',
              fontSize: 13,
            }}
          />
          <Area
            type="monotone"
            dataKey="income"
            name="Income"
            stroke="#102B52"
            strokeWidth={2.5}
            fill="url(#nbIncomeFill)"
          />
          <Area
            type="monotone"
            dataKey="expenses"
            name="Expenses"
            stroke="#C9A24B"
            strokeWidth={2.5}
            fill="url(#nbExpenseFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SpendingBreakdownChart({
  data,
  currency,
}: {
  data: SpendingBreakdownItem[];
  currency: string;
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <div>
      <div style={{ width: '100%', height: 210 }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={58}
              outerRadius={84}
              paddingAngle={2}
              strokeWidth={0}
            >
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: number | string) => formatCurrency(value, currency)}
              contentStyle={{
                backgroundColor: '#FFFFFF',
                borderColor: '#DCE3EC',
                borderRadius: 10,
                fontSize: 13,
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="d-flex flex-column gap-2 mt-2">
        {data.map((slice) => {
          const pct = total > 0 ? Math.round((slice.value / total) * 100) : 0;
          return (
            <div key={slice.name} className="d-flex align-items-center justify-content-between small">
              <div className="d-flex align-items-center gap-2">
                <span
                  aria-hidden="true"
                  style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: slice.color, display: 'inline-block' }}
                />
                <span className="text-muted">{slice.name}</span>
              </div>
              <div className="fw-semibold tabular-nums">
                {formatCurrency(slice.value, currency)}{' '}
                <span className="text-muted fw-normal">({pct}%)</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
