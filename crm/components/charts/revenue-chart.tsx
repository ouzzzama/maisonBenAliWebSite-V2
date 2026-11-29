"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCompactMAD, formatMAD } from "@/lib/utils";

type MonthRow = { month: string; bookings: number; rentals: number; projects: number; total: number };

export type RevenueSeries = { key: string; name: string; color: string };

const SERIES: RevenueSeries[] = [
  { key: "bookings", name: "Réservations", color: "#ef453b" },
  { key: "rentals", name: "Benali Cars", color: "#122b43" },
  { key: "projects", name: "Projets", color: "#15483d" },
];

export function RevenueChart({
  data,
  series = SERIES,
}: {
  data: MonthRow[] | Record<string, string | number>[];
  series?: RevenueSeries[];
}) {
  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <defs>
            {series.map((item) => (
              <linearGradient key={item.key} id={`fill-${item.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={item.color} stopOpacity={0.28} />
                <stop offset="100%" stopColor={item.color} stopOpacity={0.02} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid stroke="#122b43" strokeOpacity={0.07} vertical={false} />
          <XAxis
            dataKey="month"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "#6b7c8c" }}
            dy={6}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 10, fill: "#6b7c8c" }}
            tickFormatter={(value: number) => formatCompactMAD(value).replace(" MAD", "")}
            width={54}
          />
          <Tooltip
            contentStyle={{
              borderRadius: 14,
              border: "1px solid rgba(18,43,67,0.08)",
              fontSize: 12,
              boxShadow: "0 12px 28px rgba(18,43,67,0.12)",
            }}
            formatter={(value, name) => [formatMAD(Number(value)), String(name)]}
          />
          {series.map((item) => (
            <Area
              key={item.key}
              type="monotone"
              dataKey={item.key}
              name={item.name}
              stroke={item.color}
              strokeWidth={2}
              fill={`url(#fill-${item.key})`}
              stackId="1"
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
