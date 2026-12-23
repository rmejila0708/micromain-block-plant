# MicroMain block plant

A playable 3D block homepage concept for MicroMain, like a miniature factory. Six workers need help. Pick one, your technician runs over and fixes the problem, and the MicroMain solution pops up. Draft for team review, not the live site.

Live page: https://rmejila0708.github.io/micromain-block-plant/

## How to play

Click or tap a problem. On a computer, click the factory first to use the arrow keys and Enter.

The MicroMain explainer video comes from YouTube and only loads when someone presses play.

The customer results have three small animated scenes: costs dropping by half, savings stacking up, and shops being repaired after storms.

The questions section has a small scene for each question, and the closing section shows a full workday at the plant.

There are three workplaces: manufacturing (the default), healthcare and an airport. Use the arrows, the three buttons or a swipe. To open one directly, add `?industry=healthcare` or `?industry=airport` to the link.

The pricing section has its own block crew: one worker for every license on the sliders.

## Why it stays light

Everything is made of plain boxes, and the block textures are worked out in code, so there are no image files to load. It stops when it is off screen, and slower machines automatically get a slightly softer picture.

## Files

- `index.html`: page text, styles and all six solutions
- `game.js`: the factory, the people, the game and the pricing crew
- `three.module.min.js`: the three.js 3D library (version 0.170, MIT license, see `three-js-notice.txt`)
- `logo-*.webp`, `footer-badges.webp`: logos and footer badges

To run it on your own computer, start a small local server in this folder: `python -m http.server 8000`

## Before launch

- Have MicroMain confirm the wording of the six solutions. They were written from micromain.com.
- The player's list stays in their browser. Sending it to sales needs the demo form connected.
- Remove the `noindex` tag in `index.html` when it goes live.
