type BenefitArtworkKind = 'categories' | 'fit' | 'details' | 'cod';

export const BenefitCardIllustration = ({ kind }: { kind: BenefitArtworkKind }) => (
  <svg
    viewBox="0 0 260 126"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    focusable="false"
    data-benefit-artwork={kind}
    className="h-full w-full"
  >
    <circle cx="203" cy="50" r="63" fill="#E8C75B" opacity=".22" />
    <ellipse cx="131" cy="116" rx="101" ry="6" fill="#0B2419" opacity=".08" />
    {kind === 'categories' && (
      <g>
        <rect x="36" y="22" width="57" height="80" rx="5" fill="#E4ECE2" stroke="#A5B7A5" />
        <rect x="102" y="12" width="57" height="90" rx="5" fill="#FFFCF5" stroke="#A5B7A5" />
        <rect x="168" y="28" width="57" height="74" rx="5" fill="#F7EBCB" stroke="#D4C294" />
        <path d="M55 41 64 35h6l9 6 7 15-9 6-4-8v33H57V54l-4 8-9-6Z" fill="#1B5038" />
        <path d="M119 31h25l5 53-12 2-5-37-5 37-13-2Z" fill="#B5A58D" />
        <path
          d="M182 58h29l6 32h-41Zm5 0v-8a10 10 0 0 1 20 0v8"
          fill="#1B5038"
          stroke="#1B5038"
          strokeWidth="2"
        />
        <path d="M47 95h35m29 0h42m24 0h39" stroke="#9DA99C" strokeWidth="2" />
      </g>
    )}
    {kind === 'fit' && (
      <g>
        <rect x="33" y="20" width="31" height="83" rx="5" fill="#E8C75B" stroke="#B89E55" />
        <path
          d="M42 31h10m-10 12h16m-16 12h10m-10 12h16m-16 12h10m-10 12h16"
          stroke="#5F5636"
          strokeWidth="2"
        />
        <path
          d="m114 32 18-9h30l18 9 24 28-17 20-16-12v34h-50V68l-16 12-17-20Z"
          fill="#1B5038"
          stroke="#0B2419"
          strokeWidth="2"
        />
        <path d="M132 23q15 21 30 0" stroke="#F1E8CF" strokeWidth="5" fill="none" />
        <circle cx="214" cy="80" r="12" fill="#E8C75B" stroke="#D0AD4B" />
        <circle cx="214" cy="52" r="12" fill="#B6C8B7" stroke="#839B83" />
      </g>
    )}
    {kind === 'details' && (
      <g>
        <rect
          x="57"
          y="18"
          width="102"
          height="91"
          rx="6"
          fill="#FFFDF5"
          stroke="#8C9B88"
          strokeWidth="2"
        />
        <path
          d="M77 39h60M77 51h47M77 62h60M77 73h33"
          stroke="#AEB8A7"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path d="m160 29 20 12-19 34-21-12Z" fill="#1B5038" stroke="#0B2419" strokeWidth="2" />
        <circle cx="161" cy="42" r="4" fill="#E8C75B" />
        <circle cx="185" cy="86" r="23" fill="#E8C75B" stroke="#0B2419" strokeWidth="2" />
        <path
          d="m174 86 8 8 15-17"
          fill="none"
          stroke="#0B2419"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    )}
    {kind === 'cod' && (
      <g>
        <path d="M43 43h94v62H43Z" fill="#C9BA9F" stroke="#8F7E64" strokeWidth="2.5" />
        <path d="M43 43 90 24l47 19-47 18Z" fill="#E2D5C1" stroke="#8F7E64" strokeWidth="2" />
        <path d="M90 61v44m-17-74 47 19" stroke="#9C876D" strokeWidth="2" />
        <rect
          x="142"
          y="62"
          width="80"
          height="43"
          rx="5"
          fill="#E8C75B"
          stroke="#A58C40"
          strokeWidth="2.5"
        />
        <circle cx="181" cy="83" r="13" fill="none" stroke="#1B5038" strokeWidth="2.5" />
        <path d="M151 72h8m46 23h8" stroke="#1B5038" strokeWidth="2.5" />
        <path
          d="m157 39 12-11 12 11"
          fill="none"
          stroke="#1B5038"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path d="M169 28v29" stroke="#1B5038" strokeWidth="2.5" />
      </g>
    )}
  </svg>
);
