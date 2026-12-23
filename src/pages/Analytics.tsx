import { useState } from 'react'
import { errorMessage, householdPath } from '../api'
import { dateLabel, money, monthStart, percentOf, today } from '../format'
import { useQuery } from '../useQuery'
import type { Analytics, CategoryType, Household } from '../types'
import { Empty, ErrorBox, Field, Loading, PageHeader } from '../components/ui'
import DateInput from '../components/DateInput'
import ProgressBar from '../components/ProgressBar'
import BalanceChart from '../components/BalanceChart'

function CategoryTotals({data,type}:{data:Analytics;type:CategoryType}){
  const total=type==='INCOME'?data.income:data.expense
  const rows=data.categories.filter(c=>c.type===type)
  return <section className="panel"><div className="section-title"><h2>{type==='INCOME'?'Доходы по категориям':'Расходы по категориям'}</h2><b>{money(total)}</b></div>
    {rows.length?<div className="category-totals">{rows.map(c=><div className="category-total" key={c.category_id}><div className="section-title compact-title"><strong>{c.name}</strong><b>{money(c.amount)}</b></div><ProgressBar value={percentOf(c.amount,total)} label={'Доля '+c.name}/></div>)}</div>:<Empty title={type==='INCOME'?'Нет доходов за период':'Нет расходов за период'}/>}
  </section>
}

export default function AnalyticsPage({household,revision,onChange}:{household:Household;revision:number;onChange:()=>void}){
  const [period,setPeriod]=useState({from:monthStart(),to:today()})
  const [dateKey,setDateKey]=useState(0)
  const [error,setError]=useState('')
  const [exporting,setExporting]=useState(false)
  const params=new URLSearchParams({date_from:period.from,date_to:period.to})
  const query=useQuery<Analytics>(householdPath(household.id,'/analytics?'+params),revision)
  async function download(){
    setExporting(true);setError('')
    try{
      const response=await fetch('/api/v1'+householdPath(household.id,'/reports/export?'+params),{credentials:'same-origin'})
      if(!response.ok){
        if(response.status===401)window.dispatchEvent(new Event('homebudget:session-expired'))
        const body=await response.json().catch(()=>null)
        throw new Error(body?.error?.message||'Не удалось скачать отчёт.')
      }
      if(!response.headers.get('content-type')?.includes('text/csv'))throw new Error('Сервер вернул файл неизвестного формата.')
      const blob=await response.blob()
      const url=URL.createObjectURL(blob)
      const a=document.createElement('a');a.href=url;a.download='homebudget-'+period.from+'-'+period.to+'.csv'
      document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),2000)
    }catch(e){setError(errorMessage(e))}
    finally{setExporting(false)}
  }
  const data=query.data
  return <>
    <PageHeader title="Аналитика" description="Доходы, расходы и динамика остатка за выбранный период." actions={<button className="primary" disabled={exporting||query.loading||!!query.error} onClick={download}>{exporting?'Подготавливаем…':'↓ Экспорт CSV'}</button>}/>
    <section className="panel"><form key={dateKey} className="period-form" onSubmit={e=>{
      e.preventDefault();setError('')
      const fd=new FormData(e.currentTarget),from=String(fd.get('from')||''),to=String(fd.get('to')||'')
      if(!from||!to||from>to){setError('Укажите корректный диапазон дат.');return}
      if((Date.parse(to)-Date.parse(from))/86400000>=366){setError('Выберите период не более 366 дней.');return}
      setPeriod({from,to})
    }}>
      <Field label="С даты"><DateInput name="from" required max={today()} defaultValue={period.from}/></Field><Field label="По дату"><DateInput name="to" required max={today()} defaultValue={period.to}/></Field>
      <button className="secondary" type="submit">Применить</button><button type="button" className="text-button" onClick={()=>{setPeriod({from:monthStart(),to:today()});setDateKey(v=>v+1);setError('')}}>Текущий месяц</button>
    </form><p className="muted period-hint">Отчёт и экспорт: {dateLabel(period.from)} — {dateLabel(period.to)}. До 366 дней.</p></section>
    <ErrorBox message={error||query.error} retry={query.error?onChange:undefined}/>
    {query.loading?<Loading/>:data&&<>
      <div className="metrics"><section className="metric main-metric"><span className="metric-label">Чистый денежный поток</span><strong>{money(data.net)}</strong><small>Доходы минус расходы</small><span className="metric-decoration">₽</span></section><section className="metric"><span className="metric-label"><span className="metric-icon positive">↗</span> Доходы</span><strong className="positive">{money(data.income)}</strong><small>За выбранный период</small></section><section className="metric"><span className="metric-label"><span className="metric-icon negative">↘</span> Расходы</span><strong className="negative">{money(data.expense)}</strong><small>За выбранный период</small></section></div>
      <section className="panel"><div className="section-title"><h2>Динамика общего баланса</h2></div><div className="balance-summary"><div><small>На начало периода</small><strong>{money(data.balance_start)}</strong></div><div><small>На конец периода</small><strong>{money(data.balance_end)}</strong></div></div><BalanceChart rows={data.daily}/><p className="muted">Внутренние переводы не изменяют общий остаток. Учитываются также архивные счета.</p></section>
      <div className="dashboard-grid equal"><CategoryTotals data={data} type="EXPENSE"/><CategoryTotals data={data} type="INCOME"/></div>
      <section className="panel"><details><summary>Данные по дням ({data.daily.length})</summary><div className="table-scroll"><table className="data-table analytics-table"><thead><tr><th>Дата</th><th className="right">Доходы</th><th className="right">Расходы</th><th className="right">Баланс</th></tr></thead><tbody>{data.daily.map(row=><tr key={row.date}><td>{dateLabel(row.date)}</td><td className="right positive">{money(row.income)}</td><td className="right negative">{money(row.expense)}</td><td className="right">{money(row.balance)}</td></tr>)}</tbody></table></div></details></section>
    </>}
  </>
}
