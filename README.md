# LOWLINE

A first-person demolition game built with Three.js, Rapier and Sculta. Start with a sledgehammer and a garden shed. Earn enough to buy an excavator, a bulldozer and a wrecking ball, then take on an eight-story tower.

**Play in your browser**

https://mopeyjellyfish.github.io/destruction/

![LOWLINE site office with a view of the yard, a corkboard, hard hat, keys and radio](art/career.jpg)

## First job

Choose **Career** on the office corkboard. Use **Q / E** to browse work orders. Pick **Garden shed**, choose **Sign work order**, then **Enter site**. Aim at a white corner post and hold the left mouse button to swing. Reduce the mass above the 0.90 m line by 80% and keep it there for three seconds.

Use **WASD** to move, **1–4** to switch tools, **E** to enter a machine and **R** to exit. Press **F** to survey the site or **P** to pause and save. Progress stays in your browser. Transfer completed jobs, equipment and cash under **Equipment**. **Free play** unlocks all nine sites and every tool.

## Run locally

Open [play.html](play.html) in a desktop browser with WebGL 2 and WebAssembly. To rebuild with Node.js 24, run the following from the project root.

```sh
npm ci --prefix tools
node tools/game/build.mjs
```

See the [game and development guide](GUIDE.md) for machine controls, physics, asset sources and tests.

## License

The [MIT License](LICENSE) covers original code and documentation. Artwork, models, textures, renders and videos are excluded. Third-party components retain their own licenses.
