import { householdPath } from '../api'
import { cents, dateLabel, money, monthStart, today } from '../format'
import { useQuery } from '../useQuery'
import type { Account, Analytics, Category, Household, Page, Transaction, User } from '../types'
import { accountTypes, operationTypes } from '../types'
import { Empty, ErrorBox, Loading, PageHeader } from '../components/ui'
import DefaultsButton from '../components/DefaultsButton'

export function TransactionTable({ rows, accounts, categories, actions }: {
  rows: Transaction[]; accounts: Account[]; categories: Category[];
  actions?: (row: Transaction) => React.ReactNode
}) {
  return <div className="table-scroll"><table className="data-table"><thead><tr><th>Операция</th><th>Счёт</th><th>Дата</th><th className="right">Сумма</th>{actions && <th className="right">Действия</th>}</tr></thead><tbody>
    {rows.map(row => {
      const account = accounts.find(x => x.id === row.account_id)?.name || 'Счёт №' + row.account_id
      const destination = accounts.find(x => x.id === row.destination_account_id)?.name || 'Счёт №' + row.destination_account_id
      const category = categories.find(x => x.id === row.category_id)?.name || operationTypes[row.type]
      return <tr key={row.id}><td><div className="tx-main"><span className={'tx-icon ' + row.type.toLowerCase()}>{row.type === 'INCOME' ? '↗' : row.type === 'EXPENSE' ? '↘' : '⇄'}</span><div><strong>{category}</strong><small>{row.comment || operationTypes[row.type]}</small><small className="mobile-tx-detail">{dateLabel(row.date)} · {account}{row.type === 'TRANSFER' ? ' → '+destination : ''}</small></div></div></td><td>{account}{row.type === 'TRANSFER' && <small className="block">→ {destination}</small>}</td><td className="nowrap muted">{dateLabel(row.date)}</td><td className={'right nowrap amount ' + row.type.toLowerCase()}>{row.type === 'INCOME' ? '+' : row.type === 'EXPENSE' ? '−' : ''}{money(row.amount)}</td>{actions && <td className="right">{actions(row)}</td>}</tr>
    })}
  </tbody></table></div>
}

export function CashflowChart({ data }: { data: Analytics }) {
  const values = data.daily
  const max = Math.max(1, ...values.flatMap(d => [Number(d.income), Number(d.expense)]))
  const labels = new Set([0, Math.floor((values.length - 1) / 2), values.length - 1])
  const hasData = values.some(d => Number(d.income) || Number(d.expense))
  return <div className="cash-chart">
    <div className="chart-caption"><span><i className="dot income"/>Доходы</span><span><i className="dot expense"/>Расходы</span></div>
    {!hasData ? <div className="chart-empty">Пока нет доходов и расходов за этот период</div> : <div className="chart-area">
      {values.map((row, i) => <div key={row.date} className="bar-col" title={dateLabel(row.date)+' — доходы '+money(row.income)+', расходы '+money(row.expense)}><div className="bar-pair"><i className="income" style={{height: (Number(row.income) / max * 100) + '%'}}/><i className="expense" style={{height: (Number(row.expense) / max * 100) + '%'}}/></div>{labels.has(i) && <small>{row.date.slice(8)}</small>}</div>)}
    </div>}
  </div>
}

