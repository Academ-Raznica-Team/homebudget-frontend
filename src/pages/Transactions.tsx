import { useState } from 'react'
import { householdPath, send } from '../api'
import { inputMoney, today } from '../format'
import { operationTypes } from '../types'
import type { Account, Category, Counterparty, Household, OperationType, Page, Transaction, User } from '../types'
import { useQuery } from '../useQuery'
import { Confirm, Empty, ErrorBox, Field, FormPanel, Loading, Modal, PageHeader } from '../components/ui'
import { TransactionTable } from './Dashboard'
import DateInput from '../components/DateInput'

export function TransactionEditor({ household, accounts, categories, counterparties, edit, onClose, onChange }: {
  household: Household; accounts: Account[]; categories: Category[]; counterparties: Counterparty[];
  edit?: Transaction; onClose: () => void; onChange: () => void;
}) {
  const [type,setType]=useState<OperationType>(edit?.type||'EXPENSE')
  const sources=accounts.filter(a=>!a.is_archived||a.id===edit?.account_id)
  const destinations=accounts.filter(a=>!a.is_archived||a.id===edit?.destination_account_id)
  const cats=categories.filter(c=>c.type===type&&(!c.is_archived||c.id===edit?.category_id))
  return <Modal title={edit?'Изменить операцию':'Новая операция'} onClose={onClose}>
    <FormPanel onCancel={onClose} onSubmit={async data=>{
      const account_id=Number(data.get('account'))
      const body={
        type,account_id,amount:inputMoney(String(data.get('amount'))),date:String(data.get('date')),
        destination_account_id:type==='TRANSFER'?Number(data.get('destination')):null,
        category_id:type==='TRANSFER'?null:Number(data.get('category')),
        counterparty_id:type==='TRANSFER'?null:Number(data.get('counterparty'))||null,
        comment:String(data.get('comment')).trim()||null,
      }
      if (!account_id||(type==='TRANSFER'&&!body.destination_account_id)||(type!=='TRANSFER'&&!body.category_id)) throw new Error('Выберите счёт и обязательные поля.')
      if (body.destination_account_id===account_id) throw new Error('Счета перевода должны различаться.')
      await send(householdPath(household.id,'/transactions'+(edit?'/'+edit.id:'')),edit?'PATCH':'POST',body)
      onClose();onChange()
    }}>
      <div className="segmented operation-segments">{(Object.keys(operationTypes) as OperationType[]).map(t=><button type="button" disabled={!!edit?.recurring_payment_id&&t!==type} className={type===t?'selected':''} key={t} onClick={()=>setType(t)}>{operationTypes[t]}</button>)}</div>
      {sources.length===0&&<div className="help-note">Сначала создайте активный счёт в разделе «Счета».</div>}
      <div className="field-grid"><Field label="Сумма, ₽"><input autoFocus name="amount" required inputMode="decimal" defaultValue={edit?.amount} placeholder="0,00"/></Field><Field label="Дата"><DateInput name="date" required max={today()} defaultValue={edit?.date||today()}/></Field></div>
      <Field label={type==='TRANSFER'?'Со счёта':'Счёт'}><select name="account" required defaultValue={edit?.account_id||''}><option value="" disabled>Выберите счёт</option>{sources.map(a=><option key={a.id} value={a.id}>{a.name}{a.is_archived?' (архив)':''}</option>)}</select></Field>
      {type==='TRANSFER'?<Field label="На счёт"><select name="destination" required defaultValue={edit?.destination_account_id||''}><option value="" disabled>Выберите счёт назначения</option>{destinations.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></Field>:<>
        <Field label="Категория"><select key={type} name="category" required defaultValue={edit?.type===type?edit.category_id||'':''}><option value="" disabled>{cats.length?'Выберите категорию':'Сначала добавьте категорию'}</option>{cats.map(c=><option key={c.id} value={c.id}>{c.name}{c.is_archived?' (архив)':''}</option>)}</select></Field>
        <Field label="Контрагент (необязательно)"><select name="counterparty" defaultValue={edit?.counterparty_id||''}><option value="">Не указан</option>{counterparties.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
      </>}
      <Field label="Комментарий"><textarea name="comment" rows={2} maxLength={1000} defaultValue={edit?.comment||''} placeholder="Необязательно"/></Field>
    </FormPanel>
  </Modal>
}

export default function TransactionsPage({ household,user,accounts,categories,counterparties,revision,onChange,onNew }: {
  household: Household;user: User;accounts: Account[];categories: Category[];counterparties: Counterparty[];revision: number;onChange:()=>void;onNew:()=>void
}) {
  const [filter,setFilter]=useState({type:'',account:'',category:'',counterparty:'',from:'',to:'',search:'',sortBy:'date',sortOrder:'desc'})
  const [search,setSearch]=useState('')
  const [offset,setOffset]=useState(0)
  const [dateReset,setDateReset]=useState(0)
  const [edit,setEdit]=useState<Transaction|null>(null)
  const [remove,setRemove]=useState<Transaction|null>(null)
  const limit=25
  const params=new URLSearchParams({limit:String(limit),offset:String(offset),sort_by:filter.sortBy,sort_order:filter.sortOrder})
  if(filter.type)params.set('type',filter.type)
  if(filter.account)params.set('account_id',filter.account)
  if(filter.category)params.set('category_id',filter.category)
  if(filter.counterparty)params.set('counterparty_id',filter.counterparty)
  if(filter.from)params.set('date_from',filter.from)
  if(filter.to)params.set('date_to',filter.to)
  if(filter.search)params.set('search',filter.search)
  const query=useQuery<Page<Transaction>>(householdPath(household.id,'/transactions?'+params),revision)
  function change(key: keyof typeof filter,value:string){setFilter(p=>({...p,[key]:value}));setOffset(0)}
  return <>
    <PageHeader title="Операции" description="История доходов, расходов и переводов." actions={<button className="primary" onClick={onNew}>＋ Новая операция</button>}/>
    <section className="panel filter-panel">
      <form className="search-form" onSubmit={e=>{e.preventDefault();change('search',search)}}><input aria-label="Поиск операций" placeholder="Поиск по комментарию, счёту, категории…" value={search} onChange={e=>setSearch(e.target.value)}/><button type="submit" className="secondary">Найти</button></form>
      <div className="filters"><Field label="Тип"><select value={filter.type} onChange={e=>change('type',e.target.value)}><option value="">Все операции</option>{Object.entries(operationTypes).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></Field><Field label="Счёт"><select value={filter.account} onChange={e=>change('account',e.target.value)}><option value="">Все счета</option>{accounts.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></Field><Field label="С даты"><DateInput key={'from-'+dateReset} defaultValue={filter.from} onDateChange={value=>change('from',value)}/></Field><Field label="По дату"><DateInput key={'to-'+dateReset} defaultValue={filter.to} onDateChange={value=>change('to',value)}/></Field><Field label="Категория"><select value={filter.category} onChange={e=>change('category',e.target.value)}><option value="">Все категории</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name} ({operationTypes[c.type]})</option>)}</select></Field><Field label="Контрагент"><select value={filter.counterparty} onChange={e=>change('counterparty',e.target.value)}><option value="">Все контрагенты</option>{counterparties.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></Field><Field label="Сортировка"><select value={filter.sortBy} onChange={e=>change('sortBy',e.target.value)}><option value="date">По дате</option><option value="amount">По сумме</option><option value="id">По добавлению</option></select></Field><Field label="Порядок"><select value={filter.sortOrder} onChange={e=>change('sortOrder',e.target.value)}><option value="desc">По убыванию</option><option value="asc">По возрастанию</option></select></Field><button className="text-button" onClick={()=>{setFilter({type:'',account:'',category:'',counterparty:'',from:'',to:'',search:'',sortBy:'date',sortOrder:'desc'});setSearch('');setOffset(0);setDateReset(v=>v+1)}}>Сбросить</button></div>
    </section>
    <section className="panel"><div className="section-title"><h2>История</h2>{query.data&&<span className="subtle">{query.data.total} операций</span>}</div><ErrorBox message={query.error} retry={onChange}/>{query.loading?<Loading/>:query.data&&(query.data.items.length?<TransactionTable rows={query.data.items} accounts={accounts} categories={categories} actions={row=>(household.role==='OWNER'||row.user_id===user.id)&&<div className="row-actions"><button className="text-button" onClick={()=>setEdit(row)} aria-label={'Изменить операцию '+row.id}>Изменить</button>{!row.recurring_payment_id&&<button className="text-button danger" onClick={()=>setRemove(row)} aria-label={'Удалить операцию '+row.id}>Удалить</button>}</div>}/>:<Empty title="Операции не найдены" text="Измените фильтры или добавьте операцию."/>)}
    {query.data&&<div className="pagination"><button className="secondary" disabled={offset===0} onClick={()=>setOffset(Math.max(0,offset-limit))}>← Назад</button><span>{query.data.total?offset+1:0}–{Math.min(offset+limit,query.data.total)} из {query.data.total}</span><button className="secondary" disabled={offset+limit>=query.data.total} onClick={()=>setOffset(offset+limit)}>Далее →</button></div>}</section>
    {edit&&<TransactionEditor household={household} accounts={accounts} categories={categories} counterparties={counterparties} edit={edit} onClose={()=>setEdit(null)} onChange={onChange}/>}
    {remove&&<Confirm title="Удалить операцию?" text="Операция будет удалена, остатки счетов пересчитаются." onClose={()=>setRemove(null)} onConfirm={async()=>{await send(householdPath(household.id,'/transactions/'+remove.id),'DELETE');setRemove(null);setOffset(0);onChange()}}/>}
  </>
}
