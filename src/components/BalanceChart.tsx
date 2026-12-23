import { useEffect, useRef } from 'react'
import { dateLabel } from '../format'
import type { Analytics } from '../types'

/** Responsive chart; monetary arithmetic stays on the server. Canvas uses numbers only for rendering. */
export default function BalanceChart({rows}:{rows:Analytics['daily']}){
  const ref=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const canvas=ref.current
    if(!canvas||!rows.length)return
    function draw(){
      if(!canvas)return
      const width=canvas.clientWidth,height=canvas.clientHeight
      if(!width||!height)return
      const scale=window.devicePixelRatio||1
      canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale)
      const context=canvas.getContext('2d')
      if(!context)return
      context.scale(scale,scale)
      const values=rows.map(row=>Number(row.balance))
      let low=Math.min(...values),high=Math.max(...values)
      const padding=(high-low)*.08||Math.max(Math.abs(high)*.05,1)
      low-=padding;high+=padding
      const left=width<420?55:76,right=width-13,top=13,bottom=height-31
      const x=(i:number)=>left+(right-left)*(rows.length===1?.5:i/(rows.length-1))
      const y=(value:number)=>bottom-(value-low)/(high-low)*(bottom-top)
      const labels=new Intl.NumberFormat('ru-RU',{notation:'compact',maximumFractionDigits:1})
      context.font='11px "Segoe UI", Arial, sans-serif';context.textBaseline='middle'
      for(let i=0;i<5;i++){
        const py=top+(bottom-top)*i/4
        context.strokeStyle='#e3eae3';context.lineWidth=1;context.beginPath();context.moveTo(left,py);context.lineTo(right,py);context.stroke()
        context.fillStyle='#748277';context.textAlign='right';context.fillText(labels.format(high-(high-low)*i/4)+' ₽',left-8,py)
      }
      const gradient=context.createLinearGradient(0,top,0,bottom)
      gradient.addColorStop(0,'rgba(63,143,104,.24)');gradient.addColorStop(1,'rgba(63,143,104,.015)')
      if(values.length>1){
        context.beginPath();context.moveTo(x(0),bottom)
        values.forEach((v,i)=>context.lineTo(x(i),y(v)))
        context.lineTo(x(values.length-1),bottom);context.closePath();context.fillStyle=gradient;context.fill()
        context.beginPath();values.forEach((v,i)=>i===0?context.moveTo(x(i),y(v)):context.lineTo(x(i),y(v)))
        context.strokeStyle='#277858';context.lineWidth=2.5;context.lineJoin='round';context.stroke()
      }
      for(const i of new Set([0,values.length-1])){
        context.beginPath();context.arc(x(i),y(values[i]),3.5,0,Math.PI*2);context.fillStyle='#277858';context.fill()
      }
      const ticks=width<420?3:5
      const indices=new Set(Array.from({length:ticks},(_,i)=>Math.round(i*(rows.length-1)/(ticks-1))))
      context.fillStyle='#748277'
      for(const i of indices){
        context.textAlign=i===0?'left':i===rows.length-1?'right':'center'
        context.fillText(dateLabel(rows[i].date).slice(0,5),x(i),height-10)
      }
    }
    const observer=new ResizeObserver(draw);observer.observe(canvas);draw()
    return()=>observer.disconnect()
  },[rows])
  return <canvas className="balance-chart" ref={ref} role="img" aria-label="График общего баланса по дням. Точные значения в таблице ниже."/>
}
