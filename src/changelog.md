# About

Cyclone Simulator is a web-based simulation experiment aiming to visualize the life cycles of weather events namely tropical cyclones.

## Rewritten in Typescript

This changelog covers alpha/beta stages for the new edition of Cyclone Simulator (ultimately v1.0), rewritten from scratch in Typescript. Version history for the original edition (v0.x) can be found linked from its respective page.


# Changelog

## Alpha v1.3.2 (2026-12-31)

* Fixed bug where use of `/nuke` on synoptic hour ticks incorrectly updated entity records, appearing visibly as delays in storm icon category changes while the simulation is running

## Alpha v1.3.1 (2026-12-23)

* Test storms are now only named and their icons' display category updated on synoptic intervals (6 hours)
* Clock and version string now dark when test map layer enabled to be more visible
* Northern and southern hemisphere systems now numbered separately
    * This decouples displayed numerical designations from internal entity ID

## Alpha v1.3 (2026-12-22)

* Added map layer rendering
* Added test SST field with map layer
    * Map layer toggled by sidebar button or `e` keybind
    * Currently the field is a plain mathematical curve with respect to latitude, longitude, and time of year; no random noise yet
* Added simulation speed settings congruent with those of v0.x
    * Can be changed via sidebar buttons or `[`/`]` keybinds
* When paused, simulation can now be stepped by a single tick
    * Sidebar button or `a` keybind
* Test simulation tweaks
    * Intensity now governed by SSTs
    * Steering, while still fairly random, now has subtle biases resembling trade winds in the tropics, westerlies in the mid-latitudes, and poleward recurves

## Alpha v1.2 (2026-12-19)

* A hefty amount of under-the-hood work on Cyclone Simulator's *world* system:
    * Defining basic constructs for simulation/world elements and future data-driven definitions of those elements
    * Rough skeleton of the new system implemented with the test simulation ported over
* Some changes to the test simulation to make things a little more interesting
    * More chaotic steering with speed variation
    * Some basic seasonality between the hemispheres
    * Storms weaken after crossing the equator into the wrong hemisphere
    * Northern and southern hemispheres now have separate name lists
* Fixed clicking overlapping storm icons selecting the lower one

## Alpha v1.1.2 (2026-11-30)

* Fixed not being able to select storms when the center of their icon is just off the edge of the canvas
* `help` debug command can now display help for a specific command passed as an argument
* `nuke` debug command can now select a specific storm by name or number
    * Use a quoted number to select a storm; an unquoted number is a wind speed amount to increase by

## Alpha v1.1.1 (2026-11-29)

* Fixed bug where pressing space with the debug tray command line focused would toggle pause instead of typing a space character as expected

## Alpha v1.1 (2026-11-29)

* Added tracks
    * These tracks have dots
    * Currently last for the duration of a test storm then immediately disappear
    * When a storm is selected, only the selected storm's track is shown
* Added the debug tray
    * A basic command line for running Cyclone Simulator debug commands
    * Accessed via the "/" keybind
    * Currently in a very preliminary state
    * Use "help" command for details
* Some under-the-hood HTML/CSS changes

## Alpha v1.0 (2026-11-20)

* Initial release of the new edition of Cyclone Simulator, a ground-up rewrite in Typescript, as Cyclone Simulator Alpha
* Includes:
    * A map (NASA blue marble) that can be panned and zoomed either by mouse or touchscreen
    * Rudimentary GUI in the form of a collapsible panel with buttons
    * Basic and very unrealistic test simulation
    * Run/Pause of the simulation via button or spacebar
    * Clock displaying in-universe date currently with zero effect on the simulation
    * Rotating storm icons that can be selected by mouse or touchscreen
    * Spawning storms via button to begin spawn then a click on the map to place
    * Test name list from the 1950 Atlantic hurricane season
    * Camera-follow of selected storms when the simulation is running
    * Appropriate links to this changelog and back to Cyclone Simulator Classic (v0.x)
    * The Debug Button
