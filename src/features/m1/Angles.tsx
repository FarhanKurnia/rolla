// Relative proportions from the black M1. No control in this study is live.
function Materials() {
  return (
    <defs>
      {Object.entries({
        body: [
          "#08090c",
          "#36383d",
          "#16181a",
          "#202227",
          "#373940",
          "#151517",
        ],
        plate: ["#585b61", "#333539", "#27292d", "#17171b", "#09090b"],
        metal: ["#70747b", "#dad9cf", "#9b9b99", "#f1efe6", "#707279"],
        wheel: ["#0c0d0d", "#37383a", "#46484d", "#121315"],
      }).map(([id, colors]) => (
        <linearGradient
          key={id}
          id={"m1-" + id}
          x2={id === "plate" ? "0" : "1"}
          y2={id === "plate" ? "1" : "0"}
        >
          {colors.map((color, i) => (
            <stop key={i} offset={i / (colors.length - 1)} stopColor={color} />
          ))}
        </linearGradient>
      ))}
      <pattern id="m1-teeth" width="7" height="8" patternUnits="userSpaceOnUse">
        <rect width="4" height="7" fill="#050507" opacity=".58" />
        <path d="M5 0V7" stroke="#a2a3a5" opacity=".4" />
      </pattern>
      <filter id="texture" x="0" y="0" width="100%" height="100%">
        <feTurbulence
          type="fractalNoise"
          baseFrequency=".24 .5"
          numOctaves="3"
          seed="12"
        />
        <feColorMatrix type="saturate" values="0" />
        <feComponentTransfer>
          <feFuncA type="linear" slope=".29" />
        </feComponentTransfer>
      </filter>
    </defs>
  );
}
export function Rear() {
  return (
    <svg
      viewBox="0 0 640 440"
      role="img"
      aria-label="Black Fujica M1 rear illustration"
    >
      <Materials />
      <path
        d="M10 110H39V131H10Z M222 36V24H245V36 M312 36V24H336V36"
        fill="url(#m1-metal)"
      />
      <path
        d="M70 34V21Q115 13 158 21V35M406 36V21H538V36"
        fill="url(#m1-plate)"
      />
      <rect
        x="26"
        y="32"
        width="600"
        height="380"
        rx="16"
        fill="url(#m1-body)"
        stroke="#101014"
        strokeWidth="3"
      />
      <rect
        x="31"
        y="36"
        width="590"
        height="108"
        rx="11"
        fill="url(#m1-plate)"
      />
      <path d="M32 143H620V392H32Z" fill="#08090a" />
      <rect x="37" y="154" width="579" height="230" rx="6" fill="#141519" />
      <rect
        x="37"
        y="154"
        width="579"
        height="230"
        rx="6"
        filter="url(#texture)"
      />
      <rect
        x="124"
        y="50"
        width="108"
        height="87"
        rx="4"
        stroke="#0a0c0d"
        strokeWidth="5"
        fill="url(#m1-body)"
      />
      <path d="M134 60L222 60V122H134Z" fill="#08090a" />
      <path d="M153 70H213V113H153Z" fill="#454e5a" />
      <path d="M153 70H213L153 104Z" fill="#b1c7da" opacity=".5" />
      <rect x="374" y="94" width="139" height="49" rx="4" fill="#080809" />
      <rect
        x="383"
        y="105"
        width="120"
        height="34"
        rx="7"
        fill="url(#m1-wheel)"
      />
      <rect
        x="383"
        y="105"
        width="120"
        height="34"
        rx="7"
        fill="url(#m1-teeth)"
      />
      <path
        d="M538 144V113H592V144"
        fill="url(#m1-plate)"
        stroke="#090a0b"
        strokeWidth="4"
      />
    </svg>
  );
}
function Plate({ base = false }: { base?: boolean }) {
  return (
    <>
      <Materials />
      <rect
        x="200"
        y="59"
        width="207"
        height="90"
        rx="22"
        fill="url(#m1-wheel)"
        stroke="#151518"
        strokeWidth="5"
      />
      <rect x="202" y="70" width="203" height="40" fill="url(#m1-teeth)" />
      {!base && (
        <g stroke="#eee8da" strokeWidth="3" fill="none">
          <circle cx="247" cy="127" r="6" />
          {Array.from({ length: 8 }, (_, i) => (
            <path
              key={i}
              d="M247 114V118"
              transform={`rotate(${i * 45} 247 127)`}
            />
          ))}
          <path d="M289 136Q280 127 291 124C292 111 310 111 311 124Q325 125 316 136Z" />
          <path d="M358 115L347 129H354L350 140L364 124H356Z" fill="#eee8da" />
        </g>
      )}
      <rect
        x="16"
        y="145"
        width="608"
        height="171"
        rx="37"
        fill={base ? "url(#m1-body)" : "url(#m1-plate)"}
        stroke="#090a0b"
        strokeWidth="6"
      />
      <path d="M44 149H594" stroke="#75767a" strokeWidth="2" />
    </>
  );
}
export function Top({
  sun = false,
  raised = false,
  progress = 0,
  count,
}: {
  sun?: boolean;
  raised?: boolean;
  progress?: number;
  count?: number | undefined;
}) {
  return (
    <svg
      viewBox="0 0 640 440"
      role="img"
      aria-label="Black Fujica M1 top illustration"
    >
      <Plate />
      <path
        transform={sun ? "translate(-56 0)" : undefined}
        d="M299 148H308"
        stroke="white"
        strokeWidth="5"
      />
      <circle cx="106" cy="232" r="62" fill="#060608" />
      <circle
        cx="106"
        cy="227"
        r="56"
        fill="url(#m1-plate)"
        stroke="#16171b"
        strokeWidth="3"
      />
      <g
        transform={`rotate(${52 + progress * 360} 106 227) translate(0 ${raised ? -28 : 0})`}
      >
        <rect
          x="55"
          y="209"
          width="103"
          height="35"
          rx="8"
          stroke="#0a0b0c"
          strokeWidth="4"
          fill="url(#m1-plate)"
        />
        <rect
          x="133"
          y="214"
          width="21"
          height="25"
          rx="5"
          fill="url(#m1-wheel)"
        />
      </g>
      <rect x="215" y="201" width="140" height="115" rx="3" fill="#111215" />
      <path d="M229 220H341V315H229Z" fill="#c9c6bc" />
      <path
        d="M218 202H245V316H218Z M325 202H352V316H325Z"
        fill="url(#m1-metal)"
        stroke="#777"
        strokeWidth="2"
      />
      <path d="M285 318V270" stroke="#222328" strokeWidth="15" />
      <circle cx="285" cy="268" r="22" fill="#222328" />
      <circle cx="285" cy="268" r="12" fill="url(#m1-metal)" />
      <rect
        x="402"
        y="147"
        width="161"
        height="93"
        rx="9"
        fill="#0a0b0c"
        stroke="#57585e"
        strokeWidth="3"
      />
      <rect
        x="412"
        y="153"
        width="97"
        height="75"
        rx="5"
        fill="#32d850"
        stroke="#92f796"
        strokeWidth="2"
      />
      <rect
        x="513"
        y="155"
        width="41"
        height="74"
        rx="5"
        fill="url(#m1-teeth)"
        stroke="#67686c"
        strokeWidth="3"
      />
      <path
        d="M480 257H554V298H480Z"
        fill="#070809"
        stroke="#4a4b4c"
        strokeWidth="3"
      />
      <path d="M484 260Q519 279 551 260" fill="#494c51" />
      {count !== undefined && (
        <text x="518" y="291" fontSize="27" fill="white" textAnchor="middle">
          {count}
        </text>
      )}
    </svg>
  );
}
export function Base() {
  return (
    <svg
      viewBox="0 0 640 440"
      role="img"
      aria-label="Black Fujica M1 base illustration"
    >
      <g transform="translate(0 440) scale(1 -1)">
        <Plate base />
      </g>
      {[
        [57, 148],
        [57, 270],
        [342, 234],
        [342, 159],
        [584, 151],
        [584, 264],
      ].map(([x, y]) => (
        <circle
          key={x + "-" + y}
          cx={x}
          cy={y}
          r="5"
          fill="url(#m1-metal)"
          stroke="#080809"
          strokeWidth="2"
        />
      ))}
      <path
        d="M407 144H518V230H407Z"
        fill="#090a0d"
        stroke="#36363a"
        strokeWidth="4"
      />
      <path d="M407 230L432 198H491L518 230Z" fill="url(#m1-plate)" />
      <circle
        cx="462"
        cy="175"
        r="17"
        fill="url(#m1-plate)"
        stroke="#030304"
        strokeWidth="3"
      />
    </svg>
  );
}
