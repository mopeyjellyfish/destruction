# LOWLINE

A first-person demolition game built with Three.js, Rapier and Sculta. Start with a sledgehammer and a garden shed. Earn enough to buy an excavator, a compact loader, a bulldozer and a wrecking ball, then take on towers up to nine stories tall.

**Play in your browser**

https://lowline.davidhall.tech/

![LOWLINE site office with a view of the yard, a corkboard, hard hat, keys and radio](art/career.jpg)

## First job

Choose **Career** on the office corkboard. Use **Q / E** to browse work orders. Pick **Garden shed**, choose **Sign work order**, then **Enter site**. Aim at a white corner post and hold the left mouse button to swing. Reduce the mass above the 0.90 m line by 80% and keep it there for three seconds.

Use **WASD** to move, **1–6** to switch tools, **E** to enter a machine and **R** to exit. Press **F** to survey the site or **P** to pause and save. Progress stays in your browser. Transfer completed jobs, equipment and cash under **Equipment**. **Free play** unlocks all 13 sites and every tool. In Career, collect 39 stamps for clearances, fast finishes and specialist work.

You can also start with a **Brick garage** using the owner’s loaned breaker. Pick from three local quotes or open **All jobs**. Each completed job earns XP toward bigger contracts and refreshes unsigned quotes. Check the blue plan, rate and bonus before signing. After the tower, the board keeps dealing shuffled rounds of all 13 job types.

Try **Career → More work → Dispatch → Renovations** for a smaller job. Remove the kitchen cabinets without disturbing the appliances, then share your time with a friend. Spend your earnings in **Equipment → Workshop**. Clearing the tower unlocks six-stage districts.

For two players, choose **Career → More work → Dispatch → Co-op**. Use **Co-op** at the site to invite a second operator on the same network. Both players can walk, use tools and drive separate machines. The host keeps the payout.

Join a crew at https://lowline.davidhall.tech/?crew=join

For a guided crosscut, hold **Shift + left mouse** on a beam. In the cab, **T** follows the attachment and **B** centers your view.

Try **5** for the pulse grenade or **6** for TNT cubes in Free Play. Both are permanent purchases in Career. **H** hides the HUD and hands for a clear view of the collapse.

## Run locally

Build the standalone game from the project root with Node.js 24.

```sh
npm ci --prefix tools
node tools/game/build.mjs
```

Open the generated `play.html` in a desktop browser with WebGL 2 and WebAssembly. It also works offline.

See the [game and development guide](GUIDE.md) for machine controls, physics, asset sources and tests.

## License

The [MIT License](LICENSE) covers original code and documentation. Artwork, models, textures, renders and videos are excluded. Third-party components retain their own licenses.
