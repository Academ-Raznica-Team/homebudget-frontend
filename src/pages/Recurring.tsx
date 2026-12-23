import { useState } from 'react'
import { householdPath, send } from '../api'
import { dateLabel, inputMoney, money, today } from '../format'
import type { Account, Category, CategoryType, Household, RecurringPayment } from '../types'
import { frequencies, operationTypes } from '../types'
import { useQuery } from '../useQuery'
import { Confirm, Empty, ErrorBox, Field, FormPanel, Loading, Modal, PageHeader } from '../components/ui'
import DateInput from '../components/DateInput'

function PaymentEditor({household,payment,accounts,categories,onClose,onChange}:{
  household:Household;payment?:RecurringPayment;accounts:Account[];categories:Category[];onClose:()=>void;onChange:()=>void
}){
  const [type,setType]=useState<CategoryType>(payment?.type||'EXPENSE')
  const availableAccounts=accounts.filter(a=>!a.is_archived||a.id===payment?.account_id)
  const availableCategories=categories.filter(c=>c.type===type&&(!c.is_archived||c.id===payment?.category_id))
  return <Modal title={payment?'Изменить платёж':'Новый регулярный платёж'} onClose={onClose}><FormPanel onCancel={onClose} onSubmit={async data=>{
    const account_id=Number(data.get('account')),category_id=Number(data.get('category'))
    if(!account_id||!category_id)throw new Error('Выберите счёт и категорию.')
    const body={name:String(data.get('name')).trim(),type,account_id,category_id,amount:inputMoney(String(data.get('amount'))),frequency:String(data.get('frequency')),next_date:String(data.get('next_date')),is_active:data.get('is_active')==='on'}
    await send(householdPath(household.id,'/recurring-payments'+(payment?'/'+payment.id:'')),payment?'PATCH':'POST',body)
    onClose();onChange()
  }}>
    <div className="segmented operation-segments">{(['EXPENSE','INCOME'] as const).map(t=><button type="button" className={type===t?'selected':''} key={t} onClick={()=>setType(t)}>{operationTypes[t]}</button>)}</div>
    <Field label="Название"><input name="name" required maxLength={160} defaultValue={payment?.name} placeholder="Интернет, зарплата..."/></Field>
    <div className="field-grid"><Field label="Сумма, ₽"><input name="amount" inputMode="decimal" required defaultValue={payment?.amount} placeholder="0,00"/></Field><Field label="Периодичность"><select name="frequency" defaultValue={payment?.frequency||'MONTHLY'}>{Object.entries(frequencies).map(([v,n])=><option value={v} key={v}>{n}</option>)}</select></Field></div>
    <Field label="Счёт"><select name="account" required defaultValue={payment?.account_id||''}><option value="" disabled>Выберите счёт</option>{availableAccounts.map(a=><option value={a.id} key={a.id}>{a.name}{a.is_archived?' (архив)':''}</option>)}</select></Field>
    <Field label="Категория"><select name="category" key={type} required defaultValue={payment?.type===type?payment.category_id:''}><option value="" disabled>Выберите категорию</option>{availableCategories.map(c=><option value={c.id} key={c.id}>{c.name}{c.is_archived?' (архив)':''}</option>)}</select></Field>
    <Field label="Следующая плановая дата"><DateInput name="next_date" required defaultValue={payment?.next_date||today()}/></Field>
    <label className="check-label"><input type="checkbox" name="is_active" defaultChecked={payment?.is_active??true}/> Активный платёж</label>
    <p className="muted">Автоматическое списание не выполняется. После наступления срока подтвердите платёж вручную.</p>
  </FormPanel></Modal>
}

