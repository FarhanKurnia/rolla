import type { Roll } from "../../domain/roll";
import { useId } from "react";

export const views = ["Front", "Rear", "Top", "Base", "Open"] as const;
export type View = (typeof views)[number];

const finishes = {
  yellow: ["#fff0ad", "#ffcf39", "#ffb400", "#eda000", "#b06900"],
  bevel: ["#fff7c1", "#ffa900", "#de8c00", "#ffc028", "#ffdf70"],
  black: ["#545456", "#28282b", "#19191b", "#161619", "#080809"],
  steel: ["#dad7cc", "#555862", "#15151a", "#08080b", "#727276"],
  glass: ["#567189", "#14171d", "#030609", "#111720", "#443b48"],
  recess: ["#08070a", "#111114", "#363538"],
  edge: ["#743900", "#fdab00", "#ffdb69", "#ffbe18", "#a65200"],
};
const repeat = (n: number, draw: (i: number) => React.ReactNode) =>
  Array.from({ length: n }, (_, i) => draw(i));

function Dots({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {repeat(8, (i) => (
        <g key={i} transform={`translate(0 ${i * 13})`}>
          {[0, 16].map((j) => (
            <g key={j}>
              <circle cx={j} cy="2" r="3.7" fill="white" opacity=".32" />
              <circle cx={j} r="3.5" fill="#000" opacity=".45" />
            </g>
          ))}
        </g>
      ))}
    </g>
  );
}

