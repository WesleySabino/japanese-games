'use strict';

// Isolate the reading UI for compact sound-pad, IME and layout regressions.
// Only override mode availability. Keep native touch, viewport and input events.
// Menu, Echo, rotation, responsive and upgrade tests use the real device policy.
module.exports = async function readingContext(context) {
  await context.addInitScript(() => {
    const media = window.matchMedia.bind(window);
    window.matchMedia = query => media(query === '(max-width: 750px), (pointer: coarse)' ? 'not all' : query);
  });
};
