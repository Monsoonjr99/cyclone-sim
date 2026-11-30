# Cyclone Simulator

Cyclone Simulator is a web-based simulation experiment aiming to visualize the life cycles of weather events namely tropical cyclones.

## Editions

There are two editions of Cyclone Simulator:

* [Cyclone Simulator Classic](https://monsoonjr99.github.io/cyclone-sim) (v0.x) - The original p5.js project dating back to 2018, warts and all; development being phased out in favor of a ground-up rewrite and to be retired when the latter reaches Beta
* [Cyclone Simulator Alpha](https://monsoonjr99.github.io/cyclone-sim/alpha) (future v1.0) - The new and improved rewrite of Cyclone Simulator in Typescript, planned with [cleaner code structure and extensibility in mind](./blueprint.md); should eventually usurp v0.x upon reaching Beta

## How To Run

Cyclone Simulator is hosted on Github Pages and you can access it right now from either of the links above. To run it locally, follow the steps below:

### Setup

* Make sure you have Node.js and npm installed
* Clone the repository

### Cyclone Simulator Classic

* Switch to `v0-primary` branch
* Host a local web server
    * As Classic does not use npm, an external web server of your choice is necessary (e.g. http-server (`npm install -g http-server`))
    * Port `:1234` recommended (e.g. `http-server -p 1234`)
* Access from `localhost:1234` in a web browser

### Cyclone Simulator Alpha

* Switch to `v1-primary` branch (you may be here already)
    * Alternatively `v1-dev` for the latest changes
* Run `npm install`
* Run `npm run start` to start the ParcelJS dev server on port `:1234`
    * Alternatively `npm run build` for a production build, then `npm run test` once that finishes to start http-server on port `:1234`
* Access from `localhost:1234` in a web browser
    * Append `/cyclone-sim/alpha` to URL if using a production build
