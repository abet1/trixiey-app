import { FlowerHead, Mascot } from "./flowers";

function Sprig({ x, y, size, tilt, pink = false }: {
  x: number; y: number; size: number; tilt: number; pink?: boolean;
}) {
  return <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${size})`}>
    <path d="M0 115Q-10 76 0 0" stroke="#638243" strokeWidth="5" fill="none"/>
    <path d="M-4 65Q-40 59 -40 27Q-9 27 -4 65M-4 85Q4 43 36 47Q27 82 -4 85" fill="#76974c"/>
    <FlowerHead species={pink ? "Tulip" : "Daisy"}/>
  </g>;
}

export function Meadow({showMascot=true}:{showMascot?:boolean}) {
  return <div className="meadow" aria-hidden="true">
    <svg viewBox="0 0 520 270" className="absolute inset-0 size-full">
      <g fill="#fffdf2">
        <path className="hidden lg:block" d="M52 98q-10 -13 12 -17q13 -34 41 -10q16 -7 24 10q25 3 17 17Z"/>
        <path d="M392 64q-6 -12 11 -13q14 -30 36 -6q17 -8 21 10q13 2 8 9Z"/>
      </g>
      <path fill="#dde5af" d="M45 270Q125 162 301 182Q405 191 520 123V270"/>
      <path fill="#c6d995" d="M0 270Q50 221 139 216T350 201T520 176V270"/>
      <path fill="#b0c982" d="M100 270Q248 239 321 242T520 212V270"/>
      <g fill="#87ab60">
        {Array.from({length: 30}, (_, i) => <ellipse key={i} cx={105+i*37%415} cy={230+i*19%40} rx="3" ry="1.7"/>)}
      </g>
      <g fill="#e8a328">
        {[ [155,46], [414,108], [248,142], [120,184] ].map(([x,y]) =>
          <path key={x} className={x < 160 ? "hidden sm:block" : ""} transform={`translate(${x} ${y})`} d="M0 -10Q2 0 8 0Q2 1 0 10Q-1 1 -8 0Q-1 0 0 -10"/>)}
      </g>
      <path d="M74 164C144 181 158 107 126 126C101 142 169 169 201 103" stroke="#957544" strokeDasharray="4 6" strokeLinecap="round" strokeWidth="1.7" fill="none"/>
      <g transform="translate(207 87) rotate(-24)" stroke="#725030" strokeWidth="1.8">
        <path d="M0 -6C-25 -25 1 -37 0 -9C9 -35 25 -11 3 -5" fill="#fffef8"/>
        <ellipse rx="14" ry="10" fill="#ffca38"/>
        <path d="M-6 -8Q-1 0 -6 8M2 -9Q6 0 2 9" fill="none" strokeWidth="4"/>
        <circle cx="9" cy="-1" r="1"/>
      </g>
      <Sprig x={207} y={193} size={.56} tilt={-20}/>
      <Sprig x={172} y={226} size={.31} tilt={-9}/>
      <Sprig x={461} y={161} size={.75} tilt={19}/>
      <Sprig x={419} y={198} size={.48} tilt={5} pink/>
      <Sprig x={501} y={210} size={.46} tilt={24}/>
    </svg>
    {showMascot && <Mascot className="absolute bottom-[4%] left-[43%] w-[37%]"/>}
  </div>;
}

export function Notebook() {
  return <svg aria-hidden="true" viewBox="0 0 112 94" className="w-24 max-w-[30%] shrink-0">
    <ellipse cx="56" cy="82" rx="48" ry="7" fill="#ebdfc6"/>
    <g transform="rotate(-10 50 45)" strokeLinecap="round" strokeWidth="2">
      <rect x="21" y="13" width="57" height="68" rx="7" fill="#f6d478" stroke="#a17b40"/>
      <rect x="19" y="9" width="55" height="67" rx="6" fill="#fffef9" stroke="#aa885e"/>
      <path d="M15 22h9M15 35h9M15 48h9M15 61h9" stroke="#896442" strokeWidth="4"/>
      <path d="M35 29h25M35 39h17M35 49h22" stroke="#d3bda0" strokeWidth="3"/>
    </g>
    <path d="M67 80L84 36" stroke="#658346" strokeWidth="3"/>
    <path d="M72 70Q48 64 51 48Q69 48 72 70M71 76Q78 51 103 57Q91 77 71 76" fill="#8aa95d"/>
    <g transform="translate(85 34) scale(.69)" stroke="#e0b060" strokeWidth="2"><FlowerHead species="Daisy"/></g>
  </svg>;
}
