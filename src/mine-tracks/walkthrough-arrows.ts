// Keep the icon independent of the link's text, line box and grid placement.
export const walkthroughArrowStyles = `
.mine-track[data-mine-track][data-mine-renderer] .mine-step-nav > a:is([aria-label="Previous step"], [aria-label="Next step"])::before,
[data-development-track] .development-controls > a.development-arrow[aria-label]::before {
  content: "";
  display: block;
  position: absolute;
  inset: 0;
  width: auto;
  height: auto;
  margin: 0;
  background: center / 20px no-repeat var(--mine-ui-chevron, var(--mine-step-chevron));
  pointer-events: none;
}
`