function Cartridge({ roll }: { roll: Roll }) {
  const step = roll.session.loadingStep;
  if (roll.status === "loading" && step < 3) return null;
  const threaded =
    (roll.status !== "loading" || step >= 5) && roll.session.rewindProgress < 1;
  return (
    <g data-part="film">
      <rect
        x="58"
        y="99"
        width="74"
        height="189"
        rx="11"
        fill="#202024"
        stroke="#555"
      />
      <rect x="58" y="113" width="74" height="162" fill="#f0bc50" />
      <text
        transform="translate(105 252) rotate(-90)"
        fill="#201405"
        fontWeight="bold"
        fontSize="27"
      >
        35 mm · 36
      </text>
      {threaded && (
        <g
          transform={
            step === 5 && roll.status === "loading"
              ? "rotate(2 128 200)"
              : undefined
          }
        >
          <rect
            x="127"
            y="102"
            width="390"
            height="186"
            rx="5"
            fill="#683c28"
          />
          {repeat(17, (i) => (
            <g key={i}>
              {[111, 267].map((y) => (
                <rect
                  key={y}
                  x={137 + i * 22}
                  y={y}
                  width="13"
                  height="12"
                  rx="2"
                  fill="#110f0e"
                />
              ))}
            </g>
          ))}
          <rect x="135" y="131" width="370" height="128" fill="#482a20" />
        </g>
      )}
    </g>
  );
}
export function Body({
  view,
  roll,
  lit = false,
}: {
  view: View;
  roll?: Roll;
  lit?: boolean;
}) {
  const counter =
    roll && ["shooting", "empty", "full", "early_finish"].includes(roll.status)
      ? Math.min(36, roll.saved + (roll.session.transport === "ready" ? 1 : 0))
      : null;
  const prefix = useId();
  const paint = (key: keyof typeof finishes) => `url(#${prefix}-${key})`;
  const yellow = paint("yellow"),
    black = paint("black"),
    steel = paint("steel"),
    glass = paint("glass"),
    recess = paint("recess"),
    bevel = paint("bevel");
  const flat = view === "Top" || view === "Base";
  const open = view === "Open";
  const box = flat ? "0 0 600 200" : open ? "0 0 790 405" : "0 0 600 350";
  return (
    <svg
      role="img"
      aria-label={`Yellow Kodak M35 · ${view} view illustration`}
      viewBox={box}
      width="100%"
    >
      <defs>
        {Object.entries(finishes).map(([key, stops]) => (
          <linearGradient
            id={prefix + "-" + key}
            key={key}
            x2={key === "edge" ? "100%" : "12%"}
            y2={key === "edge" ? "0%" : "100%"}
          >
            {stops.map((color, i) => (
              <stop key={i} offset={i / (stops.length - 1)} stopColor={color} />
            ))}
          </linearGradient>
        ))}
        <radialGradient id={prefix + "-shine"} cx=".29" cy=".12" r=".83">
          <stop stopColor="white" stopOpacity=".36" />
          <stop offset=".55" stopColor="white" stopOpacity="0" />
          <stop offset="1" stopColor="#572104" stopOpacity=".14" />
        </radialGradient>
      </defs>
      <g transform={open ? "translate(0 10)" : undefined}>
        {!flat && (
          <>
            <rect
              data-part="shutter"
              x={view === "Front" ? 151 : 401}
              y="3"
              width="49"
              height="20"
              rx="10"
              fill={steel}
            />
            <rect
              x={view === "Front" ? 479 : 49}
              y="6"
              width="72"
              height="15"
              rx="9"
              fill={steel}
            />
            <rect
              x="4"
              y="11"
              width="592"
              height="332"
              rx="30"
              fill={view === "Front" ? paint("edge") : black}
            />
            <rect
              x="9"
              y="12"
              width="582"
              height="326"
              rx="28"
              fill={view === "Front" ? yellow : black}
            />
          </>
        )}
        {view === "Front" && (
          <>
            <path
              d="M124 14Q110 28 99 138Q68 176 94 210L117 327Q118 333 127 338M244 16L171 146M370 15Q347 63 343 197M355 132Q524 98 592 183"
              fill="none"
              stroke="#a56200"
              strokeWidth="7"
              opacity=".28"
            />
            <path
              d="M119 14Q105 28 94 138Q63 176 89 210L112 327Q113 333 122 338M238 16L165 146M365 15Q342 63 338 197M355 137Q524 103 592 188"
              fill="none"
              stroke="#fff4bf"
              strokeWidth="4"
              opacity=".49"
            />
            <Dots x={68} y={228} />
            <text
              x="127"
              y="59"
              fontSize="27"
              fill="#fffce2"
              fontWeight="bold"
              fontFamily="Georgia"
              fontStyle="italic"
            >
              M35
            </text>
            <g data-part="finder">
              <rect
                x="237"
                y="18"
                width="109"
                height="87"
                rx="10"
                fill={bevel}
              />
              <rect x="246" y="27" width="91" height="67" rx="6" fill={glass} />
              <rect
                x="266"
                y="45"
                width="47"
                height="33"
                rx="6"
                fill={glass}
                stroke="#515052"
              />
              <path d="M250 32H324L251 59" fill="white" opacity=".11" />
            </g>
            <g data-part="lens" transform="translate(253 194)">
              <circle cy="6" r="99" fill="#754103" opacity=".23" />
              {[98, 87, 73, 67, 39, 32, 25, 18, 10].map((r, i) => (
                <circle
                  key={r}
                  r={r}
                  fill={
                    [
                      yellow,
                      bevel,
                      yellow,
                      bevel,
                      black,
                      recess,
                      steel,
                      glass,
                      "#080911",
                    ][i]
                  }
                />
              ))}
              <ellipse
                cx="-9"
                cy="-10"
                rx="7"
                ry="3"
                transform="rotate(-24)"
                fill="#adc9e7"
                opacity=".63"
              />
              <circle cx="11" cy="7" r="3" fill="#8b68ba" />
            </g>
            <g data-part="flash">
              <rect
                x="426"
                y="20"
                width="114"
                height="66"
                rx="11"
                fill={bevel}
              />
              <rect
                x="433"
                y="25"
                width="100"
                height="53"
                rx="6"
                fill={steel}
              />
              {repeat(10, (i) => (
                <rect
                  key={i}
                  x="441"
                  y={28 + i * 4.7}
                  width="84"
                  height="4.5"
                  fill={i % 2 ? "#fce4d3" : "#bdaeaa"}
                />
              ))}
              <rect
                x="450"
                y="26"
                width="63"
                height="50"
                fill="#fff"
                opacity=".32"
              />
            </g>
            <g data-part="switch">
              <rect
                x="424"
                y="158"
                width="105"
                height="42"
                rx="21"
                fill={bevel}
              />
              <rect
                x="427"
                y="161"
                width="99"
                height="35"
                rx="17"
                fill={recess}
              />
              <rect
                x={lit ? 471 : 430}
                y="163"
                width="51"
                height="32"
                rx="16"
                fill={black}
                stroke="#130f0c"
                strokeWidth="2"
              />
            </g>
            <rect
              x="9"
              y="12"
              width="582"
              height="326"
              rx="28"
              fill={`url(#${prefix}-shine)`}
            />
          </>
        )}
        {(view === "Rear" || open) && (
          <>
            {!open && (
              <g data-part="door">
                <path
                  d="M6 62H227Q240 62 241 76Q241 86 253 86H590V301H266Q247 301 247 321V340H34Q6 340 6 310Z"
                  fill={black}
                  stroke="#08080a"
                  strokeWidth="3"
                />
                <path
                  d="M385 87C405 148 600 103 518 299"
                  fill="none"
                  stroke="#080809"
                  strokeWidth="4"
                />
                <Dots x={119} y={151} />
              </g>
            )}
            <rect x="278" y="39" width="60" height="45" rx="8" fill={recess} />
            <rect
              data-part="finder"
              x="285"
              y="45"
              width="46"
              height="32"
              rx="5"
              fill={glass}
              stroke="#626365"
            />
            <g data-part="wheel">
              <rect
                x="462"
                y="49"
                width="110"
                height="24"
                rx="3"
                fill="#050507"
              />
              {repeat(23, (i) => (
                <rect
                  key={i}
                  x={472 + i * 4}
                  y="51"
                  width="2.8"
                  height="18"
                  fill={steel}
                />
              ))}
            </g>
            <rect
              data-part="latch"
              x="3"
              y="98"
              width="57"
              height="209"
              rx="9"
              fill={black}
              stroke="#101012"
              strokeWidth="2"
            />
            {open && (
              <g data-part="chamber">
                <rect
                  x="26"
                  y="88"
                  width="548"
                  height="214"
                  rx="6"
                  fill="#08080a"
                />
                <rect
                  x="48"
                  y="90"
                  width="96"
                  height="206"
                  rx="11"
                  fill={recess}
                />
                <rect x="78" y="86" width="34" height="22" fill={steel} />
                <rect
                  x="170"
                  y="129"
                  width="260"
                  height="132"
                  fill="#030303"
                  stroke="#242429"
                  strokeWidth="10"
                />
                {[103, 277].map((y) => (
                  <g key={y}>
                    {repeat(12, (i) => (
                      <rect
                        key={i}
                        x={179 + i * 21}
                        y={y}
                        width="9"
                        height="10"
                        fill={steel}
                      />
                    ))}
                  </g>
                ))}
                <g data-part="spool">
                  <rect
                    x="466"
                    y="89"
                    width="81"
                    height="208"
                    rx="13"
                    fill={black}
                  />
                  <rect
                    x="509"
                    y="101"
                    width="12"
                    height="180"
                    fill="#09090a"
                  />
                </g>
                {roll && <Cartridge roll={roll} />}
                <g data-part="open-door" transform="matrix(.34 .13 0 1 587 87)">
                  <rect
                    width="550"
                    height="218"
                    rx="15"
                    fill={black}
                    stroke="#414147"
                    strokeWidth="5"
                  />
                  {repeat(6, (i) => (
                    <rect
                      key={i}
                      x="90"
                      y={44 + i * 24}
                      width="365"
                      height="11"
                      rx="5"
                      fill={recess}
                    />
                  ))}
                </g>
              </g>
            )}
          </>
        )}
        {flat && (
          <>
            <rect x="4" y="7" width="592" height="185" rx="33" fill={black} />
            <rect
              x="4"
              y={view === "Top" ? 5 : 35}
              width="592"
              height="159"
              rx="27"
              fill={yellow}
            />
            {view === "Top" ? (
              <>
                <g
                  data-part="crank"
                  transform={`translate(88 ${roll?.session.crankRaised ? 62 : 85}) rotate(${(roll?.session.rewindProgress ?? 0) * 360})`}
                >
                  <circle r="59" fill={bevel} />
                  <circle r="53" fill={steel} />
                  <circle r="47" fill={black} />
                  <rect
                    x="-44"
                    y="-15"
                    width="88"
                    height="30"
                    rx="6"
                    fill={steel}
                  />
                  <circle cx="28" r="10" fill={black} />
                </g>
                <path
                  d="M395 6V86Q395 129 433 129Q470 129 470 86V6"
                  stroke="#c78813"
                  strokeWidth="3"
                  fill={yellow}
                />
                <circle
                  data-part="counter"
                  cx="432"
                  cy="48"
                  r="12"
                  fill={glass}
                />
                {counter !== null && (
                  <text
                    x="432"
                    y="54"
                    fill="white"
                    fontSize="16"
                    textAnchor="middle"
                  >
                    {counter}
                  </text>
                )}
                <g data-part="shutter">
                  <circle cx="432" cy="94" r="28" fill={bevel} />
                  <circle cx="432" cy="94" r="23" fill={steel} />
                  <circle cx="432" cy="94" r="18" fill={black} />
                </g>
              </>
            ) : (
              <>
                <rect
                  data-part="battery"
                  x="205"
                  y="52"
                  width="228"
                  height="65"
                  rx="12"
                  fill={black}
                />
                <rect
                  x="293"
                  y="111"
                  width="50"
                  height="14"
                  rx="5"
                  fill={recess}
                />
                <rect
                  x="449"
                  y="78"
                  width="89"
                  height="37"
                  rx="18"
                  fill={bevel}
                />
                <circle
                  data-part="release"
                  cx="517"
                  cy="96"
                  r="11"
                  fill={steel}
                />
              </>
            )}
          </>
        )}
      </g>
    </svg>
  );
}
