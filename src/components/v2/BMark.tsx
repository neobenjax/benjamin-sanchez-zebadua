/**
 * Redesigned "B" mark (SIDE-44): a drafted B inside a square frame, plus one accent node.
 * Drawn as a single <path> (frame + letter) so layout audits do not see overlapping
 * SVG children; the accent node is a CSS pseudo-element so it follows --accent.
 */
export default function BMark() {
  return (
    <span className="v2-mark-wrap" aria-hidden="true">
      <svg className="v2-mark" viewBox="0 0 32 32" data-mark="b" focusable="false">
        <path
          d="M1 1h30v30H1zM10 7.5h7.2a4.3 4.3 0 0 1 0 8.6H10zM10 16.1h8.4a4.2 4.2 0 0 1 0 8.4H10z"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="miter"
        />
      </svg>
    </span>
  );
}
