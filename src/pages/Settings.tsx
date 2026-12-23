import { useState } from 'react'
import { householdPath, send } from '../api'
import { dateLabel } from '../format'
import { useQuery } from '../useQuery'
import { roleNames } from '../types'
import type { Household, Invitation, Member, User } from '../types'
import { Confirm, Empty, ErrorBox, Field, FormPanel, Loading, Modal, PageHeader } from '../components/ui'
import DefaultsButton from '../components/DefaultsButton'

export function HouseholdSettings({ household, user, revision, onChange, onCreate, onSelect }: {
  household: Household | undefined;user: User;revision:number;onChange:()=>void;onCreate:()=>void;onSelect:(id:number)=>void
}) {
  const members=useQuery<Member[]>(household?householdPath(household.id,'/members'):null,revision)
  const invites=useQuery<Invitation[]>('/invitations',revision)
  const [dialog,setDialog]=useState<'rename'|'invite'|null>(null)
  const [confirm,setConfirm]=useState<{title:string;text:string;action:()=>Promise<void>}|null>(null)
  const owner=household?.role==='OWNER'
  return <>
    <PageHeader title="Домохозяйства" description="Управляйте семейным бюджетом и участниками." actions={<button className="primary" onClick={onCreate}>＋ Создать домохозяйство</button>}/>
    <section className="panel"><div className="section-title"><h2>Текущее домохозяйство</h2>{household&&<span className="subtle">{roleNames[household.role]}</span>}</div>
      {household?<><div className="household-details"><div><h2>{household.name}</h2><p className="muted">Участники видят общий бюджет, счета и операции.</p></div><div className="row-actions">{owner?<><button className="secondary" onClick={()=>setDialog('rename')}>Переименовать</button><button className="secondary" onClick={()=>setDialog('invite')}>Пригласить участника</button><button className="text-button danger" onClick={()=>setConfirm({title:'Удалить домохозяйство?',text:'Все счета, операции и другие данные этого домохозяйства будут удалены безвозвратно.',action:async()=>{await send(householdPath(household.id),'DELETE');onChange()}})}>Удалить</button></>:<button className="secondary" onClick={()=>setConfirm({title:'Покинуть домохозяйство?',text:'Вы потеряете доступ к общему бюджету, история операций сохранится.',action:async()=>{await send(householdPath(household.id,'/members/me'),'DELETE');onChange()}})}>Покинуть</button>}</div></div>
      {owner&&<div className="setup-details"><DefaultsButton householdId={household.id} onChange={onChange}/><small>Добавятся только отсутствующие записи. Существующие счета, остатки и операции не изменятся.</small></div>}<ErrorBox message={members.error} retry={onChange}/>{members.loading?<Loading/>:members.data&&<div className="simple-list">{members.data.map(m=><div className="simple-row" key={m.id}><span className="account-symbol">◉</span><div className="grow"><strong>{m.name}{m.user_id===user.id?' (вы)':''}</strong><small className="block">{m.email}</small></div><span className="subtle">{roleNames[m.role]}</span>{owner&&m.role!=='OWNER'&&<button className="text-button danger" onClick={()=>setConfirm({title:'Исключить участника?',text:m.name+' потеряет доступ к домохозяйству.',action:async()=>{await send(householdPath(household.id,'/members/'+m.id),'DELETE');onChange()}})}>Исключить</button>}</div>)}</div>}</>:<Empty title="У вас пока нет домохозяйства" text="Создайте своё пространство или примите приглашение." action={<button className="secondary" onClick={onCreate}>Создать</button>}/>}
    </section>
    <section className="panel"><div className="section-title"><h2>Входящие приглашения</h2></div><ErrorBox message={invites.error} retry={onChange}/>{invites.loading?<Loading/>:invites.data&&(invites.data.length?<div className="simple-list">{invites.data.map(inv=><div className="simple-row" key={inv.id}><div className="grow"><strong>{inv.household_name}</strong><small className="block">До {dateLabel(inv.expires_at)}</small></div><div className="row-actions"><button className="primary" onClick={()=>setConfirm({title:'Принять приглашение?',text:'Вы присоединитесь к домохозяйству '+inv.household_name+'.',action:async()=>{await send('/invitations/'+inv.id+'/accept','POST');onSelect(inv.household_id);onChange()}})}>Принять</button><button className="secondary" onClick={()=>setConfirm({title:'Отклонить приглашение?',text:inv.household_name,action:async()=>{await send('/invitations/'+inv.id+'/decline','POST');onChange()}})}>Отклонить</button></div></div>)}</div>:<Empty title="Нет приглашений"/>)}</section>
    {dialog&&household&&<Modal title={dialog==='rename'?'Переименовать домохозяйство':'Пригласить участника'} onClose={()=>setDialog(null)}><FormPanel onCancel={()=>setDialog(null)} submitLabel={dialog==='rename'?'Сохранить':'Отправить'} onSubmit={async data=>{if(dialog==='rename')await send(householdPath(household.id),'PATCH',{name:String(data.get('name')).trim()});else await send(householdPath(household.id,'/invitations'),'POST',{email:String(data.get('email')).trim()});setDialog(null);onChange()}}>{dialog==='rename'?<Field label="Название"><input name="name" required maxLength={120} defaultValue={household.name}/></Field>:<><Field label="Email зарегистрированного пользователя"><input name="email" type="email" required/></Field><p className="muted">Приглашение действует 7 дней.</p></>}</FormPanel></Modal>}
    {confirm&&<Confirm title={confirm.title} text={confirm.text} onClose={()=>setConfirm(null)} onConfirm={async()=>{await confirm.action();setConfirm(null)}}/>}
  </>
}

export function ProfilePage({user,onUpdate}:{user:User;onUpdate:(user:User)=>void}){
  const [notice,setNotice]=useState('')
  return <><PageHeader title="Мой профиль" description="Ваши данные для входа в HomeBudget."/><section className="panel narrow-panel">
    <FormPanel onSubmit={async data=>{
      const email=String(data.get('email')).trim()
      const password=String(data.get('password'))
      const body:{name:string;email?:string;current_password?:string}={name:String(data.get('name')).trim()}
      if(email.toLowerCase()!==user.email.toLowerCase()){if(!password)throw new Error('Для смены email укажите текущий пароль.');body.email=email;body.current_password=password}
      const updated=await send<User>('/users/me','PATCH',body)
      onUpdate(updated);setNotice('Профиль обновлён.')
    }}><Field label="Имя"><input name="name" defaultValue={user.name} required maxLength={120}/></Field><Field label="Email"><input name="email" type="email" defaultValue={user.email} required/></Field><Field label="Текущий пароль (только для смены email)"><input name="password" type="password" autoComplete="current-password"/></Field>{notice&&<p className="success-note" role="status">{notice}</p>}</FormPanel></section></>
}
