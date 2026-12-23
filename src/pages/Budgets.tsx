import { useState } from 'react'
import { householdPath, send } from '../api'
import { cents, inputMoney, money, monthLabel, percentOf, shiftMonth, today } from '../format'
import type { Budget, Category, Household } from '../types'
import { useQuery } from '../useQuery'
import { Empty, ErrorBox, Field, FormPanel, Loading, Modal, PageHeader } from '../components/ui'
import ProgressBar from '../components/ProgressBar'

type LimitDraft={key:number;category_id:number;amount:string}

function BudgetEditor({household,budget,month,categories,onClose,onChange}:{
  household:Household;budget:Budget|undefined;month:string;categories:Category[];onClose:()=>void;onChange:()=>void
}){
  const [limits,setLimits]=useState<LimitDraft[]>(budget?.limits.map(l=>({key:l.id,category_id:l.category_id,amount:l.amount}))||[])
  const [nextKey,setNextKey]=useState(-1)
  const expenses=categories.filter(c=>c.type==='EXPENSE')
  const available=expenses.filter(c=>!c.is_archived&&!limits.some(l=>l.category_id===c.id))
  function update(key:number,change:Partial<LimitDraft>){setLimits(rows=>rows.map(row=>row.key===key?{...row,...change}:row))}
  function add(){if(!available.length)return;setLimits(rows=>[...rows,{key:nextKey,category_id:available[0].id,amount:''}]);setNextKey(k=>k-1)}
  return <Modal title={'Бюджет · '+monthLabel(month)} onClose={onClose}><FormPanel onCancel={onClose} onSubmit={async data=>{
    const total_amount=inputMoney(String(data.get('total')),false)
    const result=limits.map(l=>({category_id:l.category_id,amount:inputMoney(l.amount,false)}))
    if(new Set(result.map(l=>l.category_id)).size!==result.length)throw new Error('Категории лимитов не должны повторяться.')
    if(result.reduce((sum,l)=>sum+cents(l.amount),0n)>cents(total_amount))throw new Error('Сумма лимитов не может превышать общий бюджет.')
    await send(householdPath(household.id,'/budgets/'+month),'PUT',{total_amount,limits:result});onClose();onChange()
  }}>
    <Field label="Общий бюджет на месяц, ₽"><input name="total" required inputMode="decimal" defaultValue={budget?.total_amount||''} placeholder="40000,00"/></Field>
    <div className="section-title compact-title"><h3>Лимиты по категориям</h3><button type="button" className="text-button" disabled={!available.length} onClick={add}>＋ Добавить</button></div>
    {!limits.length&&<p className="muted">Лимиты необязательны. Добавьте их для отдельных категорий расходов.</p>}
    {limits.map((row,index)=><div className="limit-editor" key={row.key}>
      <Field label={'Категория '+(index+1)}><select value={row.category_id} onChange={e=>update(row.key,{category_id:Number(e.target.value)})}>{expenses.filter(c=>c.id===row.category_id||(!c.is_archived&&!limits.some(l=>l.category_id===c.id))).map(c=><option key={c.id} value={c.id}>{c.name}{c.is_archived?' (архив)':''}</option>)}</select></Field>
      <Field label="Лимит, ₽"><input inputMode="decimal" required value={row.amount} onChange={e=>update(row.key,{amount:e.target.value})} placeholder="0,00"/></Field>
      <button type="button" className="icon-btn remove-limit" aria-label={'Удалить лимит '+(index+1)} onClick={()=>setLimits(rows=>rows.filter(l=>l.key!==row.key))}>×</button>
    </div>)}
    <p className="muted">Сумма всех лимитов не должна превышать общий бюджет. Расходы сверх лимита разрешены, но будут отмечены в уведомлениях.</p>
  </FormPanel></Modal>
}

export default function BudgetsPage({household,categories,revision,onChange}:{
  household:Household;categories:Category[];revision:number;onChange:()=>void
}){
  const query=useQuery<Budget[]>(householdPath(household.id,'/budgets'),revision)
  const [month,setMonth]=useState(today().slice(0,7))
  const [edit,setEdit]=useState(false)
  const current=query.data?.find(b=>b.month===month)
  const options=Array.from(new Set([month,today().slice(0,7),...(query.data||[]).map(b=>b.month)])).sort().reverse()
  const owner=household.role==='OWNER'
  return <>
    <PageHeader title="Бюджеты" description="Планируйте расходы на месяц и следите за лимитами." actions={owner&&<button className="primary" disabled={query.loading||!!query.error} onClick={()=>setEdit(true)}>{current?'Изменить бюджет':'＋ Создать бюджет'}</button>}/>
    <div className="period-toolbar"><button type="button" className="secondary" aria-label="Предыдущий месяц" onClick={()=>setMonth(m=>shiftMonth(m,-1))}>←</button><select className="month-select" aria-label="Месяц бюджета" value={month} onChange={e=>setMonth(e.target.value)}>{options.map(value=><option key={value} value={value}>{monthLabel(value)}</option>)}</select><button type="button" className="secondary" aria-label="Следующий месяц" onClick={()=>setMonth(m=>shiftMonth(m,1))}>→</button><button type="button" className="text-button" onClick={()=>setMonth(today().slice(0,7))}>Текущий месяц</button></div>
    <ErrorBox message={query.error} retry={onChange}/>
    {query.loading?<Loading/>:query.data&&(current?<>
      <div className="metrics"><section className="metric main-metric"><span className="metric-label">План на месяц</span><strong>{money(current.total_amount)}</strong><small>{monthLabel(month)}</small><span className="metric-decoration">₽</span></section><section className="metric"><span className="metric-label">Потрачено</span><strong className={current.exceeded?'negative':''}>{money(current.spent)}</strong><ProgressBar value={percentOf(current.spent,current.total_amount)} over={current.exceeded} label="Выполнение бюджета"/></section><section className="metric"><span className="metric-label">Остаток бюджета</span><strong className={current.exceeded?'negative':'positive'}>{money(current.remaining)}</strong><small>{current.exceeded?'Бюджет превышен':'В пределах бюджета'}</small></section></div>
      <section className="panel"><div className="section-title"><h2>Лимиты по категориям</h2>{owner&&<button className="text-button" onClick={()=>setEdit(true)}>Настроить лимиты →</button>}</div>{current.limits.length?<div className="budget-limits">{current.limits.map(l=><div className="budget-limit" key={l.id}><div className="section-title compact-title"><strong>{categories.find(c=>c.id===l.category_id)?.name||'Категория №'+l.category_id}</strong><span className={'amount '+(l.exceeded?'expense':'')}>{money(l.spent)} <small>из {money(l.amount)}</small></span></div><ProgressBar value={percentOf(l.spent,l.amount)} over={l.exceeded} label="Использование лимита"/><div className="limit-foot"><span>{l.exceeded?'Превышение':'Доступно'}</span><b className={l.exceeded?'negative':''}>{l.exceeded?money(-cents(l.remaining)):money(l.remaining)}</b></div></div>)}</div>:<Empty title="Лимиты ещё не заданы" text="Общий бюджет уже учитывает все расходы за месяц."/>}</section>
    </>:<section className="panel"><Empty title="Бюджет на этот месяц не задан" text={owner?'Задайте общую сумму, при необходимости распределите её по категориям.':'Владелец домохозяйства может настроить бюджет.'} action={owner&&<button className="secondary" onClick={()=>setEdit(true)}>Создать бюджет</button>}/></section>)}
    {edit&&<BudgetEditor household={household} budget={current} month={month} categories={categories} onClose={()=>setEdit(false)} onChange={onChange}/>}
  </>
}
