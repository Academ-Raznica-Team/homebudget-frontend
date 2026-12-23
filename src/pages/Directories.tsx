import { useState } from 'react'
import { householdPath, send } from '../api'
import { inputMoney, money } from '../format'
import { accountTypes, operationTypes } from '../types'
import type { Account, Category, Counterparty, Household } from '../types'
import { Confirm, Empty, Field, FormPanel, Modal, PageHeader } from '../components/ui'

export function AccountsPage({ household, items, onChange }: { household: Household; items: Account[]; onChange: () => void }) {
  const owner=household.role==='OWNER'
  const [dialog,setDialog]=useState<Account | 'new' | null>(null)
  const [archive,setArchive]=useState<Account | null>(null)
  const [showArchived,setShowArchived]=useState(false)
  const edit=dialog!==null && dialog!=='new' ? dialog:null
  const shown=items.filter(a=>showArchived||!a.is_archived)
  return <>
    <PageHeader title="Счета" description="Наличные, карты и накопительные счета." actions={owner&&<button className="primary" onClick={()=>setDialog('new')}>＋ Добавить счёт</button>}/>
    <div className="toolbar"><label className="check-label"><input type="checkbox" checked={showArchived} onChange={e=>setShowArchived(e.target.checked)}/> Показывать архивные</label></div>
    {shown.length===0 ? <section className="panel"><Empty title="Нет счетов" text={owner?'Создайте первый счёт для учёта средств.':'Попросите владельца добавить счёт.'} action={owner&&<button className="secondary" onClick={()=>setDialog('new')}>Добавить счёт</button>}/></section> :
    <div className="account-grid">{shown.map(account=><section className={'panel account-card'+(account.is_archived?' archived':'')} key={account.id}><div className="section-title"><span className="account-symbol">{account.type==='CASH'?'₽':account.type==='SAVINGS'?'◈':'▤'}</span><span className="subtle">{account.is_archived?'Архив':accountTypes[account.type]}</span></div><h2>{account.name}</h2><p className="muted">Текущий остаток</p><strong className="account-balance">{money(account.balance)}</strong><small>Начальный остаток: {money(account.initial_balance)}</small>{owner&&<div className="card-actions"><button className="secondary" onClick={()=>setDialog(account)}>Изменить</button><button className="text-button" onClick={()=>setArchive(account)}>{account.is_archived?'Восстановить':'В архив'}</button></div>}</section>)}</div>}
    {dialog&&<Modal title={edit?'Изменить счёт':'Новый счёт'} onClose={()=>setDialog(null)}><FormPanel onCancel={()=>setDialog(null)} onSubmit={async data=>{
      const body={name:String(data.get('name')).trim(),type:String(data.get('type')),initial_balance:inputMoney(String(data.get('balance')),false)}
      await send(householdPath(household.id,'/accounts'+(edit?'/'+edit.id:'')),edit?'PATCH':'POST',body)
      setDialog(null); onChange()
    }}><Field label="Название"><input name="name" required maxLength={120} defaultValue={edit?.name} placeholder="Например, Основная карта"/></Field><Field label="Тип счёта"><select name="type" defaultValue={edit?.type||'CARD'}>{Object.entries(accountTypes).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></Field><Field label="Начальный остаток, ₽"><input name="balance" required inputMode="decimal" defaultValue={edit?.initial_balance||'0.00'}/></Field>{edit&&<p className="muted">Начальный остаток нельзя менять после появления операций.</p>}</FormPanel></Modal>}
    {archive&&<Confirm title={archive.is_archived?'Восстановить счёт?':'Архивировать счёт?'} text={archive.is_archived?'Счёт снова будет доступен для новых операций.':'История и остаток сохранятся, новые операции будут недоступны.'} onClose={()=>setArchive(null)} onConfirm={async()=>{await send(householdPath(household.id,'/accounts/'+archive.id),'PATCH',{is_archived:!archive.is_archived});setArchive(null);onChange()}}/>}
  </>
}

export function CategoriesPage({ household, items, counterparties, onChange }: { household: Household; items: Category[]; counterparties: Counterparty[]; onChange: () => void }) {
  const owner=household.role==='OWNER'
  const [tab,setTab]=useState<'categories'|'counterparties'>('categories')
  const [showArchived,setShowArchived]=useState(false)
  const [dialog,setDialog]=useState<Category | 'new' | null>(null)
  const [cpDialog,setCpDialog]=useState<Counterparty | 'new' | null>(null)
  const [archive,setArchive]=useState<Category|null>(null)
  const [remove,setRemove]=useState<Counterparty|null>(null)
  const edit=dialog!==null&&dialog!=='new'?dialog:null
  const cpEdit=cpDialog!==null&&cpDialog!=='new'?cpDialog:null
  return <>
    <PageHeader title="Справочники" description="Категории и контрагенты для ваших операций." actions={owner&&<button className="primary" onClick={()=>tab==='categories'?setDialog('new'):setCpDialog('new')}>＋ {tab==='categories'?'Новая категория':'Новый контрагент'}</button>}/>
    <div className="segmented"><button className={tab==='categories'?'selected':''} onClick={()=>setTab('categories')}>Категории</button><button className={tab==='counterparties'?'selected':''} onClick={()=>setTab('counterparties')}>Контрагенты</button></div>
    {tab==='categories'?<><label className="check-label toolbar"><input type="checkbox" checked={showArchived} onChange={e=>setShowArchived(e.target.checked)}/> Показывать архивные</label><div className="dashboard-grid equal">{(['INCOME','EXPENSE'] as const).map(type=><section className="panel" key={type}><div className="section-title"><h2>{type==='INCOME'?'Доходы':'Расходы'}</h2></div>{items.filter(c=>c.type===type&&(showArchived||!c.is_archived)).length===0?<Empty title="Нет категорий"/>:<div className="simple-list">{items.filter(c=>c.type===type&&(showArchived||!c.is_archived)).map(c=><div className="simple-row" key={c.id}><span className={'tx-icon '+c.type.toLowerCase()}>{c.type==='INCOME'?'↗':'↘'}</span><strong>{c.name}{c.is_archived&&<small> · Архив</small>}</strong>{owner&&<div className="row-actions"><button className="text-button" onClick={()=>setDialog(c)}>Изменить</button><button className="text-button" onClick={()=>setArchive(c)}>{c.is_archived?'Вернуть':'В архив'}</button></div>}</div>)}</div>}</section>)}</div></>:<section className="panel">{counterparties.length?<div className="simple-list">{counterparties.map(c=><div key={c.id} className="simple-row"><span className="account-symbol">◉</span><div className="grow"><strong>{c.name}</strong><small className="block">{c.description||'Без описания'}</small></div>{owner&&<div className="row-actions"><button className="text-button" onClick={()=>setCpDialog(c)}>Изменить</button><button className="text-button danger" onClick={()=>setRemove(c)}>Удалить</button></div>}</div>)}</div>:<Empty title="Нет контрагентов" text="Добавьте магазины, работодателей или других получателей средств."/>}</section>}
    {dialog&&<Modal title={edit?'Изменить категорию':'Новая категория'} onClose={()=>setDialog(null)}><FormPanel onCancel={()=>setDialog(null)} onSubmit={async data=>{await send(householdPath(household.id,'/categories'+(edit?'/'+edit.id:'')),edit?'PATCH':'POST',{name:String(data.get('name')).trim(),type:String(data.get('type'))});setDialog(null);onChange()}}><Field label="Название"><input name="name" required maxLength={120} defaultValue={edit?.name} placeholder="Продукты"/></Field><Field label="Тип"><select name="type" defaultValue={edit?.type||'EXPENSE'}>{(['EXPENSE','INCOME'] as const).map(type=><option key={type} value={type}>{operationTypes[type]}</option>)}</select></Field></FormPanel></Modal>}
    {archive&&<Confirm title={archive.is_archived?'Восстановить категорию?':'Архивировать категорию?'} text="История операций сохранится." onClose={()=>setArchive(null)} onConfirm={async()=>{await send(householdPath(household.id,'/categories/'+archive.id),'PATCH',{is_archived:!archive.is_archived});setArchive(null);onChange()}}/>}
    {cpDialog&&<Modal title={cpEdit?'Изменить контрагента':'Новый контрагент'} onClose={()=>setCpDialog(null)}><FormPanel onCancel={()=>setCpDialog(null)} onSubmit={async data=>{await send(householdPath(household.id,'/counterparties'+(cpEdit?'/'+cpEdit.id:'')),cpEdit?'PATCH':'POST',{name:String(data.get('name')).trim(),description:String(data.get('description')).trim()||null});setCpDialog(null);onChange()}}><Field label="Название"><input name="name" required maxLength={160} defaultValue={cpEdit?.name}/></Field><Field label="Описание"><textarea name="description" rows={3} maxLength={2000} defaultValue={cpEdit?.description||''}/></Field></FormPanel></Modal>}
    {remove&&<Confirm title="Удалить контрагента?" text={remove.name+' будет удалён, если он ещё не используется в операциях.'} onClose={()=>setRemove(null)} onConfirm={async()=>{await send(householdPath(household.id,'/counterparties/'+remove.id),'DELETE');setRemove(null);onChange()}}/>}
  </>
}
