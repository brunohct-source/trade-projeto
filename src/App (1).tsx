import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  Plus, 
  Settings, 
  Calendar, 
  BarChart2, 
  Wallet, 
  User,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Image as ImageIcon,
  Link as LinkIcon,
  Search,
  ArrowUpRight,
  ArrowDownRight,
  Filter,
  Trash2,
  Lock,
  Unlock,
  LogOut,
  ShieldCheck,
  Palette,
  Download,
  Share2,
  Copy,
  Check,
  Cloud,
  CloudOff,
  RefreshCw,
  Eye,
  EyeOff,
  Gauge
} from 'lucide-react';
import PrimeTab from './PrimeTab';
import { motion, AnimatePresence } from 'motion/react';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell
} from 'recharts';

// Types
interface Trade {
  id: string;
  date: string;
  points: number;
  contracts: number;
  status: 'win' | 'loss' | 'neutral';
  notes?: string;
  imageUrl?: string;
}

interface Stats {
  initialCapital: number;
  currentCapital: number;
  monthlyGoal: number;
  currentPoints: number;
  winRate: number;
  lossRate: number;
  neutralRate: number;
  username: string;
}

const PerformanceButton = ({ winRate, lossRate }: { winRate: number, lossRate: number }) => {
  const isLossLeading = lossRate > winRate;
  
  // Fixed proportions as requested: 100% outer, 50% inner
  const outerScale = 1.0;
  const innerScale = 0.5;

  const blueColor = "bg-[#003366]"; // Darker navy blue
  const blueBorder = "border-[#001a33]";
  const redColor = "bg-[#e60000]"; // More vibrant red
  const redBorder = "border-[#b30000]";

  return (
    <div className="flex flex-col items-center justify-center p-4">
      <div className="relative w-32 h-32 flex items-center justify-center">
        {/* Outer Circle (Dominant Performance) */}
        <motion.div
          animate={{ 
            backgroundColor: isLossLeading ? "#e60000" : "#003366",
            borderColor: isLossLeading ? "#b30000" : "#001a33"
          }}
          transition={{ duration: 0.5 }}
          className="absolute w-full h-full rounded-full shadow-[0_10px_20px_rgba(0,0,0,0.3),inset_0_4px_8px_rgba(0,0,0,0.3)] border-[6px] flex items-center justify-center"
        >
          {/* Inner Circle (Minority Performance) */}
          <motion.div
            animate={{ 
              scale: innerScale,
              backgroundColor: isLossLeading ? "#003366" : "#e60000",
              borderColor: isLossLeading ? "#001a33" : "#b30000"
            }}
            transition={{ duration: 0.5 }}
            className="w-full h-full rounded-full shadow-[0_6px_12px_rgba(0,0,0,0.4),inset_0_2px_4px_rgba(255,255,255,0.2)] border-[6px]"
          />
        </motion.div>
      </div>
      <div className="mt-6 flex gap-6 text-[10px] font-bold uppercase tracking-widest">
        <div className="flex items-center gap-2">
          <div className={`w-3 h-3 rounded-full ${blueColor} shadow-sm`}></div>
          <span className="text-slate-600">Wins: {winRate.toFixed(0)}%</span>
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-3 h-3 rounded-full ${redColor} shadow-sm`}></div>
          <span className="text-slate-600">Losses: {lossRate.toFixed(0)}%</span>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [trades, setTrades] = useState<Trade[]>(() => {
    const saved = localStorage.getItem('trading_trades');
    if (saved) return JSON.parse(saved);
    return [
      { id: '1', date: '2025-11-22', points: 85, contracts: 1, status: 'win', notes: 'Bateu meta no primeiro trade.' },
      { id: '2', date: '2025-11-21', points: 10, contracts: 1, status: 'neutral', notes: 'Dia lateral.' },
      { id: '3', date: '2025-11-20', points: -25, contracts: 1, status: 'loss', notes: 'Stop loss atingido.' },
      { id: '4', date: '2025-11-19', points: 105, contracts: 1, status: 'win', notes: 'Tendência forte de alta.' },
    ];
  });

  const [stats, setStats] = useState<Stats>(() => {
    const saved = localStorage.getItem('trading_stats');
    if (saved) return JSON.parse(saved);
    return {
      initialCapital: 500,
      currentCapital: 1250,
      monthlyGoal: 1000,
      currentPoints: 320,
      winRate: 0,
      lossRate: 0,
      neutralRate: 0,
      username: 'Trader'
    };
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTrade, setEditingTrade] = useState<Trade | null>(null);
  const [activeTab, setActiveTab] = useState('tracker');
  const [searchTerm, setSearchTerm] = useState('');
  const [reportView, setReportView] = useState<'diario' | 'semanal' | 'mensal' | 'anual'>('diario');
  const [isFullHistoryMode, setIsFullHistoryMode] = useState(false);
  const [displayLimit, setDisplayLimit] = useState(5);
  const [theme, setTheme] = useState<'atual' | 'cinza' | 'rosa'>(() => {
    return (localStorage.getItem('trading_theme') as any) || 'atual';
  });
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallButton, setShowInstallButton] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showSettingsPassword, setShowSettingsPassword] = useState(false);
  const [motivationalPhrase, setMotivationalPhrase] = useState<string | null>(null);
  const [phraseIndex, setPhraseIndex] = useState(0);

  const motivationalPhrases = [
    "Foco é força.",
    "Calma gera lucros.",
    "Menos é mais.",
    "Paciência paga.",
    "Proteja o capital.",
    "Espere o momento.",
    "Siga o plano.",
    "Corte perdas cedo.",
    "Ganhos consistentes.",
    "Emoção fora.",
    "Clareza antes da ação.",
    "Risco controlado.",
    "Confie no processo.",
    "Não force trades.",
    "Respeite o stop.",
    "Lucro é consequência.",
    "Mente fria.",
    "Disciplina vence.",
    "Não se vingue do mercado.",
    "Preserve energia.",
    "Analise, depois aja.",
    "Menos cliques, mais acertos.",
    "Não corra atrás.",
    "Espere a confirmação.",
    "Proteja-se sempre.",
    "Ganhar devagar é ganhar.",
    "Não opere cansado.",
    "Respire antes de clicar.",
    "Mercado sempre estará lá.",
    "Evite excesso.",
    "Seja seletivo.",
    "Não se apaixone por ativos.",
    "Aceite perdas.",
    "Lucro pequeno também conta.",
    "Não opere por tédio.",
    "Mantenha o foco.",
    "Corte rápido, deixe correr.",
    "Não adivinhe, confirme.",
    "Siga sinais, não palpites.",
    "Menos emoção, mais razão.",
    "Proteja ganhos.",
    "Não aumente risco sem motivo.",
    "Espere o padrão certo.",
    "Não opere no impulso.",
    "Ganhar é sobreviver.",
    "Preserve capital, sempre.",
    "Não lute contra a tendência.",
    "Seja paciente como um caçador.",
    "Não opere para recuperar.",
    "Mantenha a mente limpa.",
    "Um trade bom por dia basta.",
    "Não opere com raiva.",
    "Respeite seu limite.",
    "Não se compare.",
    "Siga seu método.",
    "Não mude regras no meio.",
    "Espere o melhor ponto.",
    "Não opere notícias sem preparo.",
    "Menos trades, mais qualidade.",
    "Não opere por obrigação.",
    "Ganhar é proteger.",
    "Espere a hora certa.",
    "Não opere sem stop.",
    "Seja frio como gelo.",
    "Não opere para provar algo.",
    "Ganhar é repetir acertos.",
    "Não opere sem plano.",
    "Espere o sinal perfeito.",
    "Não opere com pressa.",
    "Ganhar é sobreviver mais um dia.",
    "Não opere por emoção.",
    "Espere a oportunidade clara.",
    "Não opere sem confiança.",
    "Ganhar é seguir regras.",
    "Não opere para se sentir bem.",
    "Espere o momento certo.",
    "Não opere sem análise.",
    "Ganhar é proteger capital.",
    "Não opere para recuperar perdas.",
    "Espere a confirmação final.",
    "Não opere sem preparo.",
    "Ganhar é manter disciplina.",
    "Não opere por ansiedade.",
    "Espere o padrão perfeito.",
    "Não opere sem gestão de risco.",
    "Ganhar é controlar perdas.",
    "Espere a entrada ideal.",
    "Não opere sem estratégia.",
    "Ganhar é manter consistência.",
    "Não opere para se vingar.",
    "Espere o momento exato.",
    "Não opere sem foco.",
    "Ganhar é proteger-se sempre.",
    "Não opere sem clareza.",
    "Espere o trade certo.",
    "Não opere sem confiança no plano.",
    "Ganhar é sobreviver no jogo.",
    "Disciplina é lucro."
  ];

  const handleEmojiClick = () => {
    setMotivationalPhrase(motivationalPhrases[phraseIndex]);
    setPhraseIndex((prev) => (prev + 1) % motivationalPhrases.length);
  };

  useEffect(() => {
    if (motivationalPhrase) {
      const timer = setTimeout(() => {
        setMotivationalPhrase(null);
      }, 10000);
      return () => clearTimeout(timer);
    }
  }, [motivationalPhrase]);

  const handleCopyLink = () => {
    let url = window.location.href;
    // Se estiver no ambiente de dev, troca para o link público (pre)
    if (url.includes('ais-dev')) {
      url = url.replace('ais-dev', 'ais-pre');
    }
    // Remove parâmetros de busca se houver
    url = url.split('?')[0].split('#')[0];
    
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallButton(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
      setShowInstallButton(false);
    }
  };

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Initial Load from Supabase or LocalStorage
  useEffect(() => {
    const loadData = async () => {
      if (!isSupabaseConfigured || !navigator.onLine) return;
      
      setIsSyncing(true);
      try {
        // Load Settings
        const { data: settingsData, error: settingsError } = await supabase
          .from('settings')
          .select('*')
          .single();
        
        if (settingsData && !settingsError) {
          setTheme(settingsData.theme);
          try {
            const parsed = JSON.parse(settingsData.password);
            if (parsed.master) {
              setPasswordConfig(parsed);
              localStorage.setItem('trading_password_config', settingsData.password);
            } else {
              setPasswordConfig({ master: settingsData.password || '1234', codes: [] });
            }
          } catch (e) {
            setPasswordConfig({ master: settingsData.password || '1234', codes: [] });
          }
          setStats(prev => ({
            ...prev,
            initialCapital: Number(settingsData.initial_capital || 0),
            monthlyGoal: Number(settingsData.monthly_goal || 0),
            username: settingsData.username || 'Trader'
          }));
        } else if (settingsError && settingsError.code === 'PGRST116') {
          // Row not found, create default
          await supabase.from('settings').insert([{ 
            id: 1, 
            theme: 'atual', 
            initial_capital: stats.initialCapital, 
            monthly_goal: stats.monthlyGoal,
            password: JSON.stringify(passwordConfig),
            username: stats.username
          }]);
        }

        // Load Trades
        const { data: tradesData, error: tradesError } = await supabase
          .from('trades')
          .select('*')
          .order('date', { ascending: false });
        
        if (tradesData && !tradesError) {
          setTrades(tradesData.map(t => ({
            id: t.id,
            date: t.date,
            points: Number(t.points),
            contracts: Number(t.taxes || 1), // Using 'taxes' column for contracts
            status: t.status,
            notes: t.notes,
            imageUrl: t.image_url
          })));
        }
        setLastSync(new Date().toLocaleTimeString());
      } catch (err) {
        console.error('Error loading from Supabase:', err);
      } finally {
        setIsSyncing(false);
      }
    };

    loadData();
  }, []);

  useEffect(() => {
    localStorage.setItem('trading_theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
    
    if (isSupabaseConfigured) {
      supabase.from('settings').update({ theme }).eq('id', 1).then();
    }
  }, [theme]);

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return sessionStorage.getItem('trading_auth') === 'true';
  });
  const [accessLevel, setAccessLevel] = useState<'admin' | 'viewer'>(() => {
    return (sessionStorage.getItem('trading_access_level') as any) || 'viewer';
  });
  const [passwordConfig, setPasswordConfig] = useState<{master: string, codes: {id: string, code: string, name: string}[]}>(() => {
    const saved = localStorage.getItem('trading_password_config');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return { master: saved || '1234', codes: [] };
      }
    }
    const oldPass = localStorage.getItem('trading_password') || '1234';
    return { master: oldPass, codes: [] };
  });
  const [usernameInput, setUsernameInput] = useState('');
  const [loginInput, setLoginInput] = useState('');
  const [loginError, setLoginError] = useState(false);

  const POINT_VALUE = 0.20; // R$ 0,20 por ponto por contrato (Mini Índice)

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem('trading_trades', JSON.stringify(trades));
  }, [trades]);

  useEffect(() => {
    localStorage.setItem('trading_stats', JSON.stringify(stats));
  }, [stats]);

  // Calculate stats based on trades
  useEffect(() => {
    const totalPoints = trades.reduce((acc, trade) => acc + trade.points, 0);
    const totalProfit = trades.reduce((acc, trade) => {
      const tradeProfit = (trade.points * (trade.contracts || 1) * POINT_VALUE);
      return acc + tradeProfit;
    }, 0);
    
    const wins = trades.filter(t => t.points > 25).length;
    const losses = trades.filter(t => t.points < 0).length;
    const neutrals = trades.filter(t => t.points >= 0 && t.points <= 25).length;
    const winRate = trades.length > 0 ? (wins / trades.length) * 100 : 0;
    const lossRate = trades.length > 0 ? (losses / trades.length) * 100 : 0;
    const neutralRate = trades.length > 0 ? (neutrals / trades.length) * 100 : 0;

    setStats(prev => ({
      ...prev,
      currentPoints: totalPoints,
      currentCapital: (prev.initialCapital || 0) + totalProfit,
      winRate,
      lossRate,
      neutralRate
    }));
  }, [trades]);

  const getChartData = () => {
    const sortedTrades = [...trades].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    if (reportView === 'diario') {
      return sortedTrades.map(t => ({
        label: t.date.split('-').slice(1).join('/'),
        points: t.points,
        profit: t.points * POINT_VALUE
      }));
    }
    
    if (reportView === 'semanal') {
      const weeks: Record<string, { points: number; profit: number }> = {};
      sortedTrades.forEach(t => {
        const d = new Date(t.date);
        const weekNum = Math.ceil(d.getDate() / 7);
        const week = `S${weekNum}/${d.getMonth() + 1}`;
        if (!weeks[week]) weeks[week] = { points: 0, profit: 0 };
        weeks[week].points += t.points;
        weeks[week].profit += t.points * POINT_VALUE;
      });
      return Object.entries(weeks).map(([label, val]) => ({ label, ...val }));
    }

    if (reportView === 'mensal') {
      const months: Record<string, { points: number; profit: number }> = {};
      sortedTrades.forEach(t => {
        const month = t.date.substring(0, 7);
        if (!months[month]) months[month] = { points: 0, profit: 0 };
        months[month].points += t.points;
        months[month].profit += t.points * POINT_VALUE;
      });
      return Object.entries(months).map(([label, val]) => ({ label, ...val }));
    }

    if (reportView === 'anual') {
      const years: Record<string, { points: number; profit: number }> = {};
      sortedTrades.forEach(t => {
        const year = t.date.substring(0, 4);
        if (!years[year]) years[year] = { points: 0, profit: 0 };
        years[year].points += t.points;
        years[year].profit += t.points * POINT_VALUE;
      });
      return Object.entries(years).map(([label, val]) => ({ label, ...val }));
    }
    
    return [];
  };

  const chartData = getChartData();

  const filteredTrades = trades.filter(trade => 
    trade.notes?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    trade.date.includes(searchTerm)
  );

  const addTrade = async (newTrade: Omit<Trade, 'id'>) => {
    const tempId = Math.random().toString(36).substr(2, 9);
    const tradeWithId = { ...newTrade, id: tempId };
    
    setTrades([tradeWithId, ...trades]);
    setIsModalOpen(false);
    setEditingTrade(null);

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('trades')
          .insert([{
            date: newTrade.date,
            points: newTrade.points,
            taxes: newTrade.contracts, // Saving contracts in taxes column
            status: newTrade.status,
            notes: newTrade.notes,
            image_url: newTrade.imageUrl
          }])
          .select();
        
        if (data && !error) {
          // Update the local state with the real UUID from Supabase
          setTrades(current => current.map(t => t.id === tempId ? { ...t, id: data[0].id } : t));
        }
      } catch (err) {
        console.error('Error saving trade to Supabase:', err);
      }
    }
  };

  const updateTrade = async (id: string, updatedTrade: Omit<Trade, 'id'>) => {
    setTrades(current => current.map(t => t.id === id ? { ...updatedTrade, id } : t));
    setIsModalOpen(false);
    setEditingTrade(null);

    if (isSupabaseConfigured) {
      try {
        await supabase
          .from('trades')
          .update({
            date: updatedTrade.date,
            points: updatedTrade.points,
            taxes: updatedTrade.contracts,
            status: updatedTrade.status,
            notes: updatedTrade.notes,
            image_url: updatedTrade.imageUrl
          })
          .eq('id', id);
      } catch (err) {
        console.error('Error updating trade in Supabase:', err);
      }
    }
  };

  const deleteTrade = async (id: string) => {
    if (confirm('Deseja realmente excluir este registro?')) {
      setTrades(trades.filter(t => t.id !== id));
      
      if (isSupabaseConfigured) {
        try {
          await supabase.from('trades').delete().eq('id', id);
        } catch (err) {
          console.error('Error deleting trade from Supabase:', err);
        }
      }
    }
  };

  const updatePasswordConfig = async (newConfig: typeof passwordConfig) => {
    setPasswordConfig(newConfig);
    const configStr = JSON.stringify(newConfig);
    localStorage.setItem('trading_password_config', configStr);
    if (isSupabaseConfigured) {
      try {
        await supabase.from('settings').update({ password: configStr }).eq('id', 1);
      } catch (err) {
        console.error('Error saving password config to Supabase:', err);
      }
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Check Master Password
    if (loginInput === passwordConfig.master) {
      setIsAuthenticated(true);
      setAccessLevel('admin');
      sessionStorage.setItem('trading_auth', 'true');
      sessionStorage.setItem('trading_access_level', 'admin');
      setLoginError(false);
      return;
    }

    // Check Access Codes
    const validCode = passwordConfig.codes.find(c => c.code === loginInput);
    if (validCode) {
      setIsAuthenticated(true);
      setAccessLevel('viewer');
      sessionStorage.setItem('trading_auth', 'true');
      sessionStorage.setItem('trading_access_level', 'viewer');
      setLoginError(false);
      return;
    }

    setLoginError(true);
    setLoginInput('');
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem('trading_auth');
    sessionStorage.removeItem('trading_access_level');
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="w-full max-w-md bg-white rounded-[40px] p-10 shadow-2xl shadow-brand-500/10 border border-slate-100 text-center"
        >
          <div className="w-20 h-20 bg-brand-600 rounded-3xl flex items-center justify-center text-white mx-auto mb-8 shadow-xl shadow-brand-500/30 rotate-3">
            <Lock size={40} />
          </div>
          
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Bem-vindo</h1>
          <p className="text-slate-400 text-sm mb-10">Acesse sua conta do Trading Tracker</p>
          
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <div className="relative">
                <div className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400">
                  <User size={20} />
                </div>
                <input 
                  type="text" 
                  value={stats.username}
                  disabled
                  className="w-full bg-slate-50 border-none rounded-2xl p-5 pl-14 text-lg font-bold text-slate-400 cursor-not-allowed"
                />
              </div>
              <div className="relative">
                <div className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400">
                  <Lock size={20} />
                </div>
                <input 
                  type={showLoginPassword ? "text" : "password"} 
                  value={loginInput}
                  onChange={(e) => setLoginInput(e.target.value)}
                  placeholder="Sua senha"
                  className={`w-full bg-slate-50 border-none rounded-2xl p-5 pl-14 pr-14 text-lg font-bold focus:ring-2 transition-all ${loginError ? 'ring-2 ring-rose-500 animate-shake' : 'focus:ring-brand-600'}`}
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword(!showLoginPassword)}
                  className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showLoginPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              {loginError && (
                <p className="text-rose-500 text-xs font-bold mt-2 uppercase tracking-wider">Senha Incorreta</p>
              )}
            </div>
            
            <button 
              type="submit"
              className="w-full bg-brand-600 text-white font-bold py-5 rounded-2xl shadow-xl shadow-brand-500/30 active:scale-[0.98] transition-all flex items-center justify-center gap-3 text-lg"
            >
              Acessar Painel <ChevronRight size={20} />
            </button>
          </form>
          
          <p className="mt-10 text-slate-300 text-[10px] font-bold uppercase tracking-[0.2em]">Secure Access • v2.0</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-24">
      {/* Header Section */}
      <header className="bg-brand-600 pt-12 pb-20 px-6 rounded-b-[40px] shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-brand-500 rounded-full -mr-20 -mt-20 opacity-20 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-brand-400 rounded-full -ml-10 -mb-10 opacity-10 blur-2xl"></div>
        
        <div className="relative z-10 flex justify-between items-center mb-8">
          <div>
            <h1 className="text-white text-2xl font-bold tracking-tight flex items-center gap-2">
              Trading Tracker
              {!isOnline && (
                <motion.span 
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-rose-500/80 backdrop-blur-sm text-[8px] px-1.5 py-0.5 rounded-full uppercase tracking-widest font-bold border border-rose-400/30"
                >
                  Offline
                </motion.span>
              )}
              {isSyncing && (
                <motion.div 
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                  className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full"
                />
              )}
            </h1>
            <p className="text-brand-100 text-sm opacity-80 flex items-center gap-1 capitalize">
              <Calendar size={14} /> {new Date().toLocaleString('pt-BR', { month: 'long', year: 'numeric' })}
            </p>
          </div>
          <div className="relative flex items-center gap-2">
            {showInstallButton && (
              <button 
                onClick={handleInstallClick}
                className="h-10 px-4 rounded-full bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg hover:bg-emerald-600 transition-colors animate-pulse"
              >
                <Download size={16} /> Instalar App
              </button>
            )}
            <button 
              onClick={handleCopyLink}
              className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white backdrop-blur-md hover:bg-white/30 transition-colors relative"
              title="Copiar Link do App"
            >
              {copied ? <Check size={20} className="text-emerald-400" /> : <Share2 size={20} />}
              {copied && (
                <motion.span 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="absolute -bottom-8 right-0 bg-slate-800 text-[10px] px-2 py-1 rounded shadow-xl whitespace-nowrap"
                >
                  Link Copiado!
                </motion.span>
              )}
            </button>
            <div 
              className={`w-10 h-10 rounded-full flex items-center justify-center backdrop-blur-md transition-all ${isSupabaseConfigured ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-white/40'}`} 
              title={isSupabaseConfigured ? 'Sincronizado com a Nuvem' : 'Apenas Local (Offline)'}
            >
              {isSupabaseConfigured ? (
                <motion.div
                  animate={isSyncing ? { opacity: [1, 0.5, 1] } : {}}
                  transition={{ repeat: Infinity, duration: 1.5 }}
                >
                  <Cloud size={20} />
                </motion.div>
              ) : <CloudOff size={20} />}
            </div>
            <button 
              onClick={() => setIsThemeMenuOpen(!isThemeMenuOpen)}
              className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white backdrop-blur-md hover:bg-white/30 transition-colors"
            >
              <Palette size={20} />
            </button>

            {/* Access Level Indicator */}
            <div className={`h-10 px-3 rounded-full backdrop-blur-md flex items-center gap-2 border ${accessLevel === 'admin' ? 'bg-emerald-500/20 border-emerald-400/30 text-emerald-300' : 'bg-white/10 border-white/10 text-white/60'}`}>
              <div className={`w-1.5 h-1.5 rounded-full ${accessLevel === 'admin' ? 'bg-emerald-400 animate-pulse' : 'bg-white/40'}`}></div>
              <span className="text-[10px] font-bold uppercase tracking-wider">{accessLevel}</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-2 gap-4">
          <div className="bg-white/10 backdrop-blur-md p-5 rounded-2xl border border-white/10 shadow-inner">
            <p className="text-brand-100 text-[10px] uppercase tracking-widest font-bold mb-1 opacity-70">Aplicação Inicial</p>
            <p className="text-white text-xl font-bold">R$ {stats.initialCapital.toFixed(2)}</p>
          </div>
          <div className="bg-white/10 backdrop-blur-md p-5 rounded-2xl border border-white/10 shadow-inner relative">
            <p className="text-brand-100 text-[10px] uppercase tracking-widest font-bold mb-1 opacity-70">Meta Mensal</p>
            <p className="text-white text-xl font-bold">R$ {(stats.monthlyGoal || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>

            <AnimatePresence>
              {isThemeMenuOpen && (
                <>
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={() => setIsThemeMenuOpen(false)} 
                  />
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.9, x: 5 }}
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.9, x: 5 }}
                    className="absolute top-2 bottom-2 right-2 w-10 bg-white/90 backdrop-blur-sm rounded-xl shadow-lg border border-white/20 p-1.5 z-50 flex flex-col items-center justify-around"
                  >
                    {[
                      { id: 'atual', color: 'bg-blue-600' },
                      { id: 'cinza', color: 'bg-slate-700' },
                      { id: 'rosa', color: 'bg-pink-300' }
                    ].map((t) => (
                      <button
                        key={t.id}
                        onClick={() => {
                          setTheme(t.id as any);
                          setIsThemeMenuOpen(false);
                        }}
                        className={`w-5 h-5 rounded-full ${t.color} shadow-sm border-2 ${theme === t.id ? 'border-brand-400 scale-110' : 'border-transparent hover:scale-105'} transition-all`}
                      />
                    ))}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      <main className="px-5 -mt-10 relative z-20 space-y-6">
        {activeTab === 'tracker' && (
          <>
            {/* Main Stats Card */}
            <motion.div 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="bg-white rounded-3xl p-6 shadow-xl shadow-brand-500/5 border border-slate-100"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-6 mb-6">
                <div className="w-full text-center md:text-left">
                  <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Performance Total</p>
                  <div className="flex items-center justify-center md:justify-start gap-2">
                    {(() => {
                      const totalROI = stats.initialCapital > 0 
                        ? ((stats.currentCapital - stats.initialCapital) / stats.initialCapital) * 100 
                        : 0;
                      const isPositive = totalROI >= 0;
                      return (
                        <>
                          <h2 className={`text-3xl font-bold ${isPositive ? 'text-emerald-500' : 'text-rose-500'}`}>
                            {isPositive ? '+' : ''}{totalROI.toFixed(1)}%
                          </h2>
                          <div className={`${isPositive ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'} p-1 rounded-full`}>
                            {isPositive ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                          </div>
                        </>
                      );
                    })()}
                  </div>
                  <div className="mt-4">
                    <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Saldo Atual</p>
                    <p className="text-xl font-bold text-slate-800">R$ {(stats.currentCapital || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                  </div>
                </div>

                {/* Performance Emoji inside a House */}
                <div className="flex flex-col items-center justify-center">
                  <div 
                    className="relative w-32 h-32 flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
                    onClick={handleEmojiClick}
                  >
                    {/* House Frame */}
                    <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full text-slate-100 fill-none stroke-slate-200 stroke-[1.5] drop-shadow-sm">
                      <path d="M20 45 L20 85 L80 85 L80 45 L50 15 Z" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={stats.winRate >= stats.lossRate ? 'happy' : 'sad'}
                        initial={{ scale: 0.4, opacity: 0, y: 10 }}
                        animate={{ scale: 0.96, opacity: 1, y: 5 }} // 1.2 * 0.8 = 0.96 (20% reduction)
                        exit={{ scale: 0.4, opacity: 0, y: 10 }}
                        transition={{ type: "spring", stiffness: 200, damping: 15 }}
                        className="text-5xl md:text-6xl drop-shadow-xl z-10"
                      >
                        {stats.winRate >= stats.lossRate ? '😊' : '😢'}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                  
                  <AnimatePresence>
                    {motivationalPhrase && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="mt-2 px-4 py-2 bg-brand-50 border border-brand-100 rounded-xl text-center"
                      >
                        <p className="text-[11px] font-medium text-brand-700 leading-tight italic">
                          "{motivationalPhrase}"
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                
                <div className="flex justify-center md:justify-end">
                  <PerformanceButton winRate={stats.winRate} lossRate={stats.lossRate} />
                </div>
              </div>

              {/* Mini Chart Visualization */}
              <div className="h-24 flex items-end gap-1.5 mb-4">
                {[30, 45, 35, 60, 50, 75, 90, 65, 85, 100].map((height, i) => (
                  <div 
                    key={i} 
                    className={`flex-1 rounded-t-lg transition-all duration-500 ${i === 9 ? 'bg-brand-600 shadow-lg shadow-brand-500/20' : 'bg-emerald-100'}`}
                    style={{ height: `${height}%` }}
                  ></div>
                ))}
              </div>
              <div className="flex justify-between text-[10px] text-slate-400 font-bold uppercase tracking-widest px-1">
                <span>01 Nov</span>
                <span>15 Nov</span>
                <span>Hoje</span>
              </div>
            </motion.div>

            {/* Goal Progress Card */}
            <div className="bg-white rounded-3xl p-6 shadow-md border border-slate-100 flex items-center gap-6">
              <div className="relative w-24 h-24 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90">
                  <circle cx="48" cy="48" r="40" fill="transparent" stroke="#f1f5f9" strokeWidth="8" />
                  <circle 
                    cx="48" 
                    cy="48" 
                    r="40" 
                    fill="transparent" 
                    stroke="var(--brand-500)" 
                    strokeWidth="8" 
                    strokeDasharray={251.2}
                    strokeDashoffset={251.2 * (1 - Math.min(1, (stats.currentCapital - stats.initialCapital) / stats.monthlyGoal))}
                    strokeLinecap="round"
                    className="transition-all duration-1000"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-bold">{Math.max(0, Math.round(((stats.currentCapital - stats.initialCapital) / stats.monthlyGoal) * 100))}%</span>
                </div>
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-bold text-slate-800 mb-1">Meta Financeira</h3>
                <p className="text-xs text-slate-400 mb-3">Você atingiu R$ {Math.max(0, stats.currentCapital - stats.initialCapital).toLocaleString('pt-BR', { minimumFractionDigits: 2 })} de R$ {stats.monthlyGoal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} este mês.</p>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-brand-600 bg-brand-50 px-2 py-1 rounded-full uppercase">
                    {stats.currentCapital - stats.initialCapital >= stats.monthlyGoal 
                      ? 'Meta Atingida! 🚀' 
                      : `Faltam R$ ${Math.max(0, stats.monthlyGoal - (stats.currentCapital - stats.initialCapital)).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                  </span>
                </div>
              </div>
            </div>

            {/* Daily History */}
            <section>
              <div className="flex items-center justify-between mb-4 px-2">
                <h3 className="font-bold text-lg text-slate-800">
                  {isFullHistoryMode ? 'Histórico Completo' : 'Últimos Registros'}
                </h3>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <input 
                      type="text" 
                      placeholder="Buscar..." 
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="bg-white border border-slate-200 rounded-full py-1 px-3 pl-8 text-xs focus:ring-1 focus:ring-brand-500 transition-all w-32 focus:w-48"
                    />
                    <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  </div>
                  {!isFullHistoryMode ? (
                    <button 
                      onClick={() => {
                        setIsFullHistoryMode(true);
                        setDisplayLimit(20);
                      }}
                      className="text-brand-600 text-sm font-bold flex items-center gap-1 hover:underline"
                    >
                      Ver Tudo <ChevronRight size={16} />
                    </button>
                  ) : (
                    <button 
                      onClick={() => {
                        setIsFullHistoryMode(false);
                        setDisplayLimit(5);
                      }}
                      className="text-slate-500 text-sm font-bold flex items-center gap-1 hover:underline"
                    >
                      Voltar
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <AnimatePresence>
                  {filteredTrades.slice(0, displayLimit).map((trade, index) => (
                    <motion.div 
                      key={trade.id}
                      initial={{ x: -20, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ delay: index * 0.05 }}
                      onClick={() => {
                        setEditingTrade(trade);
                        setIsModalOpen(true);
                      }}
                      className="bg-white p-4 rounded-2xl flex flex-col border border-slate-100 shadow-sm hover:shadow-md transition-shadow cursor-pointer group"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-xl bg-slate-50 flex flex-col items-center justify-center border border-slate-100 group-hover:bg-brand-50 group-hover:border-brand-100 transition-colors">
                            <span className="text-[10px] text-slate-400 font-bold uppercase">
                              {new Date(trade.date).toLocaleString('pt-BR', { month: 'short' }).replace('.', '')}
                            </span>
                            <span className="text-lg font-bold text-slate-700">{trade.date.split('-')[2]}</span>
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className={`font-bold ${trade.points >= 0 ? 'text-slate-800' : 'text-rose-600'}`}>
                                {trade.points > 0 ? `+${trade.points}` : trade.points} pts
                              </p>
                              {trade.points > 25 && (
                                <span className="bg-emerald-100 text-emerald-600 text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase">Ganho</span>
                              )}
                              {trade.points < 0 && (
                                <span className="bg-rose-100 text-rose-600 text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase">Perda</span>
                              )}
                              {trade.points >= 0 && trade.points <= 25 && (
                                <span className="bg-slate-100 text-slate-500 text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase">Neutro</span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-400 flex items-center gap-1">
                              Contratos: {trade.contracts || 1}
                              {trade.imageUrl && <ImageIcon size={10} className="text-brand-400" />}
                            </p>
                          </div>
                        </div>
                        <div className="text-right flex items-center gap-3">
                          <div>
                            <p className={`font-bold text-sm ${trade.points >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                              {trade.points >= 0 ? '+' : ''}R$ {(trade.points * (trade.contracts || 1) * POINT_VALUE).toFixed(2)}
                            </p>
                            <p className="text-[10px] text-slate-400 font-medium">Lucro</p>
                          </div>
                          <div className="flex items-center gap-1">
                            {accessLevel === 'admin' && (
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteTrade(trade.id);
                                }}
                                className="p-2 text-slate-300 hover:text-rose-500 transition-colors rounded-lg hover:bg-rose-50"
                              >
                                <Trash2 size={16} />
                              </button>
                            )}
                            <ChevronRight size={18} className="text-slate-300 group-hover:text-brand-400 transition-colors" />
                          </div>
                        </div>
                      </div>
                      
                      {trade.imageUrl && (
                        <div className="mt-3 rounded-xl overflow-hidden border border-slate-100">
                          <img 
                            src={trade.imageUrl} 
                            alt="Screenshot do Trade" 
                            className="w-full h-32 object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      )}
                      
                      {trade.notes && (
                        <p className="mt-2 text-xs text-slate-500 italic line-clamp-2">"{trade.notes}"</p>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>

                {isFullHistoryMode && displayLimit < filteredTrades.length && (
                  <button 
                    onClick={() => setDisplayLimit(prev => prev + 20)}
                    className="w-full py-4 bg-white border border-dashed border-slate-200 rounded-2xl text-slate-400 text-sm font-bold hover:bg-slate-50 transition-colors mt-4"
                  >
                    Carregar mais 20 registros...
                  </button>
                )}

                {filteredTrades.length === 0 && (
                  <div className="text-center py-12">
                    <div className="bg-slate-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
                      <Search size={32} />
                    </div>
                    <p className="text-slate-500 font-medium">Nenhum registro encontrado.</p>
                    <button onClick={() => setSearchTerm('')} className="text-brand-600 text-sm font-bold mt-2">Limpar busca</button>
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {activeTab === 'reports' && (
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <div className="bg-white rounded-3xl p-6 shadow-xl shadow-brand-500/5 border border-slate-100">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-lg text-slate-800">Evolução Financeira (R$)</h3>
                <div className="flex bg-slate-100 p-1 rounded-xl">
                  {(['diario', 'semanal', 'mensal', 'anual'] as const).map((view) => (
                    <button
                      key={view}
                      onClick={() => setReportView(view)}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-all ${
                        reportView === view 
                          ? 'bg-white text-brand-600 shadow-sm' 
                          : 'text-slate-400 hover:text-slate-600'
                      }`}
                    >
                      {view}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis 
                      dataKey="label" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 600 }}
                      dy={10}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 600 }}
                      tickFormatter={(value) => `R$ ${value}`}
                    />
                    <Tooltip 
                      formatter={(value: number) => [`R$ ${value.toFixed(2)}`, 'Lucro']}
                      contentStyle={{ 
                        borderRadius: '16px', 
                        border: 'none', 
                        boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                        fontSize: '12px',
                        fontWeight: 'bold'
                      }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="profit" 
                      stroke="#10b981" 
                      strokeWidth={3}
                      fillOpacity={1} 
                      fill="url(#colorProfit)" 
                      animationDuration={1500}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 shadow-md border border-slate-100">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-sm text-slate-800">Composição de Performance (100%)</h3>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{trades.length} Trades Totais</span>
              </div>
              
              <div className="w-full h-8 flex rounded-xl overflow-hidden mb-4 shadow-inner bg-slate-50">
                <div 
                  className="bg-emerald-500 h-full transition-all duration-1000 flex items-center justify-center text-[10px] font-bold text-white overflow-hidden"
                  style={{ width: `${stats.winRate}%` }}
                >
                  {stats.winRate > 10 && `${stats.winRate.toFixed(1)}%`}
                </div>
                <div 
                  className="bg-slate-300 h-full transition-all duration-1000 flex items-center justify-center text-[10px] font-bold text-slate-600 overflow-hidden"
                  style={{ width: `${stats.neutralRate}%` }}
                >
                  {stats.neutralRate > 10 && `${stats.neutralRate.toFixed(1)}%`}
                </div>
                <div 
                  className="bg-rose-500 h-full transition-all duration-1000 flex items-center justify-center text-[10px] font-bold text-white overflow-hidden"
                  style={{ width: `${stats.lossRate}%` }}
                >
                  {stats.lossRate > 10 && `${stats.lossRate.toFixed(1)}%`}
                </div>
              </div>
              
              <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                  <span className="text-emerald-600">Ganhos ({stats.winRate.toFixed(1)}%)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-slate-300"></div>
                  <span className="text-slate-500">Neutros ({stats.neutralRate.toFixed(1)}%)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-rose-500"></div>
                  <span className="text-rose-600">Perdas ({stats.lossRate.toFixed(1)}%)</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white rounded-3xl p-5 shadow-md border border-slate-100">
                <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Taxa de Acerto</p>
                <p className="text-2xl font-bold text-emerald-500">{stats.winRate.toFixed(1)}%</p>
                <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
                  <div 
                    className="bg-emerald-500 h-full rounded-full transition-all duration-1000" 
                    style={{ width: `${stats.winRate}%` }}
                  ></div>
                </div>
              </div>
              <div className="bg-white rounded-3xl p-5 shadow-md border border-slate-100">
                <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Taxa de Perda</p>
                <p className="text-2xl font-bold text-rose-500">{stats.lossRate.toFixed(1)}%</p>
                <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
                  <div 
                    className="bg-rose-500 h-full rounded-full transition-all duration-1000" 
                    style={{ width: `${stats.lossRate}%` }}
                  ></div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 shadow-md border border-slate-100">
              <h3 className="font-bold text-sm text-slate-800 mb-4">Distribuição de Resultados</h3>
              <div className="h-[200px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis 
                      dataKey="label" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 600 }}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 600 }}
                    />
                    <Tooltip 
                      cursor={{ fill: '#f8fafc' }}
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    />
                    <Bar dataKey="profit" radius={[4, 4, 0, 0]}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.profit >= 0 ? '#10b981' : '#ef4444'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </motion.div>
        )}
        {activeTab === 'prime' && (
          <PrimeTab
            trades={trades}
            pointValue={POINT_VALUE}
            initialCapital={stats.initialCapital}
            monthlyGoal={stats.monthlyGoal}
          />
        )}
        {activeTab === 'wallet' && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="bg-white rounded-3xl p-8 shadow-xl shadow-brand-500/5 border border-slate-100 text-center">
              <div className="w-20 h-20 bg-brand-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <Wallet className="text-brand-600" size={40} />
              </div>
              <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-2">Patrimônio Total</h3>
              <p className="text-4xl font-bold text-slate-800 mb-8">
                R$ {(stats.currentCapital || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100">
                  <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Valor Aplicado</p>
                  <p className="text-lg font-bold text-slate-700">R$ {(stats.initialCapital || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                </div>
                <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100">
                  <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Rentabilidade</p>
                  <div className="flex items-center justify-center gap-1">
                    <p className={`text-lg font-bold ${stats.currentCapital >= stats.initialCapital ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {stats.currentCapital >= stats.initialCapital ? '+' : ''}
                      {(((stats.currentCapital - stats.initialCapital) / stats.initialCapital) * 100).toFixed(2)}%
                    </p>
                    {stats.currentCapital >= stats.initialCapital ? (
                      <ArrowUpRight size={16} className="text-emerald-500" />
                    ) : (
                      <ArrowDownRight size={16} className="text-rose-500" />
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 shadow-md border border-slate-100">
              <h3 className="font-bold text-slate-800 mb-4">Resumo de Ganhos</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-500">Lucro Total</span>
                  <span className={`text-sm font-bold ${stats.currentCapital >= stats.initialCapital ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {stats.currentCapital >= stats.initialCapital ? '+' : ''}
                    R$ {(stats.currentCapital - stats.initialCapital || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
        {activeTab === 'profile' && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="bg-white rounded-3xl p-6 shadow-xl shadow-brand-500/5 border border-slate-100">
              <h3 className="font-bold text-lg text-slate-800 mb-6 flex items-center gap-2">
                <Cloud className="text-brand-600" size={20} /> Sincronização em Nuvem
              </h3>
              
              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 mb-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-full ${isSupabaseConfigured ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-200 text-slate-500'}`}>
                      {isSupabaseConfigured ? <Cloud size={20} /> : <CloudOff size={20} />}
                    </div>
                    <div>
                      <p className="font-bold text-slate-800">{isSupabaseConfigured ? 'Conectado à Nuvem' : 'Nuvem não configurada'}</p>
                      <p className="text-xs text-slate-500">
                        {isSupabaseConfigured 
                          ? `Última sincronização: ${lastSync || 'Agora'}` 
                          : 'Seus dados estão sendo salvos apenas localmente.'}
                      </p>
                    </div>
                  </div>
                  {isSupabaseConfigured && (
                    <button 
                      onClick={() => window.location.reload()}
                      className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-600"
                      title="Forçar Sincronização"
                    >
                      <RefreshCw size={18} className={isSyncing ? 'animate-spin' : ''} />
                    </button>
                  )}
                </div>

                {!isSupabaseConfigured && (
                  <div className="text-xs text-slate-600 bg-amber-50 p-3 rounded-xl border border-amber-100">
                    <p className="font-bold mb-1 text-amber-800">Como ativar a nuvem:</p>
                    <ol className="list-decimal ml-4 space-y-1">
                      <li>Crie uma conta gratuita no <strong>Supabase.com</strong></li>
                      <li>Crie um novo projeto</li>
                      <li>Vá em Project Settings {'>'} API</li>
                      <li>Adicione as chaves <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> nas configurações do app.</li>
                    </ol>
                  </div>
                )}
              </div>

              <h3 className="font-bold text-lg text-slate-800 mb-6 flex items-center gap-2">
                <Settings className="text-brand-600" size={20} /> Ajustes da Conta
              </h3>
              
              <form onSubmit={async (e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const initialCapital = Number(formData.get('initialCapital'));
                const monthlyGoal = Number(formData.get('monthlyGoal'));
                const newUsername = formData.get('username') as string;
                const newPassword = formData.get('password') as string;
                
                setStats(prev => ({
                  ...prev,
                  initialCapital,
                  monthlyGoal,
                  username: newUsername
                }));
                
                await updatePasswordConfig({ ...passwordConfig, master: newPassword });

                if (isSupabaseConfigured) {
                  try {
                    await supabase.from('settings').update({ 
                      initial_capital: initialCapital, 
                      monthly_goal: monthlyGoal,
                      username: newUsername
                    }).eq('id', 1);
                  } catch (err) {
                    console.error('Error saving settings to Supabase:', err);
                  }
                }
                
                alert('Configurações salvas com sucesso!');
              }} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Nome do Trader</label>
                  <input 
                    name="username"
                    type="text" 
                    defaultValue={stats.username}
                    className="w-full bg-slate-50 border-none rounded-2xl p-4 text-lg font-bold focus:ring-2 focus:ring-brand-500 transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Senha de Acesso</label>
                  <div className="relative">
                    <input 
                      name="password"
                      type={showSettingsPassword ? "text" : "password"} 
                      defaultValue={passwordConfig.master}
                      className="w-full bg-slate-50 border-none rounded-2xl p-4 pr-14 text-lg font-bold focus:ring-2 focus:ring-brand-500 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSettingsPassword(!showSettingsPassword)}
                      className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      {showSettingsPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Aplicação Inicial (R$)</label>
                  <input 
                    name="initialCapital"
                    type="number" 
                    step="0.01"
                    defaultValue={stats.initialCapital}
                    className="w-full bg-slate-50 border-none rounded-2xl p-4 text-lg font-bold focus:ring-2 focus:ring-brand-500 transition-all"
                  />
                </div>
                
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Meta Mensal (R$)</label>
                  <input 
                    name="monthlyGoal"
                    type="number" 
                    step="0.01"
                    defaultValue={stats.monthlyGoal}
                    className="w-full bg-slate-50 border-none rounded-2xl p-4 text-lg font-bold focus:ring-2 focus:ring-brand-500 transition-all"
                  />
                </div>

                {accessLevel === 'admin' && (
                  <button 
                    type="submit"
                    className="w-full bg-brand-600 text-white font-bold py-4 rounded-2xl shadow-lg shadow-brand-500/20 active:scale-[0.98] transition-all mt-4"
                  >
                    Salvar Configurações
                  </button>
                )}
              </form>
            </div>

            <div className="bg-white rounded-3xl p-6 shadow-md border border-slate-100">
              <h3 className="font-bold text-sm text-slate-800 mb-4 flex items-center gap-2">
                <ShieldCheck size={18} className="text-brand-600" /> Segurança (Master)
              </h3>
              <form onSubmit={async (e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const newPass = formData.get('newPassword') as string;
                if (newPass) {
                  await updatePasswordConfig({ ...passwordConfig, master: newPass });
                  alert('Senha Master alterada com sucesso!');
                  (e.target as HTMLFormElement).reset();
                }
              }} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Nova Senha Master</label>
                  <input 
                    name="newPassword"
                    type="password" 
                    placeholder="Digite a nova senha master"
                    className="w-full bg-slate-50 border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-brand-500 transition-all"
                  />
                </div>
                <button 
                  type="submit"
                  className="w-full bg-slate-900 text-white font-bold py-3 rounded-2xl hover:bg-slate-800 transition-colors"
                >
                  Alterar Senha Master
                </button>
              </form>
            </div>

            {accessLevel === 'admin' && (
              <div className="bg-white rounded-3xl p-6 shadow-md border border-slate-100">
                <h3 className="font-bold text-sm text-slate-800 mb-4 flex items-center gap-2">
                  <Unlock size={18} className="text-brand-600" /> Gerenciar Convidados
                </h3>
                <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                  Crie códigos únicos para pessoas diferentes. Eles poderão ver seus trades, mas não poderão alterar nada.
                </p>
                
                <form onSubmit={async (e) => {
                  e.preventDefault();
                  const formData = new FormData(e.currentTarget);
                  const name = formData.get('guestName') as string;
                  const code = formData.get('guestCode') as string;
                  
                  if (name && code) {
                    const newCode = { id: crypto.randomUUID(), name, code };
                    await updatePasswordConfig({
                      ...passwordConfig,
                      codes: [...passwordConfig.codes, newCode]
                    });
                    (e.target as HTMLFormElement).reset();
                  }
                }} className="space-y-3 mb-6">
                  <input 
                    name="guestName"
                    type="text" 
                    placeholder="Nome do Convidado (Ex: João)"
                    className="w-full bg-slate-50 border-none rounded-xl p-3 text-sm focus:ring-2 focus:ring-brand-500 transition-all"
                    required
                  />
                  <div className="flex gap-2">
                    <input 
                      name="guestCode"
                      type="text" 
                      placeholder="Código de Acesso"
                      className="flex-1 bg-slate-50 border-none rounded-xl p-3 text-sm font-mono focus:ring-2 focus:ring-brand-500 transition-all"
                      required
                    />
                    <button 
                      type="submit"
                      className="bg-brand-600 text-white px-4 rounded-xl font-bold text-xs"
                    >
                      Adicionar
                    </button>
                  </div>
                </form>

                <div className="space-y-2">
                  {passwordConfig.codes.map(c => (
                    <div key={c.id} className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-100">
                      <div>
                        <p className="text-xs font-bold text-slate-800">{c.name}</p>
                        <p className="text-[10px] font-mono text-slate-400">{c.code}</p>
                      </div>
                      <button 
                        onClick={async () => {
                          if (confirm(`Remover acesso de ${c.name}?`)) {
                            await updatePasswordConfig({
                              ...passwordConfig,
                              codes: passwordConfig.codes.filter(code => code.id !== c.id)
                            });
                          }
                        }}
                        className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                  {passwordConfig.codes.length === 0 && (
                    <p className="text-center text-[10px] text-slate-400 py-4 italic">Nenhum convidado cadastrado.</p>
                  )}
                </div>
              </div>
            )}

            <div className="bg-white rounded-3xl p-6 shadow-md border border-slate-100">
              <button 
                onClick={handleLogout}
                className="w-full bg-rose-50 text-rose-600 font-bold py-3 rounded-2xl hover:bg-rose-100 transition-colors flex items-center justify-center gap-2"
              >
                <LogOut size={18} /> Sair do Aplicativo
              </button>
            </div>

            <div className="bg-white rounded-3xl p-6 shadow-md border border-slate-100">
              <h3 className="font-bold text-sm text-slate-800 mb-4">Dados do Aplicativo</h3>
              <button 
                onClick={() => {
                  if (confirm('Tem certeza que deseja apagar todos os dados? Esta ação não pode ser desfeita.')) {
                    localStorage.setItem('trading_trades', JSON.stringify([]));
                    localStorage.setItem('trading_stats', JSON.stringify({
                      initialCapital: 0,
                      currentCapital: 0,
                      monthlyGoal: 0,
                      currentPoints: 0,
                      winRate: 0,
                      lossRate: 0,
                      neutralRate: 0
                    }));
                    localStorage.removeItem('trading_password');
                    localStorage.removeItem('trading_password_config');
                    sessionStorage.removeItem('trading_auth');
                    sessionStorage.removeItem('trading_access_level');
                    window.location.reload();
                  }
                }}
                className="w-full bg-rose-50 text-rose-600 font-bold py-3 rounded-2xl hover:bg-rose-100 transition-colors flex items-center justify-center gap-2"
              >
                <XCircle size={18} /> Limpar Todos os Dados
              </button>
            </div>
          </motion.div>
        )}
      </main>

      {/* Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-xl border-t border-slate-100 px-4 py-4 flex justify-between items-center z-50">
        <button 
          onClick={() => setActiveTab('tracker')}
          className={`flex flex-col items-center gap-1 transition-colors ${activeTab === 'tracker' ? 'text-brand-600' : 'text-slate-400'}`}
        >
          <BarChart2 size={24} />
          <span className="text-[10px] font-bold uppercase">Tracker</span>
        </button>
        <button 
          onClick={() => setActiveTab('reports')}
          className={`flex flex-col items-center gap-1 transition-colors ${activeTab === 'reports' ? 'text-brand-600' : 'text-slate-400'}`}
        >
          <TrendingUp size={24} />
          <span className="text-[10px] font-bold uppercase">Relatórios</span>
        </button>
        <button 
          onClick={() => setActiveTab('prime')}
          className={`flex flex-col items-center gap-1 transition-colors ${activeTab === 'prime' ? 'text-brand-600' : 'text-slate-400'}`}
        >
          <Gauge size={24} />
          <span className="text-[10px] font-bold uppercase">Prime</span>
        </button>
        
        {accessLevel === 'admin' && (
          <div className="relative -top-8">
            <button 
              onClick={() => {
                setEditingTrade(null);
                setIsModalOpen(true);
              }}
              className="w-14 h-14 bg-brand-600 text-white rounded-full flex items-center justify-center shadow-xl shadow-brand-500/40 ring-4 ring-slate-50 active:scale-95 transition-transform"
            >
              <Plus size={32} />
            </button>
          </div>
        )}

        <button 
          onClick={() => setActiveTab('wallet')}
          className={`flex flex-col items-center gap-1 transition-colors ${activeTab === 'wallet' ? 'text-brand-600' : 'text-slate-400'}`}
        >
          <Wallet size={24} />
          <span className="text-[10px] font-bold uppercase">Carteira</span>
        </button>
        <button 
          onClick={() => setActiveTab('profile')}
          className={`flex flex-col items-center gap-1 transition-colors ${activeTab === 'profile' ? 'text-brand-600' : 'text-slate-400'}`}
        >
          <Settings size={24} />
          <span className="text-[10px] font-bold uppercase">Ajustes</span>
        </button>
      </nav>

      {/* Add Trade Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setIsModalOpen(false);
                setEditingTrade(null);
              }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              key={editingTrade?.id || 'new-trade-modal'}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="relative w-full max-w-md bg-white rounded-t-[32px] sm:rounded-[32px] p-8 shadow-2xl overflow-hidden"
            >
              <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-6 sm:hidden"></div>
              <h2 className="text-2xl font-bold text-slate-800 mb-6">
                {editingTrade ? 'Editar Registro' : 'Novo Registro'}
              </h2>
              
              <form onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const points = Number(formData.get('points'));
                const tradeData: Omit<Trade, 'id'> = {
                  date: formData.get('date') as string,
                  points,
                  contracts: Number(formData.get('contracts')),
                  status: points > 25 ? 'win' : points < 0 ? 'loss' : 'neutral',
                  notes: formData.get('notes') as string,
                  imageUrl: formData.get('imageUrl') as string,
                };

                if (editingTrade) {
                  updateTrade(editingTrade.id, tradeData);
                } else {
                  addTrade(tradeData);
                }
              }} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Data do Trade</label>
                  <div className="relative">
                    <input 
                      name="date"
                      type="date" 
                      required
                      defaultValue={editingTrade ? editingTrade.date : new Date().toLocaleDateString('en-CA')}
                      className="w-full bg-slate-50 border-none rounded-2xl p-4 pl-12 text-sm font-bold focus:ring-2 focus:ring-brand-600 transition-all"
                    />
                    <Calendar size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-600" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Pontos</label>
                    <input 
                      name="points"
                      type="number" 
                      required
                      defaultValue={editingTrade ? editingTrade.points : ''}
                      placeholder="Ex: 85"
                      className="w-full bg-slate-50 border-none rounded-2xl p-4 text-lg font-bold focus:ring-2 focus:ring-brand-500 transition-all"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Contratos</label>
                    <input 
                      name="contracts"
                      type="number" 
                      required
                      min="1"
                      defaultValue={editingTrade ? editingTrade.contracts : '1'}
                      placeholder="Ex: 1"
                      className="w-full bg-slate-50 border-none rounded-2xl p-4 text-lg font-bold focus:ring-2 focus:ring-brand-500 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Link da Imagem (Opcional)</label>
                  <div className="relative">
                    <input 
                      name="imageUrl"
                      type="url" 
                      defaultValue={editingTrade ? editingTrade.imageUrl : ''}
                      placeholder="https://exemplo.com/imagem.png"
                      className="w-full bg-slate-50 border-none rounded-2xl p-4 pl-12 text-sm focus:ring-2 focus:ring-brand-500 transition-all"
                    />
                    <LinkIcon size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Observações</label>
                  <textarea 
                    name="notes"
                    defaultValue={editingTrade ? editingTrade.notes : ''}
                    placeholder="Como foi o dia?"
                    className="w-full bg-slate-50 border-none rounded-2xl p-4 text-sm min-h-[100px] focus:ring-2 focus:ring-brand-500 transition-all"
                  ></textarea>
                </div>

                <button 
                  type="submit"
                  className="w-full bg-brand-600 text-white font-bold py-4 rounded-2xl shadow-lg shadow-brand-500/20 active:scale-[0.98] transition-all mt-4"
                >
                  Salvar Registro
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
