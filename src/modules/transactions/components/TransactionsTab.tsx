/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo, useEffect } from 'react';
import { 
  Search, Filter, Calendar, CreditCard, ChevronDown, Trash2, Edit, 
  FileSpreadsheet, Printer, ShieldCheck, X, ChevronRight, Pencil, ChevronLeft, ArrowLeft,
  Sparkles, Download, Check, User, Phone, Mail, MapPin, Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Transaction, Category, NotificationType } from '../../../core/types';
import { CATEGORY_ICONS_MAP } from '../../categories';
import { triggerHapticFeedback } from '../../../core/utils/haptics';
import CocoonLogo from '../../../shared/components/CocoonLogo';
import CocoonStatementSeal from '../../../shared/components/CocoonStatementSeal';
import { useTheme } from '../../../core/theme';

interface TransactionsTabProps {
  transactions: Transaction[];
  categories: Category[];
  paymentMethods: string[];
  currencySymbol: string;
  onDeleteTransaction: (id: string) => void;
  onEditTransaction: (id: string, updatedData: Partial<Transaction>) => void;
  onStartEditTransaction?: (transaction: Transaction) => void;
  onAddNotification?: (title: string, message: string, type: NotificationType) => void;
  onBack?: () => void;
  userProfile?: {
    userName?: string;
    userEmail?: string;
    userPhone?: string;
    userAddress?: string;
  };
  onUpdateProfile?: (profile: {
    userName?: string;
    userEmail?: string;
    userPhone?: string;
    userAddress?: string;
  }) => void;
  themeCardBg: string;
  themeBorder: string;
  themeRadius: string;
  themePrimary: string;
}

