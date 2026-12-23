export type Role = 'OWNER' | 'MEMBER'
export type AccountType = 'CASH' | 'BANK' | 'CARD' | 'SAVINGS'
export type OperationType = 'INCOME' | 'EXPENSE' | 'TRANSFER'
export type CategoryType = Exclude<OperationType, 'TRANSFER'>
export type User = { id: number; name: string; email: string; created_at: string }
export type Household = { id: number; name: string; role: Role; created_at: string }
export type Member = { id: number; user_id: number; name: string; email: string; role: Role; status: string }
export type Invitation = { id: number; household_id: number; household_name: string; status: string; expires_at: string }
export type Account = { id: number; household_id: number; name: string; type: AccountType; initial_balance: string; balance: string; is_archived: boolean }
export type Category = { id: number; household_id: number; name: string; type: CategoryType; is_archived: boolean }
export type Counterparty = { id: number; household_id: number; name: string; description: string | null }
export type Transaction = {
  id: number; household_id: number; user_id: number; type: OperationType; account_id: number;
  amount: string; date: string; destination_account_id: number | null; category_id: number | null;
  counterparty_id: number | null; comment: string | null; recurring_payment_id: number | null; planned_date: string | null;
}
export type Page<T> = { items: T[]; total: number; limit: number; offset: number }
export type Analytics = {
  date_from: string; date_to: string; income: string; expense: string; net: string;
  balance_start: string; balance_end: string;
  daily: { date: string; income: string; expense: string; balance: string }[];
  categories: { category_id: number; name: string; type: CategoryType; amount: string }[];
}
export type NotificationItem = { id: number; household_id: number; user_id: number; type: string; message: string; is_read: boolean; created_at: string }
export type NotificationPage = Page<NotificationItem> & { unread_count: number }
export const accountTypes: Record<AccountType, string> = { CASH: 'Наличные', BANK: 'Банковский счёт', CARD: 'Карта', SAVINGS: 'Накопительный' }
export const operationTypes: Record<OperationType, string> = { INCOME: 'Доход', EXPENSE: 'Расход', TRANSFER: 'Перевод' }
export const roleNames: Record<Role, string> = { OWNER: 'Владелец', MEMBER: 'Участник' }

export type BudgetLimit = { id: number; category_id: number; amount: string; spent: string; remaining: string; exceeded: boolean }
export type Budget = { id: number; household_id: number; month: string; total_amount: string; spent: string; remaining: string; exceeded: boolean; limits: BudgetLimit[] }
export type GoalStatus = 'ACTIVE' | 'COMPLETED' | 'ARCHIVED'
export type Goal = {
  id: number; household_id: number; account_id: number; name: string; target_amount: string;
  target_date: string | null; status: GoalStatus; current_amount: string; remaining: string; progress_percent: string; reached: boolean
}
export type Frequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'
export type RecurringPayment = {
  id: number; household_id: number; name: string; type: CategoryType; account_id: number; category_id: number;
  amount: string; frequency: Frequency; next_date: string; is_active: boolean; is_due: boolean
}
export const goalStatuses: Record<GoalStatus, string> = { ACTIVE:'Активна',COMPLETED:'Завершена',ARCHIVED:'В архиве' }
export const frequencies: Record<Frequency,string> = { DAILY:'Ежедневно',WEEKLY:'Еженедельно',MONTHLY:'Ежемесячно',YEARLY:'Ежегодно' }
