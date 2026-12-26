import { useId } from "react";

export type View = "Closed" | "Front" | "Rear" | "Top" | "Base" | "Inside";

const finishes = {
  pearl: ["#786e5d", "#ebe7d9", "#b1a892", "#fffdf2", "#d2c9b6", "#887f6e"],
  crown: ["#797361", "#e9e5d5", "#c5beaa", "#938a77", "#dbd7c8"],
  cover: ["#afa58f", "#eee9d7", "#cec6b1", "#b7ad96", "#e9e5d6", "#90856e"],
  gold: ["#fff9df", "#d7b46e", "#fff4c6", "#9e793f", "#574927"],
  dark: ["#080b10", "#282933", "#040608"],
  shaft: ["#0b0d12", "#424752", "#171921", "#07080c"],
} as const;
export function Body({
  view,
  count = "E",
  mode = "",
  cartridge,
  leader = false,
}: {
  view: View;
  count?: string;
  mode?: string;
  cartridge?: number | undefined;
  leader?: boolean;
}) {
  const id = useId();
  const paint = (key: keyof typeof finishes | "glass" | "grip" | "flash") =>
    "url(#" + id + key + ")";
  const front = view === "Closed" || view === "Front";
  const closed = view === "Closed";
  return (
    <svg
      role="img"
      aria-label={"Olympus mju-II · " + view}
      viewBox="0 0 720 430"
      className="block w-full"
    >
      <defs>
        {Object.entries(finishes).map(([name, colors]) => (
          <linearGradient
            key={name}
            id={id + name}
            x2={name === "shaft" ? 1 : name === "cover" ? 0.34 : 0.08}
            y2={name === "shaft" ? 0 : 1}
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
        <radialGradient id={id + "glass"} cx=".58" cy=".37">
          <stop stopColor="#131925" />
          <stop offset=".45" stopColor="#080a12" />
          <stop offset=".72" stopColor="#251932" />
          <stop offset=".87" stopColor="#324853" />
          <stop offset="1" stopColor="#060810" />
        </radialGradient>
        <linearGradient id={id + "grip"} x2="1" y2=".24">
          <stop stopColor="#b5ae9c" />
          <stop offset=".56" stopColor="#f5f1e5" />
          <stop offset=".92" stopColor="#d3caba" />
          <stop offset="1" stopColor="#827c6f" />
        </linearGradient>
        <pattern
          id={id + "flash"}
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
        >
          <rect width="5" height="5" fill="#dce1e3" />
          <path d="M0 0V5H5" fill="none" stroke="#78858d" strokeWidth="1.6" />
        </pattern>
        <path id={id + "ring"} d="M410 229a66 66 0 1 1 132 0" />
        <path id={id + "rim"} d="M397 229a79 79 0 0 0 158 0" />
      </defs>
      {front && (
        <>
          <path
            d="M50 36H381Q635 43 676 99C708 135 719 343 684 379Q674 394 571 395H44Q8 227 50 36"
            fill={paint("pearl")}
            stroke="#827b6c"
            strokeWidth="3"
          />
          <path
            d="M392 37Q640 43 676 99Q687 116 692 157L443 117Z"
            fill={paint("crown")}
          />
          <path
            d="M414 99Q541 102 692 157L702 281Q625 310 501 327L475 392H330L374 204Z"
            fill={paint("grip")}
          />
          <g
            data-part="optics"
            className="motion-safe:transition-opacity motion-safe:duration-200"
            opacity={closed ? 0 : 1}
          >
            <path
              d="M256 41H396Q426 105 481 126L490 148L412 183H304L251 119Z"
              fill={paint("dark")}
              stroke="#6e6555"
              strokeWidth="2"
            />
            <path
              d="M270 48H385L396 79H252Z"
              fill={paint("flash")}
              stroke="#f6f6ef"
              strokeWidth="3"
            />
            <circle cx="275" cy="96" r="8" fill="#711d1c" />
            <circle cx="404" cy="137" r="14" fill={paint("glass")} />
            <rect
              x="450"
              y="123"
              width="22"
              height="11"
              rx="4"
              fill="#607784"
            />
            <g data-part="lens" transform="translate(476 229)">
              <circle r="99" fill={paint("shaft")} />
              <circle r="93" fill="#080708" stroke="#665c50" strokeWidth="3" />
              <circle r="82" fill={paint("pearl")} />
              <circle r="62" fill="#101319" stroke="#36393d" strokeWidth="3" />
              <circle r="54" fill={paint("glass")} />
              <ellipse
                cx="-20"
                cy="17"
                rx="10"
                ry="22"
                fill="#945598"
                opacity=".35"
                transform="rotate(-24)"
              />
              <ellipse
                cx="16"
                cy="-21"
                rx="10"
                ry="16"
                fill="#60a2be"
                opacity=".23"
              />
            </g>
            <g
              fontSize="11"
              letterSpacing="1.2"
              textAnchor="middle"
              fill="#17191a"
              fontWeight="600"
            >
              <text>
                <textPath href={"#" + id + "ring"} startOffset="50%">
                  OLYMPUS LENS 35mm 1:2.8
                </textPath>
              </text>
              <text>
                <textPath href={"#" + id + "rim"} startOffset="50%">
                  LARGE APERTURE LENS
                </textPath>
              </text>
            </g>
            <text
              x="342"
              y="341"
              fontSize="16"
              fill="#93372e"
              fontWeight="bold"
            >
              MULTI AF
            </text>
          </g>
          <g
            data-part="barrier"
            className="motion-safe:transition-transform motion-safe:duration-300"
            transform={closed ? "translate(192 0)" : undefined}
          >
            <path
              d="M80 30H218Q231 80 318 142C383 188 381 268 321 307Q279 338 272 399H51Q3 175 80 30Z"
              fill={paint("cover")}
              stroke="#756e5d"
              strokeWidth="2"
            />
            <path
              d="M81 31H217Q222 63 261 96Q142 72 64 67Z"
              fill={paint("crown")}
            />
            <path
              d="M77 40Q11 206 57 388"
              stroke="#fff9ea"
              strokeWidth="3"
              opacity=".7"
              fill="none"
            />
            <g fill="#23201d" textAnchor="middle">
              <text
                x="188"
                y="224"
                fontSize="36"
                fontWeight="800"
                letterSpacing="1"
              >
                OLYMPUS
              </text>
              <text x="194" y="254" fontSize="24" fontFamily="Georgia,serif">
                μ [mju:]-II
              </text>
            </g>
          </g>
        </>
      )}
      {view === "Rear" && (
        <>
          <path
            d="M20 93Q20 35 97 35H643Q703 37 701 107L688 341Q686 397 621 397L92 389Q23 386 21 322Z"
            fill={paint("pearl")}
          />
          <rect
            x="16"
            y="175"
            width="15"
            height="58"
            rx="5"
            fill={paint("shaft")}
          />
          <path
            d="M20 93Q26 128 85 126H302Q345 121 375 71H693L688 343Q678 422 555 380L84 384Q27 384 24 320Z"
            fill={paint("cover")}
            stroke="#716856"
            strokeWidth="3"
          />
          <path
            d="M583 152Q667 139 694 99L687 340Q676 412 582 389Z"
            fill={paint("grip")}
          />
          <rect
            x="245"
            y="71"
            width="78"
            height="51"
            rx="9"
            fill="#161416"
            stroke="#fffbee"
            strokeWidth="2"
          />
          <rect
            x="254"
            y="79"
            width="60"
            height="33"
            rx="4"
            fill={paint("glass")}
          />
          <path
            d="M169 200H514L526 281L184 270Z"
            fill={paint("grip")}
            stroke="#746e63"
            strokeWidth="2"
          />
          <path d="M164 211Q162 199 182 199H317L330 273H177Z" fill="#111115" />
          <path d="M184 208H306L311 252H190Z" fill="#8d9883" />
          <text
            data-part="count"
            textAnchor="end"
            x="303"
            y="243"
            fontSize="34"
            fontFamily="monospace"
            fill="#212920"
          >
            {count}
          </text>
          <text x="191" y="235" fontSize="15" fontWeight="bold" fill="#212920">
            {mode}
          </text>
          <path d="M478 192L517 187Q528 188 530 270L491 276Z" fill="#111" />
          {cartridge && (
            <text
              x="495"
              y="211"
              transform="rotate(81 495 211)"
              fontSize="18"
              fill="#eee"
            >
              {cartridge}
            </text>
          )}
          <g fontSize="12" fontWeight="bold" fill="#231f1c">
            <text x="337" y="232">
              ULTRA COMPACT
            </text>
            <text x="337" y="251">
              35mm CAMERA
            </text>
          </g>
          {[217, 292].map((x) => (
            <ellipse
              key={x}
              cx={x}
              cy="289"
              rx="27"
              ry="9"
              fill={paint("dark")}
            />
          ))}
          <circle cx="365" cy="291" r="8" fill="#111" />
          <path d="M218 305L211 315H217L215 326L224 312H218Z" fill="#201e1b" />
          <g fill="none" stroke="#2b2723" strokeWidth="3">
            <circle cx="292" cy="315" r="10" />
            <path d="M292 307V315L299 318M396 292H380L386 286M380 292L386 298" />
          </g>
        </>
      )}
      {view === "Top" && (
        <>
          <path
            d="M13 237Q24 129 301 107L493 95L506 124H680Q711 131 701 259Q697 337 567 334L523 309L87 301Q11 296 13 237"
            fill={paint("pearl")}
          />
          <path
            d="M16 224Q100 156 318 163L343 185L697 173V279L42 272Z"
            fill={paint("grip")}
            stroke="#70695c"
            strokeWidth="2"
          />
          <path
            d="M276 111L487 94L505 127L482 180H340Z"
            fill={paint("cover")}
            stroke="#8d8673"
            strokeWidth="2"
          />
          <ellipse cx="592" cy="227" rx="76" ry="27" fill="#312b23" />
          <ellipse cx="592" cy="224" rx="71" ry="23" fill={paint("gold")} />
          <ellipse
            cx="584"
            cy="216"
            rx="49"
            ry="8"
            fill="#fff4cb"
            opacity=".8"
          />
        </>
      )}
      {view === "Base" && (
        <>
          <path
            d="M21 101L239 91V72Q494 67 623 120Q700 144 700 225Q694 304 589 304H180L110 333Q18 332 17 253Z"
            fill={paint("pearl")}
          />
          <path
            d="M20 110Q446 99 673 178L685 253L20 262Z"
            fill={paint("cover")}
            stroke="#716b60"
            strokeWidth="3"
          />
          <path
            d="M22 126H166L182 164L109 223H22Z"
            fill={paint("crown")}
            stroke="#645e54"
            strokeWidth="2"
          />
          <circle cx="94" cy="162" r="26" fill={paint("shaft")} />
          <circle cx="94" cy="162" r="19" fill="#151517" />
          {Array.from({ length: 5 }, (_, i) => (
            <path
              d={`M${32 + i * 5} 144v63`}
              stroke="#544e44"
              strokeWidth="3"
              key={i}
            />
          ))}
        </>
      )}
      {view === "Inside" && (
        <g transform="translate(0 110)">
          <rect
            x="8"
            y="10"
            width="355"
            height="202"
            rx="26"
            fill={paint("crown")}
          />
          <rect
            x="16"
            y="39"
            width="339"
            height="164"
            rx="13"
            fill={paint("dark")}
          />
          <rect
            x="66"
            y="66"
            width="152"
            height="107"
            fill="#06070b"
            stroke="#3e4044"
            strokeWidth="9"
          />
          <circle cx="144" cy="120" r="31" fill={paint("glass")} />
          <rect
            x="31"
            y="56"
            width="26"
            height="128"
            rx="7"
            fill={paint("shaft")}
          />
          <rect x="41" y="76" width="10" height="93" fill="#b5c7cb" />
          <rect
            x="228"
            y="34"
            width="92"
            height="160"
            rx="15"
            fill={paint("shaft")}
          />
          <path
            d="M228 72V158"
            stroke="#cdb98a"
            strokeWidth="7"
            strokeDasharray="6 9"
          />
          <path
            d="M359 27L708 9V201L359 194Z"
            fill={paint("dark")}
            stroke="#474442"
            strokeWidth="6"
          />
          <rect x="429" y="70" width="19" height="60" rx="5" fill="#a4a69d" />
          <rect
            x="486"
            y="38"
            width="151"
            height="133"
            fill="#0a0b0f"
            stroke="#282932"
            strokeWidth="4"
          />
          {cartridge && (
            <g>
              <rect
                x="233"
                y="43"
                width="82"
                height="143"
                rx="10"
                fill="#131315"
              />
              <rect x="234" y="56" width="80" height="116" fill="#d3aa67" />
              <text
                transform="translate(266 78) rotate(90)"
                fontSize="21"
                fontWeight="bold"
                fill="#111"
              >
                ISO {cartridge}
              </text>
              {leader && (
                <g>
                  <path d="M242 50H93L43 78V168H242Z" fill="#694538" />
                  {[56, 155].map((y) =>
                    Array.from({ length: 10 }, (_, i) => (
                      <rect
                        key={i}
                        x={96 + i * 14}
                        y={y}
                        width="7"
                        height="9"
                        fill="#1b1614"
                      />
                    )),
                  )}
                </g>
              )}
            </g>
          )}
          <rect x="650" y="45" width="15" height="130" fill={paint("shaft")} />
        </g>
      )}
    </svg>
  );
}
