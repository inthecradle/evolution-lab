# EVOLUTION LAB

[日本語](README.md) | English

[**Open the app**](https://inthecradle.github.io/evolution-lab/) · [GitHub repository](https://github.com/inthecradle/evolution-lab)

**Change the fitness landscape. Follow the evolutionary gradient. Explore the limits of an approximation.**

An educational web app for exploring the fitness model associated with Tomabechi Theorem 12 through synchronized equations, landscapes, curves, and trajectories. Adjust abstraction, capacities, benefit weights, and costs to observe how fitness changes and where a low-abstraction approximation remains useful.

The second installment of the **COGNITIVE DYNAMICS SERIES**. Built with React, TypeScript, Vite, SVG, and KaTeX. All calculations and rendering run in the browser; no API key or backend is required.

The application interface is currently in Japanese. This README provides an English introduction and usage guide.

## COGNITIVE DYNAMICS SERIES

All four installments are published. Explore them by topic, or use each Lab's footer to move between apps. The current Lab is highlighted.

| Release | Lab                                                                   | Theorem | Topic                                                  |
| ------- | --------------------------------------------------------------------- | ------- | ------------------------------------------------------ |
| 1       | [LYAPUNOV LAB](https://inthecradle.github.io/lyapunov-lab/)           | 01      | Convergence and stability                              |
| 2       | [EVOLUTION LAB](https://inthecradle.github.io/evolution-lab/)         | 12      | Fitness and evolutionary gradients                     |
| 3       | [HJB LAB](https://inthecradle.github.io/hjb-lab/)                     | 08      | Value landscapes and optimal control                   |
| 4       | [INVERSE LIMIT LAB](https://inthecradle.github.io/inverse-limit-lab/) | 16      | Consistency across abstraction levels and fixed points |

## Features

- Compare the full fitness model with an educational approximation that omits four benefit terms
- View separate contributions from sharing, group benefits, presence, symbolic culture, and costs
- Adjust α, ρ, σ, benefit weights, cost coefficients, and the mobility matrix M
- Explore a 2D fitness landscape with contours, gradient and velocity vectors, and trajectories
- Rotate a 3D coordinate space whose axes are α, ρ, and σ, with fitness F represented by color
- Play, pause, and reset the gradient flow, synchronized with F(t) and its tangent
- Inspect marginal benefits, marginal costs, and the conditions for nondecreasing fitness
- Try presets that weaken the approximation, increase costs, or reverse the gradient flow
- Switch between intuition, mathematics, and proof modes, with learning navigation, step-by-step proof playback, and comprehension questions
- Use mobile layouts and keyboard controls for sliders and state points

## Using the app

Start with “Low abstraction” (低抽象度), then move the α slider while comparing the two curves and contribution bars. Adjust ρ, σ, or benefit weights to see how the omitted terms affect the approximation.

| Coordinate | Meaning                                  |
| ---------- | ---------------------------------------- |
| α          | Abstraction level / abstraction capacity |
| ρ          | Presence-generation capacity             |
| σ          | Symbolic-culture-generation capacity     |

The three sliders are independent. Drag the point on the comparison curve horizontally to change α, or drag the point on the 2D landscape to change α and ρ. Focus a point and use the arrow keys to move it. Selecting an equation term or a diagram element highlights the corresponding visualization and explanation.

Choose “Observe gradient flow” (勾配流を観察), then press “Play” (再生) to evolve all three coordinates according to `ż = M∇F`. Playback runs at 0.5× speed. The F(t) axis and dF/dt use model evolutionary time. Manually changing coordinates or coefficients starts a new experiment and resets time and trajectory history. On mobile screens, the playback controls sit directly below the landscape.

Here, α denotes abstraction. It is a different variable from the decay rate α used in LYAPUNOV LAB.

## Mathematical model and approximation

Fitness integrates benefits and costs over an evaluation period. This app holds the evolutionary coordinates z fixed during that evaluation and uses a time-independent integrand with T=1. Smooth saturating functions represent benefits, while quadratic functions represent costs. These are concrete choices made to visualize the theorem's structure.

**The low-abstraction approximation is an educational projection.** It omits the four benefit terms Share, G, Pres, and Sym, retaining the base and cost terms. It is neither an independently established formula for selfish-gene theory nor a simulation of gene frequencies or population dynamics.

The shaded band on the comparison chart marks the connected interval from α=0 where the approximation indicator remains at least 90%. This means that the omitted terms account for no more than 10% of the sum of the absolute contributions. Changing weights, ρ, σ, or costs changes the band's width. The indicator is an educational diagnostic, not statistical prediction accuracy or a boundary specified by the theorem.

The marginal-benefit meters compare the additional benefits and costs of increasing a capacity slightly. Their sufficient conditions are distinguished from the actual gradient, which differentiates all terms. With a nondiagonal M, a positive partial derivative does not necessarily imply a positive velocity in that coordinate.

For a gradient flow with positive-definite M, `dF/dt = ∇FᵀM∇F ≥ 0`. Trajectories use RK4 with small integration steps and stop at the boundary if they would leave the displayed domain. A boundary stop does not indicate convergence to a stationary point. Approaching the stationary set requires conditions such as boundedness and forward invariance; reaching a global maximum is not guaranteed unconditionally.

See the [mathematical model documentation](docs/mathematics.md) (Japanese) for the concrete functions, gradients, approximation indicator, numerical method, and assumptions.

## Getting started

Requires Node.js 22.12 or later. Run these commands from the repository root containing `package.json`:

```sh
npm ci
npm run dev
```

Open the URL printed in the terminal, usually **http://127.0.0.1:5174/**.

## Validation

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm run format:check
```

Unit tests cover analytical gradients, nondecreasing fitness, approach to stationary points, boundary stops, approximation intervals, broken assumptions, and rendering of proof equations. Desktop and mobile browser tests cover synchronized inputs, equation/diagram selection, dragging, playback, proof steps, 3D views, and comprehension questions. `npm run format:check` runs Prettier checks on source code and related files.

Browser tests serve the previously built `dist` directory under `/evolution-lab/`, checking that assets load correctly from a repository subpath.

## Building and hosting

```sh
npm run build
npm run preview
```

The generated `dist` directory is the static site artifact. It can be hosted on GitHub Pages or another static host. Relative assets (`base: './'`) and navigation within a single page avoid repository-specific asset paths and the need for an SPA 404 fallback.

The [GitHub Actions workflow](.github/workflows/pages.yml) runs unit tests, builds the app, and runs desktop and mobile browser tests on each push to `main`, then deploys to GitHub Pages when all checks pass. Pull requests run the same validation. In the publishing repository, set **Settings → Pages → Source** to **GitHub Actions**.

The footer in the published build links to the live sites for all four Labs.

`node_modules`, `dist`, and browser test output are excluded by `.gitignore`.

## Development layout

```text
src/App.tsx                            Page layout, learning steps, display modes, and selection state
src/constants.ts                       Initial state, thresholds, axis/term definitions, and presets
src/selection.ts                       Selection IDs, display modes, and axis/term types
src/learning.ts                        Learning steps, explanations, and proof steps (verified by learning.test.ts)
src/hooks/useEvolutionSimulation.ts    Trajectory, parameter, and gradient-flow playback state
src/hooks/useCompactLayout.ts          Viewport media-query hook for compact layouts
src/components/panels/                 Panels for formulas, contributions, trait controls, parameters, marginals, dynamics, condition monitoring, theorem bridge, and documentation
src/components/visualizations/         2D/3D landscapes, comparison curves, time graph, SVG helpers, and pointer dragging
src/components/Visualizations.tsx      Barrel re-exports for visualization components and related types
src/components/PlaybackControls.tsx    Gradient-flow play/pause, trajectory reset, and status readout
src/components/ProofPanel.tsx          Step-by-step proof display and playback controls
src/components/Quiz.tsx                Comprehension questions and fill-in-the-blank checks
src/components/Slider.tsx              Shared range slider control
src/components/MathToken.tsx           KaTeX rendering and equation/diagram selection
src/components/SeriesChrome.tsx        Shared header and footer (paired with series-chrome.css)
src/model/index.ts                     Barrel re-exports for model functions, types, and constants
src/model/types.ts                     State, parameter, and sample types with defaults
src/model/evolutionModel.ts            Fitness, analytical gradients, and marginal-benefit conditions
src/model/fitnessTerms.ts              Educational concrete functions and derivatives
src/model/approximationModel.ts        Approximation projection and interval detection
src/model/gradientFlow.ts              Mobility matrix, velocity, RK4, and boundary stops
src/model/model.test.ts                Unit tests for the mathematical model
src/utils/format.ts                    Clamping and number formatting helpers
tests/                                 Desktop and mobile browser interaction tests
docs/mathematics.md                    Mathematical model documentation (Japanese)
```

The header and footer are defined in `src/components/SeriesChrome.tsx` and `series-chrome.css`. Keep `SeriesChrome.tsx` identical across the three React apps: LYAPUNOV LAB, EVOLUTION LAB, and INVERSE LIMIT LAB. Keep `series-chrome.css` identical across all four Labs, including the static HTML app HJB LAB. Each app builds independently; synchronize all applicable copies when changing the shared design.

## Reference and series

- Hideto Tomabechi, [Tomabechi Theory of Evolution (5-Theorem Edition)](https://tomabechi.jp/TomabechiEvolution5theoremsEN.html), §4, §5, and Appendix A.6
- [コーチングの夜明け](https://note.com/dawn_of_coaching) / CognitiveMind Inc.
