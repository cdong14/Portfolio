# Portfolio

A 3D portfolio set at my carrel on the 2nd floor of Grainger Engineering Library (UIUC).
Hover over my seat and the camera sits down at the laptop. Its screen is a real web page
(`screen/`): moving the mouse over it moves my hand on the trackpad, and clicking it goes
full screen, looking straight at the display, where the page works like a normal site.
Esc steps back out.

Built with plain [three.js](https://threejs.org) ES modules loaded from a CDN. There is no
build step.

## Run

```sh
python3 -m http.server 5173
# open http://localhost:5173
```

Any static server works. It must be served over HTTP; opening `index.html` as a file won't work.

Dev URLs:

- `?view=overview` / `?view=focus` / `?view=screen`: skip the intro and start at that view
- `?sim=0.7,0.3`: freeze zoomed in, with the hand at screen UV (0.7, 0.3)
- `/screen/`: the screen page on its own, for working on content (also works as a plain 2D portfolio)
- `window.__app` in the console holds the scene, camera, rig, and interaction

## Layout

```
screen/                the page shown on the laptop screen
  projects.js          your name, links and projects (placeholders for now)
  app.js, style.css    project grid, project pages, about
src/
  main.js              renderer, loop, resize
  config.js            dimensions, colors, which carrel is mine
  core/
    cameraRig.js       eased camera moves, mouse parallax, idle sway
    poses.js           overview / desk / full-screen camera poses (recomputed on resize)
    interaction.js     overview → desk (hover) → full screen (click), Esc steps back
    hud.js             "click for full screen" tag, exit button
    screenLayer.js     CSS3D layer: the screen page (iframe) glued onto the laptop display
  scene/
    library.js         room, windows, columns, lights, my seat
    carrel.js          double-sided bank of study carrels
    chair.js, laptop.js, props.js, hand.js
    materials.js       procedural textures (cherry wood, yellow carpet, night window)
```

## Screen content

Edit `screen/projects.js`; the comment at its top lists the fields. In the 3D view the
page is 1000×625 CSS px and appears at roughly half size, so `screen/style.css` uses
larger type than a normal site.

A project with `embed: true` shows its live site on its project page (FarmHelp does).
That only works for sites that allow iframes; YouTube, GitHub and LinkedIn refuse, so
link to those with `target="_blank"` instead. The 3D page sets `<html data-mode>` on the
screen page (`off` / `desk` / `screen`), and the embed only takes input in full screen.
