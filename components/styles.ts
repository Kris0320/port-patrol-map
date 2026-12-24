/** One look per purpose. Size and spacing stay with the component; color and outline live here. */
export const STYLE = {
  /** The one main action. Nothing else may be solid blue. */
  primary: 'bg-action text-white hover:bg-actionHover disabled:cursor-not-allowed disabled:bg-disabled disabled:text-faint',
  /** Other actions: outline only. */
  secondary: 'border border-edge text-ink hover:border-ink disabled:border-line disabled:text-muted',
  /** The chosen option in any group. */
  selected: 'border border-zone bg-selected text-selectedInk',
  /** The chosen demo option: filled, no outline, so it does not look like a secondary button. Gray, because it is not part of the product. */
  demoSelected: 'bg-segment text-ink',
  /** Status: tint only, no outline, so it does not look like a button. */
  tag: 'rounded bg-tag text-soft',
  /** Object names that move the map. No fill, so wrapped lines never stick together. */
  link: 'text-zone hover:text-selectedInk',
} as const
