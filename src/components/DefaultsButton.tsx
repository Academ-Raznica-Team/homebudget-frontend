import { useState } from 'react'
import { errorMessage, householdPath, send } from '../api'

export default function DefaultsButton({householdId,onChange}:{householdId:number;onChange:()=>void}){
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [failed,setFailed]=useState(false)
  async function fill(){
    setBusy(true);setMessage('');setFailed(false)
    try{
      const data=await send<{accounts_added:number;categories_added:number}>(householdPath(householdId,'/defaults'),'POST')
      setMessage(data.accounts_added||data.categories_added ? 'Добавлено счетов: '+data.accounts_added+'; категорий: '+data.categories_added+'.' : 'Все стандартные записи уже есть.')
      onChange()
    }catch(error){setFailed(true);setMessage(errorMessage(error))}
    finally{setBusy(false)}
  }
  return <div className="defaults-action"><button type="button" className="secondary" disabled={busy} onClick={fill}>{busy?'Заполняем…':'Добавить стандартные счета и категории'}</button>{message&&<small className={failed?'date-error':'positive'} role={failed?'alert':'status'}>{message}</small>}</div>
}
