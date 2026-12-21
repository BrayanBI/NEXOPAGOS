export function ChristmasScene(){
 return <div className="christmasScene" aria-hidden="true">
 <div className="snowfall">{Array.from({length:24},(_,i)=><i key={i} style={{left:((i*37+7)%100)+"%",animationDelay:-(i%8)*0.7+"s",animationDuration:3+(i%5)*0.6+"s",width:3+i%4,height:3+i%4}}/>)}</div>
 <svg className="christmasTree" viewBox="0 0 160 148" fill="none">
 <path d="M80 15 48 57h17L39 90h20L30 125h100l-29-35h20L95 57h17L80 15Z" fill="#78c99b" stroke="#b9f2ce" strokeWidth="2" strokeLinejoin="round"/>
 <path d="M70 124h20v17H70z" fill="#d7a77c"/>
 <path d="M54 75q27 13 52 0M44 105q35 13 72-2" stroke="#ffe3a0" strokeWidth="3" strokeLinecap="round"/>
 <g fill="#ff7997"><circle cx="67" cy="61" r="4"/><circle cx="95" cy="92" r="4"/><circle cx="53" cy="116" r="4"/></g>
 <g fill="#fff1a6"><circle cx="88" cy="64" r="4"/><circle cx="63" cy="94" r="4"/><circle cx="104" cy="114" r="4"/></g>
 <path d="m80 2 3.8 8 8.7 1-6.4 6 1.7 8.5L80 21l-7.8 4.5 1.7-8.5-6.4-6 8.7-1L80 2Z" fill="#ffe18a"/>
 </svg><span className="xmasStar x1">✦</span><span className="xmasStar x2">✧</span>
 </div>
}
