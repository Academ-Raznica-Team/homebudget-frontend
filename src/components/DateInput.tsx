import { useState } from 'react'
import type { ChangeEvent } from 'react'
import { dateLabel, parseRussianDate } from '../format'

function formatDigits(raw: string): string {
  const digits=raw.replace(/\D/g,'').slice(0,8)
  return [digits.slice(0,2),digits.slice(2,4),digits.slice(4,8)].filter(Boolean).join('.')
}

export default function DateInput({name,defaultValue='',required=false,max,onDateChange,'aria-labelledby':labelledBy}:{
  name?:string;defaultValue?:string;required?:boolean;max?:string;onDateChange?:(value:string)=>void;'aria-labelledby'?:string
}) {
  const [text,setText]=useState(defaultValue ? dateLabel(defaultValue) : '')
  const [touched,setTouched]=useState(false)
  const iso=parseRussianDate(text)
  const error=text && !iso ? 'Введите корректную дату ДД.ММ.ГГГГ.' : iso && max && iso>max ? 'Дата не может быть позже '+dateLabel(max)+'.' : required&&!text ? 'Укажите дату.' : ''
  function change(event:ChangeEvent<HTMLInputElement>){
    const input=event.currentTarget
    const raw=input.value
    const position=input.selectionStart??raw.length
    const digitsBefore=raw.slice(0,position).replace(/\D/g,'').length
    const next=formatDigits(raw)
    const parsed=parseRussianDate(next)
    const message=next&&!parsed?'Введите корректную дату ДД.ММ.ГГГГ.':parsed&&max&&parsed>max?'Дата не может быть позже '+dateLabel(max)+'.':''
    input.setCustomValidity(message)
    setText(next)
    if(!next)onDateChange?.('')
    else if(parsed&&!message)onDateChange?.(parsed)
    // Keep an edit in the middle of the date near the same digit.
    if(position<raw.length){
      let caret=0, digits=0
      while(caret<next.length&&digits<digitsBefore){if(/\d/.test(next[caret]))digits++;caret++}
      requestAnimationFrame(()=>{if(document.activeElement===input)input.setSelectionRange(caret,caret)})
    }
  }
  return <span className="date-input">
    <input type="text" inputMode="numeric" autoComplete="off" placeholder="ДД.ММ.ГГГГ" value={text}
      aria-labelledby={labelledBy} aria-invalid={!!(touched&&error)} required={required}
      onChange={change} onBlur={()=>setTouched(true)}/>
    {name&&<input type="hidden" name={name} value={iso&&!error?iso:''}/>}
    {touched&&error&&<small className="date-error" role="alert">{error}</small>}
  </span>
}
