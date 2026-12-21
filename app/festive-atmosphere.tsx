"use client";
export function FestiveAtmosphere(){
 const colors=["#ffd17b","#ec8180","#9bd4b0","#c9a9ef"];
 const bulbs=Array.from({length:32},(_,i)=>{const x=12+i*38;const y=7+7*Math.sin(x/120*Math.PI);return {x,y,color:colors[i%4]}});
 const flakes=Array.from({length:42},(_,i)=>({left:((i*47+13)%997)/10,size:3+(i*7)%5,duration:14+(i*3)%13,delay:-(i*1.73)%22,opacity:.18+(i%4)*.075}));
 return <><div className="festiveWire" aria-hidden="true"><svg viewBox="0 0 1200 30" preserveAspectRatio="none">
 <path d={Array.from({length:121},(_,i)=>{const x=i*10;return (i?"L":"M")+x+" "+(7+7*Math.sin(x/120*Math.PI))}).join(" ")} fill="none" stroke="#557364" strokeWidth="1.5"/>
 {bulbs.map((b,i)=><g key={i} className="festiveBulb" style={{animationDelay:-(i%7)*.4+"s"}}><path d={`M${b.x} ${b.y}v4`} stroke="#66816e" strokeWidth="1.5"/><rect x={b.x-3.5} y={b.y+3} width="7" height="10" rx="3.5" fill={b.color} style={{filter:`drop-shadow(0 0 4px ${b.color})`}}/></g>)}
 </svg></div>
 <svg className="edgeLights left" viewBox="0 0 28 800" preserveAspectRatio="none" aria-hidden="true"><path d="M14 0 Q-4 50 14 100 T14 200 T14 300 T14 400 T14 500 T14 600 T14 700 T14 800" stroke="#63816b" strokeWidth="1.5" fill="none"/>{Array.from({length:16},(_,i)=><g key={i} className="festiveBulb" style={{animationDelay:-(i%5)*.5+"s"}}><rect x={i%2?16:4} y={i*50+20} width="6" height="9" rx="3" fill={colors[i%4]} style={{filter:"drop-shadow(0 0 4px "+colors[i%4]+")"}}/></g>)}</svg>
 <svg className="edgeLights right" viewBox="0 0 28 800" preserveAspectRatio="none" aria-hidden="true"><path d="M14 0 Q-4 50 14 100 T14 200 T14 300 T14 400 T14 500 T14 600 T14 700 T14 800" stroke="#63816b" strokeWidth="1.5" fill="none"/>{Array.from({length:16},(_,i)=><g key={i} className="festiveBulb" style={{animationDelay:-(i%5)*.5+"s"}}><rect x={i%2?16:4} y={i*50+20} width="6" height="9" rx="3" fill={colors[(i+2)%4]} style={{filter:"drop-shadow(0 0 4px "+colors[(i+2)%4]+")"}}/></g>)}</svg>
 <div className="pageSnow" aria-hidden="true">{flakes.map((f,i)=><i key={i} className={i%5===0?"snowCrystal":""} style={{left:f.left+"%",width:f.size,height:f.size,opacity:f.opacity,animationDuration:f.duration+"s",animationDelay:f.delay+"s"}}>{i%5===0?"❄":""}</i>)}</div></>
}
