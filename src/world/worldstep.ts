// Logic for a *worldstep*; that is, advancing the simulation by
// one tick.
// A worldstep contains three *phases*: *evolve*, *spawn/kill*,
// and *record*.
//
// Evolve: For every entity that has one, run its evolve transform
// with the previous state's attributes as input to produce the
// attribute values for the next state.
//
// Spawn/kill: Evaluate all spawn rules, which may be attached
// to existing entities or apply in general, and death rules for
// every entity that has one. If a spawn rule's conditions are met,
// spawn a new entity and run its spawn initialization transform to
// set starting values for its attributes. If a death rule's
// conditions are met, remove the entity from the next world state.
//
// Record: For every entity that has recordable attributes or
// annotation rules, update the entity's record with new data from
// the next state. Attributes and some annotations are only recorded
// on the *synoptic* tick interval determined by the simulation
// definition. If an annotation rule's conditions are met, attach
// a new annotation of a given type to the entity's record. The
// annotation's value may be that of an attribute, the numerical
// result of a transform, or a defined or fetched string.
//
// These phases are executed in order, with each phase only having
// access to data from the previous worldstate and earlier phases
// of the current worldstep.

import { WorldState } from './worldstate';
import { WorldStateRecord } from './record';

// stubs for worldstep logic
// "object" types to be properly defined
export function doWorldstep(prevState: WorldState, prevRecord: WorldStateRecord, worldDef: object /* WorldDefinition */): {state: WorldState, record: WorldStateRecord}{
    // run the three phases of a worldstep in order, feeding the output of the previous to the next
    const evolveOut = doEvolve(prevState, worldDef);
    const spawnKillOut = doSpawnKill(prevState, evolveOut, worldDef);
    const recordOut = doRecord(prevState, prevRecord, evolveOut, spawnKillOut, worldDef);

    // build resultant state and record
    return {
        state: new WorldState(prevState.tick + 1, []),
        record: new WorldStateRecord(prevRecord.fromTick, prevState.tick + 1, [])
    };
}

function doEvolve(prevState: WorldState, worldDef: object): object{
    return {};
}

function doSpawnKill(prevState: WorldState, evolveOut: object, worldDef: object): object{
    return {};
}

function doRecord(prevState: WorldState, prevRecord: WorldStateRecord, evolveOut: object, spawnKillOut: object, worldDef: object): object{
    return {};
}
