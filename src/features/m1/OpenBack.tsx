// Oblique study from the public M1 tutorial still. The far door edge and
// lower-right corner are obscured, so crop them rather than inferring a latch.
import { m1Preparation, type Roll } from "../../domain/roll";
import { films } from "../../profiles/registry";

function LoadedFilm({ roll }: { roll: Roll }) {
  const { session, film } = roll;
  if (session.loadingStep <= m1Preparation.indexOf("insert")) return null;
  const threaded =
    session.loadingStep > m1Preparation.indexOf("hook") &&
    session.rewindProgress < 1;
  return (
    <g data-part="film">
      {threaded && (
        <g>
          <path
            d="M143 128 H419L468 156V308L420 330H143Z"
            fill="#644032"
            stroke="#a57855"
            strokeWidth="3"
          />
          {[136, 306].map((y) =>
            Array.from({ length: 14 }, (_, i) => (
              <rect
                key={i}
                x={163 + i * 20}
                y={y}
                width="11"
                height="16"
                rx="2"
                fill="#160e09"
              />
            )),
          )}
        </g>
      )}
      <rect
        x="63"
        y="130"
        width="98"
        height="202"
        rx="13"
        fill="#151519"
        stroke="#636366"
        strokeWidth="2"
      />
      <rect
        x="64"
        y="152"
        width="96"
        height="157"
        fill={
          films[film].type === "black-and-white"
            ? "#dedcd2"
            : film === "c200"
              ? "#96d586"
              : "#f9be50"
        }
      />
      <text
        transform="translate(120 230) rotate(-90)"
        fontSize="17"
        textLength="142"
        textAnchor="middle"
        fill="#211e1e"
        fontWeight="bold"
      >
        {films[film].name}
      </text>
    </g>
  );
}
export function OpenBack({ roll }: { roll?: Roll }) {
  return (
    <svg
      viewBox="0 0 850 440"
      role="img"
      aria-label="Black Fujica M1 open back illustration"
    >
      <defs>
        {Object.entries({
          frame: [
            "#131518",
            "#3a4044",
            "#25282e",
            "#171a1f",
            "#303337",
            "#121414",
          ],
          rail: ["#14171b", "#acb4b7", "#4b535b", "#818789", "#131414"],
          drum: [
            "#060708",
            "#171a1c",
            "#373c40",
            "#1d2023",
            "#0a0c10",
            "#050609",
          ],
          well: ["#1d2227", "#08090b", "#14171b", "#080a0c"],
        }).map(([id, colors]) => (
          <linearGradient key={id} id={"m1-" + id}>
            {colors.map((color, i) => (
              <stop
                key={i}
                offset={i / (colors.length - 1)}
                stopColor={color}
              />
            ))}
          </linearGradient>
        ))}
        <linearGradient id="m1-edge" x2="0" y2="1">
          <stop stopColor="#565b61" />
          <stop offset=".15" stopColor="#262b31" />
          <stop offset="1" stopColor="#08090c" />
        </linearGradient>
        <linearGradient id="m1-fade">
          <stop stopColor="white" />
          <stop offset=".82" stopColor="white" />
          <stop offset="1" stopColor="black" />
        </linearGradient>
        <mask id="m1-door">
          <rect width="850" height="440" fill="url(#m1-fade)" />
        </mask>
      </defs>
      <g mask="url(#m1-door)">
        <path
          d="M526 151L870 10V253L526 374Z"
          fill="url(#m1-frame)"
          stroke="#0e0f10"
          strokeWidth="8"
        />
        <g transform="matrix(1 -.38 0 1 545 147)">
          <path
            d="M0 0H340V213H0Z"
            fill="#0a0c0f"
            stroke="#3c4046"
            strokeWidth="5"
          />
          <path d="M10 11H325V198H10Z" fill="#1c2024" />
          <rect
            x="99"
            y="25"
            width="171"
            height="163"
            rx="3"
            fill="url(#m1-edge)"
            stroke="#111"
            strokeWidth="6"
          />
          <rect x="106" y="34" width="156" height="147" fill="#23272b" />
          {[55, 303].map((x) => (
            <g key={x}>
              <circle cx={x} cy="100" r="12" fill="#090a0c" />
              <circle cx={x} cy="100" r="7" fill="url(#m1-rail)" />
              <path d={`M${x - 3} 100h6`} stroke="#101013" strokeWidth="3" />
            </g>
          ))}
        </g>
      </g>
      <path
        d="M14 131H41V155H14Z M208 40V25H228V40 M286 40V25H304V40"
        fill="url(#m1-rail)"
      />
      <rect
        x="30"
        y="34"
        width="501"
        height="361"
        rx="22"
        fill="url(#m1-frame)"
        stroke="#121316"
        strokeWidth="5"
      />
      <path
        d="M39 102V56Q39 39 56 39H507Q522 39 522 53V105"
        fill="url(#m1-edge)"
      />
      <path d="M110 45H184V86H110Z" fill="#78828b" />
      <rect x="350" y="69" width="96" height="26" rx="6" fill="url(#m1-drum)" />
      <path d="M57 92H499" stroke="url(#m1-rail)" strokeWidth="4" />
      <rect
        x="44"
        y="108"
        width="473"
        height="245"
        rx="6"
        stroke="#3f454a"
        strokeWidth="3"
        fill="#080a0b"
      />
      <rect
        x="59"
        y="119"
        width="109"
        height="219"
        rx="15"
        fill="url(#m1-well)"
        stroke="#34373a"
      />
      <path
        d="M97 120V155H106V141H119V155H128V120"
        fill="url(#m1-drum)"
        stroke="#373c40"
        strokeWidth="2"
      />
      <path d="M70 331H157" stroke="#404449" strokeWidth="4" />
      <rect
        x="173"
        y="120"
        width="184"
        height="210"
        rx="6"
        fill="url(#m1-edge)"
      />
      {[133, 147, 311, 325].map((y) => (
        <rect
          key={y}
          x="174"
          y={y}
          width="181"
          height="5"
          fill="url(#m1-rail)"
        />
      ))}
      <rect
        x="179"
        y="164"
        width="172"
        height="123"
        fill="#07090a"
        stroke="#3c4348"
        strokeWidth="3"
      />
      <path d="M180 286L207 248H323L350 286Z" fill="url(#m1-edge)" />
      <path
        d="M180 165L206 186V248L180 286Z M350 165L324 186V248L350 286Z"
        fill="#1e2328"
      />
      {[374, 443].map((x, i) => (
        <g key={x}>
          <rect
            x={x}
            y="127"
            width={i ? 47 : 28}
            height="204"
            rx="8"
            fill="url(#m1-drum)"
          />
          {!i &&
            [139, 304].map((y) => (
              <rect
                key={y}
                x={x - 5}
                y={y}
                width="38"
                height="14"
                rx="4"
                fill="url(#m1-frame)"
                stroke="#3a3e42"
              />
            ))}
        </g>
      ))}
      <rect
        x="518"
        y="152"
        width="20"
        height="193"
        rx="7"
        fill="url(#m1-drum)"
      />
      <path d="M57 357H486" stroke="url(#m1-rail)" strokeWidth="5" />
      {roll && <LoadedFilm roll={roll} />}
    </svg>
  );
}
