const petals = (n, r, size, color) => Array.from({ length: n }, (_, i) => { const a = (i * Math.PI * 2) / n; return <circle key={`${color}${i}`} cx={Math.cos(a) * r} cy={-27 + Math.sin(a) * r} r={size} fill={color} /> })
const GOLD = '#e9b23c'

/** Flat festival tops; 0,0 is the top of the ice cream. The same ones in 3D are in coneScene.js. */
const TOPS = {
  summer: <><circle cy="-22" r="30" fill="#f28c1b" /><circle cy="-22" r="26" fill="#fff3d6" />{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} d="M0,-3 L-7,-21 Q0,-25 7,-21 Z" fill="#ffab2e" transform={`translate(0 -22) rotate(${a + 22})`} />)}</>,
  diwali: <><path d="M0,-52 Q13,-32 0,-16 Q-13,-32 0,-52Z" fill="#ff9d1c" /><path d="M0,-40 Q6,-28 0,-18 Q-6,-28 0,-40Z" fill="#ffe08a" /><path d="M-34,-19 H34 Q26,4 0,4 Q-26,4 -34,-19Z" fill="#b5532a" />{[-22, -11, 0, 11, 22].map((x) => <circle key={x} cx={x} cy="-12" r="2.4" fill="#fff3d6" />)}</>,
  winter: <><path d="M-50,10 Q-48,-34 0,-34 Q48,-34 50,10Z" fill="#2e6aa8" /><path d="M-26,4 Q-24,-22 -12,-32 M0,4 V-33 M26,4 Q24,-22 12,-32" stroke="#245689" strokeWidth="4" fill="none" /><rect x="-58" y="2" width="116" height="18" rx="9" fill="#eaf3fb" /><circle cy="-40" r="13" fill="#fff" /></>,
  holi: <><path d="M-24,4 Q-20,-42 0,-43 Q20,-42 24,4Z" fill="#e0348b" /><path d="M-46,10 Q-42,-19 -26,-20 Q-9,-19 -4,10Z" fill="#33b56f" /><path d="M46,10 Q42,-19 26,-20 Q9,-19 4,10Z" fill="#ffc928" /><path d="M-18,12 Q-15,-12 1,-13 Q17,-12 20,12Z" fill="#4b7bec" /></>,
  pongal: <><path d="M-4,-6 Q-24,-8 -30,4 T-46,20" stroke="#6b4a1e" strokeWidth="3" fill="none" /><path d="M2,-10 V6" stroke="#a9763a" strokeWidth="4" /><g transform="translate(6 -26) rotate(20)"><path d="M0,0 V-27 L-21,-7Z" fill="#e8512f" /><path d="M0,0 V-27 L21,-7Z M0,0 L-21,-7 L0,21Z" fill="#ffc928" /><path d="M0,0 L21,-7 L0,21Z" fill="#5fa83a" /></g></>,
  navratri: <>{[[-49, '#0f8a7e'], [49, '#c2185b']].map(([a, c]) => <g key={a} transform={`translate(0 -21) rotate(${a})`}><rect x="-4" y="-38" width="8" height="76" fill={c} />{[-26, -13, 0, 13, 26].map((y) => <rect key={y} x="-4.5" y={y - 2.5} width="9" height="5" fill={GOLD} />)}<circle cy="-38" r="5.6" fill={GOLD} /><circle cy="38" r="5.6" fill={GOLD} /></g>)}</>,
  ganesh: <><path d="M-46,-2 Q-24,-14 0,2 Q24,-14 46,-2 Q24,10 0,4 Q-24,10 -46,-2Z" fill="#4f9a3a" /><path d="M0,-53 Q4,-38 22,-28 Q38,-10 20,1 H-20 Q-38,-10 -22,-28 Q-4,-38 0,-53Z" fill="#fff2d4" /><path d="M0,-46 V0 M-3,-40 Q-14,-24 -13,0 M3,-40 Q14,-24 13,0" stroke="#e2c991" strokeWidth="2.5" fill="none" /></>,
  raksha: <><path d="M-66,34 Q-50,-10 0,-25 Q50,-10 66,34" stroke="#d32f5e" strokeWidth="5" fill="none" />{petals(12, 17, 6.5, '#d32f5e')}{petals(8, 10.5, 5.5, '#ffc928')}<circle cy="-27" r="7" fill={GOLD} /></>,
  eid: <g fill={GOLD}><path d="M12,-46 A26,26 0 1 0 17,-10 A21,21 0 1 1 12,-46Z" /><path d="M12,-44 L14.6,-37.6 L21.5,-37 L16.3,-32.5 L17.9,-26 L12,-29.6 L6.1,-26 L7.7,-32.5 L2.5,-37 L9.4,-37.6Z" /></g>,
  tricolour: <><path d="M0,-24 V6" stroke="#a9763a" strokeWidth="4" />{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d="M0,0 L25,-3 L18,-15Z" fill={['#ff9933', '#ffffff', '#138808'][i % 3]} transform={`translate(0 -27) rotate(${i * -60})`} />)}<circle cy="-27" r="4" fill="#2a3f8f" /></>,
}
export const hasTop = (season) => season in TOPS
export default function ConeTop({ season }) { return <g transform="translate(200 60)">{TOPS[season]}</g> }
