export default function ProgressBar({value,over=false,label}:{value:number;over?:boolean;label:string}){
  const progress=Math.max(0,Math.min(100,value))
  return <div className={'progress-track'+(over?' over':'')} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}><span style={{width:progress+'%'}}/></div>
}
