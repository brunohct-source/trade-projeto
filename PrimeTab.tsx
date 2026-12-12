import React, { useMemo, useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ShieldAlert, Target, Flame, Activity } from 'lucide-react';

interface PrimeTrade {
  id: string;
  date: string; // YYYY-MM-DD
  points: number;
  contracts: number;
}

interface Props {
  trades: PrimeTrade[];
  pointValue: number;
  initialCapital: number;
  monthlyGoal: number;
}

const brl = (v: number) =>
  `${v < 0 ? '-' : ''}R$ ${Math.abs(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const localISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const isBusinessDay = (d: Date) => d.getDay() !== 0 && d.getDay() !== 6;

const Card = ({ title, children }: { title?: string; children: React.ReactNode }) => (
  <div className="bg-white rounded-3xl p-6 shadow-md border border-slate-100">
    {title && <h3 className="font-bold text-slate-800 mb-4">{title}</h3>}
    {children}
  </div>
);

const Metric = ({ label, value, tone, hint }: { label: string; value: string; tone?: 'pos' | 'neg'; hint?: string }) => (
  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
    <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">{label}</p>
    <p className={`text-lg font-bold ${tone === 'pos' ? 'text-emerald-500' : tone === 'neg' ? 'text-rose-500' : 'text-slate-700'}`}>{value}</p>
    {hint && <p className="text-[10px] text-slate-400 mt-1">{hint}</p>}
  </div>
);

const Bar = ({ pct, color }: { pct: number; color: string }) => (
  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
    <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
  </div>
);

export default function PrimeTab({ trades, pointValue, initialCapital, monthlyGoal }: Props) {
  const [risk, setRisk] = useState<{ dailyLoss: number; dailyGoal: number }>(() => {
    try {
      const saved = localStorage.getItem('prime_risk');
      if (saved) return JSON.parse(saved);
    } catch {}
    return { dailyLoss: 50, dailyGoal: 100 };
  });

  useEffect(() => {
    localStorage.setItem('prime_risk', JSON.stringify(risk));
  }, [risk]);

  const m = useMemo(() => {
    const sorted = [...trades].sort((a, b) => a.date.localeCompare(b.date));
    const pnl = sorted.map(t => t.points * (t.contracts || 1) * pointValue);
    const wins = pnl.filter(p => p > 0);
    const losses = pnl.filter(p => p < 0);
    const grossWin = wins.reduce((a, b) => a + b, 0);
    const grossLoss = Math.abs(losses.reduce((a, b) => a + b, 0));
    const avgWin = wins.length ? grossWin / wins.length : 0;
    const avgLoss = losses.length ? grossLoss / losses.length : 0;
    const total = pnl.reduce((a, b) => a + b, 0);

    // Curva de capital, drawdown e sequências
    let equity = initialCapital, peak = initialCapital, maxDD = 0;
    let streak = 0, bestWin = 0, worstLoss = 0;
    pnl.forEach(p => {
      equity += p;
      peak = Math.max(peak, equity);
      maxDD = Math.max(maxDD, peak - equity);
      if (p > 0) streak = streak > 0 ? streak + 1 : 1;
      else if (p < 0) streak = streak < 0 ? streak - 1 : -1;
      else streak = 0;
      bestWin = Math.max(bestWin, streak);
      worstLoss = Math.min(worstLoss, streak);
    });

    // Resultado por dia e por dia da semana
    const byDay: Record<string, number> = {};
    sorted.forEach((t, i) => { byDay[t.date] = (byDay[t.date] || 0) + pnl[i]; });
    const days = Object.entries(byDay);
    const best = days.length ? days.reduce((a, b) => (b[1] > a[1] ? b : a)) : null;
    const worst = days.length ? days.reduce((a, b) => (b[1] < a[1] ? b : a)) : null;
    const weekday = [1, 2, 3, 4, 5].map(wd => {
      const sum = days
        .filter(([d]) => new Date(`${d}T12:00:00`).getDay() === wd)
        .reduce((a, [, v]) => a + v, 0);
      return { label: ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'][wd - 1], sum };
    });

    // Hoje e projeção do mês
    const now = new Date();
    const today = localISO(now);
    const todayPnl = byDay[today] || 0;
    const monthKey = today.slice(0, 7);
    const monthPnl = days.filter(([d]) => d.startsWith(monthKey)).reduce((a, [, v]) => a + v, 0);
    const last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    let elapsed = 0, remaining = 0;
    for (let d = 1; d <= last; d++) {
      const dt = new Date(now.getFullYear(), now.getMonth(), d);
      if (!isBusinessDay(dt)) continue;
      if (d < now.getDate()) elapsed++; else remaining++; // hoje conta como dia restante
    }
    const pace = elapsed > 0 ? monthPnl / elapsed : 0;
    const projection = monthPnl + pace * remaining;
    const needPerDay = remaining > 0 ? Math.max(0, monthlyGoal - monthPnl) / remaining : 0;

    return {
      count: sorted.length, total, avgWin, avgLoss, maxDD,
      curDD: peak - equity,
      winRate: sorted.length ? (wins.length / sorted.length) * 100 : 0,
      payoff: avgLoss > 0 ? avgWin / avgLoss : 0,
      profitFactor: grossLoss > 0 ? grossWin / grossLoss : grossWin > 0 ? Infinity : 0,
      expectancy: sorted.length ? total / sorted.length : 0,
      bestWin, worstLoss: Math.abs(worstLoss), best, worst, weekday,
      todayPnl, monthPnl, remaining, projection, needPerDay,
    };
  }, [trades, pointValue, initialCapital, monthlyGoal]);

  const lossUsed = m.todayPnl < 0 ? (Math.abs(m.todayPnl) / risk.dailyLoss) * 100 : 0;
  const goalDone = m.todayPnl > 0 ? (m.todayPnl / risk.dailyGoal) * 100 : 0;
  const stop = risk.dailyLoss > 0 && -m.todayPnl >= risk.dailyLoss;
  const hit = risk.dailyGoal > 0 && m.todayPnl >= risk.dailyGoal;
  const maxWeekday = Math.max(1, ...m.weekday.map(w => Math.abs(w.sum)));

  if (m.count === 0) {
    return (
      <Card>
        <p className="text-sm text-slate-500 text-center">Registre seus primeiros trades para ver as métricas Prime.</p>
      </Card>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Risco do dia */}
      <Card title="Risco do dia">
        <div className={`flex items-center gap-3 rounded-2xl p-4 mb-4 ${stop ? 'bg-rose-50 text-rose-700' : hit ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-50 text-slate-600'}`}>
          {stop ? <ShieldAlert size={22} /> : <Target size={22} />}
          <p className="text-sm font-semibold">
            {stop ? 'Limite de perda atingido. Encerre as operações por hoje.' : hit ? 'Meta do dia batida. Proteja o resultado.' : `Resultado de hoje: ${brl(m.todayPnl)}`}
          </p>
        </div>
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-xs mb-1"><span className="text-slate-500">Perda usada</span><span className="font-bold text-slate-700">{lossUsed.toFixed(0)}% de {brl(risk.dailyLoss)}</span></div>
            <Bar pct={lossUsed} color={lossUsed >= 100 ? 'bg-rose-500' : lossUsed >= 70 ? 'bg-amber-400' : 'bg-slate-400'} />
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1"><span className="text-slate-500">Meta do dia</span><span className="font-bold text-slate-700">{goalDone.toFixed(0)}% de {brl(risk.dailyGoal)}</span></div>
            <Bar pct={goalDone} color="bg-emerald-500" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 mt-5">
          {([['dailyLoss', 'Limite de perda (R$)'], ['dailyGoal', 'Meta do dia (R$)']] as const).map(([key, label]) => (
            <label key={key} className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {label}
              <input
                type="number" min={0} inputMode="decimal" value={risk[key]}
                onChange={e => setRisk({ ...risk, [key]: Math.max(0, Number(e.target.value) || 0) })}
                className="mt-1 w-full bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 normal-case tracking-normal"
              />
            </label>
          ))}
        </div>
      </Card>

      {/* Meta do mês */}
      <Card title="Meta do mês">
        <div className="grid grid-cols-2 gap-3">
          <Metric label="Acumulado no mês" value={brl(m.monthPnl)} tone={m.monthPnl >= 0 ? 'pos' : 'neg'} />
          <Metric label="Projeção no ritmo atual" value={brl(m.projection)} tone={m.projection >= monthlyGoal ? 'pos' : undefined} hint={`Meta: ${brl(monthlyGoal)}`} />
          <Metric label="Dias úteis restantes" value={String(m.remaining)} hint="Contando hoje" />
          <Metric label="Necessário por dia" value={brl(m.needPerDay)} hint="Para fechar a meta" />
        </div>
      </Card>

      {/* Métricas */}
      <Card title="Métricas de desempenho">
        <div className="grid grid-cols-2 gap-3">
          <Metric label="Taxa de acerto" value={`${m.winRate.toFixed(1)}%`} hint="Trades com lucro" />
          <Metric label="Fator de lucro" value={m.profitFactor === Infinity ? '∞' : m.profitFactor.toFixed(2)} tone={m.profitFactor >= 1 ? 'pos' : 'neg'} hint="Ganho bruto ÷ perda bruta" />
          <Metric label="Payoff" value={m.payoff.toFixed(2)} hint="Ganho médio ÷ perda média" />
          <Metric label="Esperança por trade" value={brl(m.expectancy)} tone={m.expectancy >= 0 ? 'pos' : 'neg'} />
          <Metric label="Ganho médio" value={brl(m.avgWin)} tone="pos" />
          <Metric label="Perda média" value={brl(-m.avgLoss)} tone="neg" />
          <Metric label="Drawdown máximo" value={brl(-m.maxDD)} tone="neg" />
          <Metric label="Drawdown atual" value={brl(-m.curDD)} tone={m.curDD > 0 ? 'neg' : 'pos'} />
        </div>
      </Card>

      {/* Sequências e extremos */}
      <Card title="Sequências e extremos">
        <div className="grid grid-cols-2 gap-3">
          <Metric label="Maior sequência de ganhos" value={`${m.bestWin} trades`} />
          <Metric label="Maior sequência de perdas" value={`${m.worstLoss} trades`} />
          <Metric label="Melhor dia" value={m.best ? brl(m.best[1]) : '-'} tone="pos" hint={m.best?.[0].split('-').reverse().join('/')} />
          <Metric label="Pior dia" value={m.worst ? brl(m.worst[1]) : '-'} tone="neg" hint={m.worst?.[0].split('-').reverse().join('/')} />
        </div>
      </Card>

      {/* Dia da semana */}
      <Card title="Resultado por dia da semana">
        <div className="space-y-3">
          {m.weekday.map(w => (
            <div key={w.label} className="flex items-center gap-3 text-xs">
              <span className="w-8 font-bold text-slate-500">{w.label}</span>
              <div className="flex-1"><Bar pct={(Math.abs(w.sum) / maxWeekday) * 100} color={w.sum >= 0 ? 'bg-emerald-500' : 'bg-rose-500'} /></div>
              <span className={`w-24 text-right font-bold ${w.sum >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{brl(w.sum)}</span>
            </div>
          ))}
        </div>
        <p className="text-[10px] text-slate-400 mt-4 flex items-center gap-1"><Activity size={12} /><Flame size={12} />Amostras pequenas enganam: use como pista, não como regra.</p>
      </Card>
    </motion.div>
  );
}
