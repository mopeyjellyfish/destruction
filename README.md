# LOWLINE

A first-person demolition game built with Three.js, Rapier and Sculta. Start with a sledgehammer and a garden shed. Earn enough to buy an excavator, a bulldozer and a wrecking ball, then take on an eight-story tower.

**Play in your browser**

https://mopeyjellyfish.github.io/destruction/

![LOWLINE career board with the garden shed selected on the miniature district map](art/career.jpg)

## First job

Pick a building on the map or use **Q / E** to browse. Press **Space** to inspect a site and drag to orbit. Choose **Accept job** and **Enter site**. Aim at a white corner post and hold the left mouse button to swing. Reduce the mass above the 0.90 m line by 80% and keep it there for three seconds.

Use **WASD** to move, **1–4** to switch tools, **E** to enter a machine and **R** to exit. Press **F** to survey the site or **P** to pause and save. Progress stays in your browser. Transfer completed jobs, equipment and cash under **Equipment**. **Free play** unlocks all nine sites and every tool.

## Run locally

Open [play.html](play.html) in a desktop browser with WebGL 2 and WebAssembly. To rebuild with Node.js 24, run the following from the project root.

```sh
npm ci --prefix tools
npm ci --prefix research
node tools/game/build.mjs
```

See the [game and development guide](GUIDE.md) for machine controls, physics, asset sources and tests.

## License

The [MIT License](LICENSE) covers original code and documentation. Artwork, models, textures, renders and videos are excluded. Third-party components retain their own licenses.