export default function RecurringPage({household,accounts,categories,revision,onChange}:{
  household:Household;accounts:Account[];categories:Category[];revision:number;onChange:()=>void
}){
  const query=useQuery<RecurringPayment[]>(householdPath(household.id,'/recurring-payments?include_inactive=true'),revision)
  const [filter,setFilter]=useState<'ACTIVE'|'DUE'|'INACTIVE'|'ALL'>('ACTIVE')
  const [edit,setEdit]=useState<RecurringPayment|'new'|null>(null)
  const [confirm,setConfirm]=useState<{row:RecurringPayment;action:'confirm'|'toggle'|'delete'}|null>(null)
  const owner=household.role==='OWNER'
  const items=query.data||[]
  const shown=items.filter(p=>filter==='ALL'||(filter==='ACTIVE'&&p.is_active)||(filter==='INACTIVE'&&!p.is_active)||(filter==='DUE'&&p.is_due))
  const title=confirm?.action==='confirm'?'Подтвердить платёж?':confirm?.action==='delete'?'Удалить шаблон?':confirm?.row.is_active?'Приостановить платёж?':'Возобновить платёж?'
  return <>
    <PageHeader title="Регулярные платежи" description="Контролируйте зарплату, подписки и другие повторяющиеся операции." actions={owner&&<button className="primary" disabled={query.loading||!!query.error} onClick={()=>setEdit('new')}>＋ Новый платёж</button>}/>
    <div className="segmented wrap-segment">{([['ACTIVE','Активные'],['DUE','К подтверждению'],['INACTIVE','Приостановленные'],['ALL','Все']] as const).map(([v,label])=><button type="button" key={v} className={filter===v?'selected':''} onClick={()=>setFilter(v)}>{label}{v==='DUE'&&items.some(p=>p.is_due)?' · '+items.filter(p=>p.is_due).length:''}</button>)}</div>
    <ErrorBox message={query.error} retry={onChange}/>
    {query.loading?<Loading/>:query.data&&(shown.length?<div className="goal-grid">{shown.map(row=><section className="panel goal-card recurring-card" key={row.id}><div className="section-title"><span className={'tx-icon '+row.type.toLowerCase()}>{row.type==='INCOME'?'↗':'↘'}</span><span className={'status-pill '+(row.is_due?'status-due':row.is_active?'status-good':'')}>{row.is_due?'К подтверждению':row.is_active?'Активен':'Приостановлен'}</span></div><h2>{row.name}</h2><p className="muted">{operationTypes[row.type]} · {frequencies[row.frequency]}</p><strong className={'account-balance '+(row.type==='INCOME'?'positive':'negative')}>{row.type==='INCOME'?'+':'−'}{money(row.amount)}</strong><dl className="payment-details"><div><dt>Следующая дата</dt><dd>{dateLabel(row.next_date)}</dd></div><div><dt>Счёт</dt><dd>{accounts.find(a=>a.id===row.account_id)?.name||'Счёт №'+row.account_id}</dd></div><div><dt>Категория</dt><dd>{categories.find(c=>c.id===row.category_id)?.name||'Категория №'+row.category_id}</dd></div></dl>
      {owner&&<div className="card-actions wrap-actions">{row.is_due&&<button className="primary" onClick={()=>setConfirm({row,action:'confirm'})}>Подтвердить</button>}<button className="secondary" onClick={()=>setEdit(row)}>Изменить</button><button className="text-button" onClick={()=>setConfirm({row,action:'toggle'})}>{row.is_active?'Пауза':'Возобновить'}</button><button className="text-button danger" onClick={()=>setConfirm({row,action:'delete'})}>Удалить</button></div>}
    </section>)}</div>:<section className="panel"><Empty title="Нет платежей в этом разделе" text="Добавьте шаблоны для регулярных доходов и расходов." action={owner&&filter==='ACTIVE'&&<button className="secondary" onClick={()=>setEdit('new')}>Создать платёж</button>}/></section>)}
    {edit&&<PaymentEditor household={household} payment={edit==='new'?undefined:edit} accounts={accounts} categories={categories} onClose={()=>setEdit(null)} onChange={onChange}/>}
    {confirm&&<Confirm title={title} text={confirm.action==='confirm'?confirm.row.name+' — '+money(confirm.row.amount)+'. Будет создана операция за сегодняшний день, а расписание сдвинется на следующую плановую дату.':confirm.action==='delete'?'Шаблон без истории можно удалить; шаблон с подтверждёнными операциями можно приостановить.':'История операций сохранится.'} onClose={()=>setConfirm(null)} onConfirm={async()=>{
      const path=householdPath(household.id,'/recurring-payments/'+confirm.row.id)
      if(confirm.action==='confirm')await send(path+'/confirm','POST',{planned_date:confirm.row.next_date})
      else if(confirm.action==='toggle')await send(path,'PATCH',{is_active:!confirm.row.is_active})
      else await send(path,'DELETE')
      setConfirm(null);onChange()
    }}/>}
  </>
}
