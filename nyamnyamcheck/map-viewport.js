/* The map fills the app, but mobile search results must fit between the
   filters and the bottom sheet. Leaflet anchors each marker at its tip. */
function fitNyamSearchPins(map, bounds) {
  const frame = map.getContainer().getBoundingClientRect();
  const filters = document.querySelector('.filters').getBoundingClientRect();
  const sheet = document.querySelector('#sheet');
  const top = Math.ceil(Math.max(0, filters.bottom - frame.top));
  // Reserve a map strip even when the filters wrap onto another row.
  sheet.style.setProperty('--search-map-min-height', `${top + 68}px`);
  const bottom = Math.ceil(Math.max(0, frame.bottom - sheet.getBoundingClientRect().top));
  map.fitBounds(bounds, {
    paddingTopLeft: [24, top + 36],
    paddingBottomRight: [24, bottom + 8],
    maxZoom: 15,
    animate: false
  });
}
