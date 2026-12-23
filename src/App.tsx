import { useEffect, useState } from 'react'
import { api, ApiError, errorMessage, householdPath, send } from './api'
import { initials } from './format'
import { useQuery } from './useQuery'
import type { Account, Category, Counterparty, Household, User } from './types'
import { roleNames } from './types'
import { Brand, Empty, ErrorBox, Field, FormPanel, Loading, Modal, PageHeader } from './components/ui'
import Auth from './pages/Auth'
import Dashboard from './pages/Dashboard'
import { AccountsPage, CategoriesPage } from './pages/Directories'
import TransactionsPage, { TransactionEditor } from './pages/Transactions'
import { HouseholdSettings, ProfilePage } from './pages/Settings'
import Notifications from './pages/Notifications'
import BudgetsPage from './pages/Budgets'
import GoalsPage from './pages/Goals'
import RecurringPage from './pages/Recurring'
import AnalyticsPage from './pages/Analytics'

type View = 'dashboard' | 'transactions' | 'accounts' | 'categories' | 'budgets' | 'goals' | 'recurring' | 'analytics' | 'notifications' | 'households' | 'profile'
const menu: { id:View; icon:string;label:string;requiresHousehold?:boolean }[]=[
  {id:'dashboard',icon:'▦',label:'Обзор',requiresHousehold:true},
  {id:'transactions',icon:'⇄',label:'Операции',requiresHousehold:true},
  {id:'accounts',icon:'▤',label:'Счета',requiresHousehold:true},
  {id:'categories',icon:'◇',label:'Справочники',requiresHousehold:true},
  {id:'budgets',icon:'▥',label:'Бюджеты',requiresHousehold:true},
  {id:'goals',icon:'◈',label:'Финансовые цели',requiresHousehold:true},
  {id:'recurring',icon:'↻',label:'Регулярные платежи',requiresHousehold:true},
  {id:'analytics',icon:'▴',label:'Аналитика',requiresHousehold:true},
  {id:'notifications',icon:'◷',label:'Уведомления',requiresHousehold:true},
  {id:'households',icon:'⌂',label:'Домохозяйства'},
  {id:'profile',icon:'◉',label:'Мой профиль'},
]

function HouseholdWorkspace({household,user,view,onNavigate,revision,onChange}:{
  household:Household;user:User;view:View;onNavigate:(v:View)=>void;revision:number;onChange:()=>void;
}){
  const root=householdPath(household.id)
  const accounts=useQuery<Account[]>(root+'/accounts?include_archived=true',revision)
  const categories=useQuery<Category[]>(root+'/categories?include_archived=true',revision)
  const counterparties=useQuery<Counterparty[]>(root+'/counterparties',revision)
  const [create,setCreate]=useState(false)
  const error=accounts.error||categories.error||counterparties.error
  if(error)return <ErrorBox message={error} retry={onChange}/>
  if(!accounts.data||!categories.data||!counterparties.data)return <Loading/>
  const base={household,accounts:accounts.data,categories:categories.data,counterparties:counterparties.data}
  return <>
    {view==='dashboard'&&<Dashboard {...base} user={user} revision={revision} onRefresh={onChange} onNavigate={onNavigate} onNewTransaction={()=>setCreate(true)}/>}
    {view==='accounts'&&<AccountsPage household={household} items={accounts.data} onChange={onChange}/>}
    {view==='categories'&&<CategoriesPage household={household} items={categories.data} counterparties={counterparties.data} onChange={onChange}/>}
    {view==='transactions'&&<TransactionsPage {...base} user={user} revision={revision} onChange={onChange} onNew={()=>setCreate(true)}/>}
    {view==='budgets'&&<BudgetsPage household={household} categories={categories.data} revision={revision} onChange={onChange}/>}
    {view==='goals'&&<GoalsPage household={household} accounts={accounts.data} revision={revision} onChange={onChange}/>}
    {view==='recurring'&&<RecurringPage household={household} accounts={accounts.data} categories={categories.data} revision={revision} onChange={onChange}/>}
    {view==='analytics'&&<AnalyticsPage household={household} revision={revision} onChange={onChange}/>}
    {view==='notifications'&&<Notifications household={household} revision={revision} onChange={onChange}/>}
    {create&&<TransactionEditor {...base} onClose={()=>setCreate(false)} onChange={onChange}/>}
  </>
}

