import { Sparkle } from "lucide-react";

function Daisy({ transform }: { transform: string }) {
  return (
    <g transform={transform}>
      {Array.from({ length: 11 }, (_, i) => (
        <ellipse
          key={i}
          transform={`rotate(${(i * 360) / 11})`}
          cy="-20" rx="7.5" ry="16"
          fill="#fffefa" stroke="#d7be91" strokeWidth="1.4"
        />
      ))}
      <circle r="12" fill="#f5d76e" stroke="#d6a448" strokeWidth="1.5" />
      <path d="M-6 -2Q-5 -6 0 -6" fill="none" stroke="#fff8dc" strokeWidth="2" />
    </g>
  );
}

export function Daisies() {
  return (
    <svg aria-hidden="true" viewBox="0 0 220 180" className="w-52 max-w-full sm:w-60">
      <circle cx="110" cy="93" r="78" fill="#fff4ce" />
      <g stroke="#73885f" strokeWidth="2" fill="#b5c8a0" strokeLinecap="round">
        <path d="M112 156Q104 100 119 47M111 151Q97 106 56 85M110 152Q125 111 163 91" fill="none" />
        <path d="M108 143Q82 116 57 127Q76 153 108 143Z" />
        <path d="M119 139Q144 112 171 121Q151 147 119 139Z" />
        <path d="M111 104Q121 73 143 72Q139 96 111 104Z" />
      </g>
      <Daisy transform="translate(61 83) rotate(-14) scale(.74)" />
      <Daisy transform="translate(161 91) rotate(12) scale(.62)" />
      <Daisy transform="translate(116 51) scale(1.16)" />
      <path d="M111 149Q74 128 89 155Q95 161 111 149Q140 127 133 151Q128 160 111 149M111 149L99 168M111 149L124 166"
        fill="#f3d8d5" stroke="#bc776e" strokeWidth="2" strokeLinecap="round" />
      <Sparkle x="41" y="29" size={16} fill="#f5d76e" stroke="#b38a30" />
      <Sparkle x="173" y="46" size={20} fill="#f5d76e" stroke="#b38a30" />
    </svg>
  );
}
