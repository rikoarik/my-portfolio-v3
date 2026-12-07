/**
 * Inline sprout mascot for the header wordmark.
 * The greeting loop (sway, leaf wave, hop, smile, blink) lives in global.css so
 * it can respect prefers-reduced-motion; hovering the wordmark adds a quick pop.
 */
export default function ArikSprout({ className = 'wordmark-mascot' }: { className?: string }) {
  return <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    <ellipse className="sprout-shadow" cx="24" cy="45.2" rx="10.5" ry="1.4" fill="#283b2d" />
    <g className="sprout-body">
      <g className="sprout-sway">
        <g className="sprout-leaves">
          <path className="sprout-leaf sprout-leaf--left" d="M23.7 16.4c-4.5-.2-9.1-3.6-10.3-10 5.4 1 9.5 4.5 10.3 10Z" fill="#a9bf77" stroke="#283b2d" strokeWidth="1.7" strokeLinejoin="round" />
          <path className="sprout-leaf sprout-leaf--right" d="M24.3 15.6c.9-7 5.1-10 10.3-10.4-.2 6-4 9.8-10.3 10.4Z" fill="#dce9a3" stroke="#283b2d" strokeWidth="1.7" strokeLinejoin="round" />
        </g>
        <path d="M24 14.6c9.6 0 17.6 5.7 17.6 14.7 0 8.3-7.3 14.7-17.6 14.7S6.4 37.6 6.4 29.3C6.4 20.3 14.4 14.6 24 14.6Z" fill="#dce9a3" stroke="#283b2d" strokeWidth="1.9" strokeLinejoin="round" />
        <path d="M13.4 23.6c2-4.4 6-7 10-7.2" fill="none" stroke="#f7f9df" strokeWidth="2" strokeLinecap="round" />
        <g className="sprout-face">
          <g className="sprout-eyes sprout-eyes--open">
            <ellipse cx="17.8" cy="29.6" rx="2.85" ry="3.3" fill="#283b2d" />
            <ellipse cx="30.2" cy="29.6" rx="2.85" ry="3.3" fill="#283b2d" />
            <circle cx="16.8" cy="28.3" r="1" fill="#f7f9df" />
            <circle cx="29.2" cy="28.3" r="1" fill="#f7f9df" />
          </g>
          <g className="sprout-eyes sprout-eyes--happy" fill="none" stroke="#283b2d" strokeWidth="1.9" strokeLinecap="round">
            <path d="M15.5 29.9c1.2-2.3 3.2-2.3 4.4 0" />
            <path d="M28.1 29.9c1.2-2.3 3.2-2.3 4.4 0" />
          </g>
          <g className="sprout-blush">
            <ellipse cx="12.1" cy="34.4" rx="2.8" ry="1.6" fill="#eeae95" />
            <ellipse cx="35.9" cy="34.4" rx="2.8" ry="1.6" fill="#eeae95" />
          </g>
          <g className="sprout-mouth sprout-mouth--soft">
            <path d="M21.2 33.3c1.8 2.2 3.8 2.2 5.6 0" fill="none" stroke="#283b2d" strokeWidth="1.6" strokeLinecap="round" />
          </g>
          <g className="sprout-mouth sprout-mouth--open">
            <path d="M20.5 32.6c.2 4 6.8 4 7 0Z" fill="#283b2d" stroke="#283b2d" strokeWidth="1.2" strokeLinejoin="round" />
          </g>
        </g>
      </g>
    </g>
  </svg>;
}
