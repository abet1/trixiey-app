import {FlowerHead} from "./flowers";

export function Envelope({opened=false}:{opened?:boolean}) {
  return <svg aria-hidden="true" className={opened?"envelope unsealed":"envelope"} viewBox={opened?"0 0 180 172":"0 36 180 130"}>
    <g transform="rotate(-6 90 100)" stroke="#b26b52" strokeWidth="2" strokeLinejoin="round">
      <rect x="16" y="51" width="148" height="98" rx="7" fill="#dc856d"/>
      {opened && <>
        <path d="M17 54L82 9Q90 3 98 9L163 54" fill="#ee9f88"/>
        <g className="slip">
          <rect x="32" y="22" width="116" height="112" rx="5" fill="#fffcf5" stroke="#cca57c"/>
          <path d="M51 52H129M51 65H117" stroke="#d3bd9d" strokeWidth="3" strokeLinecap="round"/>
          <path d="M89 39Q73 25 89 30Q105 25 89 39" fill="#d57261" stroke="none"/>
        </g>
      </>}
      <path d="M16 56L90 112L164 56V142Q164 149 157 149H23Q16 149 16 142Z" fill="#ffbea9"/>
      <path d="M18 146L82 96Q90 90 98 96L162 146Q160 149 155 149H25Q20 149 18 146Z" fill="#ffcbb6"/>
      <g className="flap">
        <path d="M17 55Q18 51 23 51H157Q163 51 163 55L98 108Q90 114 82 108Z" fill="#ffddc9"/>
        <path d="M29 59L90 105L151 59" strokeDasharray="3 4" fill="none"/>
        <circle cx="90" cy="102" r="20" fill="#c96958" stroke="#ac5447"/>
        <g transform="translate(90 102) scale(.55)" stroke="none"><FlowerHead species="Daisy"/></g>
      </g>
    </g>
  </svg>;
}
