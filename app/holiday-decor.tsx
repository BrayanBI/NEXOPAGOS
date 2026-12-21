export function HolidayLights(){
 const colors=["#ed6572","#ffd47c","#72c99b","#b89aee"];
 return <div className="holidayLights" aria-hidden="true"><svg viewBox="0 0 1200 22" preserveAspectRatio="none"><path d="M0 3 Q100 19 200 3 T400 3 T600 3 T800 3 T1000 3 T1200 3" fill="none" stroke="#547b65" strokeWidth="2"/></svg>
 {Array.from({length:30},(_,i)=><i key={i} style={{left:(i*3.35+0.7)+"%",background:colors[i%4],animationDelay:(i%5)*0.3+"s"}}/>)}</div>
}
export function HolidayBanner(){
 return <section className="holidayBanner"><div className="holidayBadge">✦</div><div><span>EDICIÓN NAVIDEÑA</span><strong>¡Felices fiestas, familia!</strong><p>Que diciembre llegue con buena compañía y mucha alegría.</p></div><div className="bannerFlakes" aria-hidden="true">❄ ✧ ❄</div></section>
}
