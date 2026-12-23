// A *world definition*, or *worlddef* for short, is the complete set
// of rules and options governing a Cyclone Simulator world.
// A worlddef is composed of various components, typically chosen by
// the user from the world creation menu, defining the simulation
// type (*simdef*), map type (*mapdef*), and possibly other details
// that override the defaults of the previous two.
// The two primary components themselves may contain sub-components,
// such as entity and transform definitions within a simdef, polygon
// and name list definitions within a mapdef, etc.
// Worlddef components are ultimately defined in JSON files, which
// are parsed upon world-load. These files may be found either part
// of the static site to be fetched in the case of Cyclone Simulator's
// default simulation and map types, or stored in indexedDB in the
// case of user-uploaded custom types.
// As the components and sub-components of a worlddef will reference
// each other, a worlddef must be validated for dependency irregularities
// before it may be used. (e.g. a mapdef must support all data a simdef
// expects to query from it to be compatible)
// Worlddef components may inherit from each other and override
// sub-components to create modified iterations.
// Some types of data (e.g. scales, color schemes) may be defined in
// multiple locations (e.g. in simdef, mapdef, and user global settings),
// with some defined order of precedence.
// There may be some sort of packaging/namespacing scheme for worlddef
// components, particularly custom user-uploads (possibly "data
// modules"/"datamods") - no clear semantics quite yet

import { zeroPad } from '../util';

// An entity represents a generic active component of a simulation,
// or anything that exists in a world that updates with the
// simulation steps at the present moment.
// Entities may include storm systems, cities, components of
// environmental factors, etc.
// The nature of any given entity is determined by its type definition,
// which may include attributes, spawn initializer transform, evolve
// transform (simulation step), annotation rules, and display details
// (e.g. icons, labels, tracks, classification, etc.).
// Some entities may be abstract, such as a singleton of its type
// spawned once at world creation and never removed (likely the case
// for some entities associated with environmental factors).
export class EntityDefinition{
    // immutable
    // readonly prop: type;...

    constructor(data: {
        // ...
    }){
        // ...
    }
}

// A map layer is a display representation that may be applied to any
// transform that defines "latitude" and "longitude" input parameters.
// (i.e. environmental fields)
// One or two output results (depending on display type) of the transform
// may be applied to a visual chart (i.e. colored squares or wind barbs).
// May depend on a color scheme specification.
export class MapLayerDefinition{
    // immutable
    // readonly prop: type;...

    constructor(data: {}){
        // ...
    }
}


export type FakeWorldDef = {
    displayMap: HTMLImageElement,
    mapData: ImageData,
    ticksPerSynopticPoint: number
};

let latestNameIndex_N = 0;
let latestNameIndex_S = 0;
export function fakeNameListFetch(sh: boolean){
    const list_N = [
        "Able",
        "Baker",
        "Charlie",
        "Dog",
        "Easy",
        "Fox",
        "George",
        "How",
        "Item",
        "Jig",
        "King",
        "Love",
        "Mike",
        "Nan",
        "Oboe",
        "Peter",
        "Queen",
        "Roger",
        "Sugar",
        "Tare",
        "Uncle",
        "Victor",
        "William",
        "Xray",
        "Yoke",
        "Zebra"
    ];

    const list_S = [
        "Hydrogen",
        "Helium",
        "Lithium",
        "Berylium",
        "Boron",
        "Carbon",
        "Nitrogen",
        "Oxygen",
        "Fluorine",
        "Neon",
        "Sodium",
        "Magnesium",
        "Aluminium",
        "Silicon",
        "Phosphorus",
        "Sulfur",
        "Chlorine",
        "Argon",
        "Potassium",
        "Calcium",
        "Scandium",
        "Titanium",
        "Vanadium",
        "Chromium",
        "Manganese",
        "Iron",
        "Cobalt",
        "Nickel",
        "Copper",
        "Zinc",
        "Gallium",
        "Germanium",
        "Arsenic",
        "Selenium",
        "Bromine",
        "Krypton",
        "Rubidium",
        "Strontium",
        "Yttrium",
        "Zirconium",
        "Niobium",
        "Molybdenum",
        "Technetium",
        "Ruthenium",
        "Rhodium",
        "Palladium",
        "Silver",
        "Cadmium",
        "Indium",
        "Tin",
        "Antimony",
        "Tellurium",
        "Iodine",
        "Xenon",
        "Caesium",
        "Barium",
        "Lanthanum",
        "Cerium",
        "Praseodymium",
        "Neodymium",
        "Promethium",
        "Samarium",
        "Europium",
        "Gadolinium",
        "Terbium",
        "Dysprosium",
        "Holmium",
        "Erbium",
        "Thulium",
        "Ytterbium",
        "Lutetium",
        "Hafnium",
        "Tantalum",
        "Tungsten",
        "Rhenium",
        "Osmium",
        "Iridium",
        "Platinum",
        "Gold",
        "Mercury",
        "Thallium",
        "Lead",
        "Bismuth",
        "Polonium",
        "Astatine",
        "Radon",
        "Francium",
        "Radium",
        "Actinium",
        "Thorium",
        "Protactinium",
        "Uranium",
        "Neptunium",
        "Plutonium",
        "Americium",
        "Curium",
        "Berkelium",
        "Californium",
        "Einsteinium",
        "Fermium",
        "Mendelevium",
        "Nobelium",
        "Lawrencium",
        "Rutherfordium",
        "Dubnium",
        "Seaborgium",
        "Bohrium",
        "Hassium",
        "Meitnerium",
        "Darmstadtium",
        "Roentgenium",
        "Copernicium",
        "Nihonium",
        "Flerovium",
        "Moscovium",
        "Livermorium",
        "Tennessine",
        "Oganesson"
    ];

    if(sh)
        return list_S[(latestNameIndex_S++) % list_S.length];

    return list_N[(latestNameIndex_N++) % list_N.length];
}

let numeralCounterN = 0;
let numeralCounterS = 0;
export function fakeNumeralFetch(sh: boolean){
    if(sh)
        return `${zeroPad(((numeralCounterS++) % 99) + 1, 2)}S`;

    return `${zeroPad(((numeralCounterN++) % 99) + 1, 2)}N`;
}


// -- Models -- //

// A mock NWP model can be considered a "fork" of a world state
// created after the primary worldstep has completed on a
// synoptic hour tick, then running worldsteps of its own out
// to some defined number of future ticks.
// The workings of a model world state and worldstep should
// be distinct from those of the main simulation, using a
// *model definition (modeldef)* to augment the simdef.
// This can be to introduce realistic "biases" to models, but
// more importantly should strip unnecessary components of
// the simulation not needed in models (e.g. models don't need
// to simulate damage to cities or pre-name storms).
// Overriding a simdef's *modifier* constants should be enough
// to implement biases, while a *model initialization filter*
// should handle the necessary pruning. The filter can also
// account for model initialization error as seen in real NWP
// models.
// A modeldef is effectively nearly identical to a simdef that
// inherits from another simdef, and could be implemented just
// as that. Model simdefs may be their own component of a
// worlddef alongside the main simdef.
// Additionally, it may be possible that special annotation
// rules could be defined for entities in the parent simdef
// that reference modeled futures of that entity, provided
// they fail gracefully considering the circular dependency
// involved.
