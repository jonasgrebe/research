// The same fictional teacher in a classroom and in a fabricated booking portrait.
// Shared contours identify the sitter even in the smallest story frames.
export function irisPrint(fabricated: boolean): string {
  const booking = fabricated;
  const skin = booking ? "#c9b8ad" : "#dec4a8";
  const shade = booking ? "#928483" : "#ac8977";
  const light = booking ? "#e1d3c4" : "#f0dfc7";
  const hair = booking ? "#222633" : "#232e3c";
  const strand = booking ? "#414654" : "#4b5057";
  const shine = booking ? "#63616b" : "#917970";
  const blue = booking ? "#214253" : "#386e7b";
  const ice = "#dcf3fa",
    ink = "#111d31";
  const many = (n: number, draw: (i: number) => string) =>
    Array.from({ length: n }, (_, i) => draw(i)).join("");
  const backdrop = booking
    ? `
    <rect width="400" height="400" fill="url(#police)"/>
    ${many(12, (i) => `<path d="M25 ${50 + i * 25}H375" stroke="#1b364c" stroke-width="${i % 2 ? 2 : 4}"/>`)}
    <path d="M12 0V400M388 0V400" stroke="#0f2437" stroke-width="7" opacity=".7"/>
    <path d="M0 0H400V400H0Z" fill="url(#vignette)"/>`
    : `
    <path d="M0 0H400V400H0Z" fill="url(#slate)"/>
    <path d="M0 0H84V400H0Z" fill="#c6e1e9"/>
    <path d="M12 0H69V400H12Z" fill="#efe2c7"/>
    <path d="M0 121H73V132H0ZM0 278H73V287H0ZM68 0H86V400H68Z" fill="#8ba4b5"/>
    <path d="M82 0H104V400H82Z" fill="#977d67"/>
    <path d="M86 0H92V400H86Z" fill="#ebddb4"/>
    <path d="M104 0H249L400 185V253Z" fill="#aadeec" opacity=".10"/>
    <g fill="none" stroke="#d6f8ee" stroke-width="2.3" opacity=".81">
      <path d="M246 102L298 26L359 102ZM246 102L319 56M298 26V102M298 94H306V102"/>
      <path d="M256 132H311M256 142H288M253 210H372M253 223H315" stroke-dasharray="17 6 8 4 25 6"/>
      <circle cx="384" cy="320" r="52" stroke-width="1.7"/>
      <path d="M333 324L375 269L399 340ZM365 310L383 320 401 283"/>
    </g>
    <path d="M0 358H400V370H0Z" fill="#b68e64"/>
    <path d="M0 358H400" stroke="#f8d4a9" stroke-width="4"/>`;
  const arm = `
    <path d="M209 221Q230 222 250 242L276 270L313 203L341 214Q319 320 291 332Q270 343 206 284Z" fill="#16293f"/>
    <path d="M234 251L280 301L306 275L292 307L277 317Z" fill="#304e64"/>
    <path d="M302 229L321 195L343 206L334 240L313 249Z" fill="#263e56"/>
    <path d="M315 216Q329 195 326 172L329 155Q332 149 346 144L354 149Q363 156 363 163L358 170L349 170Q353 181 343 189L332 222Z" fill="${skin}"/>
    <path d="M318 212L340 183L339 166L354 165L350 177L345 188L333 222Z" fill="${shade}"/>
    <path d="M324 194L340 201L336 211L321 206Z" fill="#17283c"/>
    <path d="M342 166L376 138" stroke="#f8f5db" stroke-width="5.6"/>
    <path d="M331 169Q332 160 343 158L353 159Q358 161 355 165L342 168L337 179" fill="${skin}" stroke="${shade}" stroke-width="1.6"/>
    <path d="M333 156L346 149L356 155" fill="none" stroke="${light}" stroke-width="3"/>`;
  const placard = `
    <path d="M17 399Q19 363 43 314L68 315V400ZM383 399Q381 363 357 314L332 315V400Z" fill="#091525"/>
    <rect x="68" y="270" width="264" height="119" rx="3" fill="#091320" stroke="#5b768c" stroke-width="2.3"/>
    <path d="M70 278H330M70 381H330" stroke="#a1b7c3" stroke-width="9"/>
    <path d="M70 318H330M70 343H330M70 364H330M196 318V343M255 318V343M144 343V364" stroke="#a0b7c1" stroke-width="1.45"/>
    <path d="M159 301H241" stroke="#dae7ec" stroke-width="7"/>
    <path d="M112 330H169M207 330H234M272 330H290M164 354H210M224 354H277M111 354H126" stroke="#8fa3b6" stroke-width="3.3"/>
    ${many(
      2,
      (s) => `<g transform="translate(${s ? 400 : 0} 0)scale(${s ? -1 : 1} 1)">
      <path d="M37 361L47 322Q49 313 68 309V322L82 370L54 382Z" fill="${shade}"/>
      ${many(
        4,
        (i) => `<g transform="translate(${i * 1.6} ${i * 13})">
        <path d="M49 323Q53 314 65 314L${95 - i * 3} 315Q${105 - i * 3} 318 ${98 - i * 3} 324L75 325L57 334Z" fill="${skin}" stroke="#735d61" stroke-width="1.6"/>
        <path d="M55 321L66 317H84" stroke="${light}" stroke-width="2" fill="none"/>
      </g>`,
      )}
    </g>`,
    )}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 400 400" stroke-linecap="round" stroke-linejoin="round">
    <defs>
      <linearGradient id="slate" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#528f96"/><stop offset="1" stop-color="#123447"/></linearGradient>
      <linearGradient id="police" x1="0" x2="0" y2="1"><stop stop-color="#90aabe"/><stop offset="1" stop-color="#53728b"/></linearGradient>
      <radialGradient id="vignette" r=".7"><stop offset=".48" stop-color="#122235" stop-opacity="0"/><stop offset="1" stop-color="#0b172b" stop-opacity=".75"/></radialGradient>
      <linearGradient id="coat" x1="0" x2="1" y2=".17"><stop stop-color="#3c6271"/><stop offset=".32" stop-color="#1b3047"/><stop offset="1" stop-color="#0f1e32"/></linearGradient>
    </defs>
    ${backdrop}
    ${booking ? "" : arm}
    <g transform="translate(${booking ? 200 : 148} 0)">
      <path d="M-145 408L-131 290Q-127 235-92 223L-39 202L39 202L88 221${booking ? "Q112 235 123 280L146 408Z" : "Q91 241 88 300L95 408Z"}" fill="url(#coat)"/>
      <path d="M-43 203L-66 233L-50 274L-65 400H74L43 276L56 228L32 205Z" fill="${blue}"/>
      <path d="M-48 247L-35 365L-60 401H-74ZM53 275L29 396L68 399Z" fill="#11253c" opacity=".46"/>
      <path d="M-40 170L-38 201L-51 224L-25 252L0 285L39 244L45 221L34 209L35 165Z" fill="${skin}"/>
      <path d="M-40 170L-38 207L-19 238L5 246L31 219L35 178Z" fill="${shade}"/>
      <path d="M-33 233L-2 257L31 232" fill="none" stroke="#f3dab0" stroke-width="1.6"/>
      <circle cy="258" r="3.5" fill="#ffe59e"/>
      <path d="M-48 209L-83 237L-72 250L-91 266L-60 395L-56 324L-61 258ZM43 212L83 236L71 256L88 265L56 400L60 316Z" fill="#2a445b"/>
      <path d="M-125 278Q-109 240-93 237L-105 265L-124 350L-136 400H-145Z" fill="#5a8088"/>
      <path d="M-105 395L-88 312L-74 363L-79 405M75 395L81 316L88 351L92 400" fill="${ink}"/>
      <g transform="${booking ? "translate(0 1)" : "translate(-6 -3)rotate(-9 0 143)"}">
        <path d="M-70 83Q-62 25-18 25Q-3 15 24 24C68 33 79 72 77 103Q76 131 89 158Q103 183 89 206L97 221Q83 247 57 239L63 227Q44 236 34 212L33 171H-37L-45 227Q-74 243-91 224L-84 219Q-104 206-92 176L-80 134L-78 102Z" fill="${hair}"/>
        <path d="M16 33Q66 39 69 111Q69 145 84 166T82 211Q86 185 70 170L55 138L54 72ZM-25 39Q-66 54-66 118Q-66 136-84 168Q-90 188-78 198Q-81 173-66 157L-49 133Z" fill="${strand}"/>
        <path d="M-56 114Q-70 100-68 123Q-62 148-52 150M55 112Q69 102 67 124Q63 145 52 151" fill="${shade}"/>
        <path d="M-59 94C-59 60-27 40 4 39Q55 39 59 92L55 143L47 171L25 195Q11 206-1 206Q-16 206-28 195L-48 171L-57 141Z" fill="${skin}"/>
        <path d="M14 43Q47 64 41 110L35 128L45 142L35 168L16 194L-5 205L15 203L29 191L48 171L55 143L58 89L41 56Z" fill="${shade}"/>
        <path d="M-48 91L-36 71L-7 54L-24 82L-31 93ZM-54 132L-37 137L-27 145L-41 153L-52 146ZM-26 184L-8 191L10 188L3 198L-13 195Z" fill="${light}" opacity=".72"/>
        <path d="M-56 105L-60 83Q-61 46-19 34L19 28L52 43L63 90L59 115Q50 73 18 47C-6 69-49 66-56 105Z" fill="${hair}"/>
        <path d="M-72 91Q-70 28 9 28L18 37Q-8 42-38 53L-54 69L-40 62Q-58 81-59 103Z" fill="${strand}"/>
        <path d="M-72 86Q-64 45-14 34L-47 51L-64 73ZM26 38Q53 41 67 85L48 59Z" fill="${shine}"/>
        <path d="M-55 82Q-40 58 13 43M-73 127Q-73 174-92 183M59 145Q69 172 76 179T70 221M46 175Q46 202 63 217M-54 170Q-68 190-60 211" fill="none" stroke="${shine}" stroke-width="3"/>
        <path d="M-79 92Q-74 27-22 26M-80 126Q-78 147-98 186Q-105 212-86 221M72 84Q70 120 92 159" stroke="${booking ? strand : "#eebd83"}" fill="none" stroke-width="3.4"/>
        ${many(
          2,
          (i) => `<g transform="scale(${i ? 1 : -1} 1)">
          <path d="M9 103Q28 94 44 102L44 105Q27 100 10 107Z" fill="${hair}"/>
          <path d="M16 121Q28 112 40 119Q28 126 16 121Z" fill="#f5eee1"/>
          <circle cx="${booking ? 28 : i ? 24 : 31}" cy="119" r="4.3" fill="#37434b"/>
          <path d="M15 121Q26 112 40 119" stroke="#392835" stroke-width="2.8" fill="none"/>
          <path d="M15 130Q28 137 37 129" fill="none" stroke="${shade}" stroke-width="1.6"/>
          <path d="M6 111Q21 104 53 109L52 119Q50 139 30 138Q9 138 6 111Z" stroke="#102233" stroke-width="4.3" fill="#9ad7e7" fill-opacity=".09"/>
          <path d="M16 110L9 120L12 125L23 109Z" fill="${ice}" opacity=".44"/>
          <path d="M52 112L63 109" stroke="#102233" stroke-width="5"/>
        </g>`,
        )}
        <path d="M-6 113Q0 110 6 113" stroke="#102233" stroke-width="5" fill="none"/>
        <path d="M-3 121L-11 149L4 153L11 148L4 141Z" fill="${shade}"/>
        <path d="M-4 124L-10 145L1 147Z" fill="${light}"/>
        <path d="M-9 149Q-4 150-3 152M6 151L10 149" fill="none" stroke="#714b42" stroke-width="2"/>
        ${
          booking
            ? `<path d="M-22 172L-6 165L4 166L11 165L22 172L7 176L-8 176Z" fill="#976b65"/>
         <path d="M-23 173Q-3 166 24 173" stroke="#50373d" fill="none" stroke-width="2.7"/>`
            : `<path d="M-26 162Q-7 170 25 162Q2 193-26 162Z" fill="#a14d42"/>
         <path d="M-23 164Q-4 169 21 164Q3 180-23 164Z" fill="#fff5df"/>`
        }
      </g>
    </g>
    ${booking ? placard : ""}
  </svg>`;
}
