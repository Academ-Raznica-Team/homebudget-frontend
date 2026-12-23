import { useState } from 'react'
import { householdPath, send, errorMessage } from '../api'
import { dateLabel } from '../format'
import { useQuery } from '../useQuery'
import type { Household, NotificationPage } from '../types'
import { Empty, ErrorBox, Loading, PageHeader } from '../components/ui'

export default function Notifications({household,revision,onChange}:{household:Household;revision:number;onChange:()=>void}){
  const [unread,setUnread]=useState(false)
  const [offset,setOffset]=useState(0)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const limit=25
  const path=householdPath(household.id,'/notifications')
  const query=useQuery<NotificationPage>(path+'?limit='+limit+'&offset='+offset+'&unread_only='+unread,revision)
  async function mutate(action:()=>Promise<unknown>){setBusy(true);setError('');try{await action();onChange()}catch(e){setError(errorMessage(e))}finally{setBusy(false)}}
  return <><PageHeader title="Уведомления" description="Лимиты бюджета и предстоящие платежи." actions={<button className="secondary" disabled={busy} onClick={()=>mutate(()=>send(path+'/refresh','POST'))}>↻ Обновить</button>}/>
    <ErrorBox message={error}/><section className="panel"><div className="section-title"><h2>Входящие {query.data?.unread_count ? '· '+query.data.unread_count+' новых':''}</h2><label className="check-label"><input type="checkbox" checked={unread} onChange={e=>{setUnread(e.target.checked);setOffset(0)}}/> Только новые</label></div>
      <ErrorBox message={query.error} retry={onChange}/>{query.loading?<Loading/>:query.data&&(query.data.items.length?<div className="simple-list">{query.data.items.map(n=><div className={'simple-row notification-row '+(!n.is_read?'unread':'')} key={n.id}><span className="account-symbol">{n.type==='PAYMENT_DUE'?'◷':'!'}</span><div className="grow"><strong>{n.message}</strong><small className="block">{dateLabel(n.created_at)}</small></div><button className="text-button" disabled={busy} onClick={()=>mutate(()=>send(path+'/'+n.id,'PATCH',{is_read:!n.is_read}))}>{n.is_read?'Не прочитано':'Прочитано'}</button></div>)}</div>:<Empty title="Нет уведомлений" text="Здесь появятся напоминания и превышения лимитов."/>)}{query.data&&<div className="pagination"><button className="secondary" disabled={!offset} onClick={()=>setOffset(Math.max(0,offset-limit))}>Назад</button><span>{query.data.total?offset+1:0}–{Math.min(offset+limit,query.data.total)} из {query.data.total}</span><button className="secondary" disabled={offset+limit>=query.data.total} onClick={()=>setOffset(offset+limit)}>Далее</button></div>}
    </section></>
}
