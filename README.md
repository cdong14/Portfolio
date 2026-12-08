# Portfolio

A 3D portfolio set at my carrel on the 2nd floor of Grainger Engineering Library (UIUC).
Hover over my seat and the camera sits down at the laptop. Its screen is a real DOM
element, and moving the mouse over it moves my hand on the trackpad.

Built with plain [three.js](https://threejs.org) ES modules loaded from a CDN. There is no
build step.

## Run

```sh
python3 -m http.server 5173
# open http://localhost:5173
```

Any static server works. It must be served over HTTP; opening `index.html` as a file won't work.

Dev URLs:

- `?view=overview` / `?view=focus`: skip the intro and start at that view
- `?sim=0.7,0.3,0.2,0.8`: freeze with the pointer at screen UV (0.7, 0.3), dragging from (0.2, 0.8)
- `window.__app` in the console holds the scene, camera, rig, and interaction

## Layout

```
src/
  main.js              renderer, loop, resize
  config.js            dimensions, colors, which carrel is mine
  core/
    cameraRig.js       eased camera moves, mouse parallax, idle sway
    poses.js           overview / focus camera poses (recomputed on resize)
    interaction.js     hover → zoom in, pointer → hand + drag-select, leave/Esc → zoom out
    screenLayer.js     CSS3D layer: the DOM screen glued onto the laptop display
  scene/
    library.js         room, windows, columns, lights, my seat
    carrel.js          double-sided bank of study carrels
    chair.js, laptop.js, props.js, hand.js
    materials.js       procedural textures (cherry wood, yellow carpet, night window)
```

Screen content goes in `screen.desktop`, the empty `<div class="desktop">` in
`core/screenLayer.js`. That div is 1440×900 CSS px.
