export default function ToolboxMascot() {
  return <svg className="toolbox-mascot" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" width={52} height={52} aria-hidden="true">
    <g className="toolbox-mascot-body">
      <path d="M24 22v-6c0-3 2-5 5-5h8c3 0 5 2 5 5v6" stroke="#293a30" strokeWidth="3.5" strokeLinecap="round" />
      <path d="m23 49-3 7m22-7 3 7" stroke="#293a30" strokeWidth="3" strokeLinecap="round" />
      <path d="m14 35-7-4m-1-4 1 4-4 1" stroke="#293a30" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <g className="toolbox-mascot-hand">
        <path d="m52 35 5-7m0-4v4l4-1" stroke="#293a30" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <path d="M14 24c0-3 2-5 5-5h28c3 0 5 2 5 5v19c0 5-4 9-9 9H23c-5 0-9-4-9-9V24Z" fill="#e8bb78" stroke="#293a30" strokeWidth="2" />
      <path d="M14 28c0-5 3-9 8-9h22c5 0 8 4 8 9v4H14v-4Z" fill="#f2d7a7" stroke="#293a30" strokeWidth="2" />
      <rect x="29" y="28" width="8" height="8" rx="2" fill="#f4f3eb" stroke="#293a30" strokeWidth="1.8" />
      <path d="m19 24 6-1" stroke="#fff5df" strokeWidth="2" strokeLinecap="round" />
      <g className="toolbox-mascot-eyes" fill="#293a30">
        <ellipse cx="26" cy="40" rx="1.6" ry="2" />
        <ellipse cx="40" cy="40" rx="1.6" ry="2" />
      </g>
      <path d="M30 43c1.8 2.3 4.2 2.3 6 0" stroke="#293a30" strokeWidth="1.8" strokeLinecap="round" />
      <path d="m17 56 4 .5m23-.5 4 .5" stroke="#293a30" strokeWidth="3" strokeLinecap="round" />
    </g>
  </svg>;
}
