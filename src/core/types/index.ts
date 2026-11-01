/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type TransactionType = 'income' | 'expense' | 'transfer' | 'savings_deposit' | 'savings_withdraw';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  currency: string;
  date: string; // ISO format: YYYY-MM-DDTHH:mm:ss
  note: string;
  category: string; // Category name or ID
  subCategory?: string; // Optional sub-category name
  walletId: string; // Source wallet
  toWalletId?: string; // Destination wallet (for transfers)
  paymentMethod: string; // Cash, Credit Card, UPI, etc.
  attachment?: string; // base64 or object URL of a photo
  isRecurring: boolean;
  recurrence?: 'daily' | 'weekly' | 'monthly' | 'yearly';
  savingsGoalId?: string; // Associated savings goal (for savings transfers)
}

export interface Category {
  id: string;
  name: string;
  type: 'income' | 'expense';
  icon: string; // Lucide icon name
  color: string; // Hex color code or tailwind color class
  parentId?: string | null; // For sub-categories
  isCustom: boolean;
  isEnabled: boolean;
}

export interface Wallet {
  id: string;
  name: string;
  type: 'cash' | 'bank' | 'card' | 'savings';
  balance: number;
  color: string; // Tailwind color class or hex
}

export interface Budget {
  id: string;
  categoryId: string; // Category ID
  amount: number;
  month: string; // YYYY-MM format
  rollover: boolean;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  color: string;
  deadline?: string;
}

export interface BillReminder {
  id: string;
  title: string;
  amount: number;
  dueDate: string; // YYYY-MM-DD
  categoryId: string;
  isPaid: boolean;
  recurrence: 'monthly' | 'one-time';
}

export type BackupSchedule = 'daily' | 'weekly' | 'monthly' | 'none';

export interface AppSettings {
  currencySymbol: string;
  currencyCode: string;
  currencyFormat: 'symbol-amount' | 'amount-symbol';
  decimalPlaces: number;
  firstDayOfWeek: 'monday' | 'sunday';
  pinCode?: string; // Legacy plaintext PIN (migrated and deleted upon first launch)
  pinSalt?: string; // Cryptographic 16-byte salt (hex) for PBKDF2
  pinHash?: string; // PBKDF2-HMAC-SHA256 derived hash (hex)
  isPinConfigured?: boolean; // Secure flag indicating PIN authentication is active
  biometricsEnabled: boolean;
  accentColor: string; // Hex color code
  themeMode: 'light' | 'dark' | 'system';
  backupSchedule: BackupSchedule;
  lastBackupTimestamp?: string;
  lastBackupStatus?: 'success' | 'failed' | 'never';
  lastBackupId?: string;
  autoBackupTrigger?: 'periodic' | 'change_count' | 'both';
  autoBackupChangeThreshold?: number;
  unsavedChangeCount?: number;
  isFirstTime: boolean;
  isBusinessModeEnabled?: boolean; // Controls visibility of business management tools on profile
  vaultPassword?: string; // Persistent passcode for savings vault
  userName?: string;
  userEmail?: string;
  userPhone?: string;
  userAddress?: string;
}

export type NotificationType = 'backup_export' | 'backup_import' | 'pdf_export' | 'excel_export' | 'system';

export interface InAppNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  type: NotificationType;
  unread: boolean;
}

export interface AppState {
  transactions: Transaction[];
  categories: Category[];
  subCategories: Category[];
  wallets: Wallet[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  reminders: BillReminder[];
  settings: AppSettings;
}
