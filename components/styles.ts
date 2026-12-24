/** One look per purpose. Size and spacing stay with the component; color and outline live here. */
export const STYLE = {
  /** The one main action. Nothing else may be solid blue. */
  primary: 'bg-action text-white hover:bg-actionHover disabled:cursor-not-allowed disabled:bg-disabled disabled:text-faint',
  /** Other actions: slightly lighter than what is behind them, with a faint outline. */
  secondary: 'border border-lift-edge bg-lift text-ink hover:bg-lift-hover disabled:bg-transparent disabled:text-muted',
  /** The chosen option in any group. */
  selected: 'border border-zone bg-selected text-selectedInk',
  /** The chosen demo option: filled, no outline, so it does not look like a secondary button. Gray, because it is not part of the product. */
  demoSelected: 'bg-segment text-ink',
  /** Status: darker than what is behind it and no outline. Buttons are lighter, so the two never look alike. */
  tag: 'rounded bg-field text-soft',
  /** Object names that move the map. No fill, so wrapped lines never stick together. */
  link: 'text-zone hover:text-selectedInk',
} as const