function Shell({user,onUpdate,onLogout}:{user:User;onUpdate:(user:User)=>void;onLogout:()=>void}){
  const [view,setView]=useState<View>('dashboard')
  const [revision,setRevision]=useState(0)
  const [selected,setSelected]=useState<number|null>(null)
  const [create,setCreate]=useState(false)
  const [busy,setBusy]=useState(false)
  const [logoutError,setLogoutError]=useState('')
  const [mobileMenu,setMobileMenu]=useState(false)
  const households=useQuery<Household[]>('/households',revision)
  const household=households.data?.find(h=>h.id===selected)||households.data?.[0]
  const householdId=household?.id
  // Check in-app alerts on entry, on changes and when the household is switched.
  useEffect(()=>{
    if(!householdId)return
    const controller=new AbortController()
    api<{created:number}>(householdPath(householdId,'/notifications/refresh'),{method:'POST',signal:controller.signal}).then(result=>{if(result.created&&!controller.signal.aborted)setRevision(r=>r+1)}).catch(()=>{/* Manual refresh remains available. */})
    return ()=>controller.abort()
  },[householdId,revision])
  function onChange(){setRevision(v=>v+1)}
  function navigate(v:View){setView(v);setMobileMenu(false)}
  async function logout(){setBusy(true);setLogoutError('');try{await send('/auth/logout','POST');onLogout()}catch(e){setLogoutError(errorMessage(e))}finally{setBusy(false)}}
  return <div className="app-shell">
    <aside className={'sidebar '+(mobileMenu?'sidebar-open':'')}>
      <Brand/>
      <div className="household-picker"><label htmlFor="household-select">Домохозяйство</label><select id="household-select" value={household?.id||''} onChange={event=>{if(event.target.value==='new')setCreate(true);else setSelected(Number(event.target.value));setMobileMenu(false)}}>
        {!household&&<option value="">Не выбрано</option>}{households.data?.map(h=><option key={h.id} value={h.id}>{h.name}</option>)}<option value="new">＋ Создать</option>
      </select>{household&&<small>{roleNames[household.role]}</small>}</div>
      <nav className="nav" aria-label="Основная навигация">{menu.map(item=><button type="button" key={item.id} className={view===item.id?'active':''} disabled={item.requiresHousehold&&!household} onClick={()=>navigate(item.id)}><span className="nav-icon" aria-hidden="true">{item.icon}</span>{item.label}</button>)}</nav>
      <div className="sidebar-bottom"><button className="user-button" onClick={()=>navigate('profile')}><span className="avatar">{initials(user.name)}</span><span className="grow"><strong>{user.name}</strong><small>{user.email}</small></span></button><button className="logout-btn" onClick={logout} disabled={busy}>↪ {busy?'Выходим…':'Выйти'}</button><ErrorBox message={logoutError}/></div>
    </aside>
    <main className="workspace">
      <div className="topline"><button className="secondary mobile-toggle" aria-label="Открыть меню" onClick={()=>setMobileMenu(v=>!v)}>☰</button><span>{household?.name||'Личный кабинет'} <span className="breadcrumb-sep">/</span> {menu.find(i=>i.id===view)?.label}</span><span className="server-tag"><i/> HomeBudget</span></div>
      {households.error?<ErrorBox message={households.error} retry={onChange}/>:households.loading?<Loading/>:view==='profile'?<ProfilePage user={user} onUpdate={onUpdate}/>:view==='households'?<HouseholdSettings key={household?.id||0} household={household} user={user} revision={revision} onChange={onChange} onCreate={()=>setCreate(true)} onSelect={setSelected}/>:household?<HouseholdWorkspace key={household.id} household={household} user={user} view={view} revision={revision} onChange={onChange} onNavigate={navigate}/>:<>
        <PageHeader title="Начните вести бюджет" description="Создайте домохозяйство — личное или семейное."/>
        <section className="panel"><Empty title="Домохозяйство ещё не создано" text="Здесь будут ваши счета, операции и финансовый обзор." action={<div className="header-actions"><button className="primary" onClick={()=>setCreate(true)}>＋ Создать домохозяйство</button><button className="secondary" onClick={()=>setView('households')}>Проверить приглашения</button></div>}/></section>
      </>}
      <footer className="workspace-footer">HomeBudget · Все суммы в российских рублях</footer>
    </main>
    {create&&<Modal title="Новое домохозяйство" onClose={()=>setCreate(false)}><FormPanel onCancel={()=>setCreate(false)} submitLabel="Создать" onSubmit={async data=>{const h=await send<Household>('/households','POST',{name:String(data.get('name')).trim(),with_defaults:data.get('with_defaults')==='on'});setSelected(h.id);setCreate(false);setView('dashboard');onChange()}}><Field label="Название"><input name="name" maxLength={120} required placeholder="Семейный бюджет"/></Field><label className="check-label setup-check"><input name="with_defaults" type="checkbox" defaultChecked/> Сразу добавить стандартные счета и категории</label><p className="muted">Наличные, банковская карта и накопления с нулевым остатком, а также основные категории доходов и расходов.</p></FormPanel></Modal>}
  </div>
}

export default function App(){
  const [user,setUser]=useState<User|null>(null)
  const [checking,setChecking]=useState(true)
  const [connectionError,setConnectionError]=useState('')
  const [attempt,setAttempt]=useState(0)
  useEffect(()=>{
    const controller=new AbortController()
    api<User>('/users/me',{signal:controller.signal}).then(u=>{if(!controller.signal.aborted)setUser(u)}).catch(e=>{if(!controller.signal.aborted&&!(e instanceof ApiError&&e.status===401))setConnectionError(errorMessage(e))}).finally(()=>{if(!controller.signal.aborted)setChecking(false)})
    return ()=>controller.abort()
  },[attempt])
  useEffect(()=>{
    function expired(){setUser(null);setChecking(false)}
    window.addEventListener('homebudget:session-expired',expired)
    return ()=>window.removeEventListener('homebudget:session-expired',expired)
  },[])
  if(checking)return <main className="boot"><Brand/><Loading/></main>
  if(connectionError)return <main className="boot"><Brand/><ErrorBox message={connectionError} retry={()=>{setConnectionError('');setChecking(true);setAttempt(v=>v+1)}}/></main>
  return user?<Shell user={user} onUpdate={setUser} onLogout={()=>setUser(null)}/>:<Auth onLogin={setUser}/>
}