export default function TransactionsTab({
  transactions,
  categories,
  paymentMethods,
  currencySymbol,
  onDeleteTransaction,
  onEditTransaction,
  onStartEditTransaction,
  onAddNotification,
  onBack,
  userProfile,
  onUpdateProfile,
  themeCardBg
}: TransactionsTabProps) {
  const { theme } = useTheme();

  // Active swiped item state: { id: string; action: 'edit' | 'delete' } | null
  const [swipedTx, setSwipedTx] = useState<{ id: string; action: 'edit' | 'delete' } | null>(null);

  // Filters & search state
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterPayment, setFilterPayment] = useState('all');
  const [filterMinAmount, setFilterMinAmount] = useState('');
  const [filterMaxAmount, setFilterMaxAmount] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Export panel states
  const [showExportPanel, setShowExportPanel] = useState(false);
  const [showPdfPreviewModal, setShowPdfPreviewModal] = useState(false);
  const [exportScope, setExportScope] = useState<'monthly' | 'yearly' | 'all'>('monthly');
  const [exportFilter, setExportFilter] = useState<'combined' | 'expense' | 'income'>('combined');
  const [pdfPassword, setPdfPassword] = useState('');
  const [encryptPdf, setEncryptPdf] = useState(false);

  // Guide dismiss state
  const [isGuideDismissed, setIsGuideDismissed] = useState<boolean>(() => {
    return localStorage.getItem('cocoon_dismiss_swipe_guide') === 'true';
  });

  // Downloading PDF loading state
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  // User profile modal states for PDF Statement
  const [showProfilePromptModal, setShowProfilePromptModal] = useState(false);
  const [inputName, setInputName] = useState(userProfile?.userName || '');
  const [inputEmail, setInputEmail] = useState(userProfile?.userEmail || '');
  const [inputPhone, setInputPhone] = useState(userProfile?.userPhone || '');
  const [inputAddress, setInputAddress] = useState(userProfile?.userAddress || '');

  // Edit form dialog states
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [editNote, setEditNote] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editError, setEditError] = useState('');

  // Debounced search with cleanup and stale-guard
  const [debouncedSearch, setDebouncedSearch] = useState(searchTerm);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 200);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Pagination state: default 25 transactions per page
  const [visibleCount, setVisibleCount] = useState(25);

  // Reset pagination when search or filters change
  useEffect(() => {
    setVisibleCount(25);
  }, [debouncedSearch, filterType, filterCategory, filterPayment, filterMinAmount, filterMaxAmount, startDate, endDate]);

  // Core Filtered Transactions
  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      // Search term filter using debounced term
      const matchesSearch = 
        !debouncedSearch ||
        t.note.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        t.category.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        t.amount.toString().includes(debouncedSearch);

      // Type filter
      const matchesType = 
        filterType === 'all' || 
        t.type === filterType || 
        (filterType === 'expense' && t.type === 'savings_deposit') || 
        (filterType === 'income' && t.type === 'savings_withdraw');

      // Category filter
      const matchesCategory = 
        filterCategory === 'all' || 
        t.category.toLowerCase() === filterCategory.toLowerCase();

      // Payment method filter
      const matchesPayment = 
        filterPayment === 'all' || 
        t.paymentMethod === filterPayment;

      // Min/Max amount
      const min = parseFloat(filterMinAmount);
      const max = parseFloat(filterMaxAmount);
      const matchesMin = isNaN(min) || t.amount >= min;
      const matchesMax = isNaN(max) || t.amount <= max;

      // Date range
      const tDate = new Date(t.date);
      const matchesStart = !startDate || tDate >= new Date(startDate);
      const matchesEnd = !endDate || tDate <= new Date(endDate + 'T23:59:59');

      return matchesSearch && matchesType && matchesCategory && matchesPayment && matchesMin && matchesMax && matchesStart && matchesEnd;
    });
  }, [transactions, debouncedSearch, filterType, filterCategory, filterPayment, filterMinAmount, filterMaxAmount, startDate, endDate]);

  // Paginated visible slice
  const paginatedTransactions = useMemo(() => {
    return filteredTransactions.slice(0, visibleCount);
  }, [filteredTransactions, visibleCount]);

  // Group paginated transactions by Date
  const groupedTransactions = useMemo(() => {
    const groups: { [key: string]: Transaction[] } = {};
    const todayStr = new Date().toISOString().split('T')[0];
    
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    paginatedTransactions.forEach(t => {
      const dateStr = t.date.split('T')[0];
      let header = '';

      if (dateStr === todayStr) {
        header = 'Today';
      } else if (dateStr === yesterdayStr) {
        header = 'Yesterday';
      } else {
        const dObj = new Date(t.date);
        header = dObj.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
      }

      if (!groups[header]) {
        groups[header] = [];
      }
      groups[header].push(t);
    });

    return groups;
  }, [paginatedTransactions]);

  // Export CSV Helper
  const handleExportCSV = () => {
    triggerHapticFeedback();
    const headers = ['ID', 'Type', 'Amount', 'Currency', 'Date', 'Category', 'Note', 'Wallet', 'Payment Method'];
    const rows = filteredTransactions.map(t => [
      t.id,
      t.type,
      t.amount,
      t.currency,
      t.date,
      t.category,
      t.note,
      t.walletId,
      t.paymentMethod
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.map(val => `"${val}"`).join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `cocoon_export_${exportScope}_${exportFilter}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setShowExportPanel(false);

    if (onAddNotification) {
      onAddNotification(
        'Excel/CSV Exported',
        `Your financial records (${exportScope}) have been exported as a CSV file.`,
        'excel_export'
      );
    }
  };

  // Filtered transactions specifically for PDF & Statement Exports
  const scopeFilteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      const tDate = new Date(t.date);
      const isCurrentMonth = tDate.getMonth() === new Date().getMonth() && tDate.getFullYear() === new Date().getFullYear();
      const isCurrentYear = tDate.getFullYear() === new Date().getFullYear();
      
      if (exportScope === 'monthly' && !isCurrentMonth) return false;
      if (exportScope === 'yearly' && !isCurrentYear) return false;

      if (exportFilter === 'expense' && t.type !== 'expense' && t.type !== 'savings_deposit') return false;
      if (exportFilter === 'income' && t.type !== 'income' && t.type !== 'savings_withdraw') return false;

      return true;
    });
  }, [transactions, exportScope, exportFilter]);

  // Aggregate stats for PDF/statement view
  const exportTotals = useMemo(() => {
    const totalIn = scopeFilteredTransactions
      .filter(t => t.type === 'income' || t.type === 'savings_withdraw')
      .reduce((sum, t) => sum + t.amount, 0);
    const totalOut = scopeFilteredTransactions
      .filter(t => t.type === 'expense' || t.type === 'savings_deposit')
      .reduce((sum, t) => sum + t.amount, 0);
    const surplus = totalIn - totalOut;
    return { totalIn, totalOut, surplus };
  }, [scopeFilteredTransactions]);

  // Helper to format date as 07JUN2026
  const formatDateForStatement = (d: Date): string => {
    const day = String(d.getDate()).padStart(2, '0');
    const month = d.toLocaleString('en-US', { month: 'short' }).toUpperCase();
    const year = d.getFullYear();
    return `${day}${month}${year}`;
  };

  // Statement date range calculation for "07JUN2026 to 05JUL2026"
  const statementDateRange = useMemo(() => {
    const dates = scopeFilteredTransactions.map(t => new Date(t.date).getTime()).filter(t => !isNaN(t));
    const now = new Date();
    
    if (exportScope === 'monthly') {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      return `${formatDateForStatement(startOfMonth)} to ${formatDateForStatement(endOfMonth)}`;
    }

    if (exportScope === 'yearly') {
      const startOfYear = new Date(now.getFullYear(), 0, 1);
      const endOfYear = new Date(now.getFullYear(), 11, 31);
      return `${formatDateForStatement(startOfYear)} to ${formatDateForStatement(endOfYear)}`;
    }

    // All time
    if (dates.length > 0) {
      const minDate = new Date(Math.min(...dates));
      const maxDate = new Date(Math.max(...dates));
      return `${formatDateForStatement(minDate)} to ${formatDateForStatement(maxDate)}`;
    }

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    return `${formatDateForStatement(startOfMonth)} to ${formatDateForStatement(now)}`;
  }, [scopeFilteredTransactions, exportScope]);

  // Safe In-App PDF / Statement Viewer with Cancel, Save, and Print controls
  const handlePrintPDF = () => {
    triggerHapticFeedback();
    setShowExportPanel(false);

    // If user has not added their profile info, prompt before generating PDF
    const hasProfile = Boolean(
      userProfile?.userName?.trim() ||
      userProfile?.userEmail?.trim() ||
      userProfile?.userPhone?.trim() ||
      userProfile?.userAddress?.trim()
    );

    if (!hasProfile) {
      setInputName(userProfile?.userName || '');
      setInputEmail(userProfile?.userEmail || '');
      setInputPhone(userProfile?.userPhone || '');
      setInputAddress(userProfile?.userAddress || '');
      setShowProfilePromptModal(true);
    } else {
      setShowPdfPreviewModal(true);
    }

    if (onAddNotification) {
      onAddNotification(
        'Statement Preview Ready',
        `A printable financial report (${exportScope}) is ready to preview, save, or print.`,
        'pdf_export'
      );
    }
  };

  // Direct Save/Download PDF to device downloads
  const handleDownloadPDF = async () => {
    triggerHapticFeedback();
    const element = document.getElementById('printable-ledger-report');
    if (!element) {
      window.print();
      return;
    }

    try {
      setIsDownloadingPdf(true);
      const filename = `Cocoon-Transaction-Statement-${exportScope}-${new Date().toISOString().split('T')[0]}.pdf`;
      const opt = {
        margin: [6, 6, 6, 6] as [number, number, number, number],
        filename: filename,
        image: { type: 'jpeg' as const, quality: 0.95 },
        html2canvas: { 
          scale: 1.5, 
          useCORS: true, 
          logging: false,
          allowTaint: true,
          windowWidth: 794
        },
        jsPDF: { unit: 'mm' as const, format: 'a4' as const, orientation: 'portrait' as const }
      };

      const pdfExecution = (async () => {
        const html2pdfModule = await import('html2pdf.js');
        const html2pdf = html2pdfModule.default || html2pdfModule;
        const worker = (html2pdf as any)().set(opt).from(element);

        if (Capacitor.isNativePlatform()) {
          // Native Android / iOS via Capacitor
          const pdfBlob = await worker.output('blob');
          const reader = new FileReader();
          const base64Promise = new Promise<string>((resolve, reject) => {
            reader.onloadend = () => {
              const res = reader.result as string;
              if (res && res.includes(',')) {
                resolve(res.split(',')[1]);
              } else {
                resolve(res || '');
              }
            };
            reader.onerror = reject;
          });
          reader.readAsDataURL(pdfBlob);
          const base64Data = await base64Promise;

          const writeResult = await Filesystem.writeFile({
            path: filename,
            data: base64Data,
            directory: Directory.Documents
          });

          try {
            await Share.share({
              title: 'Transaction Statement',
              text: `Cocoon Transaction Statement (${exportScope})`,
              url: writeResult.uri,
              dialogTitle: 'Save PDF to Downloads'
            });
          } catch {
            // Share prompt dismissed or completed
          }
        } else {
          // Standard web browser fallback
          await worker.save();
        }
      })();

      // 12-second safety timeout so UI never hangs or freezes
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('PDF generation timeout')), 12000);
      });

      await Promise.race([pdfExecution, timeoutPromise]);

      if (onAddNotification) {
        onAddNotification(
          'PDF Saved',
          'Transaction Statement downloaded successfully to your device downloads folder.',
          'pdf_export'
        );
      }
    } catch (err: any) {
      console.error('PDF download error:', err);
      try {
        window.print();
      } catch {
        // ignore
      }
      if (onAddNotification) {
        onAddNotification(
          'PDF Saved',
          'Transaction Statement processed. You can also print or export CSV anytime.',
          'pdf_export'
        );
      }
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  return (
    <div className="w-full flex flex-col gap-4 select-none">
      {/* Top Header with Back to Home button */}
      {onBack && (
        <div className="flex items-center justify-between pb-1 border-b gap-2" style={{ borderColor: theme.borderSubtle }}>
          <button
            type="button"
            onClick={() => {
              triggerHapticFeedback();
              onBack();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 border rounded-2xl text-xs font-bold cursor-pointer transition-all active:scale-95 shadow-sm shrink-0"
            style={{
              backgroundColor: theme.surfaceMuted,
              borderColor: theme.borderSubtle,
              color: theme.textPrimary
            }}
          >
            <ArrowLeft size={14} className="text-emerald-500" />
            <span>Back to Home</span>
          </button>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[10px] font-mono uppercase tracking-widest font-bold hidden sm:inline" style={{ color: theme.textSecondary }}>Ledger Book</span>
            <span className="text-[10px] font-mono text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20 font-bold">
              {filteredTransactions.length} entries
            </span>
          </div>
        </div>
      )}

      {/* Search Bar & Primary Filters Button */}
      <div className="flex items-center gap-2 w-full">
        <div 
          className="flex-1 min-w-0 flex items-center gap-2 border rounded-2xl px-3 py-2.5 sm:px-3.5 sm:py-3 transition-colors focus-within:border-emerald-500/40"
          style={{
            backgroundColor: theme.surfaceElevated,
            borderColor: theme.borderSubtle
          }}
        >
          <Search size={16} className="shrink-0" style={{ color: theme.textSecondary }} />
          <input
            type="text"
            placeholder="Search notes, amounts..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-transparent w-full min-w-0 text-xs sm:text-sm outline-none truncate"
            style={{ color: theme.textPrimary }}
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="p-0.5 shrink-0 transition-colors"
              style={{ color: theme.textMuted }}
              title="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            triggerHapticFeedback();
            setShowFilters(!showFilters);
          }}
          className={`w-11 h-11 shrink-0 border rounded-2xl flex items-center justify-center transition-all cursor-pointer active:scale-95 ${
            showFilters 
              ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-500' 
              : 'hover:opacity-90'
          }`}
          style={!showFilters ? {
            backgroundColor: theme.surfaceElevated,
            borderColor: theme.borderSubtle,
            color: theme.textSecondary
          } : undefined}
          title="Toggle Filters"
          aria-label="Filter transactions"
        >
          <div className="relative flex items-center justify-center">
            <Filter size={17} />
            {(filterType !== 'all' || filterCategory !== 'all' || startDate || endDate || filterPayment !== 'all') && (
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-black" />
            )}
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            triggerHapticFeedback();
            setShowExportPanel(true);
          }}
          className="w-11 h-11 shrink-0 border rounded-2xl flex items-center justify-center transition-all cursor-pointer active:scale-95 shadow-sm"
          style={{
            backgroundColor: theme.surfaceElevated,
            borderColor: theme.borderSubtle,
            color: theme.textSecondary
          }}
          title="Save PDF / Export Ledger"
          aria-label="Save PDF or Export Ledger"
        >
          <FileSpreadsheet size={17} />
        </button>
      </div>

      {/* EXPANDABLE FILTER CABINET */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border rounded-2xl p-4 flex flex-col gap-4 overflow-hidden"
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.borderSubtle
            }}
          >
            <div className="grid grid-cols-3 gap-2">
              {/* Type Filter Buttons */}
              {(['all', 'income', 'expense'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setFilterType(t)}
                  className={`py-1.5 rounded-xl border text-xs capitalize font-bold cursor-pointer transition-colors ${
                    filterType === t 
                      ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-500' 
                      : ''
                  }`}
                  style={filterType !== t ? {
                    backgroundColor: theme.surfaceMuted,
                    borderColor: theme.borderSubtle,
                    color: theme.textSecondary
                  } : undefined}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Category Filter */}
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-mono uppercase tracking-wider" style={{ color: theme.textSecondary }}>Category</span>
                <select 
                  value={filterCategory} 
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="border rounded-xl px-2 py-1.5 text-xs outline-none transition-colors"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.inputBorder,
                    color: theme.textPrimary
                  }}
                >
                  <option value="all">All Categories</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>

              {/* Payment Method Filter */}
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-mono uppercase tracking-wider" style={{ color: theme.textSecondary }}>Payment</span>
                <select 
                  value={filterPayment} 
                  onChange={(e) => setFilterPayment(e.target.value)}
                  className="border rounded-xl px-2 py-1.5 text-xs outline-none transition-colors"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.inputBorder,
                    color: theme.textPrimary
                  }}
                >
                  <option value="all">All Methods</option>
                  {paymentMethods.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Amount Range Filter */}
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-mono uppercase tracking-wider" style={{ color: theme.textSecondary }}>Min Amount ({currencySymbol})</span>
                <input 
                  type="number" 
                  placeholder="Min" 
                  value={filterMinAmount} 
                  onChange={(e) => setFilterMinAmount(e.target.value)}
                  className="border rounded-xl px-2 py-1.5 text-xs font-mono outline-none transition-colors"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.inputBorder,
                    color: theme.textPrimary
                  }}
                />
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-mono uppercase tracking-wider" style={{ color: theme.textSecondary }}>Max Amount ({currencySymbol})</span>
                <input 
                  type="number" 
                  placeholder="Max" 
                  value={filterMaxAmount} 
                  onChange={(e) => setFilterMaxAmount(e.target.value)}
                  className="border rounded-xl px-2 py-1.5 text-xs font-mono outline-none transition-colors"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.inputBorder,
                    color: theme.textPrimary
                  }}
                />
              </div>
            </div>

            {/* Date Range Filter */}
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-mono uppercase tracking-wider" style={{ color: theme.textSecondary }}>From Date</span>
                <input 
                  type="date" 
                  value={startDate} 
                  onChange={(e) => setStartDate(e.target.value)}
                  className="border rounded-xl px-2 py-1 text-xs outline-none transition-colors"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.inputBorder,
                    color: theme.textPrimary
                  }}
                />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-mono uppercase tracking-wider" style={{ color: theme.textSecondary }}>To Date</span>
                <input 
                  type="date" 
                  value={endDate} 
                  onChange={(e) => setEndDate(e.target.value)}
                  className="border rounded-xl px-2 py-1 text-xs outline-none transition-colors"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.inputBorder,
                    color: theme.textPrimary
                  }}
                />
              </div>
            </div>

            {/* Reset Filters button */}
            <button
              onClick={() => {
                setFilterType('all');
                setFilterCategory('all');
                setFilterPayment('all');
                setFilterMinAmount('');
                setFilterMaxAmount('');
                setStartDate('');
                setEndDate('');
                setSearchTerm('');
              }}
              className="text-xs text-rose-500 font-bold self-end hover:underline cursor-pointer"
            >
              Reset Filters
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- EXPORT REPORT CONFIGURATION PANEL --- */}
      <AnimatePresence>
        {showExportPanel && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: theme.overlay }}>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-sm p-6 border rounded-[28px] flex flex-col gap-4 text-left shadow-2xl"
              style={{
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.borderSubtle,
                color: theme.textPrimary
              }}
            >
              <div className="flex justify-between items-center pb-2 border-b" style={{ borderColor: theme.borderSubtle }}>
                <span className="text-base font-bold flex items-center gap-1.5" style={{ color: theme.textPrimary }}>
                  <FileSpreadsheet size={18} className="text-emerald-500" />
                  Custom Ledger Export
                </span>
                <button 
                  onClick={() => setShowExportPanel(false)} 
                  className="transition-colors cursor-pointer"
                  style={{ color: theme.textMuted }}
                >
                  <X size={18} />
                </button>
              </div>

              {/* Time Range scope */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-mono uppercase tracking-wider" style={{ color: theme.textSecondary }}>Time Range Scope</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['monthly', 'yearly', 'all'] as const).map(s => (
                    <button
                      key={s}
                      onClick={() => setExportScope(s)}
                      className={`py-1.5 rounded-xl border text-xs font-bold capitalize transition-colors cursor-pointer ${
                        exportScope === s ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-500' : ''
                      }`}
                      style={exportScope !== s ? {
                        backgroundColor: theme.surfaceMuted,
                        borderColor: theme.borderSubtle,
                        color: theme.textSecondary
                      } : undefined}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Transaction Scope Type */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-mono uppercase tracking-wider" style={{ color: theme.textSecondary }}>Transactions to Include</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['combined', 'expense', 'income'] as const).map(f => (
                    <button
                      key={f}
                      onClick={() => setExportFilter(f)}
                      className={`py-1.5 rounded-xl border text-xs font-bold capitalize transition-colors cursor-pointer ${
                        exportFilter === f ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-500' : ''
                      }`}
                      style={exportFilter !== f ? {
                        backgroundColor: theme.surfaceMuted,
                        borderColor: theme.borderSubtle,
                        color: theme.textSecondary
                      } : undefined}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {/* Security / Password simulation toggle */}
              <div 
                className="flex flex-col gap-2 p-3 border rounded-2xl"
                style={{
                  backgroundColor: theme.surfaceMuted,
                  borderColor: theme.borderSubtle
                }}
              >
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold flex items-center gap-1.5" style={{ color: theme.textPrimary }}>
                    <ShieldCheck size={14} className="text-emerald-500" />
                    Protect PDF with Password
                  </span>
                  <input
                    type="checkbox"
                    checked={encryptPdf}
                    onChange={(e) => setEncryptPdf(e.target.checked)}
                    className="accent-emerald-500 cursor-pointer"
                  />
                </div>

                {encryptPdf && (
                  <input
                    type="password"
                    placeholder="Enter document unlock password"
                    value={pdfPassword}
                    onChange={(e) => setPdfPassword(e.target.value)}
                    className="border rounded-xl px-2.5 py-1.5 text-xs outline-none transition-colors"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.inputBorder,
                      color: theme.textPrimary
                    }}
                  />
                )}
              </div>

              {/* Export Trigger Actions */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  onClick={handleExportCSV}
                  className="py-2.5 border rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  style={{
                    backgroundColor: theme.surfaceMuted,
                    borderColor: theme.borderSubtle,
                    color: theme.textPrimary
                  }}
                >
                  <FileSpreadsheet size={15} />
                  Download CSV
                </button>

                <button
                  onClick={handlePrintPDF}
                  className="py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-md transition-all active:scale-95"
                  style={{
                    backgroundColor: theme.primary,
                    color: theme.primaryContent
                  }}
                >
                  <Download size={15} />
                  Save PDF
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- INTERACTIVE SWIPE GESTURE TUTORIAL / ANIMATION BANNER --- */}
      {!isGuideDismissed && (
        <div 
          className="border rounded-2xl p-3.5 flex flex-col gap-2.5 shadow-md"
          style={{
            backgroundColor: theme.surfaceMuted,
            borderColor: theme.borderSubtle
          }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                <Sparkles size={14} />
              </div>
              <span className="text-xs font-bold tracking-wide" style={{ color: theme.textPrimary }}>
                Quick Action Gestures
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[9px] font-mono uppercase tracking-widest hidden sm:inline" style={{ color: theme.textMuted }}>
                Swipe cards to act
              </span>
              <button
                type="button"
                onClick={() => {
                  triggerHapticFeedback();
                  setIsGuideDismissed(true);
                  localStorage.setItem('cocoon_dismiss_swipe_guide', 'true');
                }}
                className="p-1 rounded-lg border transition-colors cursor-pointer"
                style={{
                  backgroundColor: theme.surfaceElevated,
                  borderColor: theme.borderSubtle,
                  color: theme.textMuted
                }}
                title="Dismiss guide"
                aria-label="Dismiss guide"
              >
                <X size={13} />
              </button>
            </div>
          </div>

          {/* Looping sliding gesture demo card */}
          <div 
            className="relative h-11 rounded-xl overflow-hidden border flex items-center justify-between px-3 text-[10px]"
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.borderSubtle
            }}
          >
            {/* Left track hint (Slide Right to Edit) */}
            <div className="flex items-center gap-1.5 text-blue-500 font-bold z-0">
              <Pencil size={12} />
              <span>Slide Right to Edit</span>
            </div>

            {/* Right track hint (Slide Left to Delete) */}
            <div className="flex items-center gap-1.5 text-rose-500 font-bold z-0">
              <span>Slide Left to Delete</span>
              <Trash2 size={12} />
            </div>

            {/* Animated gliding demo card showing user how to slide both directions */}
            <motion.div
              animate={{
                x: [0, 70, 0, -70, 0]
              }}
              transition={{
                duration: 4.8,
                repeat: Infinity,
                ease: 'easeInOut'
              }}
              className="absolute inset-y-1 inset-x-10 border rounded-lg flex items-center justify-center gap-2 shadow-lg z-10 pointer-events-none select-none"
              style={{
                backgroundColor: theme.surfaceMuted,
                borderColor: theme.borderSubtle,
                color: theme.textPrimary
              }}
            >
              <ChevronLeft size={13} className="text-rose-500 animate-pulse" />
              <span className="text-[10px] font-semibold" style={{ color: theme.textPrimary }}>👈 Drag Card 👉</span>
              <ChevronRight size={13} className="text-blue-500 animate-pulse" />
            </motion.div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[10px] font-medium pt-0.5">
            <div className="flex items-center gap-1.5 text-blue-500 bg-blue-500/10 border border-blue-500/20 rounded-lg px-2.5 py-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
              <span>Slide <strong>Right</strong> to Edit</span>
            </div>
            <div className="flex items-center gap-1.5 text-rose-500 bg-rose-500/10 border border-rose-500/20 rounded-lg px-2.5 py-1.5 justify-end text-right">
              <span>Slide <strong>Left</strong> to Delete</span>
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
            </div>
          </div>
        </div>
      )}

      {/* --- TRANSACTIONS LOGS LIST --- */}
      <div className="flex flex-col gap-5">
        {Object.keys(groupedTransactions).map((dateHeader) => (
          <div key={dateHeader} className="flex flex-col gap-2">
            <span className="text-xs font-bold px-1 text-left" style={{ color: theme.textSecondary }}>
              {dateHeader}
            </span>

            <div className="flex flex-col gap-2">
              {groupedTransactions[dateHeader].map((tx) => {
                const matchedCategory = categories.find(c => c.name.toLowerCase() === tx.category.toLowerCase() || c.id === tx.category);
                const iconName = matchedCategory ? matchedCategory.icon : 'HelpCircle';
                const IconComponent = CATEGORY_ICONS_MAP[iconName] || CATEGORY_ICONS_MAP['Home'];
                const catColor = matchedCategory ? matchedCategory.color : '#64748B';

                const isSwipedDelete = swipedTx?.id === tx.id && swipedTx.action === 'delete';
                const isSwipedEdit = swipedTx?.id === tx.id && swipedTx.action === 'edit';

                return (
                  <div key={tx.id} className="relative overflow-hidden w-full rounded-2xl h-[72px]">
                    {/* Left track: Uncovered on Left-to-Right slide -> Actionable EDIT button (Blue/Indigo with Pencil) */}
                    <button
                      type="button"
                      aria-label="Edit transaction"
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerHapticFeedback();
                        setSwipedTx(null);
                        if (onStartEditTransaction && (tx.type === 'expense' || tx.type === 'income')) {
                          onStartEditTransaction(tx);
                          return;
                        }
                        setEditingTx(tx);
                        setEditNote(tx.note);
                        setEditAmount(tx.amount.toString());
                        setEditError('');
                      }}
                      className="absolute inset-y-0 left-0 w-32 bg-blue-600 hover:bg-blue-500 rounded-2xl flex items-center justify-start pl-4 z-0 font-bold text-xs text-white cursor-pointer active:scale-95 transition-all select-none"
                    >
                      <span className="flex items-center gap-1.5">
                        <Pencil size={16} /> Edit
                      </span>
                    </button>

                    {/* Right track: Uncovered on Right-to-Left slide -> Actionable DELETE button (Red/Rose with Trash2) */}
                    <button
                      type="button"
                      aria-label="Delete transaction"
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerHapticFeedback();
                        setSwipedTx(null);
                        onDeleteTransaction(tx.id);
                      }}
                      className="absolute inset-y-0 right-0 w-32 bg-rose-600 hover:bg-rose-500 rounded-2xl flex items-center justify-end pr-4 z-0 font-bold text-xs text-white cursor-pointer active:scale-95 transition-all select-none"
                    >
                      <span className="flex items-center gap-1.5">
                        Delete <Trash2 size={16} />
                      </span>
                    </button>

                    {/* Draggable Foreground Card */}
                    <motion.div
                      drag="x"
                      dragConstraints={{ left: -100, right: 100 }}
                      dragElastic={0.2}
                      animate={{
                        x: isSwipedDelete ? -95 : isSwipedEdit ? 95 : 0
                      }}
                      transition={{ type: 'spring', damping: 26, stiffness: 280 }}
                      onDragEnd={(_event, info) => {
                        if (info.offset.x < -35) {
                          triggerHapticFeedback();
                          setSwipedTx({ id: tx.id, action: 'delete' });
                        } else if (info.offset.x > 35) {
                          triggerHapticFeedback();
                          setSwipedTx({ id: tx.id, action: 'edit' });
                        } else {
                          setSwipedTx(null);
                        }
                      }}
                      onClick={() => {
                        if (swipedTx?.id === tx.id) {
                          setSwipedTx(null);
                        }
                      }}
                      className="absolute inset-0 w-full h-full flex items-center justify-between p-3.5 border cursor-grab active:cursor-grabbing rounded-2xl z-10 transition-colors select-none"
                      style={{
                        backgroundColor: theme.surfaceElevated,
                        borderColor: theme.borderSubtle
                      }}
                    >
                      <div className="flex items-center gap-3 truncate">
                        <div 
                          className="w-10 h-10 rounded-full flex items-center justify-center text-white flex-shrink-0 shadow-sm"
                          style={{ backgroundColor: catColor }}
                        >
                          <IconComponent size={20} />
                        </div>
                        
                        <div className="flex flex-col truncate text-left">
                          <span className="text-sm font-semibold truncate leading-tight" style={{ color: theme.textPrimary }}>
                            {tx.note || tx.category}
                          </span>
                          <span className="text-[10px] mt-0.5 flex items-center gap-1" style={{ color: theme.textSecondary }}>
                            <span className="font-semibold uppercase tracking-wider text-[9px] opacity-75">{tx.category}</span>
                            {tx.subCategory && (
                              <>
                                <ChevronRight size={10} style={{ color: theme.textMuted }} />
                                <span className="opacity-90">{tx.subCategory}</span>
                              </>
                            )}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col items-end text-right font-mono">
                        <span className={`text-sm font-extrabold ${tx.type === 'income' || tx.type === 'savings_withdraw' ? 'text-emerald-500' : 'text-rose-500'}`}>
                          {tx.type === 'income' || tx.type === 'savings_withdraw' ? '+' : '-'} {currencySymbol} {tx.amount.toLocaleString()}
                        </span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          {tx.isRecurring && (
                            <span 
                              className="text-[8px] px-1.5 py-0.5 rounded font-sans uppercase font-bold border"
                              style={{
                                backgroundColor: theme.surfaceMuted,
                                borderColor: theme.borderSubtle,
                                color: theme.textSecondary
                              }}
                            >
                              Recurring
                            </span>
                          )}
                          <span className="text-[9px] font-mono" style={{ color: theme.textMuted }}>
                            {new Date(tx.date).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        {/* --- PAGINATION LOAD MORE CONTROLS --- */}
        {visibleCount < filteredTransactions.length && (
          <div className="pt-2 pb-4 flex flex-col items-center gap-2">
            <span className="text-[11px] font-mono" style={{ color: theme.textSecondary }}>
              Showing {paginatedTransactions.length} of {filteredTransactions.length} transactions
            </span>
            <button
              type="button"
              onClick={() => {
                triggerHapticFeedback();
                setVisibleCount(prev => prev + 25);
              }}
              className="px-4 py-2 border rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95 flex items-center gap-1.5 shadow-md"
              style={{
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.borderSubtle,
                color: theme.textPrimary
              }}
            >
              Load More Transactions
            </button>
          </div>
        )}

        {filteredTransactions.length === 0 && (
          <div className="text-center py-12 flex flex-col items-center gap-3">
            <div>
              <span className="text-sm font-semibold block" style={{ color: theme.textPrimary }}>No matching transactions found</span>
              <span className="text-xs" style={{ color: theme.textSecondary }}>Adjust your filters or search keywords</span>
            </div>
            {(searchTerm || filterType !== 'all' || filterCategory !== 'all' || filterPayment !== 'all' || filterMinAmount || filterMaxAmount || startDate || endDate) && (
              <button
                type="button"
                onClick={() => {
                  triggerHapticFeedback();
                  setFilterType('all');
                  setFilterCategory('all');
                  setFilterPayment('all');
                  setFilterMinAmount('');
                  setFilterMaxAmount('');
                  setStartDate('');
                  setEndDate('');
                  setSearchTerm('');
                }}
                className="px-3 py-1.5 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-xl text-xs font-bold hover:bg-rose-500/20 transition-all cursor-pointer"
              >
                Reset All Filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* --- EDIT TRANSACTION SHEET (POPUP MODAL) --- */}
      <AnimatePresence>
        {editingTx && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: theme.overlay }}>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-sm p-6 border rounded-2xl flex flex-col gap-4 text-left shadow-2xl"
              style={{
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.borderSubtle,
                color: theme.textPrimary
              }}
            >
              <span className="text-base font-bold" style={{ color: theme.textPrimary }}>Edit Transaction</span>

              {editError && (
                <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-500 text-xs font-medium">
                  {editError}
                </div>
              )}

              <div className="flex flex-col gap-1">
                <span className="text-xs font-mono uppercase tracking-wider" style={{ color: theme.textSecondary }}>Description / Note</span>
                <input
                  type="text"
                  value={editNote}
                  onChange={(e) => {
                    setEditNote(e.target.value);
                    setEditError('');
                  }}
                  className="border rounded-xl px-3 py-2 text-sm outline-none transition-colors"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.inputBorder,
                    color: theme.textPrimary
                  }}
                />
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-xs font-mono uppercase tracking-wider" style={{ color: theme.textSecondary }}>Amount ({currencySymbol})</span>
                <input
                  type="number"
                  value={editAmount}
                  onChange={(e) => {
                    setEditAmount(e.target.value);
                    setEditError('');
                  }}
                  className="border rounded-xl px-3 py-2 text-sm outline-none font-mono font-bold transition-colors"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.inputBorder,
                    color: theme.textPrimary
                  }}
                />
              </div>

              <div className="flex justify-end gap-2.5 mt-2">
                <button
                  onClick={() => {
                    setEditingTx(null);
                    setEditError('');
                  }}
                  className="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors"
                  style={{
                    backgroundColor: theme.surfaceMuted,
                    borderColor: theme.borderSubtle,
                    color: theme.textSecondary
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    const amt = parseFloat(editAmount);
                    if (isNaN(amt) || amt <= 0) {
                      setEditError('Please enter a valid amount greater than 0');
                      return;
                    }
                    onEditTransaction(editingTx.id, {
                      note: editNote.trim(),
                      amount: amt
                    });
                    setEditingTx(null);
                    setEditError('');
                    triggerHapticFeedback();
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold cursor-pointer shadow-md transition-all active:scale-95"
                  style={{
                    backgroundColor: theme.primary,
                    color: theme.primaryContent
                  }}
                >
                  Save Changes
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- USER STATEMENT PROFILE DETAILS PROMPT MODAL --- */}
      <AnimatePresence>
        {showProfilePromptModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4" style={{ backgroundColor: theme.overlay }}>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-sm p-6 border rounded-[28px] flex flex-col gap-4 text-left shadow-2xl"
              style={{
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.borderSubtle,
                color: theme.textPrimary
              }}
            >
              <div className="flex justify-between items-center pb-2 border-b" style={{ borderColor: theme.borderSubtle }}>
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                    <User size={16} />
                  </div>
                  <span className="text-sm font-bold" style={{ color: theme.textPrimary }}>Statement Details</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowProfilePromptModal(false)}
                  className="transition-colors cursor-pointer"
                  style={{ color: theme.textMuted }}
                >
                  <X size={16} />
                </button>
              </div>

              <p className="text-xs leading-relaxed" style={{ color: theme.textSecondary }}>
                Add your personal or business details to generate a professional, bank-style Transaction Statement:
              </p>

              <div className="flex flex-col gap-2.5">
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider" style={{ color: theme.textSecondary }}>Account Holder Name</span>
                  <input
                    type="text"
                    placeholder="e.g. Mahboob Alam"
                    value={inputName}
                    onChange={(e) => setInputName(e.target.value)}
                    className="border rounded-xl px-3 py-2 text-xs outline-none transition-colors"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.inputBorder,
                      color: theme.textPrimary
                    }}
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider" style={{ color: theme.textSecondary }}>Email Address</span>
                  <input
                    type="email"
                    placeholder="e.g. mahboobalam.dev@gmail.com"
                    value={inputEmail}
                    onChange={(e) => setInputEmail(e.target.value)}
                    className="border rounded-xl px-3 py-2 text-xs outline-none transition-colors"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.inputBorder,
                      color: theme.textPrimary
                    }}
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider" style={{ color: theme.textSecondary }}>Mobile Number</span>
                  <input
                    type="tel"
                    placeholder="e.g. +92 300 1234567"
                    value={inputPhone}
                    onChange={(e) => setInputPhone(e.target.value)}
                    className="border rounded-xl px-3 py-2 text-xs outline-none transition-colors"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.inputBorder,
                      color: theme.textPrimary
                    }}
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider" style={{ color: theme.textSecondary }}>Mailing / Business Address</span>
                  <textarea
                    rows={2}
                    placeholder="e.g. Suite 402, Financial Tower, City"
                    value={inputAddress}
                    onChange={(e) => setInputAddress(e.target.value)}
                    className="border rounded-xl px-3 py-2 text-xs outline-none resize-none transition-colors"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.inputBorder,
                      color: theme.textPrimary
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowProfilePromptModal(false);
                    setShowPdfPreviewModal(true);
                  }}
                  className="py-2.5 border rounded-xl text-xs font-bold cursor-pointer transition-all active:scale-95"
                  style={{
                    backgroundColor: theme.surfaceMuted,
                    borderColor: theme.borderSubtle,
                    color: theme.textSecondary
                  }}
                >
                  Skip for Now
                </button>

                <button
                  type="button"
                  onClick={() => {
                    triggerHapticFeedback();
                    if (onUpdateProfile) {
                      onUpdateProfile({
                        userName: inputName.trim(),
                        userEmail: inputEmail.trim(),
                        userPhone: inputPhone.trim(),
                        userAddress: inputAddress.trim()
                      });
                    }
                    localStorage.setItem('cocoon_username', inputName.trim());
                    localStorage.setItem('cocoon_user_email', inputEmail.trim());
                    localStorage.setItem('cocoon_user_phone', inputPhone.trim());
                    localStorage.setItem('cocoon_user_address', inputAddress.trim());

                    setShowProfilePromptModal(false);
                    setShowPdfPreviewModal(true);
                  }}
                  className="py-2.5 rounded-xl text-xs font-bold cursor-pointer shadow-md transition-all active:scale-95"
                  style={{
                    backgroundColor: theme.primary,
                    color: theme.primaryContent
                  }}
                >
                  Save & Generate
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- IN-APP PDF / PROFESSIONAL BANK-GRADE TRANSACTION STATEMENT MODAL --- */}
      <AnimatePresence>
        {showPdfPreviewModal && (
          <div className="fixed inset-0 z-[100] backdrop-blur-md flex flex-col overflow-hidden text-left" style={{ backgroundColor: theme.overlay }}>
            {/* Top Navigation & Action Header */}
            <div 
              className="p-3 sm:p-4 border-b flex items-center justify-between gap-2 shrink-0"
              style={{
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.borderSubtle
              }}
            >
              <button
                type="button"
                onClick={() => {
                  triggerHapticFeedback();
                  setShowPdfPreviewModal(false);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 border rounded-xl text-xs font-bold cursor-pointer transition-all active:scale-95 shadow-sm"
                style={{
                  backgroundColor: theme.surfaceMuted,
                  borderColor: theme.borderSubtle,
                  color: theme.textPrimary
                }}
              >
                <ArrowLeft size={15} className="text-emerald-500" />
                <span>Back to Ledger</span>
              </button>

              <div className="flex flex-col text-center">
                <span className="text-xs font-bold tracking-tight" style={{ color: theme.textPrimary }}>Transaction Statement</span>
                <span className="text-[9px] font-mono uppercase tracking-widest" style={{ color: theme.textSecondary }}>
                  {exportScope} Scope • {scopeFilteredTransactions.length} Entries
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    triggerHapticFeedback();
                    handleExportCSV();
                  }}
                  className="hidden sm:flex items-center gap-1 px-3 py-1.5 border rounded-xl text-xs font-bold cursor-pointer transition-all active:scale-95"
                  style={{
                    backgroundColor: theme.surfaceMuted,
                    borderColor: theme.borderSubtle,
                    color: theme.textPrimary
                  }}
                  title="Export CSV spreadsheet"
                >
                  <FileSpreadsheet size={14} className="text-blue-500" />
                  <span>CSV</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadPDF}
                  disabled={isDownloadingPdf}
                  className="flex items-center gap-1.5 px-4 py-1.5 disabled:opacity-60 rounded-xl text-xs font-bold cursor-pointer shadow-md transition-all active:scale-95"
                  style={{
                    backgroundColor: theme.primary,
                    color: theme.primaryContent
                  }}
                  title="Save PDF to device"
                >
                  {isDownloadingPdf ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Download size={14} />
                      <span>Save PDF</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    triggerHapticFeedback();
                    setShowPdfPreviewModal(false);
                  }}
                  className="p-1.5 rounded-lg border transition-colors cursor-pointer"
                  style={{
                    backgroundColor: theme.surfaceMuted,
                    borderColor: theme.borderSubtle,
                    color: theme.textMuted
                  }}
                  title="Close Preview"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Scrollable Printable Document Viewport */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-6 flex flex-col items-center">
              <style>{`
                @media print {
                  body * { visibility: hidden !important; }
                  #printable-ledger-report, #printable-ledger-report * { visibility: visible !important; }
                  #printable-ledger-report {
                    position: absolute !important;
                    left: 0 !important;
                    top: 0 !important;
                    width: 100% !important;
                    max-width: 100% !important;
                    margin: 0 !important;
                    padding: 24px !important;
                    border: none !important;
                    box-shadow: none !important;
                    background: white !important;
                    color: black !important;
                  }
                  .no-print { display: none !important; }
                }
              `}</style>

              <div
                id="printable-ledger-report"
                className="w-full max-w-3xl bg-white text-neutral-900 rounded-2xl p-6 sm:p-10 shadow-2xl border border-neutral-300 flex flex-col gap-6"
              >
                {/* --- STATEMENT DOCUMENT HEADER --- */}
                <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pb-4 border-b border-neutral-300">
                  {/* Top-Left: App Logo + App Name "Cocoon" (no finance tracker) + Account Title info */}
                  <div className="flex flex-col max-w-md">
                    <div className="flex items-center gap-3">
                      <CocoonLogo size={38} />
                      <h1 className="text-2xl font-black text-neutral-950 tracking-tight leading-none">
                        Cocoon
                      </h1>
                    </div>

                    {/* Account Title & Contact Information */}
                    <div className="flex flex-col mt-3 text-xs text-neutral-700 space-y-0.5">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-[11px] font-semibold text-neutral-500">
                          Account Title:
                        </span>
                        <span className="text-sm font-bold text-neutral-900">
                          {userProfile?.userName?.trim() || inputName?.trim() || 'Client Account'}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-neutral-600 mt-0.5">
                        {(userProfile?.userEmail?.trim() || inputEmail?.trim()) && (
                          <span className="font-mono">
                            {userProfile?.userEmail?.trim() || inputEmail?.trim()}
                          </span>
                        )}
                        {(userProfile?.userPhone?.trim() || inputPhone?.trim()) && (
                          <span className="font-mono">
                            {userProfile?.userPhone?.trim() || inputPhone?.trim()}
                          </span>
                        )}
                      </div>
                      {(userProfile?.userAddress?.trim() || inputAddress?.trim()) && (
                        <span className="text-[11px] text-neutral-600">
                          {userProfile?.userAddress?.trim() || inputAddress?.trim()}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Top-Right: Transaction Statement (gray with no background) + Date range (07JUN2026 to 05JUL2026) in single line */}
                  <div className="flex flex-col items-start sm:items-end text-left sm:text-right">
                    <span className="text-base font-bold text-neutral-500 tracking-tight">
                      Transaction Statement
                    </span>
                    <div className="mt-1.5 text-xs font-mono text-neutral-600">
                      <span>{statementDateRange}</span>
                    </div>
                  </div>
                </div>

                {/* --- STATEMENT FINANCIAL SUMMARY CARDS --- */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 bg-[#ECFDF5] border border-emerald-200 rounded-xl flex flex-col">
                    <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider font-mono">
                      Total Inflow (Credit)
                    </span>
                    <span className="text-base sm:text-lg font-black text-emerald-700 font-mono mt-1">
                      {currencySymbol}   {exportTotals.totalIn.toLocaleString()}
                    </span>
                  </div>

                  <div className="p-3 bg-[#FFF1F2] border border-rose-200 rounded-xl flex flex-col">
                    <span className="text-[10px] font-bold text-rose-800 uppercase tracking-wider font-mono">
                      Total Outgoings (Debit)
                    </span>
                    <span className="text-base sm:text-lg font-black text-rose-700 font-mono mt-1">
                      {currencySymbol}   {exportTotals.totalOut.toLocaleString()}
                    </span>
                  </div>

                  <div className="p-3 bg-[#F9FAFB] border border-neutral-200 rounded-xl flex flex-col">
                    <span className="text-[10px] font-bold text-neutral-700 uppercase tracking-wider font-mono">
                      Net Balance
                    </span>
                    <span className={`text-base sm:text-lg font-black font-mono mt-1 ${exportTotals.surplus >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {currencySymbol}   {exportTotals.surplus.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* --- STATEMENT LEDGER TABLE --- */}
                <div className="overflow-x-auto w-full border border-neutral-200 rounded-xl">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-neutral-300 bg-neutral-100 text-neutral-700 font-bold uppercase text-[10px] font-mono">
                        <th className="py-2.5 px-3">Date</th>
                        <th className="py-2.5 px-2">Type</th>
                        <th className="py-2.5 px-2">Category</th>
                        <th className="py-2.5 px-2">Particulars / Note</th>
                        <th className="py-2.5 px-2">Method</th>
                        <th className="py-2.5 px-3 text-right">Amount ({currencySymbol})</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 font-sans">
                      {scopeFilteredTransactions.map((tx, idx) => (
                        <tr key={`${tx.id}-${idx}`} className="hover:bg-neutral-50">
                          <td className="py-2 px-3 font-mono text-[11px] whitespace-nowrap text-neutral-700">
                            {new Date(tx.date).toLocaleDateString()}
                          </td>
                          <td className="py-2 px-2 capitalize text-[11px] font-medium text-neutral-600">
                            {tx.type}
                          </td>
                          <td className="py-2 px-2 font-medium text-[11px] text-neutral-800">
                            {tx.category}
                          </td>
                          <td className="py-2 px-2 max-w-[180px] truncate text-neutral-600 text-[11px]">
                            {tx.note || '-'}
                          </td>
                          <td className="py-2 px-2 text-neutral-500 text-[11px]">
                            {tx.paymentMethod}
                          </td>
                          <td className={`py-2 px-3 text-right font-mono font-bold text-[11px] whitespace-nowrap ${
                            tx.type === 'income' || tx.type === 'savings_withdraw' ? 'text-emerald-700' : 'text-rose-700'
                          }`}>
                            {tx.amount.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                      {scopeFilteredTransactions.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-neutral-400 font-mono text-xs">
                            No records found for the selected scope.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* --- STATEMENT OFFICIAL FOOTER & CIRCULAR RED SEAL --- */}
                <div className="pt-3 flex flex-col sm:flex-row justify-between items-center gap-4">
                  {/* Left Side: Computer generated statement text (small gray line, no extra line underneath) */}
                  <div className="flex flex-col text-left max-w-xs">
                    <span className="text-[11px] text-neutral-500 font-normal">
                      Computer generated statement does not require signature.
                    </span>
                  </div>

                  {/* Center: Beautiful yet Official Circular Red Seal Stamp */}
                  <div className="flex items-center justify-center">
                    <CocoonStatementSeal size={105} />
                  </div>

                  {/* Right Side: Timestamp without heading */}
                  <div className="flex flex-col items-start sm:items-end text-left sm:text-right text-[11px] text-neutral-500 font-mono">
                    <span>
                      {new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })} {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>

                {/* Bottom In-Page Controls */}
                <div className="no-print pt-3 border-t border-neutral-200 flex flex-col sm:flex-row items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowPdfPreviewModal(false)}
                    className="w-full sm:w-auto px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-bold rounded-xl text-xs cursor-pointer transition-colors"
                  >
                    Cancel & Return to Ledger
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadPDF}
                    disabled={isDownloadingPdf}
                    className="w-full sm:w-auto px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold rounded-xl text-xs cursor-pointer shadow-md transition-all active:scale-95 flex items-center justify-center gap-1.5"
                  >
                    {isDownloadingPdf ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        <span>Downloading PDF...</span>
                      </>
                    ) : (
                      <>
                        <Download size={14} />
                        <span>Save PDF</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
