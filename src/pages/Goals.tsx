import { useState } from 'react'
import { householdPath, send } from '../api'
import { dateLabel, inputMoney, money } from '../format'
import type { Account, Goal, GoalStatus, Household } from '../types'
import { goalStatuses } from '../types'
import { useQuery } from '../useQuery'
import { Confirm, Empty, ErrorBox, Field, FormPanel, Loading, Modal, PageHeader } from '../components/ui'
import DateInput from '../components/DateInput'
import ProgressBar from '../components/ProgressBar'

function GoalEditor({household,goal,accounts,goals,onClose,onChange}:{
  household:Household;goal?:Goal;accounts:Account[];goals:Goal[];onClose:()=>void;onChange:()=>void
}){
  const available=accounts.filter(a=>a.id===goal?.account_id||(a.type==='SAVINGS'&&!a.is_archived&&!goals.some(g=>g.id!==goal?.id&&g.account_id===a.id)))
  return <Modal title={goal?'Изменить цель':'Новая финансовая цель'} onClose={onClose}><FormPanel onCancel={onClose} onSubmit={async data=>{
    const account_id=Number(data.get('account'))
    if(!account_id)throw new Error('Выберите накопительный счёт.')
    const body={name:String(data.get('name')).trim(),account_id,target_amount:inputMoney(String(data.get('amount'))),target_date:String(data.get('target_date')||'')||null}
    await send(householdPath(household.id,'/goals'+(goal?'/'+goal.id:'')),goal?'PATCH':'POST',body)
    onClose();onChange()
  }}>
    <Field label="Название цели"><input name="name" required maxLength={160} defaultValue={goal?.name} placeholder="Например, отпуск"/></Field>
    <Field label="Накопительный счёт"><select name="account" required defaultValue={goal?.account_id||''}><option value="" disabled>Выберите счёт</option>{available.map(a=><option key={a.id} value={a.id}>{a.name}{a.is_archived?' (архив)':''}</option>)}</select></Field>
    {!available.length&&<div className="help-note">Создайте свободный накопительный счёт в разделе «Счета». Один счёт может быть связан с одной целью.</div>}
    <Field label="Целевая сумма, ₽"><input name="amount" required inputMode="decimal" defaultValue={goal?.target_amount} placeholder="50000,00"/></Field>
    <Field label="Желаемая дата (необязательно)"><DateInput name="target_date" defaultValue={goal?.target_date||''}/></Field>
    <p className="muted">Для пополнения цели внесите доход на связанный счёт или выполните перевод. Прогресс рассчитывается автоматически по его остатку.</p>
  </FormPanel></Modal>
}

export default function GoalsPage({household,accounts,revision,onChange}:{
  household:Household;accounts:Account[];revision:number;onChange:()=>void
}){
  const query=useQuery<Goal[]>(householdPath(household.id,'/goals'),revision)
  const [filter,setFilter]=useState<GoalStatus|'ALL'>('ACTIVE')
  const [edit,setEdit]=useState<Goal|'new'|null>(null)
  const [confirm,setConfirm]=useState<{goal:Goal;status:GoalStatus}|null>(null)
  const owner=household.role==='OWNER'
  const goals=query.data||[]
  const shown=goals.filter(g=>filter==='ALL'||g.status===filter)
  return <>
    <PageHeader title="Финансовые цели" description="Копите на важное и отслеживайте прогресс." actions={owner&&<button className="primary" disabled={query.loading||!!query.error} onClick={()=>setEdit('new')}>＋ Новая цель</button>}/>
    <div className="segmented wrap-segment">{(['ACTIVE','COMPLETED','ARCHIVED','ALL'] as const).map(s=><button type="button" className={filter===s?'selected':''} key={s} onClick={()=>setFilter(s)}>{s==='ALL'?'Все':goalStatuses[s]}</button>)}</div>
    <ErrorBox message={query.error} retry={onChange}/>
    {query.loading?<Loading/>:query.data&&(shown.length?<div className="goal-grid">{shown.map(goal=><section className="panel goal-card" key={goal.id}>
      <div className="section-title"><span className="account-symbol">◈</span><span className={'status-pill '+(goal.reached?'status-good':'')}>{goalStatuses[goal.status]}</span></div>
      <h2>{goal.name}</h2><p className="muted">{accounts.find(a=>a.id===goal.account_id)?.name||'Счёт №'+goal.account_id}{goal.target_date?' · до '+dateLabel(goal.target_date):''}</p>
      <div className="goal-total"><strong>{money(goal.current_amount)}</strong><small>из {money(goal.target_amount)}</small></div>
      <ProgressBar value={Number(goal.progress_percent)} label="Прогресс накопления"/>
      <div className="limit-foot"><span>{Number(goal.progress_percent).toLocaleString('ru-RU',{maximumFractionDigits:2})}%</span><b className={goal.reached?'positive':''}>{goal.reached?'Сумма достигнута':'Осталось '+money(goal.remaining)}</b></div>
      {owner&&<div className="card-actions wrap-actions"><button className="secondary" onClick={()=>setEdit(goal)}>Изменить</button>{goal.status==='ACTIVE'&&goal.reached&&<button className="primary" onClick={()=>setConfirm({goal,status:'COMPLETED'})}>Завершить</button>}{goal.status!=='ACTIVE'&&<button className="text-button" onClick={()=>setConfirm({goal,status:'ACTIVE'})}>Возобновить</button>}{goal.status!=='ARCHIVED'&&<button className="text-button" onClick={()=>setConfirm({goal,status:'ARCHIVED'})}>В архив</button>}</div>}
    </section>)}</div>:<section className="panel"><Empty title="Нет целей в этом разделе" text={owner?'Создайте финансовую цель и привяжите накопительный счёт.':'Владелец может настроить финансовые цели.'} action={owner&&filter==='ACTIVE'&&<button className="secondary" onClick={()=>setEdit('new')}>Создать цель</button>}/></section>)}
    {edit&&<GoalEditor household={household} goal={edit==='new'?undefined:edit} accounts={accounts} goals={goals} onClose={()=>setEdit(null)} onChange={onChange}/>}
    {confirm&&<Confirm title={confirm.status==='COMPLETED'?'Завершить цель?':confirm.status==='ARCHIVED'?'Архивировать цель?':'Возобновить цель?'} text={confirm.goal.name+'. Остаток счёта и история операций сохранятся.'} onClose={()=>setConfirm(null)} onConfirm={async()=>{await send(householdPath(household.id,'/goals/'+confirm.goal.id),'PATCH',{status:confirm.status});setConfirm(null);onChange()}}/>}
  </>
}
