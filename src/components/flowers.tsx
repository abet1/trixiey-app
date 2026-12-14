type Species = "Daisy" | "Sunflower" | "Tulip" | "Chamomile" | "Wildflower";

function Petals({ count, color, length, width, offset = 0 }: {
  count: number; color: string; length: number; width: number; offset?: number;
}) {
  return Array.from({ length: count }, (_, i) => (
    <ellipse key={i} transform={`rotate(${offset + i * 360 / count})`}
      cy={width - length} rx={width} ry={length / 2} fill={color} />
  ));
}

export function FlowerHead({ species }: { species: Species }) {
  switch (species) {
    case "Tulip":
      return <g>
        <path fill="#d57561" d="M0 -26Q30 1 0 18Q-30 1 0 -26" />
        <path fill="#ef9686" d="M-22 -21Q-24 21 3 20Q18 -8 -22 -21" />
        <path fill="#ffb6a4" d="M22 -20Q-2 -11 -9 18Q26 26 22 -20" />
      </g>;
    case "Sunflower":
      return <g>
        <Petals count={14} length={22} width={6} color="#e69a2a" offset={13}/>
        <Petals count={14} length={23} width={6} color="#ffc845" />
        <circle r="14" fill="#87502c" />
        <Petals count={9} length={9} width={1.4} color="#ac6a38" />
      </g>;
    case "Wildflower":
      return <g>
        <Petals count={6} length={23} width={10} color="#ac96cf" />
        <Petals count={6} length={13} width={4} color="#d4c4e8" />
        <circle r="6" fill="#ffcc50" />
      </g>;
    case "Chamomile":
      return <g transform="scale(1 .8)">
        <Petals count={15} length={18} width={3.5} color="#fffefa" />
        <ellipse rx="10" ry="9" fill="#eaa332" cy="-3" />
        <ellipse rx="7" ry="5" cy="-7" fill="#ffce4a" />
      </g>;
    case "Daisy":
      return <g>
        <Petals count={9} length={23} width={7.5} color="#fffcf4" />
        <circle r="11" fill="#ffbd38" />
        <circle cx="-3" cy="-4" r="3" fill="#ffe076" />
      </g>;
  }
}

export function Flower({ species, className }: { species: Species; className?: string }) {
  return <svg viewBox="0 0 80 100" aria-hidden="true" className={className}>
    <path d="M40 92Q34 65 41 32" stroke="#67824b" strokeWidth="3.5" fill="none" strokeLinecap="round"/>
    <path d="M39 84Q17 87 10 62Q35 60 39 84M38 74Q43 53 67 54Q62 75 38 74" fill="#87a665"/>
    <g transform="translate(40 33) rotate(8)"><FlowerHead species={species}/></g>
  </svg>;
}

export function FloralCorner({ className }: { className?: string }) {
  return <svg viewBox="0 0 116 82" aria-hidden="true" className={className}>
    <path d="M112 79Q57 61 57 16M100 76Q38 51 18 59" stroke="#829856" strokeWidth="2" fill="none"/>
    <path d="M77 57Q53 60 42 36Q68 36 77 57M85 63Q74 39 96 19Q103 47 85 63M55 62Q36 85 8 71Q23 59 55 62" fill="#95b377"/>
    <g transform="translate(32 51) scale(.64)"><FlowerHead species="Daisy"/></g>
    <g transform="translate(60 20) scale(.55)"><FlowerHead species="Wildflower"/></g>
  </svg>;
}

export function Mascot({ className }: { className?: string }) {
  return <svg className={className} aria-hidden="true" viewBox="0 0 200 234" strokeLinecap="round">
    <ellipse cx="100" cy="221" rx="65" ry="8" fill="#5e733f" opacity=".22" />
    <path d="M99 165Q106 131 99 88" stroke="#55743e" strokeWidth="10" fill="none"/>
    <path d="M101 158Q54 167 42 126Q83 115 101 158M102 149Q107 113 153 113Q152 149 102 149" fill="#7da74c" stroke="#54753e" strokeWidth="2.7"/>
    <path d="M95 155Q82 143 61 134M106 146L132 126" stroke="#53733b" strokeWidth="2.5" />
    <g transform="translate(97 74) rotate(-8)">
      {Array.from({length: 13}, (_, i) => (
        <g key={i} transform={`rotate(${i * 360 / 13})`}>
          <path d="M-11 -35C-29 -75 24 -88 12 -36" fill="#ffcb37" stroke="#b97422" strokeWidth="2.6"/>
          <path d="M-8 -54Q-6 -62 0 -63" fill="none" stroke="#ffe683" strokeWidth="4"/>
          <path d="M-8 -34L-4 -51L1 -43L6 -49L9 -34" fill="#f5a025"/>
        </g>
      ))}
      <circle r="44" fill="#ffdda0" stroke="#995d28" strokeWidth="3"/>
      <circle cy="2" r="41" fill="#ffe4ac"/>
      {[-1,1].map(sign => <g key={sign} transform={`scale(${sign} 1)`}>
        <ellipse cx="17" cy="-2" rx="4.3" ry="6.2" fill="#523627"/>
        <circle cx="16" cy="-4" r="1.35" fill="white"/>
        <ellipse cx="27" cy="10" rx="8.5" ry="5.6" fill="#f7a184"/>
        <path d="M24 11L25 8M29 11L30 8" stroke="#dc7460" strokeWidth="1.4"/>
      </g>)}
      <path d="M-7 8Q0 17 7 8" fill="none" stroke="#59392a" strokeWidth="3.4"/>
    </g>
    <path d="M58 169L67 211Q69 224 100 222Q130 223 133 212L142 169Z" fill="#e98d61" stroke="#9c5033" strokeWidth="2.6"/>
    <path d="M61 175L63 184L127 184L122 214L112 221Q128 221 132 211L139 175" fill="#ce6947"/>
    <rect x="51" y="157" width="97" height="21" rx="7" fill="#ffa377" stroke="#9c5033" strokeWidth="2.6"/>
    <path d="M61 163H80M73 190L76 206" stroke="#ffc097" strokeWidth="4"/>
    <path d="M100 207C75 193 94 182 100 193C108 182 125 194 100 207" fill="#fff1d0"/>
  </svg>;
}