export default function Dashboard({ household, user, accounts, categories, revision, onRefresh, onNavigate, onNewTransaction }: {
  household: Household; user: User; accounts: Account[]; categories: Category[]; revision: number;
  onRefresh: () => void; onNavigate: (page: 'accounts' | 'transactions' | 'categories' | 'analytics') => void; onNewTransaction: () => void;
}) {
  const analytics = useQuery<Analytics>(householdPath(household.id, '/analytics?date_from='+monthStart()+'&date_to='+today()), revision)
  const transactions = useQuery<Page<Transaction>>(householdPath(household.id, '/transactions?limit=5'), revision)
  const balance = accounts.reduce((sum, account) => sum + cents(account.balance), 0n)
  const name = user.name.split(' ')[0]
  const active = accounts.filter(a => !a.is_archived)
  return <>
    <PageHeader title={'Привет, '+name+'!'} description={'Ваши финансы · '+new Intl.DateTimeFormat('ru-RU',{month:'long',year:'numeric'}).format(new Date())}
      actions={<button className="primary" onClick={onNewTransaction}>＋ Новая операция</button>} />
    <div className="metrics">
      <section className="metric main-metric"><span className="metric-label">Общий остаток</span><strong>{money(balance)}</strong><small>{accounts.length} счетов · включая архивные</small><span className="metric-decoration">₽</span></section>
      <section className="metric"><span className="metric-label"><span className="metric-icon positive">↗</span> Доходы за месяц</span><strong className="positive">{analytics.data ? money(analytics.data.income) : '—'}</strong><small>С начала месяца</small></section>
      <section className="metric"><span className="metric-label"><span className="metric-icon negative">↘</span> Расходы за месяц</span><strong className="negative">{analytics.data ? money(analytics.data.expense) : '—'}</strong><small>С начала месяца</small></section>
    </div>
    <div className="dashboard-grid">
      <section className="panel"><div className="section-title"><h2>Денежный поток</h2><button className="text-button" onClick={()=>onNavigate('analytics')}>Подробнее →</button></div>
        <ErrorBox message={analytics.error} retry={onRefresh}/>{analytics.loading ? <Loading/> : analytics.data && <CashflowChart data={analytics.data}/>}
      </section>
      <section className="panel"><div className="section-title"><h2>Мои счета</h2>{household.role==='OWNER' && <button className="text-button" onClick={()=>onNavigate('accounts')}>Управлять →</button>}</div>
        {active.length ? <div className="account-mini-list">{active.slice(0,4).map(a=><div className="account-mini" key={a.id}><span className="account-symbol">{a.type==='CASH'?'₽':a.type==='SAVINGS'?'◈':'▤'}</span><div><strong>{a.name}</strong><small>{accountTypes[a.type]}</small></div><b>{money(a.balance)}</b></div>)}</div> : <Empty title="Нет активных счетов" text="Добавьте счёт, чтобы начать учёт." action={household.role==='OWNER'&&<button className="secondary" onClick={()=>onNavigate('accounts')}>Добавить счёт</button>}/>}
        {active.length > 4 && <button className="text-button" onClick={()=>onNavigate('accounts')}>Все счета</button>}
      </section>
    </div>
    {(!active.length||!categories.some(c=>!c.is_archived)) && household.role==='OWNER' && <div className="help-note"><div><strong>Заполните справочники автоматически</strong><small>Основные категории и недостающие типы счетов можно добавить одним нажатием.</small></div><DefaultsButton householdId={household.id} onChange={onRefresh}/></div>}
    {active.length>0&&active.every(a=>cents(a.balance)===0n)&&transactions.data?.total===0&&household.role==='OWNER'&&<div className="help-note"><div><strong>Укажите фактические начальные остатки</strong><small>Счета созданы с остатком 0 ₽. Измените остатки в разделе «Счета» или внесите первый доход.</small></div><button className="secondary" onClick={()=>onNavigate('accounts')}>Настроить остатки</button></div>}
    <section className="panel"><div className="section-title"><h2>Последние операции</h2><button className="text-button" onClick={()=>onNavigate('transactions')}>Вся история →</button></div>
      <ErrorBox message={transactions.error} retry={onRefresh}/>{transactions.loading ? <Loading/> : transactions.data && (transactions.data.items.length ? <TransactionTable rows={transactions.data.items} accounts={accounts} categories={categories}/> : <Empty title="Операций пока нет" text="Добавьте первый доход, расход или перевод." action={<button className="secondary" onClick={onNewTransaction}>Новая операция</button>}/>)}
    </section>
  </>
}
