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
// Some types of data may potentially be defined in multiple locations
// (e.g. in simdef, mapdef, and user global settings), with some
// defined order of precedence.
// There may be some sort of packaging/namespacing scheme for worlddef
// components, particularly custom user-uploads (possibly "data
// modules"/"datamods") - no clear semantics quite yet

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
        attributeCount: number,
        nonRecordableAttributeCount: number,
        // ...
    }){
        // ...
    }
}

// Base definition for a transform (see transform.ts for details).
export class TransformDefinition{
    // immutable
    // readonly prop: type;...

    constructor(data: {}){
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
