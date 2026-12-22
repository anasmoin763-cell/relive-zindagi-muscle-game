# Relive Zindagi — 3D Anatomy & Muscle Challenge

**Move Better. Live Better.**

An interactive anatomy learning experience for physiotherapy and DPT students. Explore the muscular system in 3D, inspect individual selectable muscles, browse related exercises, and test anatomy knowledge in a timed quiz.

**Live website:** https://anasmoin763-cell.github.io/relive-zindagi-muscle-game/

## Learning modes

- **Explore Anatomy:** rotate and zoom the 3D muscular model, select muscles from the model or muscle list, and browse related exercises and exercise demonstrations.
- **Muscle Challenge:** identify highlighted muscles from multiple-choice options, work through a 90-second challenge, receive instant feedback, and review answers at the end.
- **Responsive layout:** designed for desktop and mobile browsers.

## Run locally

```bash
npm install
npm run dev
npm run build
```

The production build is generated in `dist/`. GitHub Actions checks pull requests and publishes pushes to `main` through GitHub Pages.

## Credits and third-party content

- **3D anatomy model:** derived from [Z-Anatomy](https://www.z-anatomy.com/) and distributed under **CC BY-SA 4.0**. The in-app attribution is retained; derivatives of the model must comply with the same license.
- **Exercise data:** sourced from [free-exercise-db](https://github.com/yuhonas/free-exercise-db), which provides the exercise dataset under its stated public-domain terms.
- **Application framework:** React, Three.js, React Three Fiber, and drei.

Relive Zindagi branding and interface presentation are separate from the third-party anatomy model and exercise data. See [LICENSE](LICENSE) and the upstream projects for full terms.


In Muscle Challenge mode, the muscle directory is hidden while the target muscle remains highlighted on the 3D model, so learners cannot use the directory as an answer key.
