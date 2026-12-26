// Front elevation only. Relative proportions from black M1 photographs.
export function Front() {
  return (
    <svg
      viewBox="0 0 640 440"
      role="img"
      aria-label="Black Fujica M1 front illustration"
    >
      <defs>
        {Object.entries({
          shell: [
            "#121318",
            "#38393f",
            "#17181d",
            "#272931",
            "#15161a",
            "#303136",
            "#08090c",
          ],
          face: ["#3c3e45", "#25262c", "#111217"],
          chrome: ["#7e7e7f", "#f5f5ef", "#77767b", "#eee", "#666"],
          bezel: ["#111216", "#65666e", "#17171c", "#08090d", "#393a41"],
          pane: ["#131820", "#617181", "#211f29"],
        }).map(([id, colors]) => (
          <linearGradient
            key={id}
            id={id}
            x2={id === "face" ? "0%" : "100%"}
            y2={id === "shell" ? "0%" : "100%"}
          >
            {colors.map((color, i) => (
              <stop
                key={i}
                offset={i / (colors.length - 1)}
                stopColor={color}
              />
            ))}
          </linearGradient>
        ))}
        <radialGradient id="glass">
          <stop stopColor="#060a0f" />
          <stop offset=".55" stopColor="#151424" />
          <stop offset=".84" stopColor="#384052" />
          <stop offset="1" stopColor="#06070a" />
        </radialGradient>
        <filter id="grain" x="0" y="0" width="100%" height="100%">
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
        <path id="upper" d="M234 253 a105 105 0 0 1 210 0" />
        <path id="lower" d="M217 253 a122 122 0 0 0 244 0" />
      </defs>
      <g stroke="#111" strokeWidth="3">
        <path
          d="M89 36V23L105 20H220L224 36 M472 36V20Q513 10 558 21V36"
          fill="url(#bezel)"
        />
        <path
          d="M301 35V24H323V35M390 35V24H411V35M604 109H631V132H604Z"
          fill="url(#chrome)"
        />
        <rect
          x="12"
          y="32"
          width="599"
          height="380"
          rx="15"
          fill="url(#shell)"
        />
        <rect x="14" y="148" width="595" height="230" rx="6" fill="#17171a" />
        <rect x="15" y="150" width="592" height="227" filter="url(#grain)" />
        <path fill="url(#face)" d="M71 144V28H548V145Z" />
        <path d="M264 48H522V128H251Z" fill="#070910" stroke="#474850" />
        <path d="M268 53H387V121H257Z" fill="url(#chrome)" opacity=".48" />
        <rect x="397" y="53" width="117" height="68" rx="6" fill="url(#pane)" />
        <rect x="418" y="64" width="75" height="47" rx="9" fill="#101218" />
        <path
          d="M406 59L501 59 489 80 412 87Z"
          fill="#bfcbea"
          opacity=".23"
          stroke="none"
        />
        <path
          d="M107 252L130 248V357L108 360Z"
          fill="url(#shell)"
          strokeWidth="5"
        />
      </g>
      <g fill="#efede3" textAnchor="middle" fontWeight="bold">
        <text x="164" y="86" fontSize="31" letterSpacing="2">
          FUJICA
        </text>
        <text
          x="164"
          y="119"
          fontSize="33"
          fill="none"
          stroke="#eee"
          strokeWidth="2"
          letterSpacing="4"
        >
          M1
        </text>
      </g>
      <circle cx="339" cy="258" r="153" fill="#000" opacity=".6" />
      <g transform="translate(339 253)">
        <circle
          r="149"
          fill="url(#bezel)"
          stroke="#17171a"
          strokeDasharray="5 5"
          strokeWidth="6"
        />
        <circle r="140" fill="#111116" stroke="#080809" strokeWidth="6" />
        <circle r="92" fill="#09090a" stroke="url(#chrome)" strokeWidth="3" />
        {Array.from({ length: 12 }, (_, i) => (
          <circle
            key={i}
            r={80 - 3.6 * i}
            stroke="#303036"
            fill="none"
            strokeWidth="1.6"
          />
        ))}
        <circle r="36" fill="url(#glass)" stroke="#45454c" strokeWidth="2" />
        <ellipse
          cx="-6"
          cy="-13"
          rx="23"
          ry="11"
          fill="#98a3c0"
          opacity=".32"
        />
        <path d="M-22 -10L-12 -23L-2 -19L-6 -8Z" fill="#fff" opacity=".64" />
        <ellipse cx="6" cy="19" rx="12" ry="4" fill="#9c8e95" opacity=".56" />
      </g>
      <g
        fill="#e0e0df"
        fontWeight="600"
        fontSize="19"
        textAnchor="middle"
        letterSpacing="3"
      >
        <text>
          <textPath href="#upper" startOffset="50%">
            FUJINON
          </textPath>
        </text>
        <text>
          <textPath href="#lower" startOffset="50%">
            LENS MADE IN JAPAN
          </textPath>
        </text>
      </g>
    </svg>
  );
}
