// Shared presentation only. The workspace and the private study own their data and actions.
const glyph = (path) =>
  '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
  path +
  "</svg>";
const brand = glyph(
  '<path fill="currentColor" stroke="none" d="M4 3h17l-1 4L9 17h12l-2 4H2l1-4L14 7H2z"/><path fill="#8b6eff" stroke="none" d="M15 11h7l-5 4h-7z"/>',
);
const searchIcon = glyph(
  '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
);
const saveIcon = glyph(
  '<path d="M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4-7 4z"/>',
);
function portrait(index, size = 40) {
  // Face centers and crop widths in the approved sheet at 800px wide.
  const x = [63, 160, 250, 341, 453, 567, 657, 744][index],
    y = [112, 114, 117, 116, 120, 115, 117, 125][index],
    crop = [102, 80, 86, 89, 108, 96, 68, 96][index];
  return `<i class="portrait-crop" aria-hidden="true" style="width:${size}px;height:${size}px;background-size:${(size * 800) / crop}px;background-position:${size * (0.5 - x / crop)}px ${size * (0.5 - y / crop)}px"></i>`;
}
function tool(label, icon, action, cls = "round-tool") {
  return `<button type="button" class="${cls}" title="${label}" aria-label="${label}" onclick="${action}">${icon}</button>`;
}
