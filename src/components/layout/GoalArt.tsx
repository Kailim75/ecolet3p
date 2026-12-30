export function GoalArt({ index, className }: { index: number; className?: string }) {
  const drawings = [
    <><path stroke="#b4853e" fill="#faefd8" d="M37 14.5l1-5q.4-2 2.4-2h10.9q1.9 0 2.3 2l1.2 5"/>
<path d="M10 55.8h72M19 48v5.3q0 2.5 2.9 2.5h5.5q2.5 0 2.5-2.5v-2.5M62 50.8v2.5q0 2.5 2.5 2.5h5.6q2.9 0 2.9-2.5V48"/>
<path d="M17 46v-7q0-3 2.5-6l3.9-4.1 3.9-10.2q1.4-3.1 4.9-3.4a149 149 0 0 1 27.6 0q3.5.3 4.9 3.4l4 10.2 3.8 4.1q2.5 3 2.5 6v7q0 4.2-5 4.2H22q-5 0-5-4.2Z"/>
<path d="M22 30q-7 0-7.5-3l-.2-2q0-1.6 1.8-1.6h4.2l3.5 4.5M70 30q7 0 7.5-3l.2-2q0-1.6-1.8-1.6h-4.2l-3.5 4.5M23.4 29a344 344 0 0 1 45.3 0M36 37h20l-2.8 4.5H39zM38 46h16"/>
<path stroke="#b4853e" fill="#faefd8" d="M22 35l8 1.4 2.7 4.3L24 40q-2-.4-2-5ZM70 35l-8 1.4-2.7 4.3L68 40q2-.4 2-5Z"/>
<path strokeWidth="1.25" d="M40.5 11H43m2.5 0H47m2 0h2.5M54 26a5 5 0 0 1 9 1"/>
</>,
    <><path d="M53 51H16a4 4 0 0 1-4-4V15a4 4 0 0 1 4-4h52a4 4 0 0 1 4 4v13M12 20h60"/>
<path stroke="#b4853e" fill="#faefd8" d="M12 16q0-5 5-5h50q5 0 5 5v4H12z"/>
<circle cx="29" cy="31" r="5"/><path d="M20 44c0-9 18-9 18 0zm24-15h17M44 35h9M44 41h6"/>
<g stroke="#b4853e" strokeWidth="2.5"><path d="M55.5 43.5A13.2 13.2 0 0 1 79 37l1.5 2m.5-5.8-.5 6.5-6.5-.5M81.5 48a13.2 13.2 0 0 1-23 5l-2.2-2.9m-.5 6.5.5-6.5 6.5.3"/></g>
</>,
    <><path d="M43 13V8.7a3 3 0 1 1 6 0V13M43 25v6m6-6v6m-6 12v14m6-14v14M31 57.5h30"/>
<path d="M24 13h48l7 6.3-7 6.2H24ZM68 31H19l-7 6.2 7 6.2h49Z"/>
<path d="M32 19.3h30m-5-3.1 5 3.1-5 3.1" strokeWidth="2"/>
<path fill="#faefd8" stroke="#b4853e" d="M68 31H19l-7 6.2 7 6.2h49Z"/>
<path d="M60 37.2H29m5-3.1-5 3.1 5 3.1" stroke="#a8752e" strokeWidth="2"/>
</>,
    <><path d="M6 57h80M10 57V38l13 6v12m-9-10v2m4 0v2m51 7V42h12v15m-8-10h4m-4 5h4"/>
<path d="M23 57Q41 35 42 13h4q1 23 19 44H54a10.7 10.7 0 0 0-20 0ZM44 13V5M35 32h18l1.5 3H33.6zM30 43.5h28m-21-1 7-6.8 7 6.8M43.9 23l-2 8h4Z"/>
<path fill="#faefd8" stroke="#b4853e" strokeWidth="2" d="M78 20c0 7-10.5 17-10.5 17S57 27 57 20a10.5 10.5 0 1 1 21 0Z"/><circle cx="67.5" cy="20" r="3.7" stroke="#b4853e" fill="white"/>
</>,
  ];
  return <svg aria-hidden="true" focusable="false" className={className} viewBox="0 0 92 64" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">{drawings[index]}</svg>;
}
